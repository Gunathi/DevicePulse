import type { MicTelemetrySnapshot, VerdictResult } from '../types/engine';

export function evaluateMicTelemetry(snapshot: MicTelemetrySnapshot): VerdictResult {
  if (snapshot.status === 'idle') {
    return {
      code: 'MIC_IDLE',
      status: 'info',
      headline: 'Ready to test your microphone.',
      recommendation:
        'Click "Start Mic Check" and speak at your normal meeting volume for 3 seconds to measure gain, clipping, and noise floor.',
    };
  }

  if (snapshot.status === 'initializing') {
    return {
      code: 'MIC_INITIALIZING',
      status: 'info',
      headline: 'Opening local audio analyzer...',
      recommendation: 'Approve microphone permission if prompted. Audio buffers never leave your browser.',
    };
  }

  if (snapshot.status === 'error') {
    if (snapshot.errorCode === 'NotAllowedError' || snapshot.errorCode === 'PermissionDeniedError') {
      return {
        code: 'MIC_PERMISSION_DENIED',
        status: 'fail',
        headline: 'Microphone permission was blocked by your browser.',
        recommendation: 'Allow Microphone access in the address bar site settings and click Retry.',
      };
    }

    if (snapshot.errorCode === 'NotFoundError' || snapshot.errorCode === 'DevicesNotFoundError') {
      return {
        code: 'MIC_NOT_FOUND',
        status: 'fail',
        headline: 'No active microphone was detected on this system.',
        recommendation: 'Verify your headset/USB mic is plugged in firmly and not muted by an inline hardware switch.',
        affiliateTrigger: 'MIC_UPGRADE',
      };
    }

    return {
      code: 'MIC_ERROR',
      status: 'fail',
      headline: snapshot.errorMessage || 'Unable to access microphone input.',
      recommendation: 'Check if another app has exclusive mode enabled in OS Sound Settings.',
    };
  }

  const altNote = snapshot.alternativePreferredMic
    ? ` (Note: Your ${snapshot.alternativePreferredMic} is connected but not selected.)`
    : '';

  // Rule 1: Clipping / Distortion
  if (snapshot.clippingEvents >= 3 || snapshot.isClipping) {
    return {
      code: 'MIC_CLIPPING',
      status: 'warn',
      headline: 'Your audio is clipping (distorting). Lower your mic gain by 15%.',
      recommendation: `Active Mic: ${snapshot.label}${altNote}. Reduce OS Input Volume or move 4–6 inches back from the capsule.`,
    };
  }

  // Rule 2: No speech detected yet
  if (!snapshot.hasDetectedSpeech) {
    return {
      code: 'MIC_LISTENING',
      status: 'info',
      headline: `Listening on ${snapshot.label || 'Default Mic'}${altNote} — say "Testing one two three" normally.`,
      recommendation:
        'If the waveform stays completely flat while speaking, check your physical mute switch or select another input device above.',
    };
  }

  // Rule 3: Too Quiet (peak speech RMS below -38 dBFS, or severely quiet below -30 dBFS)
  if (snapshot.speechPeakDb < -38) {
    return {
      code: 'MIC_TOO_QUIET',
      status: 'warn',
      headline: `Your mic is working, but your input volume is 40% too quiet for Zoom/Teams (${Math.round(snapshot.speechPeakDb)} dBFS). Move closer or boost input gain.`,
      recommendation: `Active Mic: ${snapshot.label}${altNote}. Raise input volume to 85–100% in OS Sound Settings or switch to a dedicated USB mic.`,
      affiliateTrigger: 'MIC_UPGRADE',
    };
  }

  if (snapshot.speechPeakDb < -30) {
    return {
      code: 'MIC_SLIGHTLY_QUIET',
      status: 'warn',
      headline: `Your mic input is slightly quiet (${Math.round(snapshot.speechPeakDb)} dBFS). Boost gain by 20% for clearer calls.`,
      recommendation: `Active Mic: ${snapshot.label}${altNote}.`,
      affiliateTrigger: 'MIC_UPGRADE',
    };
  }

  // Rule 4: Excessive ambient background noise floor
  if (snapshot.noiseFloorDb > -42 && snapshot.speechPeakDb - snapshot.noiseFloorDb < 14) {
    return {
      code: 'MIC_HIGH_NOISE_FLOOR',
      status: 'warn',
      headline: `High background noise floor detected (${Math.round(snapshot.noiseFloorDb)} dBFS). Listeners may hear fan or room hiss.`,
      recommendation: `Active Mic: ${snapshot.label}${altNote}. Enable noise suppression in your call app or upgrade to a cardioid mic.`,
      affiliateTrigger: 'MIC_UPGRADE',
    };
  }

  // Rule 5: Wrong default device notice (even when volume is good)
  if (snapshot.alternativePreferredMic) {
    return {
      code: 'MIC_ALTERNATIVE_AVAILABLE',
      status: 'warn',
      headline: `Active Mic: ${snapshot.label} — working well, but your ${snapshot.alternativePreferredMic} is connected and not selected.`,
      recommendation:
        'Switch the input dropdown above if you meant to test your headset or external USB microphone.',
    };
  }

  return {
    code: 'MIC_OPTIMAL',
    status: 'pass',
    headline: `Microphone sounds clear at ${Math.round(snapshot.speechPeakDb)} dBFS with zero clipping.`,
    recommendation: `Active Mic: ${snapshot.label} (${(snapshot.sampleRate / 1000).toFixed(1)} kHz). Ready for calls and recording.`,
  };
}

