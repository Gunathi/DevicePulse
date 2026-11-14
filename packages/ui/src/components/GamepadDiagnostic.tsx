import { useEffect, useMemo, useState } from 'react';
import { Crosshair, Gamepad2, Vibrate } from 'lucide-react';
import {
  GamepadEngine,
  type GamepadTelemetrySnapshot,
  type StickDriftAnalysis,
} from '@devicepulse/diagnostic-core';
import { AdSlot } from './AdSlot';
import { ControllerSvg } from './ControllerSvg';
import { MetricTile } from './MetricTile';
import { PrivacyBadge } from './PrivacyBadge';
import { VerdictBanner } from './VerdictBanner';

export interface GamepadDiagnosticProps {
  compact?: boolean;
  onVerdictChange?: (code: string, status: 'pass' | 'warn' | 'fail' | 'info') => void;
}

function StickTargetPlot({ label, stick }: { label: string; stick: StickDriftAnalysis }) {
  const cx = 50 + stick.rawX * 42;
  const cy = 50 + stick.rawY * 42;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3">
      <svg viewBox="0 0 100 100" className="h-20 w-20 shrink-0 rounded-full bg-zinc-950">
        <circle cx="50" cy="50" r="44" fill="none" stroke="#27272A" strokeWidth="1.5" />
        {/* 8% deadzone boundary */}
        <circle
          cx="50"
          cy="50"
          r="5"
          fill="rgba(16, 185, 129, 0.12)"
          stroke="#10B981"
          strokeDasharray="2 2"
          strokeWidth="1"
        />
        <line x1="50" y1="6" x2="50" y2="94" stroke="#27272A" strokeWidth="1" />
        <line x1="6" y1="50" x2="94" y2="50" stroke="#27272A" strokeWidth="1" />
        <circle
          cx={cx}
          cy={cy}
          r="5"
          fill={stick.isDrifting ? '#F59E0B' : '#10B981'}
        />
      </svg>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-200">{label}</span>
          <span
            className={`font-mono text-xs font-bold ${
              stick.isDrifting ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {stick.isDrifting ? `${stick.driftPercentage}% drift` : 'Centered'}
          </span>
        </div>
        <div className="font-mono text-[11px] text-zinc-400">
          X: {stick.rawX.toFixed(3)} · Y: {stick.rawY.toFixed(3)}
        </div>
        <div className="font-mono text-[11px] text-zinc-500">
          Min deadzone: {stick.recommendedDeadzone.toFixed(2)}
        </div>
      </div>
    </div>
  );
}

export function GamepadDiagnostic({
  compact = false,
  onVerdictChange,
}: GamepadDiagnosticProps) {
  const engine = useMemo(() => new GamepadEngine(), []);
  const [snapshot, setSnapshot] = useState<GamepadTelemetrySnapshot>({
    timestamp: Date.now(),
    status: 'idle',
    connected: false,
    index: 0,
    id: '',
    layout: 'generic',
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: [],
    leftStick: {
      rawX: 0,
      rawY: 0,
      magnitude: 0,
      isDrifting: false,
      driftPercentage: 0,
      recommendedDeadzone: 0.08,
    },
    rightStick: {
      rawX: 0,
      rawY: 0,
      magnitude: 0,
      isDrifting: false,
      driftPercentage: 0,
      recommendedDeadzone: 0.08,
    },
    pollingRateHz: 0,
    inputLagMs: 0,
    vibrationSupported: false,
    calibrationSamples: 0,
    isCalibratingDrift: false,
  });

  useEffect(() => {
    void engine.startStream();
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
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-5">
            {!snapshot.connected ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="mb-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-3.5">
                  <Gamepad2 className="h-7 w-7 text-emerald-400" />
                </div>
                <h3 className="text-base font-semibold text-zinc-100">
                  Connect Controller &amp; Press Any Button
                </h3>
                <p className="mt-1 max-w-md text-xs text-zinc-400">
                  Supports Xbox, PS5 DualSense, PS4 DualShock, Nintendo Switch Pro, and Hall Effect USB/Bluetooth controllers.
                </p>
                <div className="mt-4">
                  <PrivacyBadge compact />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <ControllerSvg
                  layout={snapshot.layout}
                  buttons={snapshot.buttons}
                  axes={snapshot.axes}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <StickTargetPlot label="Left Analog Stick" stick={snapshot.leftStick} />
                  <StickTargetPlot label="Right Analog Stick" stick={snapshot.rightStick} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => engine.startDriftCalibration(3000)}
                      disabled={snapshot.isCalibratingDrift}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                      <span>
                        {snapshot.isCalibratingDrift
                          ? 'Calibrating (Hands Off Sticks)...'
                          : 'Run 3s Resting Drift Test'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!snapshot.vibrationSupported}
                      onClick={() => void engine.testVibration()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Vibrate className="h-3.5 w-3.5 text-sky-400" />
                      <span>Test Rumble</span>
                    </button>
                  </div>

                  <span className="truncate font-mono text-[11px] text-zinc-500 max-w-[260px]">
                    {snapshot.id}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Telemetry Sidebar */}
        <div className={`space-y-3 ${compact ? '' : 'lg:col-span-4'}`}>
          <div className="grid grid-cols-2 gap-2.5">
            <MetricTile
              label="Polling Rate"
              value={snapshot.pollingRateHz > 0 ? `${snapshot.pollingRateHz} Hz` : '—'}
              subtext={
                snapshot.inputLagMs > 0 ? `${snapshot.inputLagMs} ms input lag` : 'Move stick to measure'
              }
              status={
                !snapshot.pollingRateHz
                  ? 'neutral'
                  : snapshot.pollingRateHz >= 120
                  ? 'ok'
                  : 'warn'
              }
            />
            <MetricTile
              label="Stick Drift"
              value={
                snapshot.connected
                  ? `${Math.max(
                      snapshot.leftStick.driftPercentage,
                      snapshot.rightStick.driftPercentage
                    ).toFixed(1)}%`
                  : '—'
              }
              subtext="Threshold: 8% center"
              status={
                !snapshot.connected
                  ? 'neutral'
                  : snapshot.leftStick.isDrifting || snapshot.rightStick.isDrifting
                  ? 'warn'
                  : 'ok'
              }
            />
            <MetricTile
              label="Active Buttons"
              value={
                snapshot.connected
                  ? `${snapshot.buttons.filter((b) => b.pressed).length}`
                  : '—'
              }
              subtext={`of ${snapshot.buttons.length || 17} mapped`}
            />
            <MetricTile
              label="Vibration"
              value={
                !snapshot.connected
                  ? '—'
                  : snapshot.vibrationSupported
                  ? 'Supported'
                  : 'Unavailable'
              }
              subtext={snapshot.layout.toUpperCase()}
            />
          </div>

          {!compact && <AdSlot format="300x250" slotLabel="Sidebar Ad" />}
        </div>
      </div>
    </div>
  );
}

