import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Download,
  FlipHorizontal2,
  Grid3x3,
  RefreshCw,
} from 'lucide-react';
import {
  EXTENSION_PERMISSION_REDIRECT,
  WebcamEngine,
  type WebcamTelemetrySnapshot,
} from '@devicepulse/diagnostic-core';
import { AdSlot } from './AdSlot';
import { MetricTile } from './MetricTile';
import { PrivacyBadge } from './PrivacyBadge';
import { VerdictBanner } from './VerdictBanner';

export interface WebcamDiagnosticProps {
  autoStart?: boolean;
  compact?: boolean;
  onVerdictChange?: (code: string, status: 'pass' | 'warn' | 'fail' | 'info') => void;
}

export function WebcamDiagnostic({
  autoStart = false,
  compact = false,
  onVerdictChange,
}: WebcamDiagnosticProps) {
  const engine = useMemo(() => new WebcamEngine(), []);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [snapshot, setSnapshot] = useState<WebcamTelemetrySnapshot>(() => engine.getSnapshot());
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [mirrored, setMirrored] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [permissionRedirected, setPermissionRedirected] = useState(false);

  useEffect(() => {
    void engine.initialize();
    const unsubscribe = engine.subscribe((next) => {
      setSnapshot(next);
    });
    return () => {
      unsubscribe();
      engine.stopStream();
    };
  }, [engine]);

  useEffect(() => {
    engine.attachVideoElement(videoRef.current);
  }, [engine, snapshot.status]);

  const verdict = useMemo(() => engine.getVerdict(snapshot), [engine, snapshot]);

  useEffect(() => {
    onVerdictChange?.(verdict.code, verdict.status);
  }, [onVerdictChange, verdict.code, verdict.status]);

  useEffect(() => {
    return () => {
      if (snapshotUrl) URL.revokeObjectURL(snapshotUrl);
    };
  }, [snapshotUrl]);

  const handleStart = async (deviceId?: string) => {
    setPermissionRedirected(false);
    try {
      await engine.startStream(deviceId || selectedDeviceId || undefined);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === EXTENSION_PERMISSION_REDIRECT) {
        setPermissionRedirected(true);
      }
    }
  };

  useEffect(() => {
    if (autoStart) {
      void handleStart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  const handleDeviceChange = (deviceId: string) => {
    setSelectedDeviceId(deviceId);
    if (snapshot.status === 'active' || snapshot.status === 'degraded') {
      void handleStart(deviceId);
    }
  };

  const handleTakeSnapshot = async () => {
    const blob = await engine.captureSnapshotBlob(mirrored);
    if (!blob) return;
    if (snapshotUrl) URL.revokeObjectURL(snapshotUrl);
    const url = URL.createObjectURL(blob);
    setSnapshotUrl(url);

    const link = document.createElement('a');
    link.href = url;
    link.download = `devicepulse-webcam-${Date.now()}.png`;
    link.click();
  };

  const isRunning = snapshot.status === 'active' || snapshot.status === 'degraded';
  const brightnessPct = Math.min(100, Math.round((snapshot.averageLuminance / 255) * 100));

  return (
    <div className="space-y-4">
      <VerdictBanner verdict={verdict} compact={compact} />

      {permissionRedirected && (
        <div className="rounded-xl border border-sky-500/30 bg-sky-950/40 p-3 text-xs text-sky-200">
          Extension popups close when Chrome shows permission prompts. A dedicated DevicePulse tab has opened so you can grant camera access cleanly.
        </div>
      )}

      <div className={`grid gap-4 ${compact ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
        {/* Primary Camera Stage */}
        <div className={`space-y-3 ${compact ? '' : 'lg:col-span-8'}`}>
          <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 aspect-video">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover transition-transform ${
                mirrored ? '-scale-x-100' : ''
              } ${isRunning ? 'opacity-100' : 'opacity-20'}`}
            />

            {/* Rule-of-Thirds Framing Grid Overlay */}
            {showGrid && isRunning && (
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-emerald-400/25" />
                ))}
              </div>
            )}

            {/* Idle / Error Overlay */}
            {!isRunning && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                <div className="mb-3 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3.5 text-zinc-300">
                  <Camera className="h-7 w-7 text-emerald-400" />
                </div>
                <h3 className="text-base font-semibold text-zinc-100">
                  Instant Webcam &amp; FPS Diagnostic
                </h3>
                <p className="mt-1 max-w-md text-xs text-zinc-400">
                  Checks native resolution, real-time frame rate, low-light exposure, and USB 2.0 bandwidth limits.
                </p>
                <button
                  type="button"
                  onClick={() => void handleStart()}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  <span>
                    {snapshot.status === 'error' ? 'Retry Camera Check' : 'Start Camera Check'}
                  </span>
                </button>
                <div className="mt-4">
                  <PrivacyBadge compact />
                </div>
              </div>
            )}

            {/* Live corner HUD */}
            {isRunning && (
              <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-lg border border-zinc-700/70 bg-zinc-950/75 px-2.5 py-1 text-[11px] font-mono text-zinc-200 backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>
                  {snapshot.width}x{snapshot.height} @ {Math.round(snapshot.actualFps)} FPS
                </span>
              </div>
            )}
          </div>

          {/* Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {!isRunning ? (
                <button
                  type="button"
                  onClick={() => void handleStart()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Start Test</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => engine.stopStream()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 cursor-pointer"
                >
                  <CameraOff className="h-3.5 w-3.5" />
                  <span>Stop Camera</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMirrored((m) => !m)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                  mirrored
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-zinc-700 bg-zinc-800/80 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" />
                <span>Mirror</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                  showGrid
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-zinc-700 bg-zinc-800/80 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                <Grid3x3 className="h-3.5 w-3.5" />
                <span>Framing Grid</span>
              </button>

              <button
                type="button"
                disabled={!isRunning}
                onClick={() => void handleTakeSnapshot()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Snapshot</span>
              </button>
            </div>

            {snapshot.availableDevices.length > 0 && (
              <div className="flex items-center gap-2">
                <select
                  aria-label="Select Webcam"
                  value={selectedDeviceId || snapshot.deviceId}
                  onChange={(e) => handleDeviceChange(e.target.value)}
                  className="max-w-[220px] rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                >
                  {snapshot.availableDevices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  title="Refresh devices"
                  onClick={() => void engine.initialize()}
                  className="rounded-lg border border-zinc-700 bg-zinc-800/80 p-1.5 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Live Telemetry Sidebar */}
        <div className={`space-y-3 ${compact ? '' : 'lg:col-span-4'}`}>
          <div className="grid grid-cols-2 gap-2.5">
            <MetricTile
              label="Resolution"
              value={snapshot.width ? `${snapshot.width}×${snapshot.height}` : '—'}
              subtext={snapshot.height >= 1080 ? 'Full HD+' : snapshot.height >= 720 ? 'HD 720p' : 'Standard'}
              status={
                !snapshot.height
                  ? 'neutral'
                  : snapshot.height >= 720
                  ? 'ok'
                  : 'warn'
              }
            />
            <MetricTile
              label="Frame Rate"
              value={isRunning ? `${Math.round(snapshot.actualFps)} FPS` : '—'}
              subtext={`Target: ${Math.round(snapshot.targetedFps)} FPS`}
              status={
                !isRunning
                  ? 'neutral'
                  : snapshot.actualFps <= 15
                  ? 'warn'
                  : 'ok'
              }
            />
            <MetricTile
              label="Brightness"
              value={isRunning ? `${brightnessPct}%` : '—'}
              subtext={
                !isRunning
                  ? '64×64 Luma grid'
                  : snapshot.averageLuminance < 45
                  ? 'Low light warning'
                  : 'Well exposed'
              }
              status={
                !isRunning
                  ? 'neutral'
                  : snapshot.averageLuminance < 45
                  ? 'warn'
                  : 'ok'
              }
            />
            <MetricTile
              label="Aspect Ratio"
              value={snapshot.aspectRatio}
              subtext={snapshot.facingMode || 'user'}
            />
          </div>

          {!compact && <AdSlot format="300x250" slotLabel="Sidebar Ad" />}
        </div>
      </div>
    </div>
  );
}

