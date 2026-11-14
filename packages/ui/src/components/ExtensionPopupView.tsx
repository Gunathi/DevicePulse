import { useEffect, useState } from 'react';
import {
  Activity,
  Camera,
  ExternalLink,
  Gamepad2,
  Headphones,
  Mic,
  PanelRightOpen,
  ShieldCheck,
} from 'lucide-react';
import {
  openExtensionFullPage,
  PermissionsAdapter,
  type DiagnosticToolType,
} from '@devicepulse/diagnostic-core';

export interface ExtensionPopupViewProps {
  onOpenSidePanel?: () => void;
}

export function ExtensionPopupView({ onOpenSidePanel }: ExtensionPopupViewProps) {
  const [camCount, setCamCount] = useState<number | null>(null);
  const [micCount, setMicCount] = useState<number | null>(null);
  const [gamepadConnected, setGamepadConnected] = useState(false);

  useEffect(() => {
    void (async () => {
      const cams = await PermissionsAdapter.enumerateDevicesSafe('videoinput');
      const mics = await PermissionsAdapter.enumerateDevicesSafe('audioinput');
      setCamCount(cams.length);
      setMicCount(mics.length);
    })();

    if (typeof navigator !== 'undefined' && navigator.getGamepads) {
      const gps = Array.from(navigator.getGamepads()).filter(Boolean);
      setGamepadConnected(gps.length > 0);
    }
  }, []);

  const launchTool = (tool: DiagnosticToolType) => {
    openExtensionFullPage(tool, 'popup_launch');
  };

  return (
    <div className="flex h-[540px] w-[400px] flex-col justify-between bg-zinc-950 p-4 text-zinc-100">
      <div className="space-y-3.5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white">DevicePulse</div>
              <div className="text-[10px] text-zinc-400">Instant Hardware Diagnostics</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {onOpenSidePanel && (
              <button
                type="button"
                onClick={onOpenSidePanel}
                title="Open in Side Panel"
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
              >
                <PanelRightOpen className="h-3.5 w-3.5 text-emerald-400" />
                <span>Side Panel</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => launchTool('webcam')}
              title="Open Full Suite Tab"
              className="rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Status Summary Banner */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3">
          <div className="text-xs font-semibold text-emerald-300">
            1-Click Pre-Meeting &amp; Hardware Check
          </div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-300">
            Select a device test below or open the Side Panel. Camera and mic tests open in a reliable pinned tab if permission is needed.
          </p>
        </div>

        {/* Quick Hardware Detection Metrics */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 space-y-2">
          <div className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
            Detected Hardware Buses
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300">Video Inputs</span>
            <span className="font-mono text-emerald-400">
              {camCount === null ? 'Scanning...' : `${camCount} detected`}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300">Audio Inputs</span>
            <span className="font-mono text-emerald-400">
              {micCount === null ? 'Scanning...' : `${micCount} detected`}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300">Gamepad API</span>
            <span className="font-mono text-zinc-400">
              {gamepadConnected ? 'Controller active' : 'Press button in tab'}
            </span>
          </div>
        </div>

        {/* 4 Big Tool Launchers (per MV3 architecture specification) */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => launchTool('webcam')}
            className="flex flex-col items-start gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 text-left transition hover:border-emerald-500/50 hover:bg-zinc-900 cursor-pointer"
          >
            <Camera className="h-5 w-5 text-emerald-400" />
            <span className="text-xs font-semibold text-zinc-100">Test Cam</span>
            <span className="text-[10px] text-zinc-400">FPS, 1080p &amp; Light</span>
          </button>

          <button
            type="button"
            onClick={() => launchTool('mic')}
            className="flex flex-col items-start gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 text-left transition hover:border-emerald-500/50 hover:bg-zinc-900 cursor-pointer"
          >
            <Mic className="h-5 w-5 text-emerald-400" />
            <span className="text-xs font-semibold text-zinc-100">Test Mic</span>
            <span className="text-[10px] text-zinc-400">dBFS, Clip &amp; Playback</span>
          </button>

          <button
            type="button"
            onClick={() => launchTool('speaker')}
            className="flex flex-col items-start gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 text-left transition hover:border-emerald-500/50 hover:bg-zinc-900 cursor-pointer"
          >
            <Headphones className="h-5 w-5 text-sky-400" />
            <span className="text-xs font-semibold text-zinc-100">Test Audio</span>
            <span className="text-[10px] text-zinc-400">L/R Stereo &amp; Sweep</span>
          </button>

          <button
            type="button"
            onClick={() => launchTool('controller')}
            className="flex flex-col items-start gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 p-3 text-left transition hover:border-emerald-500/50 hover:bg-zinc-900 cursor-pointer"
          >
            <Gamepad2 className="h-5 w-5 text-amber-400" />
            <span className="text-xs font-semibold text-zinc-100">Test Controller</span>
            <span className="text-[10px] text-zinc-400">Stick Drift &amp; Hz</span>
          </button>
        </div>

        {/* Comprehensive Call Readiness CTA */}
        <button
          type="button"
          onClick={() => launchTool('webcam')}
          className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 cursor-pointer"
        >
          Run 30-Sec Comprehensive Call Readiness Check
        </button>
      </div>

      {/* Local Privacy Footer */}
      <div className="flex items-center justify-center gap-1.5 border-t border-zinc-800 pt-2.5 text-[10px] text-zinc-400">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
        <span>100% Local Browser Diagnostics · Zero Telemetry Uploaded</span>
      </div>
    </div>
  );
}

