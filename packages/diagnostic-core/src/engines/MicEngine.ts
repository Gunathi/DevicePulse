import { PermissionsAdapter } from '../adapters/PermissionsAdapter';
import { evaluateMicTelemetry } from '../rules/micRules';
import type {
  DiagnosticEngine,
  MediaDeviceOption,
  MicTelemetrySnapshot,
  VerdictResult,
} from '../types/engine';

export interface AudioFrameMetrics {
  rms: number;
  dbRMS: number;
  peak: number;
  peakDb: number;
  isClipping: boolean;
}

const PREFERRED_EXTERNAL_MIC_KEYWORDS = [
  'airpods',
  'shure',
  'yeti',
  'hyperx',
  'rode',
  'elgato',
  'blue',
  'headset',
  'usb',
  'focusrite',
  'scarlett',
  'fifine',
  'samson',
  'sony',
  'bose',
];

const BUILTIN_MIC_KEYWORDS = ['built-in', 'internal', 'macbook', 'array', 'realtek'];

export function detectAlternativePreferredMic(
  activeLabel: string,
  devices: MediaDeviceOption[]
): string | undefined {
  const lowerActive = activeLabel.toLowerCase();
  const activeLooksBuiltIn = BUILTIN_MIC_KEYWORDS.some((kw) => lowerActive.includes(kw));
  if (!activeLooksBuiltIn) return undefined;

  const preferred = devices.find((d) => {
    const lower = d.label.toLowerCase();
    return (
      lower !== lowerActive &&
      PREFERRED_EXTERNAL_MIC_KEYWORDS.some((kw) => lower.includes(kw))
    );
  });

  return preferred?.label;
}

