import type { GamepadTelemetrySnapshot, VerdictResult } from '../types/engine';

export function evaluateGamepadTelemetry(snapshot: GamepadTelemetrySnapshot): VerdictResult {
  if (!snapshot.connected) {
    return {
      code: 'GAMEPAD_WAITING',
      status: 'info',
      headline: 'No controller detected yet — connect via USB or Bluetooth and press any button.',
      recommendation:
        'Browsers require a button press or stick movement after plugging in before exposing the Gamepad API.',
    };
  }

  if (snapshot.isCalibratingDrift) {
    return {
      code: 'GAMEPAD_CALIBRATING',
      status: 'info',
      headline: 'Measuring resting stick drift for 3 seconds — keep your thumbs off both sticks.',
      recommendation: `Detecting micro-offsets on ${snapshot.id}.`,
    };
  }

  const leftDrift = snapshot.leftStick;
  const rightDrift = snapshot.rightStick;
  const worstStick =
    leftDrift.driftPercentage >= rightDrift.driftPercentage
      ? { name: 'Left Stick', data: leftDrift }
      : { name: 'Right Stick', data: rightDrift };

  // Rule 1: Stick Drift Detection (> 0.08 deadzone)
  if (worstStick.data.isDrifting) {
    const pct = Math.round(worstStick.data.driftPercentage);
    const deadzoneRec = worstStick.data.recommendedDeadzone.toFixed(2);
    return {
      code: 'GAMEPAD_STICK_DRIFT',
      status: pct >= 15 ? 'fail' : 'warn',
      headline: `${worstStick.name} Drift Detected (${pct}% off-center). Increase your in-game deadzone to at least ${deadzoneRec}, or replace the controller.`,
      recommendation:
        'Cleaning under the stick cap with compressed air can temporarily help, or upgrade to magnetic Hall Effect sticks that never drift.',
      affiliateTrigger: 'HALL_EFFECT_CONTROLLER',
    };
  }

  // Rule 2: Polling rate analysis
  if (snapshot.pollingRateHz > 0 && snapshot.pollingRateHz < 90) {
    return {
      code: 'GAMEPAD_LOW_POLLING',
      status: 'warn',
      headline: `Polling at ${snapshot.pollingRateHz}Hz (${snapshot.inputLagMs.toFixed(1)}ms input lag) — noticeably slower than wired play.`,
      recommendation:
        'Switch from Bluetooth to a direct USB-C cable or 2.4GHz wireless dongle for 250Hz–1000Hz competitive response.',
    };
  }

  if (snapshot.pollingRateHz >= 120) {
    return {
      code: 'GAMEPAD_OPTIMAL_POLLING',
      status: 'pass',
      headline: `Polling at ${snapshot.pollingRateHz}Hz (${snapshot.inputLagMs.toFixed(1)}ms input lag) — Optimal for competitive play with zero stick drift.`,
      recommendation: `Controller: ${snapshot.id}. Resting stick offsets are safely within 8% center tolerance.`,
    };
  }

  return {
    code: 'GAMEPAD_CONNECTED_OK',
    status: 'pass',
    headline: 'Controller connected with zero resting stick drift detected.',
    recommendation: `Move sticks in full circles or press triggers to measure live polling rate (${snapshot.id}).`,
  };
}

