import { describe, expect, it } from 'vitest';
import {
  analyzeStickDisplacement,
  calculateAverageLuminance,
  detectAlternativePreferredMic,
  detectControllerLayout,
  evaluateGamepadTelemetry,
  evaluateMicTelemetry,
  evaluateSpeakerTelemetry,
  evaluateWebcamTelemetry,
  FrameRateCalculator,
  type GamepadTelemetrySnapshot,
  type MicTelemetrySnapshot,
  type SpeakerTelemetrySnapshot,
  type WebcamTelemetrySnapshot,
} from '../src';

describe('Webcam diagnostic rules', () => {
  const baseCam: WebcamTelemetrySnapshot = {
    timestamp: 0,
    status: 'active',
    deviceId: 'cam-1',
    label: 'Logitech C920 HD Pro Webcam',
    width: 1920,
    height: 1080,
    targetedFps: 30,
    actualFps: 30,
    aspectRatio: '16:9',
    facingMode: 'user',
    averageLuminance: 120,
    availableDevices: [],
  };

  it('flags USB 2.0 bandwidth cap when a known 1080p camera drops to 720p/15fps', () => {
    const verdict = evaluateWebcamTelemetry({
      ...baseCam,
      width: 1280,
      height: 720,
      actualFps: 15,
    });
    expect(verdict.status).toBe('warn');
    expect(verdict.code).toBe('WEBCAM_USB_BANDWIDTH_LIMIT');
    expect(verdict.affiliateTrigger).toBe('USB_3_HUB');
  });

  it('flags low ambient light when average luminance < 45', () => {
    const verdict = evaluateWebcamTelemetry({
      ...baseCam,
      averageLuminance: 28,
    });
    expect(verdict.status).toBe('warn');
    expect(verdict.code).toBe('WEBCAM_LOW_LIGHTING');
    expect(verdict.affiliateTrigger).toBe('KEY_LIGHT');
  });

  it('flags camera hardware lock on NotReadableError', () => {
    const verdict = evaluateWebcamTelemetry({
      ...baseCam,
      status: 'error',
      errorCode: 'NotReadableError',
    });
    expect(verdict.status).toBe('fail');
    expect(verdict.code).toBe('WEBCAM_HARDWARE_LOCK');
    expect(verdict.headline).toContain('Zoom');
  });

  it('returns optimal verdict for healthy 1080p/30fps camera', () => {
    const verdict = evaluateWebcamTelemetry(baseCam);
    expect(verdict.status).toBe('pass');
    expect(verdict.code).toBe('WEBCAM_OPTIMAL');
  });
});

describe('Microphone diagnostic rules', () => {
  const baseMic: MicTelemetrySnapshot = {
    timestamp: 0,
    status: 'active',
    deviceId: 'mic-1',
    label: 'HyperX SoloCast',
    sampleRate: 48000,
    dbRMS: -20,
    peakDb: -12,
    speechPeakDb: -18,
    noiseFloorDb: -62,
    peakSample: 0.25,
    isClipping: false,
    clippingEvents: 0,
    hasDetectedSpeech: true,
    availableDevices: [],
  };

  it('flags clipping when waveform repeatedly hits 0 dBFS', () => {
    const verdict = evaluateMicTelemetry({
      ...baseMic,
      isClipping: true,
      clippingEvents: 5,
    });
    expect(verdict.status).toBe('warn');
    expect(verdict.code).toBe('MIC_CLIPPING');
  });

  it('flags too-quiet microphone when speechPeakDb < -38 dBFS', () => {
    const verdict = evaluateMicTelemetry({
      ...baseMic,
      speechPeakDb: -42,
    });
    expect(verdict.status).toBe('warn');
    expect(verdict.code).toBe('MIC_TOO_QUIET');
    expect(verdict.affiliateTrigger).toBe('MIC_UPGRADE');
  });

  it('detects alternative headset/USB mic when built-in mic is active', () => {
    const alt = detectAlternativePreferredMic('MacBook Air Built-in Mic', [
      { deviceId: '1', label: 'MacBook Air Built-in Mic', kind: 'audioinput' },
      { deviceId: '2', label: 'AirPods Pro Hands-Free', kind: 'audioinput' },
    ]);
    expect(alt).toBe('AirPods Pro Hands-Free');
  });
});

