import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { DiagnosticToolType } from '@devicepulse/diagnostic-core';
import { DiagnosticSuite } from '@devicepulse/ui';
import './styles.css';

function parseToolParam(): DiagnosticToolType {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('tool');
  if (raw === 'webcam' || raw === 'mic' || raw === 'speaker' || raw === 'controller') {
    return raw;
  }
  return 'webcam';
}

function getReasonBanner(): string | null {
  const params = new URLSearchParams(window.location.search);
  if (params.get('reason') === 'permission_grant') {
    return 'Full-tab mode keeps browser camera and microphone permission prompts stable.';
  }
  return null;
}

const initialTool = parseToolParam();
const reasonBanner = getReasonBanner();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 bg-zinc-950/90 px-6 py-3.5">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">
                DevicePulse Extension Suite
              </h1>
              <p className="text-[11px] text-zinc-400">
                100% Local Hardware Diagnostics · Manifest V3
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-6 space-y-4">
        {reasonBanner && (
          <div className="rounded-xl border border-sky-500/30 bg-sky-950/40 px-4 py-2.5 text-xs text-sky-200">
            {reasonBanner}
          </div>
        )}
        <DiagnosticSuite initialTool={initialTool} isExtension={true} />
      </main>
    </div>
  </StrictMode>
);

