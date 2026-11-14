chrome.runtime.onInstalled.addListener(() => {
  // Keep toolbar icon opening the fast 400x550 popup; users can also open the Side Panel.
  if (chrome.sidePanel?.setPanelBehavior) {
    void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'OPEN_FULL_DIAGNOSTIC_TAB') {
    const tool = typeof message.tool === 'string' ? message.tool : 'webcam';
    const url = chrome.runtime.getURL(`tab.html?tool=${encodeURIComponent(tool)}`);
    void chrome.tabs.create({ url });
    sendResponse({ ok: true });
  }
  return false;
});

