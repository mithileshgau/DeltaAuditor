chrome.runtime.onInstalled.addListener(() => {
  console.log('Price Auditor extension installed');
});

chrome.action.onClicked.addListener((tab) => {
  if (tab.id) {
    chrome.sidePanel.open({ tabId: tab.id });
  }
});

chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (tab.url) {
      console.log('Active tab URL:', tab.url);
    }
  });
});
