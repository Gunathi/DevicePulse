import { PermissionsAdapter } from '../adapters/PermissionsAdapter';
import { evaluateWebcamTelemetry } from '../rules/webcamRules';
import type {
  DiagnosticEngine,
  MediaDeviceOption,
  VerdictResult,
  WebcamTelemetrySnapshot,
} from '../types/engine';

export class FrameRateCalculator {
  private frameTimes: number[] = [];
  private firstFrameAt: number | null = null;

  public tick(now: number): number {
    if (this.firstFrameAt === null) {
      this.firstFrameAt = now;
    }
    while (this.frameTimes.length > 0 && this.frameTimes[0] <= now - 1000) {
      this.frameTimes.shift();
    }
    this.frameTimes.push(now);
    return this.frameTimes.length;
  }

  public isWarmedUp(now: number, warmupMs = 1200): boolean {
    return this.firstFrameAt !== null && now - this.firstFrameAt >= warmupMs;
  }

  public reset(): void {
    this.frameTimes = [];
    this.firstFrameAt = null;
  }
}

export function formatAspectRatio(width: number, height: number): string {
  if (!width || !height) return '—';
  const ratio = width / height;
  if (Math.abs(ratio - 16 / 9) < 0.06) return '16:9';
  if (Math.abs(ratio - 4 / 3) < 0.06) return '4:3';
  if (Math.abs(ratio - 16 / 10) < 0.06) return '16:10';
  if (Math.abs(ratio - 1) < 0.05) return '1:1';
  return `${ratio.toFixed(2)}:1`;
}

export function calculateAverageLuminance(pixels: Uint8ClampedArray): number {
  if (!pixels.length) return 0;
  let totalLuminance = 0;
  const pixelCount = pixels.length / 4;
  for (let i = 0; i < pixels.length; i += 4) {
    // Rec. 709 perceived luminance
    totalLuminance += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
  }
  return Math.round(totalLuminance / pixelCount);
}

export class WebcamEngine implements DiagnosticEngine<WebcamTelemetrySnapshot> {
  private listeners: Set<(snapshot: WebcamTelemetrySnapshot) => void> = new Set();
  private stream: MediaStream | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private offscreenCanvas: HTMLCanvasElement | null = null;
  private offscreenCtx: CanvasRenderingContext2D | null = null;
  private fpsCalculator = new FrameRateCalculator();
  private rafId: number | null = null;
  private vfcId: number | null = null;
  private lumaIntervalId: ReturnType<typeof setInterval> | null = null;
  private currentFps = 0;
  private smoothedFps = 0;
  private fpsWarmedUp = false;

  private snapshot: WebcamTelemetrySnapshot = {
    timestamp: Date.now(),
    status: 'idle',
    deviceId: '',
    label: '',
    width: 0,
    height: 0,
    targetedFps: 30,
    actualFps: 0,
    aspectRatio: '—',
    facingMode: 'user',
    averageLuminance: 0,
    availableDevices: [],
  };

  public async initialize(): Promise<void> {
    const devices = await PermissionsAdapter.enumerateDevicesSafe('videoinput');
    this.updateSnapshot({ availableDevices: devices });
  }

  public attachVideoElement(videoEl: HTMLVideoElement | null): void {
    this.videoElement = videoEl;
    if (videoEl && this.stream) {
      videoEl.srcObject = this.stream;
      void videoEl.play().catch(() => {});
      this.startFrameMeasurement();
    }
  }

  public async startStream(deviceId?: string): Promise<MediaStream | void> {
    this.stopStream();
    this.updateSnapshot({
      status: 'initializing',
      errorCode: undefined,
      errorMessage: undefined,
    });

    const videoConstraints: MediaTrackConstraints = {
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      frameRate: { ideal: 30 },
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
    };

    try {
      const stream = await PermissionsAdapter.requestMediaAccess(
        { video: videoConstraints, audio: false },
        'webcam'
      );
      this.stream = stream;

      const videoTrack = stream.getVideoTracks()[0];
      const settings = videoTrack?.getSettings() ?? {};
      const devices = await PermissionsAdapter.enumerateDevicesSafe('videoinput');

      const width = settings.width ?? 0;
      const height = settings.height ?? 0;
      const targetedFps = settings.frameRate ?? 30;

      this.updateSnapshot({
        status: 'active',
        deviceId: settings.deviceId ?? deviceId ?? '',
        label: videoTrack?.label || 'Active Webcam',
        width,
        height,
        targetedFps,
        actualFps: targetedFps,
        aspectRatio: formatAspectRatio(width, height),
        facingMode: settings.facingMode ?? 'user',
        availableDevices: devices,
      });

      if (this.videoElement) {
        this.videoElement.srcObject = stream;
        await this.videoElement.play().catch(() => {});
      }

      this.startFrameMeasurement();
      this.startLuminanceSampling();
      return stream;
    } catch (error: unknown) {
      const errName = error instanceof Error ? error.name : 'UnknownError';
      const errMessage = error instanceof Error ? error.message : 'Unable to start camera';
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
    if (
      this.vfcId !== null &&
      this.videoElement &&
      'cancelVideoFrameCallback' in this.videoElement
    ) {
      (
        this.videoElement as HTMLVideoElement & {
          cancelVideoFrameCallback: (handle: number) => void;
        }
      ).cancelVideoFrameCallback(this.vfcId);
      this.vfcId = null;
    }
    if (this.lumaIntervalId !== null) {
      clearInterval(this.lumaIntervalId);
      this.lumaIntervalId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }
    this.fpsCalculator.reset();
    this.currentFps = 0;
    this.smoothedFps = 0;
    this.fpsWarmedUp = false;

    if (this.snapshot.status !== 'idle') {
      this.updateSnapshot({
        status: 'idle',
        actualFps: 0,
        averageLuminance: 0,
      });
    }
  }

  public async captureSnapshotBlob(mirrored = false): Promise<Blob | null> {
    if (!this.videoElement || this.videoElement.videoWidth === 0) return null;
    const canvas = document.createElement('canvas');
    canvas.width = this.videoElement.videoWidth;
    canvas.height = this.videoElement.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (mirrored) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(this.videoElement, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
    });
  }

