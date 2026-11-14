import { evaluateGamepadTelemetry } from '../rules/gamepadRules';
import type {
  ControllerLayout,
  DiagnosticEngine,
  GamepadButtonState,
  GamepadTelemetrySnapshot,
  StickDriftAnalysis,
  VerdictResult,
} from '../types/engine';

export function detectControllerLayout(id: string): ControllerLayout {
  const lower = id.toLowerCase();
  if (lower.includes('dualsense') || lower.includes('dualshock') || lower.includes('playstation') || lower.includes('054c')) {
    return 'playstation';
  }
  if (lower.includes('nintendo') || lower.includes('switch') || lower.includes('joy-con') || lower.includes('057e')) {
    return 'switch';
  }
  if (lower.includes('xbox') || lower.includes('xinput') || lower.includes('045e')) {
    return 'xbox';
  }
  return 'generic';
}

export function analyzeStickDisplacement(
  xAxis: number,
  yAxis: number,
  deadzone = 0.08
): StickDriftAnalysis {
  const magnitude = Math.sqrt(xAxis * xAxis + yAxis * yAxis);
  const isDrifting = magnitude > deadzone && magnitude < 0.98;
  const driftPercentage = Math.max(0, ((magnitude - deadzone) / (1 - deadzone)) * 100);
  const recommendedDeadzone = isDrifting
    ? Math.min(0.45, Math.ceil((magnitude + 0.03) * 100) / 100)
    : deadzone;

  return {
    rawX: Number(xAxis.toFixed(4)),
    rawY: Number(yAxis.toFixed(4)),
    magnitude: Number(magnitude.toFixed(4)),
    isDrifting,
    driftPercentage: Number(driftPercentage.toFixed(1)),
    recommendedDeadzone,
  };
}

const EMPTY_STICK: StickDriftAnalysis = {
  rawX: 0,
  rawY: 0,
  magnitude: 0,
  isDrifting: false,
  driftPercentage: 0,
  recommendedDeadzone: 0.08,
};

export class GamepadEngine implements DiagnosticEngine<GamepadTelemetrySnapshot> {
  private listeners: Set<(snapshot: GamepadTelemetrySnapshot) => void> = new Set();
  private animFrameId: number | null = null;
  private lastGamepadTimestamp = 0;
  private updateIntervalsMs: number[] = [];
  private lastUiNotifyAt = 0;
  private calibratingUntil = 0;
  private leftCalSamples: Array<{ x: number; y: number }> = [];
  private rightCalSamples: Array<{ x: number; y: number }> = [];
  private measuredLeftRest: StickDriftAnalysis | null = null;
  private measuredRightRest: StickDriftAnalysis | null = null;

  private snapshot: GamepadTelemetrySnapshot = {
    timestamp: Date.now(),
    status: 'idle',
    connected: false,
    index: 0,
    id: '',
    layout: 'generic',
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: [],
    leftStick: EMPTY_STICK,
    rightStick: EMPTY_STICK,
    pollingRateHz: 0,
    inputLagMs: 0,
    vibrationSupported: false,
    calibrationSamples: 0,
    isCalibratingDrift: false,
  };

  private onConnect = () => {
    this.pollOnce();
  };

  private onDisconnect = () => {
    this.resetPollingMetrics();
    this.updateSnapshot({
      connected: false,
      status: 'idle',
      id: '',
      pollingRateHz: 0,
      inputLagMs: 0,
    });
  };

  public async initialize(): Promise<void> {
    if (typeof window !== 'undefined') {
      window.addEventListener('gamepadconnected', this.onConnect);
      window.addEventListener('gamepaddisconnected', this.onDisconnect);
    }
  }

  public async startStream(): Promise<void> {
    await this.initialize();
    this.startPolling();
  }

  public stopStream(): void {
    this.stopPolling();
    if (typeof window !== 'undefined') {
      window.removeEventListener('gamepadconnected', this.onConnect);
      window.removeEventListener('gamepaddisconnected', this.onDisconnect);
    }
  }

  public startPolling(): void {
    if (this.animFrameId !== null) return;
    const poll = () => {
      this.pollOnce();
      this.animFrameId = requestAnimationFrame(poll);
    };
    this.animFrameId = requestAnimationFrame(poll);
  }