describe('Speaker diagnostic rules', () => {
  const baseSpeaker: SpeakerTelemetrySnapshot = {
    timestamp: 0,
    status: 'active',
    activeMode: 'idle',
    sampleRate: 48000,
    sweepFrequencyHz: 20,
    sweepProgress: 0,
    syncPulseActive: false,
    syncBeatCount: 0,
    leftTested: true,
    rightTested: true,
    userReport: 'untested',
  };

  it('explains balance or cable fault when user reports one side missing', () => {
    const verdict = evaluateSpeakerTelemetry({ ...baseSpeaker, userReport: 'one_side' });
    expect(verdict.status).toBe('fail');
    expect(verdict.code).toBe('SPEAKER_ONE_SIDE_MISSING');
    expect(verdict.affiliateTrigger).toBe('HEADPHONE_UPGRADE');
  });

  it('passes when user confirms both sides are clear', () => {
    const verdict = evaluateSpeakerTelemetry({ ...baseSpeaker, userReport: 'ok' });
    expect(verdict.status).toBe('pass');
    expect(verdict.code).toBe('SPEAKER_OPTIMAL');
  });
});

describe('Gamepad stick drift & polling rules', () => {
  it('calculates radial stick drift accurately above 0.08 deadzone', () => {
    const drift = analyzeStickDisplacement(0.18, 0.12);
    expect(drift.isDrifting).toBe(true);
    expect(drift.driftPercentage).toBeGreaterThan(10);
    expect(drift.recommendedDeadzone).toBeGreaterThanOrEqual(0.2);
  });

  it('treats centered stick inside 0.08 deadzone as healthy', () => {
    const clean = analyzeStickDisplacement(0.02, -0.03);
    expect(clean.isDrifting).toBe(false);
    expect(clean.driftPercentage).toBe(0);
  });

  it('detects DualSense and Xbox layouts from device id', () => {
    expect(detectControllerLayout('DualSense Wireless Controller (054c-0ce6)')).toBe('playstation');
    expect(detectControllerLayout('Xbox Wireless Controller (Standard Gamepad)')).toBe('xbox');
  });

  it('outputs competitive polling verdict when polling >= 120Hz with zero drift', () => {
    const cleanStick = analyzeStickDisplacement(0.01, 0.01);
    const snapshot: GamepadTelemetrySnapshot = {
      timestamp: 0,
      status: 'active',
      connected: true,
      index: 0,
      id: 'Xbox Wireless Controller',
      layout: 'xbox',
      mapping: 'standard',
      axes: [0.01, 0.01, 0, 0],
      buttons: [],
      leftStick: cleanStick,
      rightStick: cleanStick,
      pollingRateHz: 250,
      inputLagMs: 4,
      vibrationSupported: true,
      calibrationSamples: 180,
      isCalibratingDrift: false,
    };
    const verdict = evaluateGamepadTelemetry(snapshot);
    expect(verdict.status).toBe('pass');
    expect(verdict.code).toBe('GAMEPAD_OPTIMAL_POLLING');
  });
});

describe('Low-level signal utilities', () => {
  it('computes FPS sliding window over 1000ms', () => {
    const calc = new FrameRateCalculator();
    expect(calc.tick(1000)).toBe(1);
    expect(calc.tick(1033)).toBe(2);
    expect(calc.tick(2005)).toBe(2); // 1000 dropped (>1000ms ago), 1033 & 2005 remain
  });

  it('computes average luminance from RGBA buffer', () => {
    const white = new Uint8ClampedArray([255, 255, 255, 255, 255, 255, 255, 255]);
    const black = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 255]);
    expect(calculateAverageLuminance(white)).toBe(255);
    expect(calculateAverageLuminance(black)).toBe(0);
  });
});