  public getSnapshot(): WebcamTelemetrySnapshot {
    return this.snapshot;
  }

  public getAvailableDevices(): MediaDeviceOption[] {
    return this.snapshot.availableDevices;
  }

  public subscribe(callback: (snapshot: WebcamTelemetrySnapshot) => void): () => void {
    this.listeners.add(callback);
    callback(this.snapshot);
    return () => {
      this.listeners.delete(callback);
    };
  }

  public getVerdict(snapshot: WebcamTelemetrySnapshot): VerdictResult {
    return evaluateWebcamTelemetry(snapshot);
  }

  private startFrameMeasurement(): void {
    if (!this.videoElement) return;
    if (this.rafId !== null || this.vfcId !== null) return;

    const videoWithVfc = this.videoElement as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: (now: number) => void) => number;
    };

    if (typeof videoWithVfc.requestVideoFrameCallback === 'function') {
      const onFrame = (now: number) => {
        if (!this.stream) return;
        const instantFps = this.fpsCalculator.tick(now);
        this.fpsWarmedUp = this.fpsCalculator.isWarmedUp(now);
        if (this.fpsWarmedUp) {
          this.smoothedFps =
            this.smoothedFps === 0 ? instantFps : this.smoothedFps * 0.75 + instantFps * 0.25;
          this.currentFps = Math.round(this.smoothedFps);
        }
        this.vfcId = videoWithVfc.requestVideoFrameCallback!(onFrame);
      };
      this.vfcId = videoWithVfc.requestVideoFrameCallback(onFrame);
    } else {
      let lastVideoTime = -1;
      const loop = (now: number) => {
        if (!this.stream || !this.videoElement) return;
        if (this.videoElement.currentTime !== lastVideoTime) {
          lastVideoTime = this.videoElement.currentTime;
          const instantFps = this.fpsCalculator.tick(now);
          this.fpsWarmedUp = this.fpsCalculator.isWarmedUp(now);
          if (this.fpsWarmedUp) {
            this.smoothedFps =
              this.smoothedFps === 0 ? instantFps : this.smoothedFps * 0.75 + instantFps * 0.25;
            this.currentFps = Math.round(this.smoothedFps);
          }
        }
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }
  }

  private startLuminanceSampling(): void {
    if (typeof document === 'undefined' || this.lumaIntervalId !== null) return;

    if (!this.offscreenCanvas) {
      this.offscreenCanvas = document.createElement('canvas');
      this.offscreenCanvas.width = 64;
      this.offscreenCanvas.height = 64;
      this.offscreenCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: true });
    }

    // Sample 64x64 grid every 500ms per specification
    this.lumaIntervalId = setInterval(() => {
      if (!this.stream || !this.videoElement || !this.offscreenCtx) return;
      if (this.videoElement.readyState < 2 || this.videoElement.videoWidth === 0) return;

      this.offscreenCtx.drawImage(this.videoElement, 0, 0, 64, 64);
      const imageData = this.offscreenCtx.getImageData(0, 0, 64, 64);
      const averageLuminance = calculateAverageLuminance(imageData.data);

      const width = this.videoElement.videoWidth || this.snapshot.width;
      const height = this.videoElement.videoHeight || this.snapshot.height;
      const actualFps = this.fpsWarmedUp && this.currentFps > 0 ? this.currentFps : this.snapshot.actualFps;

      this.updateSnapshot({
        width,
        height,
        aspectRatio: formatAspectRatio(width, height),
        actualFps,
        averageLuminance,
        status: this.fpsWarmedUp && actualFps > 0 && actualFps <= 15 ? 'degraded' : 'active',
      });
    }, 500);
  }

  private updateSnapshot(patch: Partial<WebcamTelemetrySnapshot>): void {
    this.snapshot = {
      ...this.snapshot,
      ...patch,
      timestamp: Date.now(),
    };
    this.listeners.forEach((cb) => cb(this.snapshot));
  }
}

