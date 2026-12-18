import { extractJobPageInBrowser, buildJobPosting } from '../lib/parsers/jobExtractor';
import { loadAppState, saveAppState } from '../lib/storage/chromeStorage';

const CONTEXT_MENU_ID = 'jobs-resume-guru-scan';

chrome.runtime.onInstalled.addListener(async () => {
  try {
    if (chrome.sidePanel?.setPanelBehavior) {
      await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
    }
  } catch (err) {
    console.warn('Could not configure sidePanel behavior:', err);
  }

  try {
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({
        id: CONTEXT_MENU_ID,
        title: 'Tailor Resume for This Job (Resume Guru)',
        contexts: ['page', 'selection'],
      });
    });
  } catch (err) {
    console.warn('Could not register context menu:', err);
  }
});

chrome.runtime.onStartup.addListener(async () => {
  try {
    if (chrome.sidePanel?.setPanelBehavior) {
      await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
    }
  } catch {
    // Ignore
  }
});

async function extractFromTab(tabId: number) {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: extractJobPageInBrowser,
  });
  const payload = results?.[0]?.result;
  if (!payload) {
    throw new Error('Could not read content from this tab.');
  }
  return buildJobPosting(payload);
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== CONTEXT_MENU_ID || !tab?.id) return;
  try {
    if (chrome.sidePanel?.open) {
      await chrome.sidePanel.open({ tabId: tab.id });
    }
    const job = await extractFromTab(tab.id);
    const state = await loadAppState();
    state.currentJob = job;
    await saveAppState(state);
    chrome.runtime.sendMessage({ type: 'JOB_EXTRACTED', job }).catch(() => {});
  } catch (err) {
    console.warn('Context menu extraction failed:', err);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'EXTRACT_ACTIVE_TAB_JOB') {
    (async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
        if (!tab?.id) {
          sendResponse({ ok: false, error: 'No active browser tab found.' });
          return;
        }
        if (tab.url && /^(chrome|edge|about|chrome-extension):/i.test(tab.url)) {
          sendResponse({
            ok: false,
            error: 'Browser internal pages cannot be scanned. Open a job listing webpage or paste the job description manually.',
          });
          return;
        }
        const job = await extractFromTab(tab.id);
        sendResponse({ ok: true, job });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to extract job posting from tab.',
        });
      }
    })();
    return true;
  }

  if (message?.type === 'OPEN_PREVIEW_STUDIO') {
    const url = chrome.runtime.getURL('preview.html');
    chrome.tabs.create({ url });
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