  public stopPolling(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  public startDriftCalibration(durationMs = 3000): void {
    this.leftCalSamples = [];
    this.rightCalSamples = [];
    this.measuredLeftRest = null;
    this.measuredRightRest = null;
    this.calibratingUntil = Date.now() + durationMs;
    this.updateSnapshot({ isCalibratingDrift: true, calibrationSamples: 0 });
  }

  public async testVibration(): Promise<boolean> {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return false;
    const gamepads = navigator.getGamepads();
    const gp = Array.from(gamepads).find((g): g is Gamepad => g !== null);
    if (!gp) return false;

    const actuator = (gp as Gamepad & {
      vibrationActuator?: {
        playEffect?: (
          type: string,
          params: { startDelay: number; duration: number; weakMagnitude: number; strongMagnitude: number }
        ) => Promise<string>;
      };
    }).vibrationActuator;

    if (!actuator?.playEffect) return false;
    try {
      await actuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: 450,
        weakMagnitude: 0.7,
        strongMagnitude: 0.85,
      });
      return true;
    } catch {
      return false;
    }
  }

  public subscribe(callback: (snapshot: GamepadTelemetrySnapshot) => void): () => void {
    this.listeners.add(callback);
    callback(this.snapshot);
    return () => {
      this.listeners.delete(callback);
    };
  }

  public getVerdict(snapshot: GamepadTelemetrySnapshot): VerdictResult {
    return evaluateGamepadTelemetry(snapshot);
  }

  private pollOnce(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const gamepads = navigator.getGamepads();
    const activeGamepad = Array.from(gamepads).find((g): g is Gamepad => g !== null);

    if (!activeGamepad) {
      if (this.snapshot.connected) {
        this.onDisconnect();
      }
      return;
    }

    // Measure polling rate from distinct hardware timestamp updates
    if (this.lastGamepadTimestamp > 0 && activeGamepad.timestamp > this.lastGamepadTimestamp) {
      const deltaMs = activeGamepad.timestamp - this.lastGamepadTimestamp;
      if (deltaMs > 0.2 && deltaMs < 200) {
        this.updateIntervalsMs.push(deltaMs);
        if (this.updateIntervalsMs.length > 30) {
          this.updateIntervalsMs.shift();
        }
      }
    }
    this.lastGamepadTimestamp = activeGamepad.timestamp;

    const axes = Array.from(activeGamepad.axes);
    const lx = axes[0] ?? 0;
    const ly = axes[1] ?? 0;
    const rx = axes[2] ?? 0;
    const ry = axes[3] ?? 0;

    const now = Date.now();
    let isCalibrating = this.calibratingUntil > now;

    if (isCalibrating) {
      this.leftCalSamples.push({ x: lx, y: ly });
      this.rightCalSamples.push({ x: rx, y: ry });
    } else if (this.calibratingUntil > 0) {
      this.calibratingUntil = 0;
      isCalibrating = false;
      if (this.leftCalSamples.length > 0) {
        const avgLx = this.leftCalSamples.reduce((s, p) => s + p.x, 0) / this.leftCalSamples.length;
        const avgLy = this.leftCalSamples.reduce((s, p) => s + p.y, 0) / this.leftCalSamples.length;
        const avgRx = this.rightCalSamples.reduce((s, p) => s + p.x, 0) / this.rightCalSamples.length;
        const avgRy = this.rightCalSamples.reduce((s, p) => s + p.y, 0) / this.rightCalSamples.length;
        this.measuredLeftRest = analyzeStickDisplacement(avgLx, avgLy);
        this.measuredRightRest = analyzeStickDisplacement(avgRx, avgRy);
      }
    }

    // Throttle React listener notification to ~30fps unless button state changed
    const buttons: GamepadButtonState[] = activeGamepad.buttons.map((b, index) => ({
      index,
      pressed: b.pressed,
      touched: b.touched,
      value: Number(b.value.toFixed(3)),
    }));

    const hasButtonChange = buttons.some(
      (b, idx) => this.snapshot.buttons[idx]?.pressed !== b.pressed
    );

    if (!hasButtonChange && now - this.lastUiNotifyAt < 33) {
      return;
    }
    this.lastUiNotifyAt = now;

    const avgDeltaMs =
      this.updateIntervalsMs.length >= 4
        ? this.updateIntervalsMs.reduce((a, b) => a + b, 0) / this.updateIntervalsMs.length
        : 0;

    const pollingRateHz = avgDeltaMs > 0 ? Math.min(1000, Math.round(1000 / avgDeltaMs)) : 0;
    const inputLagMs = pollingRateHz > 0 ? Number((1000 / pollingRateHz).toFixed(2)) : 0;

    const leftStick = this.measuredLeftRest ?? analyzeStickDisplacement(lx, ly);
    const rightStick = this.measuredRightRest ?? analyzeStickDisplacement(rx, ry);

    const vibrationSupported = Boolean(
      (activeGamepad as Gamepad & { vibrationActuator?: unknown }).vibrationActuator
    );

    this.updateSnapshot({
      status: 'active',
      connected: true,
      index: activeGamepad.index,
      id: activeGamepad.id,
      layout: detectControllerLayout(activeGamepad.id),
      mapping: activeGamepad.mapping || 'standard',
      axes,
      buttons,
      leftStick,
      rightStick,
      pollingRateHz,
      inputLagMs,
      vibrationSupported,
      calibrationSamples: this.leftCalSamples.length,
      isCalibratingDrift: isCalibrating,
    });
  }

  private resetPollingMetrics(): void {
    this.lastGamepadTimestamp = 0;
    this.updateIntervalsMs = [];
    this.calibratingUntil = 0;
    this.measuredLeftRest = null;
    this.measuredRightRest = null;
  }

  private updateSnapshot(patch: Partial<GamepadTelemetrySnapshot>): void {
    this.snapshot = {
      ...this.snapshot,
      ...patch,
      timestamp: Date.now(),
    };
    this.listeners.forEach((cb) => cb(this.snapshot));
  }
}

