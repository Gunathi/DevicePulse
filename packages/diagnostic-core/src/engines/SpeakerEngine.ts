import { evaluateSpeakerTelemetry } from '../rules/speakerRules';
import type {
  DiagnosticEngine,
  SpeakerTelemetrySnapshot,
  SpeakerUserReport,
  VerdictResult,
} from '../types/engine';

export function playChannelTest(audioCtx: AudioContext, channel: 'left' | 'right'): void {
  const now = audioCtx.currentTime;
  const panner = audioCtx.createStereoPanner();
  panner.pan.setValueAtTime(channel === 'left' ? -1 : 1, now);

  const masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0.001, now);
  masterGain.gain.exponentialRampToValueAtTime(0.28, now + 0.04);
  masterGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

  const oscPrimary = audioCtx.createOscillator();
  oscPrimary.type = 'sine';
  oscPrimary.frequency.setValueAtTime(channel === 'left' ? 440 : 523.25, now);

  const oscHarmonic = audioCtx.createOscillator();
  oscHarmonic.type = 'triangle';
  oscHarmonic.frequency.setValueAtTime(channel === 'left' ? 880 : 1046.5, now);

  const harmonicGain = audioCtx.createGain();
  harmonicGain.gain.setValueAtTime(0.2, now);

  oscPrimary.connect(masterGain);
  oscHarmonic.connect(harmonicGain);
  harmonicGain.connect(masterGain);
  masterGain.connect(panner);
  panner.connect(audioCtx.destination);

  oscPrimary.start(now);
  oscHarmonic.start(now);
  oscPrimary.stop(now + 1.4);
  oscHarmonic.stop(now + 1.4);
}

export class SpeakerEngine implements DiagnosticEngine<SpeakerTelemetrySnapshot> {
  private listeners: Set<(snapshot: SpeakerTelemetrySnapshot) => void> = new Set();
  private audioCtx: AudioContext | null = null;
  private activeOscillator: OscillatorNode | null = null;
  private sweepTimerId: ReturnType<typeof setInterval> | null = null;
  private syncTimerId: ReturnType<typeof setInterval> | null = null;
  private stereoTimeoutIds: Array<ReturnType<typeof setTimeout>> = [];

  private snapshot: SpeakerTelemetrySnapshot = {
    timestamp: Date.now(),
    status: 'idle',
    activeMode: 'idle',
    sampleRate: 48000,
    sweepFrequencyHz: 20,
    sweepProgress: 0,
    syncPulseActive: false,
    syncBeatCount: 0,
    leftTested: false,
    rightTested: false,
    userReport: 'untested',
  };

  public async initialize(): Promise<void> {
    // AudioContext must be resumed inside user gesture in modern browsers.
  }

  public async startStream(): Promise<void> {
    await this.ensureAudioContext();
    this.updateSnapshot({ status: 'active' });
  }

  public stopStream(): void {
    this.stopActiveAudio();
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.updateSnapshot({
      status: 'idle',
      activeMode: 'idle',
      sweepProgress: 0,
      syncPulseActive: false,
    });
  }

  public async testChannel(channel: 'left' | 'right'): Promise<void> {
    this.stopActiveAudio();
    const ctx = await this.ensureAudioContext();
    playChannelTest(ctx, channel);

    this.updateSnapshot({
      status: 'active',
      activeMode: channel,
      leftTested: channel === 'left' ? true : this.snapshot.leftTested,
      rightTested: channel === 'right' ? true : this.snapshot.rightTested,
    });

    const timer = setTimeout(() => {
      if (this.snapshot.activeMode === channel) {
        this.updateSnapshot({ activeMode: 'idle' });
      }
    }, 1400);
    this.stereoTimeoutIds.push(timer);
  }

  public async testStereoAlternating(): Promise<void> {
    this.stopActiveAudio();
    const ctx = await this.ensureAudioContext();
    this.updateSnapshot({ status: 'active', activeMode: 'stereo' });

    playChannelTest(ctx, 'left');
    this.updateSnapshot({ leftTested: true });

    const t1 = setTimeout(() => {
      if (!this.audioCtx) return;
      playChannelTest(this.audioCtx, 'right');
      this.updateSnapshot({ rightTested: true });
    }, 1500);

    const t2 = setTimeout(() => {
      if (this.snapshot.activeMode === 'stereo') {
        this.updateSnapshot({ activeMode: 'idle' });
      }
    }, 3000);

    this.stereoTimeoutIds.push(t1, t2);
  }

