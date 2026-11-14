import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AudioLines,
  Check,
  Headphones,
  Square,
  Volume2,
} from 'lucide-react';
import {
  SpeakerEngine,
  type SpeakerTelemetrySnapshot,
  type SpeakerUserReport,
} from '@devicepulse/diagnostic-core';
import { AdSlot } from './AdSlot';
import { MetricTile } from './MetricTile';
import { PrivacyBadge } from './PrivacyBadge';
import { VerdictBanner } from './VerdictBanner';

export interface SpeakerDiagnosticProps {
  compact?: boolean;
  onVerdictChange?: (code: string, status: 'pass' | 'warn' | 'fail' | 'info') => void;
}

const REPORT_OPTIONS: Array<{
  id: SpeakerUserReport;
  label: string;
  tone: string;
}> = [
  {
    id: 'ok',
    label: 'Both Sides Clear',
    tone: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25',
  },
  {
    id: 'one_side',
    label: 'I Only Hear One Side',
    tone: 'border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25',
  },
  {
    id: 'swapped',
    label: 'Left & Right Are Swapped',
    tone: 'border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25',
  },
  {
    id: 'distorted',
    label: 'Distorted / Rattling',
    tone: 'border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25',
  },
];

export function SpeakerDiagnostic({
  compact = false,
  onVerdictChange,
}: SpeakerDiagnosticProps) {
  const engine = useMemo(() => new SpeakerEngine(), []);
  const [snapshot, setSnapshot] = useState<SpeakerTelemetrySnapshot>({
    timestamp: Date.now(),
    status: 'idle',
    activeMode: 'idle',
    sampleRate: 48000,
    sweepFrequencyHz: 20,
    sweepProgress: 0,
    syncPulseActive: false,
    syncBeatCount: 0,
    leftTested: false,
    rightTested: false,
    userReport: 'untested',
  });

  useEffect(() => {
    const unsub = engine.subscribe(setSnapshot);
    return () => {
      unsub();
      engine.stopStream();
    };
  }, [engine]);

  const verdict = useMemo(() => engine.getVerdict(snapshot), [engine, snapshot]);

  useEffect(() => {
    onVerdictChange?.(verdict.code, verdict.status);
  }, [onVerdictChange, verdict.code, verdict.status]);

  return (
    <div className="space-y-4">
      <VerdictBanner verdict={verdict} compact={compact} />

      <div className={`grid gap-4 ${compact ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
        <div className={`space-y-4 ${compact ? '' : 'lg:col-span-8'}`}>
          {/* Stereo Isolation Stage */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Headphones className="h-5 w-5 text-emerald-400" />
                <h3 className="text-sm font-semibold text-zinc-100">
                  Stereo Channel Isolation &amp; Frequency Check
                </h3>
              </div>
              {snapshot.activeMode !== 'idle' && (
                <button
                  type="button"
                  onClick={() => engine.stopActiveAudio()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                >
                  <Square className="h-3 w-3" />
                  <span>Stop Audio</span>
                </button>
              )}
            </div>

            {/* L / Stereo / R Action Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => void engine.testChannel('left')}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border p-4 transition cursor-pointer ${
                  snapshot.activeMode === 'left'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100 shadow-lg shadow-emerald-500/10'
                    : 'border-zinc-800 bg-zinc-900/90 text-zinc-200 hover:border-zinc-700 hover:bg-zinc-900'
                }`}
              >
                <Volume2 className="h-6 w-6 text-emerald-400" />
                <span className="text-sm font-semibold">Test Left</span>
                <span className="font-mono text-[11px] text-zinc-400">
                  Pan -1.0 · 440 Hz {snapshot.leftTested ? '✓' : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void engine.testStereoAlternating()}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border p-4 transition cursor-pointer ${
                  snapshot.activeMode === 'stereo'
                    ? 'border-sky-400 bg-sky-500/20 text-sky-100 shadow-lg shadow-sky-500/10'
                    : 'border-zinc-800 bg-zinc-900/90 text-zinc-200 hover:border-zinc-700 hover:bg-zinc-900'
                }`}
              >
                <AudioLines className="h-6 w-6 text-sky-400" />
                <span className="text-sm font-semibold">Auto L → R</span>
                <span className="font-mono text-[11px] text-zinc-400">
                  Alternating chime
                </span>
              </button>

              <button
                type="button"
                onClick={() => void engine.testChannel('right')}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border p-4 transition cursor-pointer ${
                  snapshot.activeMode === 'right'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100 shadow-lg shadow-emerald-500/10'
                    : 'border-zinc-800 bg-zinc-900/90 text-zinc-200 hover:border-zinc-700 hover:bg-zinc-900'
                }`}
              >
                <Volume2 className="h-6 w-6 text-emerald-400" />
                <span className="text-sm font-semibold">Test Right</span>
                <span className="font-mono text-[11px] text-zinc-400">
                  Pan +1.0 · 523 Hz {snapshot.rightTested ? '✓' : ''}
                </span>
              </button>
            </div>

            {/* 20Hz-20kHz Sweep & Lip-Sync Latency */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-200">
                    20Hz–20kHz Frequency Sweep
                  </span>
                  <span className="font-mono text-xs text-emerald-400">
                    {snapshot.activeMode === 'sweep'
                      ? `${snapshot.sweepFrequencyHz} Hz`
                      : '20 Hz – 20 kHz'}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-950">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-75"
                    style={{ width: `${snapshot.sweepProgress}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    snapshot.activeMode === 'sweep'
                      ? engine.stopActiveAudio()
                      : void engine.startFrequencySweep(8000)
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-800 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-700 cursor-pointer"
                >
                  {snapshot.activeMode === 'sweep' ? 'Stop Sweep' : 'Run 8s Bass-to-Treble Sweep'}
                </button>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-200">
                    Audio / Lip-Sync Pulse
                  </span>
                  <span
                    className={`h-3 w-3 rounded-full transition-transform ${
                      snapshot.syncPulseActive
                        ? 'scale-125 bg-emerald-400 shadow-md shadow-emerald-400/60'
                        : 'bg-zinc-700'
                    }`}
                  />
                </div>
                <p className="text-[11px] text-zinc-400">
                  Flash &amp; 1kHz tick sync every 1s to reveal Bluetooth wireless audio lag.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    snapshot.activeMode === 'sync'
                      ? engine.stopActiveAudio()
                      : void engine.startLipSyncTest()
                  }
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-700 cursor-pointer"
                >
                  <Activity className="h-3.5 w-3.5 text-sky-400" />
                  <span>
                    {snapshot.activeMode === 'sync' ? 'Stop Lip-Sync Pulse' : 'Start Lip-Sync Test'}
                  </span>
                </button>
              </div>
            </div>

            {/* Interactive Verdict Confirmation */}
            <div className="border-t border-zinc-800 pt-4">
              <div className="mb-2 text-xs font-semibold text-zinc-300">
                What did you hear? (Confirm to generate verdict)
              </div>
              <div className="flex flex-wrap gap-2">
                {REPORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => engine.setUserReport(opt.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      opt.tone
                    } ${snapshot.userReport === opt.id ? 'ring-2 ring-white/40' : ''}`}
                  >
                    {snapshot.userReport === opt.id && <Check className="h-3.5 w-3.5" />}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-1">
              <PrivacyBadge compact />
            </div>
          </div>
        </div>

        {/* Telemetry Sidebar */}
        <div className={`space-y-3 ${compact ? '' : 'lg:col-span-4'}`}>
          <div className="grid grid-cols-2 gap-2.5">
            <MetricTile
              label="Left Channel"
              value={snapshot.leftTested ? 'Tested' : 'Pending'}
              status={
                snapshot.userReport === 'one_side'
                  ? 'fail'
                  : snapshot.leftTested
                  ? 'ok'
                  : 'neutral'
              }
            />
            <MetricTile
              label="Right Channel"
              value={snapshot.rightTested ? 'Tested' : 'Pending'}
              status={
                snapshot.userReport === 'one_side'
                  ? 'fail'
                  : snapshot.rightTested
                  ? 'ok'
                  : 'neutral'
              }
            />
            <MetricTile
              label="Sample Rate"
              value={`${(snapshot.sampleRate / 1000).toFixed(1)} kHz`}
              subtext="Web AudioContext"
            />
            <MetricTile
              label="Sweep Freq"
              value={`${snapshot.sweepFrequencyHz} Hz`}
              subtext="20Hz – 20kHz"
            />
          </div>

          {!compact && <AdSlot format="300x250" slotLabel="Sidebar Ad" />}
        </div>
      </div>
    </div>
  );
}

