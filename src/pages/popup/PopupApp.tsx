import React from 'react';
import { Sparkles, PanelRightOpen } from 'lucide-react';

export const PopupApp: React.FC = () => {
  const openSidePanel = async () => {
    if (typeof chrome !== 'undefined' && chrome.tabs?.query && chrome.sidePanel?.open) {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        await chrome.sidePanel.open({ tabId: tab.id });
        window.close();
      }
    }
  };

  return (
    <div className="w-72 bg-slate-950 p-4 text-slate-100 space-y-3">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-emerald-500">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        <div>
          <h1 className="text-sm font-bold">Jobs Resume Guru</h1>
          <p className="text-[11px] text-slate-400">Context-aware LaTeX &amp; ATS Resume Tailor</p>
        </div>
      </div>
      <button
        onClick={openSidePanel}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
      >
        <PanelRightOpen className="h-4 w-4" />
        Open Side Panel
      </button>
    </div>
  );
};
