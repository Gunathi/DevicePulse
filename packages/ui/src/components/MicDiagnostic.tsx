import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Play, RefreshCw, Square } from 'lucide-react';
import {
  EXTENSION_PERMISSION_REDIRECT,
  MicEngine,
  type MicTelemetrySnapshot,
} from '@devicepulse/diagnostic-core';
import { AdSlot } from './AdSlot';
import { MetricTile } from './MetricTile';
import { PrivacyBadge } from './PrivacyBadge';
import { VerdictBanner } from './VerdictBanner';

export interface MicDiagnosticProps {
  autoStart?: boolean;
  compact?: boolean;
  onVerdictChange?: (code: string, status: 'pass' | 'warn' | 'fail' | 'info') => void;
}

export function MicDiagnostic({
  autoStart = false,
  compact = false,
  onVerdictChange,
}: MicDiagnosticProps) {
  const engine = useMemo(() => new MicEngine(), []);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [snapshot, setSnapshot] = useState<MicTelemetrySnapshot>({
    timestamp: Date.now(),
    status: 'idle',
    deviceId: '',
    label: '',
    sampleRate: 48000,
    dbRMS: -96,
    peakDb: -96,
    speechPeakDb: -96,
    noiseFloorDb: -96,
    peakSample: 0,
    isClipping: false,
    clippingEvents: 0,
    hasDetectedSpeech: false,
    availableDevices: [],
  });
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [isRecordingLoopback, setIsRecordingLoopback] = useState(false);
  const [loopbackUrl, setLoopbackUrl] = useState<string | null>(null);
  const [permissionRedirected, setPermissionRedirected] = useState(false);

  useEffect(() => {
    void engine.initialize();
    const unsub = engine.subscribe((next) => setSnapshot(next));

    // High-frequency visualizer callback directly draws to Canvas without React state churn
    const unsubVis = engine.subscribeVisualizer((timeData, freqData) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      // Subtle background grid
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(63, 63, 70, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      // Frequency bars along bottom
      const barCount = 48;
      const barWidth = width / barCount;
      const step = Math.floor(freqData.length / barCount);
      for (let i = 0; i < barCount; i++) {
        const mag = freqData[i * step] / 255;
        const barH = mag * (height * 0.42);
        ctx.fillStyle = mag > 0.85 ? 'rgba(245, 158, 11, 0.35)' : 'rgba(16, 185, 129, 0.22)';
        ctx.fillRect(i * barWidth + 1, height - barH, barWidth - 2, barH);
      }

      // Live Waveform line
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#10B981';
      ctx.beginPath();
      const sliceWidth = width / timeData.length;
      let x = 0;
      for (let i = 0; i < timeData.length; i += 4) {
        const y = (timeData[i] * 0.85 + 1) * (height / 2);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth * 4;
      }
      ctx.stroke();
    });

    return () => {
      unsub();
      unsubVis();
      engine.stopStream();
    };
  }, [engine]);

  const verdict = useMemo(() => engine.getVerdict(snapshot), [engine, snapshot]);

  useEffect(() => {
    onVerdictChange?.(verdict.code, verdict.status);
  }, [onVerdictChange, verdict.code, verdict.status]);

  const handleStart = async (deviceId?: string) => {
    setPermissionRedirected(false);
    setLoopbackUrl(null);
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

  const handleRecordLoopback = async () => {
    setIsRecordingLoopback(true);
    setLoopbackUrl(null);
    const url = await engine.startLoopbackRecording(5000);
    setIsRecordingLoopback(false);
    if (url) setLoopbackUrl(url);
  };

  const isRunning = snapshot.status === 'active';
  // Map -72..0 dBFS to 0..100%
  const levelPct = isRunning
    ? Math.max(0, Math.min(100, ((snapshot.dbRMS + 72) / 72) * 100))
    : 0;

  return (
    <div className="space-y-4">
      <VerdictBanner verdict={verdict} compact={compact} />

      {permissionRedirected && (
        <div className="rounded-xl border border-sky-500/30 bg-sky-950/40 p-3 text-xs text-sky-200">
          Extension popups close when Chrome shows microphone permission prompts. A full tab has opened for permission setup.
        </div>
      )}

      <div className={`grid gap-4 ${compact ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
        <div className={`space-y-3 ${compact ? '' : 'lg:col-span-8'}`}>
          {/* Live Waveform & Spectrum Canvas */}
          <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
            <canvas
              ref={canvasRef}
              width={720}
              height={compact ? 170 : 260}
              className="block w-full"
            />

            {!isRunning && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/85 p-5 text-center backdrop-blur-[2px]">
                <div className="mb-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-3">
                  <Mic className="h-6 w-6 text-emerald-400" />
                </div>
                <h3 className="text-base font-semibold text-zinc-100">
                  Microphone Gain, Clipping &amp; Playback Test
                </h3>
                <p className="mt-1 max-w-md text-xs text-zinc-400">
                  Measures dBFS loudness, detects audio clipping, flags wrong default headsets, and records a 5-second local loopback.
                </p>
                <button
                  type="button"
                  onClick={() => void handleStart()}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 cursor-pointer"
                >
                  <Mic className="h-4 w-4" />
                  <span>
                    {snapshot.status === 'error' ? 'Retry Mic Check' : 'Start Mic Check'}
                  </span>
                </button>
                <div className="mt-3">
                  <PrivacyBadge compact />
                </div>
              </div>
            )}

            {isRunning && (
              <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-lg border border-zinc-700/70 bg-zinc-950/80 px-2.5 py-1 text-[11px] font-mono text-zinc-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>
                  {snapshot.dbRMS > -90 ? `${snapshot.dbRMS} dBFS` : 'Silent'} ·{' '}
                  {(snapshot.sampleRate / 1000).toFixed(1)} kHz
                </span>
              </div>
            )}
          </div>

          {/* Real-time dBFS Level Meter Bar */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-300">Input Volume Meter</span>
              <span className="font-mono text-zinc-400">
                {isRunning ? `${snapshot.dbRMS} dBFS` : 'Idle'}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-950">
              <div
                className={`h-full transition-all duration-100 ${
                  snapshot.isClipping
                    ? 'bg-rose-500'
                    : levelPct > 45
                    ? 'bg-emerald-500'
                    : 'bg-amber-400'
                }`}
                style={{ width: `${levelPct}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between font-mono text-[10px] text-zinc-500">
              <span>-72 dB (Silent)</span>
              <span>-38 dB (Too Quiet)</span>
              <span>-18 dB (Ideal)</span>
              <span>0 dB (Clip)</span>
            </div>
          </div>

          {/* Controls + 5s Loopback Recorder */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {!isRunning ? (
                <button
                  type="button"
                  onClick={() => void handleStart()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 cursor-pointer"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Start Mic</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => engine.stopStream()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                >
                  <MicOff className="h-3.5 w-3.5" />
                  <span>Stop Mic</span>
                </button>
              )}

              <button
                type="button"
                disabled={!isRunning || isRecordingLoopback}
                onClick={() => void handleRecordLoopback()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                {isRecordingLoopback ? (
                  <>
                    <Square className="h-3.5 w-3.5 text-rose-400 animate-pulse" />
                    <span>Recording 5s...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-emerald-400" />
                    <span>5s Playback Check</span>
                  </>
                )}
              </button>
            </div>

            {snapshot.availableDevices.length > 0 && (
              <div className="flex items-center gap-2">
                <select
                  aria-label="Select Microphone"
                  value={selectedDeviceId || snapshot.deviceId}
                  onChange={(e) => {
                    setSelectedDeviceId(e.target.value);
                    if (isRunning) void handleStart(e.target.value);
                  }}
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
                  title="Refresh microphones"
                  onClick={() => void engine.initialize()}
                  className="rounded-lg border border-zinc-700 bg-zinc-800/80 p-1.5 text-zinc-300 hover:text-white cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {loopbackUrl && (
            <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-emerald-200">
                <span className="font-semibold">5-second loopback ready:</span> Hear how you sound on Zoom/Teams (stored in RAM only, deleted on close).
              </div>
              <audio src={loopbackUrl} controls className="h-8 max-w-xs" />
            </div>
          )}
        </div>

        {/* Telemetry Sidebar */}
        <div className={`space-y-3 ${compact ? '' : 'lg:col-span-4'}`}>
          <div className="grid grid-cols-2 gap-2.5">
            <MetricTile
              label="Speech Peak"
              value={snapshot.hasDetectedSpeech ? `${snapshot.speechPeakDb} dB` : '—'}
              subtext="Target: -24 to -10 dBFS"
              status={
                !snapshot.hasDetectedSpeech
                  ? 'neutral'
                  : snapshot.speechPeakDb < -30
                  ? 'warn'
                  : 'ok'
              }
            />
            <MetricTile
              label="Noise Floor"
              value={isRunning ? `${snapshot.noiseFloorDb} dB` : '—'}
              subtext="Ambient baseline"
              status={
                !isRunning
                  ? 'neutral'
                  : snapshot.noiseFloorDb > -42
                  ? 'warn'
                  : 'ok'
              }
            />
            <MetricTile
              label="Clipping Events"
              value={isRunning ? `${snapshot.clippingEvents}` : '—'}
              subtext="0 dBFS peaks"
              status={snapshot.clippingEvents >= 3 ? 'fail' : isRunning ? 'ok' : 'neutral'}
            />
            <MetricTile
              label="Sample Rate"
              value={isRunning ? `${(snapshot.sampleRate / 1000).toFixed(1)} kHz` : '—'}
              subtext={snapshot.label || 'Web Audio API'}
            />
          </div>

          {!compact && <AdSlot format="300x250" slotLabel="Sidebar Ad" />}
        </div>
      </div>
    </div>
  );
}

