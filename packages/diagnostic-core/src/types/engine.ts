export type EngineStatus = 'idle' | 'initializing' | 'active' | 'degraded' | 'error';

export type VerdictStatus = 'pass' | 'warn' | 'fail' | 'info';

export type DiagnosticToolType = 'webcam' | 'mic' | 'speaker' | 'controller';

export type AffiliateTriggerKey =
  | 'USB_3_HUB'
  | 'KEY_LIGHT'
  | 'WEBCAM_UPGRADE'
  | 'MIC_UPGRADE'
  | 'HEADPHONE_UPGRADE'
  | 'HALL_EFFECT_CONTROLLER';

export interface VerdictResult {
  code: string;
  status: VerdictStatus;
  headline: string;
  recommendation: string;
  affiliateTrigger?: AffiliateTriggerKey;
}

export interface MediaDeviceOption {
  deviceId: string;
  label: string;
  kind: MediaDeviceKind;
}

export interface TelemetrySnapshot {
  timestamp: number;
  status: EngineStatus;
  errorCode?: string;
  errorMessage?: string;
}

export interface DiagnosticEngine<TResult extends TelemetrySnapshot> {
  initialize(): Promise<void>;
  startStream(deviceId?: string): Promise<MediaStream | void>;
  stopStream(): void;
  subscribe(callback: (snapshot: TResult) => void): () => void;
  getVerdict(snapshot: TResult): VerdictResult;
}

export interface WebcamTelemetrySnapshot extends TelemetrySnapshot {
  deviceId: string;
  label: string;
  width: number;
  height: number;
  targetedFps: number;
  actualFps: number;
  aspectRatio: string;
  facingMode: string;
  averageLuminance: number; // 0 to 255
  availableDevices: MediaDeviceOption[];
}

export interface MicTelemetrySnapshot extends TelemetrySnapshot {
  deviceId: string;
  label: string;
  sampleRate: number;
  dbRMS: number;
  peakDb: number;
  speechPeakDb: number;
  noiseFloorDb: number;
  peakSample: number; // 0 to 1
  isClipping: boolean;
  clippingEvents: number;
  hasDetectedSpeech: boolean;
  alternativePreferredMic?: string;
  availableDevices: MediaDeviceOption[];
}

export type SpeakerUserReport =
  | 'untested'
  | 'ok'
  | 'one_side'
  | 'swapped'
  | 'distorted';

export type SpeakerTestMode = 'idle' | 'left' | 'right' | 'stereo' | 'sweep' | 'sync';

export interface SpeakerTelemetrySnapshot extends TelemetrySnapshot {
  activeMode: SpeakerTestMode;
  sampleRate: number;
  sweepFrequencyHz: number;
  sweepProgress: number; // 0 to 100
  syncPulseActive: boolean;
  syncBeatCount: number;
  leftTested: boolean;
  rightTested: boolean;
  userReport: SpeakerUserReport;
}

export type ControllerLayout = 'xbox' | 'playstation' | 'switch' | 'generic';

export interface StickDriftAnalysis {
  rawX: number;
  rawY: number;
  magnitude: number;
  isDrifting: boolean;
  driftPercentage: number;
  recommendedDeadzone: number;
}

export interface GamepadButtonState {
  index: number;
  pressed: boolean;
  touched: boolean;
  value: number;
}

export interface GamepadTelemetrySnapshot extends TelemetrySnapshot {
  connected: boolean;
  index: number;
  id: string;
  layout: ControllerLayout;
  mapping: string;
  axes: number[];
  buttons: GamepadButtonState[];
  leftStick: StickDriftAnalysis;
  rightStick: StickDriftAnalysis;
  pollingRateHz: number;
  inputLagMs: number;
  vibrationSupported: boolean;
  calibrationSamples: number;
  isCalibratingDrift: boolean;
}

