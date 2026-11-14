import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ExtensionPopupView } from '@devicepulse/ui';
import './styles.css';

function openSidePanel() {
  if (typeof chrome !== 'undefined' && chrome.sidePanel?.open && chrome.windows?.getCurrent) {
    chrome.windows.getCurrent((win) => {
      if (win?.id !== undefined) {
        void chrome.sidePanel.open({ windowId: win.id }).then(() => window.close());
      }
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ExtensionPopupView onOpenSidePanel={openSidePanel} />
  </StrictMode>
);