export function createAudioAnalyzer(stream: MediaStream, audioCtx: AudioContext) {
  const source = audioCtx.createMediaStreamSource(stream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.75;
  source.connect(analyser);

  const timeBuffer = new Float32Array(analyser.fftSize);
  const freqBuffer = new Uint8Array(analyser.frequencyBinCount);

  return {
    analyser,
    getTimeDomainData: (): Float32Array => {
      analyser.getFloatTimeDomainData(timeBuffer);
      return timeBuffer;
    },
    getFrequencyData: (): Uint8Array => {
      analyser.getByteFrequencyData(freqBuffer);
      return freqBuffer;
    },
    getMetrics: (): AudioFrameMetrics => {
      analyser.getFloatTimeDomainData(timeBuffer);
      let sumSquares = 0;
      let peak = 0;
      for (let i = 0; i < timeBuffer.length; i++) {
        const val = timeBuffer[i];
        const absVal = Math.abs(val);
        if (absVal > peak) peak = absVal;
        sumSquares += val * val;
      }
      const rms = Math.sqrt(sumSquares / timeBuffer.length);
      const dbRMS = rms > 1e-6 ? Math.max(-96, 20 * Math.log10(rms)) : -96;
      const peakDb = peak > 1e-6 ? Math.max(-96, 20 * Math.log10(peak)) : -96;
      const isClipping = peak >= 0.99;
      return { rms, dbRMS, peak, peakDb, isClipping };
    },
    disconnect: () => {
      source.disconnect();
      analyser.disconnect();
    },
  };
}

export class MicEngine implements DiagnosticEngine<MicTelemetrySnapshot> {
  private listeners: Set<(snapshot: MicTelemetrySnapshot) => void> = new Set();
  private visualizerListeners: Set<(timeData: Float32Array, freqData: Uint8Array) => void> =
    new Set();
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private analyzerHandle: ReturnType<typeof createAudioAnalyzer> | null = null;
  private rafId: number | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private loopbackUrl: string | null = null;
  private loopbackChunks: BlobPart[] = [];
  private lastUiNotifyAt = 0;

  private speechPeakDb = -96;
  private noiseFloorSamples: number[] = [];
  private clippingEvents = 0;
  private hasDetectedSpeech = false;

  private snapshot: MicTelemetrySnapshot = {
    timestamp: Date.now(),
    status: 'idle',
    deviceId: '',
    label: '',
    sampleRate: 48000,
    dbRMS: -96,
    peakDb: -96,
    speechPeakDb: -96,
    noiseFloorDb: -96,
    peakSample: 0,
    isClipping: false,
    clippingEvents: 0,
    hasDetectedSpeech: false,
    availableDevices: [],
  };

  public async initialize(): Promise<void> {
    const devices = await PermissionsAdapter.enumerateDevicesSafe('audioinput');
    this.updateSnapshot({ availableDevices: devices });
  }

  public async startStream(deviceId?: string): Promise<MediaStream | void> {
    this.stopStream();
    this.resetMetrics();

    this.updateSnapshot({
      status: 'initializing',
      errorCode: undefined,
      errorMessage: undefined,
    });

    const audioConstraints: MediaTrackConstraints = {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
    };

    try {
      const stream = await PermissionsAdapter.requestMediaAccess(
        { audio: audioConstraints, video: false },
        'mic'
      );
      this.stream = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      this.analyzerHandle = createAudioAnalyzer(stream, this.audioCtx);

      const audioTrack = stream.getAudioTracks()[0];
      const settings = audioTrack?.getSettings() ?? {};
      const devices = await PermissionsAdapter.enumerateDevicesSafe('audioinput');
      const label = audioTrack?.label || 'Active Microphone';

      this.updateSnapshot({
        status: 'active',
        deviceId: settings.deviceId ?? deviceId ?? '',
        label,
        sampleRate: this.audioCtx.sampleRate,
        alternativePreferredMic: detectAlternativePreferredMic(label, devices),
        availableDevices: devices,
      });

      this.startLoop();
      return stream;
    } catch (error: unknown) {
      const errName = error instanceof Error ? error.name : 'UnknownError';
      const errMessage = error instanceof Error ? error.message : 'Unable to start microphone';
      this.updateSnapshot({
        status: 'error',
        errorCode: errName,
        errorMessage: errMessage,
      });
      throw error;
    }
  }

  public stopStream(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {
        // ignore stop errors on teardown
      }
    }
    this.mediaRecorder = null;
    this.clearLoopbackRecording();

    if (this.analyzerHandle) {
      this.analyzerHandle.disconnect();
      this.analyzerHandle = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }

    if (this.snapshot.status !== 'idle') {
      this.updateSnapshot({ status: 'idle', dbRMS: -96, peakSample: 0, isClipping: false });
    }
  }

  public subscribe(callback: (snapshot: MicTelemetrySnapshot) => void): () => void {
    this.listeners.add(callback);
    callback(this.snapshot);
    return () => {
      this.listeners.delete(callback);
    };
  }

  public subscribeVisualizer(
    callback: (timeData: Float32Array, freqData: Uint8Array) => void
  ): () => void {
    this.visualizerListeners.add(callback);
    return () => {
      this.visualizerListeners.delete(callback);
    };
  }

  public getVerdict(snapshot: MicTelemetrySnapshot): VerdictResult {
    return evaluateMicTelemetry(snapshot);
  }

  public startLoopbackRecording(durationMs = 5000): Promise<string | null> {
    if (!this.stream || typeof MediaRecorder === 'undefined') {
      return Promise.resolve(null);
    }

    this.clearLoopbackRecording();
    this.loopbackChunks = [];

    return new Promise((resolve) => {
      try {
        const recorder = new MediaRecorder(this.stream!);
        this.mediaRecorder = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) this.loopbackChunks.push(ev.data);
        };

        recorder.onstop = () => {
          if (!this.loopbackChunks.length) {
            resolve(null);
            return;
          }
          const blob = new Blob(this.loopbackChunks, {
            type: recorder.mimeType || 'audio/webm',
          });
          this.loopbackChunks = [];
          this.loopbackUrl = URL.createObjectURL(blob);
          resolve(this.loopbackUrl);
        };

        recorder.start();
        setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        }, durationMs);
      } catch {
        resolve(null);
      }
    });
  }

  public stopLoopbackRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.stop();
    }
  }

  public clearLoopbackRecording(): void {
    if (this.loopbackUrl) {
      URL.revokeObjectURL(this.loopbackUrl);
      this.loopbackUrl = null;
    }
    this.loopbackChunks = [];
  }

  private resetMetrics(): void {
    this.speechPeakDb = -96;
    this.noiseFloorSamples = [];
    this.clippingEvents = 0;
    this.hasDetectedSpeech = false;
    this.lastUiNotifyAt = 0;
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (!this.analyzerHandle || !this.stream) return;

      const metrics = this.analyzerHandle.getMetrics();
      const timeData = this.analyzerHandle.getTimeDomainData();
      const freqData = this.analyzerHandle.getFrequencyData();

      // Push high-frequency canvas updates without triggering React state
      this.visualizerListeners.forEach((cb) => cb(timeData, freqData));

      if (metrics.isClipping) {
        this.clippingEvents += 1;
      }

      if (metrics.dbRMS > -52) {
        this.hasDetectedSpeech = true;
        if (metrics.dbRMS > this.speechPeakDb) {
          this.speechPeakDb = metrics.dbRMS;
        }
      } else if (metrics.dbRMS > -90) {
        this.noiseFloorSamples.push(metrics.dbRMS);
        if (this.noiseFloorSamples.length > 40) {
          this.noiseFloorSamples.shift();
        }
      }

      // Throttle telemetry snapshot updates to ~8Hz to keep React DOM snappy
      if (now - this.lastUiNotifyAt >= 120) {
        this.lastUiNotifyAt = now;
        const avgNoiseFloor =
          this.noiseFloorSamples.length > 0
            ? this.noiseFloorSamples.reduce((a, b) => a + b, 0) / this.noiseFloorSamples.length
            : -72;

        this.updateSnapshot({
          dbRMS: Number(metrics.dbRMS.toFixed(1)),
          peakDb: Number(metrics.peakDb.toFixed(1)),
          speechPeakDb: Number(this.speechPeakDb.toFixed(1)),
          noiseFloorDb: Number(avgNoiseFloor.toFixed(1)),
          peakSample: Number(metrics.peak.toFixed(3)),
          isClipping: metrics.isClipping,
          clippingEvents: this.clippingEvents,
          hasDetectedSpeech: this.hasDetectedSpeech,
        });
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private updateSnapshot(patch: Partial<MicTelemetrySnapshot>): void {
    this.snapshot = {
      ...this.snapshot,
      ...patch,
      timestamp: Date.now(),
    };
    this.listeners.forEach((cb) => cb(this.snapshot));
  }
}

