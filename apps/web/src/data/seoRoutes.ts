import type { DiagnosticToolType } from '@devicepulse/diagnostic-core';

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface SeoRouteConfig {
  slug: string;
  tool: DiagnosticToolType;
  title: string;
  description: string;
  h1: string;
  subtitle: string;
  guideHeading: string;
  guideParagraphs: string[];
  faqs: FaqEntry[];
  relatedLinks: Array<{ label: string; href: string }>;
}

export const TOOL_CANONICAL_LINKS: Record<DiagnosticToolType, string> = {
  webcam: '/webcam-test',
  mic: '/mic-test',
  speaker: '/speaker-test',
  controller: '/controller-test',
};

export const SEO_ROUTES: Record<string, SeoRouteConfig> = {
  '/': {
    slug: '/',
    tool: 'webcam',
    title: 'DevicePulse — Instant Online Hardware Test (Webcam, Mic, Speaker & Controller)',
    description:
      'Run a 100% private, browser-based hardware diagnostic in seconds. Get plain-English verdicts for webcam FPS, microphone volume, stereo speakers, and controller stick drift.',
    h1: 'Instant Hardware Diagnostic Suite',
    subtitle:
      'Zero-clutter browser checks for your webcam, microphone, speakers, and controller — translated into plain-English verdicts.',
    guideHeading: 'How DevicePulse Replaces Raw Telemetry With Plain-English Answers',
    guideParagraphs: [
      'Traditional browser hardware testers dump raw numbers like "1280x720, FrameRate: 14.98" or "-42 dBFS" without explaining why your Zoom call looks choppy or why teammates keep asking you to speak up. DevicePulse evaluates live WebRTC, Web Audio, and Gamepad telemetry through deterministic diagnostic rules right inside your browser tab.',
      'Because every frame buffer, audio sample, and controller axis stays strictly in local transient memory, nothing is ever recorded on or transmitted to an external server. Run a quick pre-call readiness check before Zoom, Microsoft Teams, Google Meet, or online proctored exams.',
    ],
    faqs: [
      {
        question: 'Does DevicePulse upload my webcam video or microphone audio?',
        answer:
          'No. All diagnostics execute 100% locally in your browser using native MediaDevices, Web Audio API, and Gamepad API calls. Your video, snapshots, and 5-second mic playback stay strictly in your device RAM and are wiped the moment you close the tab.',
      },
      {
        question: 'Why does my 1080p webcam only show 720p or 15fps?',
        answer:
          'High-resolution webcams frequently drop to 720p or 15fps when connected through an unpowered USB 2.0 hub or when room lighting is too dim, forcing the sensor to lengthen exposure time.',
      },
      {
        question: 'How do I know if my microphone is too quiet for Zoom or Teams?',
        answer:
          'Speak at your normal meeting volume during the Mic Test. If your peak speech level stays below -38 dBFS, listeners will struggle to hear you. Move closer to the mic, boost OS input gain, or switch away from an unintended laptop array mic.',
      },
    ],
    relatedLinks: [
      { label: 'Webcam Test', href: '/webcam-test' },
      { label: 'Microphone Test', href: '/mic-test' },
      { label: 'Speaker Test', href: '/speaker-test' },
      { label: 'Controller Drift Test', href: '/controller-test' },
    ],
  },
  '/webcam-test': {
    slug: '/webcam-test',
    tool: 'webcam',
    title: 'Webcam Test Online — Check Camera FPS, Resolution & Lighting | DevicePulse',
    description:
      'Test your webcam online in one click. Detect blurry 480p/720p bottlenecks, 15fps USB 2.0 caps, low-light exposure drops, and app camera locks privately in your browser.',
    h1: 'Online Webcam & FPS Diagnostic',
    subtitle:
      'Check live camera resolution, real-time FPS, ambient lighting score, and framing grid — 100% local.',
    guideHeading: 'Why Your Webcam Looks Blurry or Choppy on Video Calls',
    guideParagraphs: [
      'A blurry or stuttering camera is rarely caused by a broken sensor. Most external 1080p and 4K webcams require high USB bandwidth. When plugged into an older USB 2.0 port, monitor pass-through, or unpowered travel hub, the camera automatically steps down to 720p or caps frame rate at 15fps.',
      'Low ambient lighting is the second hidden culprit. When your room is dim (luminance below 45/255), webcam firmware slows down shutter speed to brighten the image, cutting a 30fps feed in half. Use the live brightness readout and rule-of-thirds framing grid above before your next interview or call.',
    ],
    faqs: [
      {
        question: 'Why is my camera resolution blurry on Zoom calls?',
        answer:
          'Webcams often revert to 720p or lower frame rates when connected to legacy USB 2.0 ports or unpowered USB hubs due to hardware bandwidth limits. Plugging the camera directly into a USB 3.0 port generally resolves the issue.',
      },
      {
        question: 'What does "another app is locking your camera" mean?',
        answer:
          'If Zoom, Microsoft Teams, OBS Studio, or Discord is holding exclusive access to your webcam driver, the browser receives a NotReadableError. Close background video apps and click Retry Camera Check.',
      },
      {
        question: 'Does the mirror toggle flip the image for other callers too?',
        answer:
          'No. Mirroring only flips your local self-view preview so moving left and right feels natural, just like Zoom and Google Meet.',
      },
    ],
    relatedLinks: [
      { label: 'Webcam FPS Check', href: '/webcam-fps-check' },
      { label: '4K Webcam Test', href: '/4k-webcam-test' },
      { label: 'Microphone Test', href: '/mic-test' },
    ],
  },
  '/webcam-fps-check': {
    slug: '/webcam-fps-check',
    tool: 'webcam',
    title: 'Webcam FPS Check — Measure Real-Time Camera Frame Rate | DevicePulse',
    description:
      'Measure your webcam’s true rendered FPS in real time. Diagnose why your camera is stuck at 15fps instead of 30fps or 60fps.',
    h1: 'Webcam FPS & Smoothness Check',
    subtitle:
      'Verify true rendered frames per second (FPS) vs. reported stream targets to catch hidden lag.',
    guideHeading: 'How to Fix a Webcam Stuck at 15 FPS',
    guideParagraphs: [
      'Many utilities report what your camera claims it supports rather than how many unique video frames actually arrive each second. DevicePulse measures actual frame arrival over a rolling 1,000ms window.',
      'If your FPS drops to 15fps or below, check two things immediately: brighten your face with a front-facing desk lamp so auto-exposure speeds up, and move your webcam cable directly into a laptop or motherboard USB 3.0 port.',
    ],
    faqs: [
      {
        question: 'Why does my 30fps webcam run at 15fps in a dark room?',
        answer:
          'Webcam auto-exposure increases frame exposure duration to gather more light in dark environments, physically capping how many frames per second the sensor can deliver.',
      },
      {
        question: 'Is 30fps enough for Zoom, Meet, and Teams?',
        answer:
          'Yes. Most video conferencing platforms cap outgoing feeds at 30fps, so hitting a steady 28–30fps at 720p or 1080p delivers crisp, natural motion.',
      },
    ],
    relatedLinks: [
      { label: 'Full Webcam Test', href: '/webcam-test' },
      { label: '4K Webcam Test', href: '/4k-webcam-test' },
    ],
  },
  '/4k-webcam-test': {
    slug: '/4k-webcam-test',
    tool: 'webcam',
    title: '4K & 1080p Webcam Test — Verify HD Camera Resolution | DevicePulse',
    description:
      'Verify whether your 4K or 1080p webcam is actually delivering full HD resolution or falling back to 720p/480p over USB 2.0.',
    h1: '1080p & 4K Webcam Resolution Test',
    subtitle:
      'Inspect true pixel dimensions, aspect ratio, and USB bandwidth bottlenecks on high-res webcams.',
    guideHeading: 'Confirming True 1080p & 4K Output',
    guideParagraphs: [
      'High-resolution webcams such as Logitech Brio, C920x, Elgato Facecam, and Insta360 Link request maximum available resolution when queried. If your browser reports 1280×720 or 640×480 instead, USB bandwidth negotiation or driver constraints are throttling the feed.',
      'Inspect the Resolution tile next to the preview above and download a full-resolution PNG snapshot to check sharpness and color accuracy locally.',
    ],
    faqs: [
      {
        question: 'Why does my 4K webcam show 1920x1080 or 1280x720 in the browser?',
        answer:
          'Browsers negotiate resolution based on USB port speed and camera firmware profiles. A USB 2.0 port or unpowered dongle frequently limits cameras to 720p.',
      },
      {
        question: 'Can I save a test photo from my webcam?',
        answer:
          'Yes. Click Snapshot after starting your camera to save a PNG frame directly to your computer without uploading anything.',
      },
    ],
    relatedLinks: [
      { label: 'Webcam Test', href: '/webcam-test' },
      { label: 'Webcam FPS Check', href: '/webcam-fps-check' },
    ],
  },
  '/mic-test': {
    slug: '/mic-test',
    tool: 'mic',
    title: 'Mic Test Online — Microphone Volume, Clipping & Playback Check | DevicePulse',
    description:
      'Test your microphone online with live dBFS loudness, clipping detection, wrong-device alerts, and an instant 5-second local voice playback.',
    h1: 'Online Microphone & Playback Test',
    subtitle:
      'Check dBFS volume, clipping distortion, active headset selection, and hear a 5-second playback.',
    guideHeading: 'How to Know If Your Microphone Sounds Clear Before a Call',
    guideParagraphs: [
      'Seeing a bar bounce slightly doesn’t tell you whether your voice is crisp or distorted. DevicePulse analyzes raw Web Audio API time-domain samples to calculate RMS loudness in dBFS, detect 0 dBFS waveform clipping, and estimate your ambient room noise floor.',
      'It also checks whether your browser defaulted to a distant laptop built-in microphone while your AirPods or USB headset are connected. Use the 5-second playback button to listen to your actual mic audio before joining a meeting.',
    ],
    faqs: [
      {
        question: 'Why is my microphone input volume too quiet?',
        answer:
          'If peak speech stays below -38 dBFS, your OS input gain may be turned down, your headset mic arm may be rotated away, or your system defaulted to a built-in laptop mic instead of your headset.',
      },
      {
        question: 'What is microphone clipping?',
        answer:
          'Clipping happens when loud speech hits the 0 dBFS digital ceiling, squaring off the audio wave and creating harsh distortion. Lowering mic gain by 15% or moving a few inches back eliminates it.',
      },
      {
        question: 'Where is my 5-second voice playback stored?',
        answer:
          'Strictly inside a temporary in-memory browser URL in your RAM. It is never uploaded and is revoked automatically when you stop the mic or close the tab.',
      },
    ],
    relatedLinks: [
      { label: 'Mic Volume Check', href: '/mic-volume-check' },
      { label: 'Noise Floor Check', href: '/mic-noise-cancellation-test' },
      { label: 'Speaker Test', href: '/speaker-test' },
    ],
  },
  '/mic-volume-check': {
    slug: '/mic-volume-check',
    tool: 'mic',
    title: 'Mic Volume Check — Am I Too Quiet on Zoom or Teams? | DevicePulse',
    description:
      'Measure your exact microphone dBFS level online and find out immediately if your input gain is too quiet or clipping.',
    h1: 'Microphone Volume & Gain Check (dBFS)',
    subtitle:
      'Aim for -24 dBFS to -10 dBFS during normal speech so teammates hear you clearly without distortion.',
    guideHeading: 'Ideal Microphone Volume Ranges Explained',
    guideParagraphs: [
      'For Zoom, Google Meet, Microsoft Teams, and Discord, healthy conversational speech peaks between -24 dBFS and -10 dBFS. Anything consistently below -38 dBFS forces call apps to aggressively boost background hiss.',
      'Speak a full sentence at your desk posture and watch both the live meter and Speech Peak readout.',
    ],
    faqs: [
      {
        question: 'How do I boost a quiet microphone on Windows or macOS?',
        answer:
          'In Windows Sound Settings or macOS System Settings -> Sound -> Input, slide the input volume up to 85–100% and verify the right microphone is selected.',
      },
      {
        question: 'Why did my AirPods sound quiet or muffled?',
        answer:
          'Bluetooth headsets switch into low-bandwidth Hands-Free Profile when the mic is active, and sometimes sit behind the laptop mic in OS priority.',
      },
    ],
    relatedLinks: [
      { label: 'Full Mic Test', href: '/mic-test' },
      { label: 'Noise Floor Check', href: '/mic-noise-cancellation-test' },
    ],
  },
  '/mic-noise-cancellation-test': {
    slug: '/mic-noise-cancellation-test',
    tool: 'mic',
    title: 'Mic Noise Cancellation & Background Hiss Test | DevicePulse',
    description:
      'Measure your microphone ambient noise floor in dBFS and listen back with a 5-second local recording to spot fan noise or static.',
    h1: 'Microphone Noise Floor & Clarity Test',
    subtitle:
      'Stay silent for 2 seconds to measure ambient room hiss, then speak and compare your signal-to-noise gap.',
    guideHeading: 'Diagnosing Fan Noise, Static, and Room Echo',
    guideParagraphs: [
      'DevicePulse disables browser auto-gain and artificial noise suppression during inspection so you can hear your hardware’s true raw signal. Stay quiet for two seconds to capture your Noise Floor in dBFS, then speak normally.',
      'A healthy desk setup keeps the noise floor below -50 dBFS with at least a 20 dB gap between silence and speech.',
    ],
    faqs: [
      {
        question: 'What is a good microphone noise floor?',
        answer:
          'A quiet room with a decent mic sits below -50 dBFS. Above -42 dBFS indicates audible PC fan hum, AC noise, or high preamp hiss.',
      },
      {
        question: 'How can I reduce background noise quickly?',
        answer:
          'Move the microphone closer to your mouth (6 inches) and lower gain slightly, or use a cardioid dynamic/USB condenser mic instead of an omnidirectional laptop mic.',
      },
    ],
    relatedLinks: [
      { label: 'Full Mic Test', href: '/mic-test' },
      { label: 'Mic Volume Check', href: '/mic-volume-check' },
    ],
  },
  '/speaker-test': {
    slug: '/speaker-test',
    tool: 'speaker',
    title: 'Speaker Test Online — Left & Right Stereo Sound Check | DevicePulse',
    description:
      'Test left and right speaker or headphone channels, run a 20Hz–20kHz frequency sweep, and check Bluetooth audio lip-sync delay online.',
    h1: 'Online Speaker & Headphone Stereo Test',
    subtitle:
      'Isolate Left and Right channels, sweep 20Hz–20kHz frequencies, and spot wireless Bluetooth latency.',
    guideHeading: 'How to Verify Stereo Balance, Bass Cutoffs, and Sync Delay',
    guideParagraphs: [
      'Dead headphone drivers, half-inserted 3.5mm jacks, and accidental OS audio balance shifts are surprisingly common. DevicePulse uses the Web Audio API StereoPannerNode to send isolated chimes purely to Left (-1.0) and Right (+1.0) channels.',
      'After checking Left and Right separation, run the 8-second logarithmic sweep from 20Hz sub-bass up to 20,000Hz treble to catch speaker rattles or blown drivers, and test Bluetooth delay with the synchronized audio/visual pulse.',
    ],
    faqs: [
      {
        question: 'How do I test if my left and right audio channels are swapped?',
        answer:
          'Click "Test Left" above. You should hear the 440Hz chime exclusively in your left ear or left speaker. If it plays on the right side, your headphones may be reversed or desktop speaker cables swapped.',
      },
      {
        question: 'Why do I only hear sound in one ear?',
        answer:
          'Check that your 3.5mm plug is pushed all the way in and open your OS Sound Settings to ensure the Left/Right Balance slider is centered at 50/50.',
      },
      {
        question: 'How does the Lip-Sync test work?',
        answer:
          'A visual dot flashes simultaneously with a 1kHz click every second. If you see the flash noticeably before hearing the click, your Bluetooth codec is introducing wireless latency.',
      },
    ],
    relatedLinks: [
      { label: 'Stereo Sound Check', href: '/stereo-sound-check' },
      { label: 'Left / Right Audio Test', href: '/left-right-audio-test' },
      { label: 'Microphone Test', href: '/mic-test' },
    ],
  },
  '/stereo-sound-check': {
    slug: '/stereo-sound-check',
    tool: 'speaker',
    title: 'Stereo Sound Check — Headphones & Frequency Sweep Test | DevicePulse',
    description:
      'Verify stereo imaging, test 20Hz–20kHz frequency response, and check for headphone rattling or driver imbalance.',
    h1: 'Stereo Sound & Frequency Sweep Check',
    subtitle:
      'Test full-range 20Hz–20kHz speaker stability and left/right stereo panning in one click.',
    guideHeading: 'Testing Headphones & Desktop Monitors With a Sine Sweep',
    guideParagraphs: [
      'A continuous logarithmic sine sweep moves smoothly through sub-bass (20–60Hz), mid-bass, vocals, and upper treble (10–20kHz). Any loose grille, torn speaker cone, or bad DAC connection reveals itself immediately as a buzz at a specific pitch.',
    ],
    faqs: [
      {
        question: 'Is it normal not to hear 20Hz or 20,000Hz?',
        answer:
          'Yes. Most laptop speakers roll off below 120Hz, and adult human hearing typically tapers off between 14kHz and 18kHz.',
      },
      {
        question: 'Why does my speaker rattle during the bass sweep?',
        answer:
          'Rattling between 40Hz and 150Hz usually points to a loose desk item vibrating, excessive OS EQ bass boost, or a damaged speaker surround.',
      },
    ],
    relatedLinks: [
      { label: 'Speaker Test', href: '/speaker-test' },
      { label: 'Left / Right Audio Test', href: '/left-right-audio-test' },
    ],
  },
  '/left-right-audio-test': {
    slug: '/left-right-audio-test',
    tool: 'speaker',
    title: 'Left Right Audio Test — Instant Channel Isolation Check | DevicePulse',
    description:
      'Quickly test Left and Right headphone or speaker channels online with a single click and diagnose swapped or missing channels.',
    h1: 'Left / Right Audio Channel Test',
    subtitle:
      'One-click pan-isolated chimes (-1.0 Left / +1.0 Right) to verify ear orientation and cable wiring.',
    guideHeading: 'Fixing One-Sided or Reversed Stereo Audio',
    guideParagraphs: [
      'Competitive gaming footsteps and stereo music mixes depend on accurate Left/Right imaging. Click Test Left, Test Right, or Auto L → R above, then click what you heard to get an instant plain-English diagnosis.',
    ],
    faqs: [
      {
        question: 'Can Mono Audio in Windows or Mac break the Left/Right test?',
        answer:
          'Yes! If OS Accessibility "Mono Audio" is enabled, both Left and Right signals mix together and play equally in both ears. Turning Mono Audio off restores true stereo.',
      },
    ],
    relatedLinks: [
      { label: 'Full Speaker Test', href: '/speaker-test' },
      { label: 'Stereo Sound Check', href: '/stereo-sound-check' },
    ],
  },
  '/controller-test': {
    slug: '/controller-test',
    tool: 'controller',
    title: 'Controller Test Online — Gamepad Tester, Stick Drift & Polling Rate | DevicePulse',
    description:
      'Test Xbox, PS5 DualSense, PS4, and Switch controllers online. Measure stick drift percentage, recommended in-game deadzone, polling rate (Hz), buttons, and rumble.',
    h1: 'Gamepad & Stick Drift Diagnostic',
    subtitle:
      'Live Xbox, DualSense & Switch SVG visualizer, 3-second stick drift calculator, polling rate (Hz), and rumble test.',
    guideHeading: 'Measuring Analog Stick Drift and Polling Rate in Your Browser',
    guideParagraphs: [
      'Even subtle potentiometer wear causes your character or camera to creep slowly in FPS and racing games. DevicePulse tracks resting X/Y axis magnitude against a standard 0.08 (8%) deadzone threshold and tells you the exact in-game deadzone needed—or when it’s time for a Hall Effect controller.',
      'Move either thumbstick in smooth circles to measure your real hardware polling rate in Hertz (Hz) and input lag in milliseconds.',
    ],
    faqs: [
      {
        question: 'What percentage of stick drift requires hardware repair or replacement?',
        answer:
          'Resting offsets under 8% are usually absorbed by default game deadzones. Between 8% and 15%, raising your in-game deadzone works temporarily, while drift above 15% typically indicates worn potentiometers that benefit from repair or a Hall Effect upgrade.',
      },
      {
        question: 'Why isn’t my controller showing up immediately?',
        answer:
          'For privacy, browsers hide connected gamepads until you press any button or move a thumbstick while the page is focused.',
      },
      {
        question: 'What is a good controller polling rate?',
        answer:
          '125Hz (8ms) to 250Hz (4ms) is standard for Xbox and DualSense controllers; 500Hz–1000Hz wired controllers offer ultra-low competitive input latency.',
      },
    ],
    relatedLinks: [
      { label: 'PS5 Controller Drift Test', href: '/ps5-controller-drift-test' },
      { label: 'Xbox Controller Drift Test', href: '/xbox-controller-drift-test' },
      { label: 'Speaker Test', href: '/speaker-test' },
    ],
  },
  '/ps5-controller-drift-test': {
    slug: '/ps5-controller-drift-test',
    tool: 'controller',
    title: 'PS5 DualSense Controller Drift Test Online | DevicePulse',
    description:
      'Check your PS5 DualSense or PS4 DualShock controller for analog stick drift, trigger wear, button response, and polling rate online.',
    h1: 'PS5 DualSense Stick Drift & Button Test',
    subtitle:
      'Plug in via USB-C or pair over Bluetooth, press X, and run the 3-second resting drift test.',
    guideHeading: 'Diagnosing DualSense Stick Drift on PC & Mac',
    guideParagraphs: [
      'Connect your DualSense controller via USB-C for the cleanest polling rate measurement (typically 250Hz+ wired). Release both thumbsticks and click "Run 3s Resting Drift Test" to calculate exact off-center drift percentage.',
    ],
    faqs: [
      {
        question: 'Does DualSense vibration work in the browser test?',
        answer:
          'Yes, in Chromium browsers (Chrome, Edge, Brave) over USB or supported wireless drivers when the Gamepad Vibration Actuator API is exposed.',
      },
    ],
    relatedLinks: [
      { label: 'Full Controller Test', href: '/controller-test' },
      { label: 'Xbox Controller Drift Test', href: '/xbox-controller-drift-test' },
    ],
  },
  '/xbox-controller-drift-test': {
    slug: '/xbox-controller-drift-test',
    tool: 'controller',
    title: 'Xbox Controller Drift Test & Polling Rate Checker | DevicePulse',
    description:
      'Test your Xbox Series X|S, Xbox One, or Elite controller for stick drift, LB/RB bumper double-clicks, LT/RT triggers, and polling rate.',
    h1: 'Xbox Controller Stick Drift & Trigger Test',
    subtitle:
      'Inspect analog trigger travel (0–100%), thumbstick deadzone percentage, and dual-rumble motors.',
    guideHeading: 'Checking Xbox Thumbsticks, Bumpers, and Triggers',
    guideParagraphs: [
      'Xbox controllers use XInput over USB, Xbox Wireless Adapter, or Bluetooth. Watch the LT/RT trigger meters at the top of the SVG visualizer to confirm smooth 0% to 100% travel and run the 3-second resting drift check with your thumbs off the sticks.',
    ],
    faqs: [
      {
        question: 'Why does my Xbox controller poll slower over Bluetooth than USB?',
        answer:
          'Bluetooth Low Energy introduces variable packet intervals (~80–125Hz), whereas wired USB-C maintains consistent low-jitter polling.',
      },
    ],
    relatedLinks: [
      { label: 'Full Controller Test', href: '/controller-test' },
      { label: 'PS5 Controller Drift Test', href: '/ps5-controller-drift-test' },
    ],
  },
};

