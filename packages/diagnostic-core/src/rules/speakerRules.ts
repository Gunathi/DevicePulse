import type { SpeakerTelemetrySnapshot, VerdictResult } from '../types/engine';

export function evaluateSpeakerTelemetry(snapshot: SpeakerTelemetrySnapshot): VerdictResult {
  if (snapshot.status === 'error') {
    return {
      code: 'SPEAKER_ERROR',
      status: 'fail',
      headline: snapshot.errorMessage || 'Audio output engine could not initialize.',
      recommendation: 'Ensure browser tab audio is not muted and an active speaker or headphone device is connected.',
    };
  }

  if (snapshot.userReport === 'one_side') {
    return {
      code: 'SPEAKER_ONE_SIDE_MISSING',
      status: 'fail',
      headline:
        'Your audio balance may be shifted in OS settings, or your headphone jack/cable has a broken channel.',
      recommendation:
        'Open OS Sound Settings and confirm Left/Right balance is centered at 50/50. Re-seat 3.5mm plugs firmly.',
      affiliateTrigger: 'HEADPHONE_UPGRADE',
    };
  }

  if (snapshot.userReport === 'swapped') {
    return {
      code: 'SPEAKER_CHANNELS_SWAPPED',
      status: 'warn',
      headline: 'Your Left and Right stereo channels are reversed.',
      recommendation:
        'Verify your headphones are worn on the correct ears (L/R markings) or swap your left/right desktop speaker RCA/TRS cables.',
    };
  }

  if (snapshot.userReport === 'distorted') {
    return {
      code: 'SPEAKER_DISTORTION',
      status: 'warn',
      headline: 'Speaker or headphone driver distortion reported during tone or frequency sweep.',
      recommendation:
        'Lower system volume below 85%, disable heavy EQ bass boost, or test with another pair of headphones.',
      affiliateTrigger: 'HEADPHONE_UPGRADE',
    };
  }

  if (snapshot.userReport === 'ok') {
    return {
      code: 'SPEAKER_OPTIMAL',
      status: 'pass',
      headline: 'Stereo Left & Right channels are balanced and playing cleanly.',
      recommendation: `AudioContext running at ${(snapshot.sampleRate / 1000).toFixed(1)} kHz. Use the 20Hz–20kHz sweep or Lip-Sync pulse if checking Bluetooth delay.`,
    };
  }

  if (snapshot.activeMode === 'sweep') {
    return {
      code: 'SPEAKER_SWEEP_ACTIVE',
      status: 'info',
      headline: `Sweeping frequency spectrum: ${Math.round(snapshot.sweepFrequencyHz)} Hz.`,
      recommendation:
        'Listen for rattling, buzzing, or sudden volume cutouts across bass (20–250Hz), mids, and treble.',
    };
  }

  if (snapshot.activeMode === 'sync') {
    return {
      code: 'SPEAKER_SYNC_ACTIVE',
      status: 'info',
      headline: 'Audio/Visual Lip-Sync test running — watch the flash and listen for the click.',
      recommendation:
        'If the audio beep lags noticeably behind the visual flash, your Bluetooth headphones have high wireless latency.',
    };
  }

  if (snapshot.leftTested && snapshot.rightTested) {
    return {
      code: 'SPEAKER_CONFIRM_RESULT',
      status: 'info',
      headline: 'Both channels played — confirm what you heard below for your verdict.',
      recommendation: 'Click "Both Sides Clear" or report a missing/swapped channel to diagnose balance issues.',
    };
  }

  return {
    code: 'SPEAKER_IDLE',
    status: 'info',
    headline: 'Ready to isolate Left & Right speaker channels.',
    recommendation:
      'Click "Test Left", "Test Right", or run the 20Hz–20kHz sweep to verify stereo separation and driver clarity.',
  };
}

