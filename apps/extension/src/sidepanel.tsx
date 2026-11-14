import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DiagnosticSuite } from '@devicepulse/ui';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div className="min-h-screen bg-zinc-950 p-3 text-zinc-100">
      <header className="mb-3 flex items-center justify-between border-b border-zinc-800 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="text-sm font-bold tracking-tight text-white">DevicePulse</span>
        </div>
        <button
          type="button"
          onClick={() => {
            if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
              void chrome.tabs.create({ url: chrome.runtime.getURL('tab.html?tool=webcam') });
            }
          }}
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800 cursor-pointer"
        >
          Open Full Tab
        </button>
      </header>
      <DiagnosticSuite initialTool="webcam" isExtension={true} compact={true} />
    </div>
  </StrictMode>
);

