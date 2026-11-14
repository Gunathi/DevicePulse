import { useCallback, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Gamepad2,
  Headphones,
  Mic,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import {
  type DiagnosticToolType,
  type VerdictStatus,
} from '@devicepulse/diagnostic-core';
import { PlatformProvider } from '../context/PlatformContext';
import { AdSlot } from './AdSlot';
import { GamepadDiagnostic } from './GamepadDiagnostic';
import { MicDiagnostic } from './MicDiagnostic';
import { SpeakerDiagnostic } from './SpeakerDiagnostic';
import { WebcamDiagnostic } from './WebcamDiagnostic';

export interface DiagnosticSuiteProps {
  initialTool?: DiagnosticToolType;
  autoStart?: boolean;
  isExtension?: boolean;
  compact?: boolean;
  showToolTabs?: boolean;
  /** On SEO landing pages, clicking another tool tab navigates to that dedicated URL */
  toolLinks?: Partial<Record<DiagnosticToolType, string>>;
}

const TOOL_TABS: Array<{
  id: DiagnosticToolType;
  label: string;
  shortLabel: string;
  icon: typeof Camera;
}> = [
  { id: 'webcam', label: 'Webcam Test', shortLabel: 'Webcam', icon: Camera },
  { id: 'mic', label: 'Microphone Test', shortLabel: 'Mic', icon: Mic },
  { id: 'speaker', label: 'Speaker Test', shortLabel: 'Speakers', icon: Headphones },
  { id: 'controller', label: 'Controller Test', shortLabel: 'Gamepad', icon: Gamepad2 },
];

export function DiagnosticSuite({
  initialTool = 'webcam',
  autoStart = false,
  isExtension = false,
  compact = false,
  showToolTabs = true,
  toolLinks,
}: DiagnosticSuiteProps) {
  const [activeTool, setActiveTool] = useState<DiagnosticToolType>(initialTool);
  const [statuses, setStatuses] = useState<Record<DiagnosticToolType, VerdictStatus>>({
    webcam: 'info',
    mic: 'info',
    speaker: 'info',
    controller: 'info',
  });
  const [readinessOpen, setReadinessOpen] = useState(false);

  const handleStatusUpdate = useCallback(
    (tool: DiagnosticToolType) => (_code: string, status: VerdictStatus) => {
      setStatuses((prev) => (prev[tool] === status ? prev : { ...prev, [tool]: status }));
    },
    []
  );

  const callReadyPassed =
    statuses.webcam === 'pass' && statuses.mic === 'pass' && statuses.speaker === 'pass';

  return (
    <PlatformProvider isExtension={isExtension} onNavigateTool={setActiveTool}>
      <div className="space-y-4">
        {/* Top Tool Selector Bar + Call Readiness CTA */}
        {showToolTabs && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-2">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Hardware Diagnostic Tools">
              {TOOL_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTool === tab.id;
                const status = statuses[tab.id];
                const href = toolLinks?.[tab.id];

                const badgeDot =
                  status === 'pass'
                    ? 'bg-emerald-400'
                    : status === 'warn'
                    ? 'bg-amber-400'
                    : status === 'fail'
                    ? 'bg-rose-400'
                    : 'bg-zinc-600';

                if (href && !isActive) {
                  return (
                    <a
                      key={tab.id}
                      href={href}
                      className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
                    >
                      <Icon className="h-4 w-4 text-zinc-400" />
                      <span>{compact ? tab.shortLabel : tab.label}</span>
                      <span className={`h-1.5 w-1.5 rounded-full ${badgeDot}`} />
                    </a>
                  );
                }

                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTool(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/15'
                        : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? 'text-zinc-950' : 'text-zinc-400'}`} />
                    <span>{compact ? tab.shortLabel : tab.label}</span>
                    {!isActive && <span className={`h-1.5 w-1.5 rounded-full ${badgeDot}`} />}
                  </button>
                );
              })}
            </div>

            {!compact && (
              <button
                type="button"
                onClick={() => setReadinessOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Pre-Call Readiness Check</span>
              </button>
            )}
          </div>
        )}

        {/* Call Readiness Summary Strip */}
        {readinessOpen && (
          <div className="rounded-2xl border border-emerald-500/30 bg-zinc-900/95 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>30-Second Call Readiness Checklist (Zoom / Meet / Teams)</span>
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  Verify all three meeting essentials in order so you never join a call muted, dark, or on the wrong headset.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close checklist"
                onClick={() => setReadinessOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(['webcam', 'mic', 'speaker'] as DiagnosticToolType[]).map((t, idx) => {
                const st = statuses[t];
                const label =
                  t === 'webcam' ? '1. Camera & Light' : t === 'mic' ? '2. Mic Gain' : '3. Speakers';
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setActiveTool(t)}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left transition cursor-pointer ${
                      activeTool === t
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : 'border-zinc-800 bg-zinc-950/70 hover:border-zinc-700'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-zinc-200">{label}</div>
                      <div className="text-[11px] text-zinc-400">
                        {st === 'pass'
                          ? 'Passed'
                          : st === 'warn'
                          ? 'Warning flagged'
                          : st === 'fail'
                          ? 'Needs attention'
                          : `Step ${idx + 1} pending`}
                      </div>
                    </div>
                    <Play className="h-3.5 w-3.5 text-emerald-400" />
                  </button>
                );
              })}
            </div>

            {callReadyPassed && (
              <div className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-200">
                All meeting checks passed — your camera, mic, and audio output are ready for your call.
              </div>
            )}
          </div>
        )}

        {/* Active Diagnostic Module */}
        {activeTool === 'webcam' && (
          <WebcamDiagnostic
            autoStart={autoStart}
            compact={compact}
            onVerdictChange={handleStatusUpdate('webcam')}
          />
        )}
        {activeTool === 'mic' && (
          <MicDiagnostic
            autoStart={autoStart}
            compact={compact}
            onVerdictChange={handleStatusUpdate('mic')}
          />
        )}
        {activeTool === 'speaker' && (
          <SpeakerDiagnostic
            compact={compact}
            onVerdictChange={handleStatusUpdate('speaker')}
          />
        )}
        {activeTool === 'controller' && (
          <GamepadDiagnostic
            compact={compact}
            onVerdictChange={handleStatusUpdate('controller')}
          />
        )}

        {/* Below-the-fold Web Leaderboard Ad (hidden in extension) */}
        {!compact && (
          <div className="pt-2">
            <AdSlot format="728x90" slotLabel="Leaderboard Ad" />
          </div>
        )}
      </div>
    </PlatformProvider>
  );
}

