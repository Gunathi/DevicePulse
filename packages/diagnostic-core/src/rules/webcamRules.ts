import type { VerdictResult, WebcamTelemetrySnapshot } from '../types/engine';

const KNOWN_1080P_OR_4K_PATTERNS = [
  '1080',
  '4k',
  'brio',
  'c920',
  'c922',
  'c930',
  'streamcam',
  'facecam',
  'kiyo',
  'insta360',
  'obsbot',
  'hd pro',
  'studio',
  'ultrasharp',
  'mx brio',
];

export function isHighSpecCameraLabel(label: string): boolean {
  const lower = label.toLowerCase();
  return KNOWN_1080P_OR_4K_PATTERNS.some((pattern) => lower.includes(pattern));
}

export function evaluateWebcamTelemetry(snapshot: WebcamTelemetrySnapshot): VerdictResult {
  if (snapshot.status === 'idle') {
    return {
      code: 'WEBCAM_IDLE',
      status: 'info',
      headline: 'Ready to test your webcam.',
      recommendation:
        'Click "Start Camera Check" to measure real-time resolution, frame rate, lighting, and USB bandwidth.',
    };
  }

  if (snapshot.status === 'initializing') {
    return {
      code: 'WEBCAM_INITIALIZING',
      status: 'info',
      headline: 'Connecting to your camera...',
      recommendation: 'Approve the browser camera permission prompt if asked. Video stays 100% on your device.',
    };
  }

  if (snapshot.status === 'error') {
    if (snapshot.errorCode === 'NotReadableError' || snapshot.errorCode === 'TrackStartError') {
      return {
        code: 'WEBCAM_HARDWARE_LOCK',
        status: 'fail',
        headline: 'Your camera is detected, but another app (Zoom, Teams, or OBS) is currently locking it.',
        recommendation:
          'Close or disable the camera inside other video apps, then click Retry Camera Check.',
      };
    }

    if (snapshot.errorCode === 'NotAllowedError' || snapshot.errorCode === 'PermissionDeniedError') {
      return {
        code: 'WEBCAM_PERMISSION_DENIED',
        status: 'fail',
        headline: 'Camera access was blocked by your browser.',
        recommendation:
          'Click the camera/lock icon in your address bar, allow Camera access, and restart the test.',
      };
    }

    if (snapshot.errorCode === 'NotFoundError' || snapshot.errorCode === 'DevicesNotFoundError') {
      return {
        code: 'WEBCAM_NOT_FOUND',
        status: 'fail',
        headline: 'No webcam hardware was detected on this device.',
        recommendation:
          'Check your USB cable, verify your laptop privacy shutter/Fn camera key, or connect an external webcam.',
        affiliateTrigger: 'WEBCAM_UPGRADE',
      };
    }

    return {
      code: 'WEBCAM_ERROR',
      status: 'fail',
      headline: snapshot.errorMessage || 'Unable to start webcam stream.',
      recommendation: 'Disconnect and reconnect your camera or try selecting a different video input.',
    };
  }

  const { width, height, actualFps, targetedFps, label, averageLuminance } = snapshot;
  const highSpecCam = isHighSpecCameraLabel(label);

  // Rule 1: Severe FPS or resolution bottleneck on capable/1080p+ camera
  if ((height > 0 && height < 720) || (actualFps > 0 && actualFps <= 15 && targetedFps >= 24)) {
    const resLabel = height > 0 ? `${height}p` : `${width}px`;
    const fpsLabel = Math.round(actualFps);
    if (highSpecCam) {
      return {
        code: 'WEBCAM_USB_BANDWIDTH_LIMIT',
        status: 'warn',
        headline: `Your ${label || 'webcam'} is capped at ${resLabel} / ${fpsLabel}fps. It may be plugged into a low-power USB 2.0 hub or starving for light.`,
        recommendation:
          'Plug your webcam directly into a high-speed USB 3.0 port (or powered hub) and brighten your front lighting.',
        affiliateTrigger: 'USB_3_HUB',
      };
    }

    return {
      code: 'WEBCAM_LOW_FPS_OR_RES',
      status: 'warn',
      headline: `Your webcam is running at ${resLabel} / ${fpsLabel}fps, which can look blurry or choppy on video calls.`,
      recommendation:
        actualFps <= 15
          ? 'Low frame rate is often caused by dim room lighting forcing longer exposure, or a USB 2.0 hub.'
          : 'Your sensor is below 720p HD. Consider upgrading for crisp Zoom/Teams interviews.',
      affiliateTrigger: actualFps <= 15 ? 'KEY_LIGHT' : 'WEBCAM_UPGRADE',
    };
  }

  // Rule 2: 1080p-advertised webcam constrained to 720p
  if (highSpecCam && width > 0 && width < 1920 && targetedFps >= 30) {
    return {
      code: 'WEBCAM_USB_BANDWIDTH_LIMIT',
      status: 'warn',
      headline: `Your ${label} is outputting ${width}x${height} instead of full 1080p.`,
      recommendation:
        'Hardware bandwidth may be restricted by a legacy USB 2.0 port or unpowered USB hub. Switch to a USB 3.0 port.',
      affiliateTrigger: 'USB_3_HUB',
    };
  }

  // Rule 3: Low ambient lighting detection (offscreen 64x64 luma < 45/255)
  if (averageLuminance > 0 && averageLuminance < 45) {
    return {
      code: 'WEBCAM_LOW_LIGHTING',
      status: 'warn',
      headline:
        'Your image is very dark, which forces your webcam to drop its frame rate. Add a front-facing key light.',
      recommendation:
        'Turn on a desk lamp facing you (not behind you) or add a compact diffused key light.',
      affiliateTrigger: 'KEY_LIGHT',
    };
  }

  const displayHeight = height || 720;
  const displayFps = Math.max(1, Math.round(actualFps || targetedFps || 30));

  return {
    code: 'WEBCAM_OPTIMAL',
    status: 'pass',
    headline: `Camera is performing optimally at ${displayHeight}p / ${displayFps}fps.`,
    recommendation: `Active device: ${label || 'Default Camera'} (${width}x${height}, ${snapshot.aspectRatio}). Ready for Zoom, Meet, or Teams.`,
  };
}