  public async startFrequencySweep(durationMs = 8000): Promise<void> {
    this.stopActiveAudio();
    const ctx = await this.ensureAudioContext();

    const now = ctx.currentTime;
    const durationSec = durationMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(20, now);
    osc.frequency.exponentialRampToValueAtTime(20000, now + durationSec);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.15);
    gain.gain.setValueAtTime(0.18, now + durationSec - 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec);
    this.activeOscillator = osc;

    const startedAt = Date.now();
    this.updateSnapshot({
      status: 'active',
      activeMode: 'sweep',
      sweepFrequencyHz: 20,
      sweepProgress: 0,
    });

    this.sweepTimerId = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const ratio = Math.min(1, elapsed / durationMs);
      const currentHz = 20 * Math.pow(1000, ratio); // 20 * (20000/20)^ratio

      this.updateSnapshot({
        sweepFrequencyHz: Math.round(currentHz),
        sweepProgress: Math.round(ratio * 100),
      });

      if (ratio >= 1) {
        this.stopActiveAudio();
        this.updateSnapshot({ activeMode: 'idle', sweepProgress: 100 });
      }
    }, 60);
  }

  public async startLipSyncTest(): Promise<void> {
    this.stopActiveAudio();
    const ctx = await this.ensureAudioContext();
    let beatCount = 0;

    const triggerBeat = () => {
      beatCount += 1;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1000, now);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);

      this.updateSnapshot({
        status: 'active',
        activeMode: 'sync',
        syncPulseActive: true,
        syncBeatCount: beatCount,
      });

      const offTimer = setTimeout(() => {
        if (this.snapshot.activeMode === 'sync') {
          this.updateSnapshot({ syncPulseActive: false });
        }
      }, 110);
      this.stereoTimeoutIds.push(offTimer);
    };

    triggerBeat();
    this.syncTimerId = setInterval(triggerBeat, 1000);
  }

  public stopActiveAudio(): void {
    if (this.sweepTimerId !== null) {
      clearInterval(this.sweepTimerId);
      this.sweepTimerId = null;
    }
    if (this.syncTimerId !== null) {
      clearInterval(this.syncTimerId);
      this.syncTimerId = null;
    }
    this.stereoTimeoutIds.forEach((id) => clearTimeout(id));
    this.stereoTimeoutIds = [];

    if (this.activeOscillator) {
      try {
        this.activeOscillator.stop();
        this.activeOscillator.disconnect();
      } catch {
        // already stopped
      }
      this.activeOscillator = null;
    }

    if (this.snapshot.activeMode !== 'idle') {
      this.updateSnapshot({ activeMode: 'idle', syncPulseActive: false });
    }
  }

  public setUserReport(report: SpeakerUserReport): void {
    this.updateSnapshot({ userReport: report });
  }

  public subscribe(callback: (snapshot: SpeakerTelemetrySnapshot) => void): () => void {
    this.listeners.add(callback);
    callback(this.snapshot);
    return () => {
      this.listeners.delete(callback);
    };
  }

  public getVerdict(snapshot: SpeakerTelemetrySnapshot): VerdictResult {
    return evaluateSpeakerTelemetry(snapshot);
  }

  private async ensureAudioContext(): Promise<AudioContext> {
    if (!this.audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }
    if (this.snapshot.sampleRate !== this.audioCtx.sampleRate) {
      this.updateSnapshot({ sampleRate: this.audioCtx.sampleRate });
    }
    return this.audioCtx;
  }

  private updateSnapshot(patch: Partial<SpeakerTelemetrySnapshot>): void {
    this.snapshot = {
      ...this.snapshot,
      ...patch,
      timestamp: Date.now(),
    };
    this.listeners.forEach((cb) => cb(this.snapshot));
  }
}

