import React from 'react';
import { PanelRightOpen, Sparkles } from 'lucide-react';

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
    <div className="w-72 p-4 text-[#2B2623] space-y-3">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7B6FD0] to-[#68B28E] shadow-xs">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        <div>
          <h1 className="font-editorial text-sm font-bold text-[#2B2623]">Jobs Resume Guru</h1>
          <p className="text-[11px] text-[#6B625A]">Paper-clean LaTeX &amp; ATS Resume Tailor</p>
        </div>
      </div>
      <button
        onClick={openSidePanel}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#5B51A8] py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#4C4394]"
      >
        <PanelRightOpen className="h-4 w-4" />
        Open Side Panel
      </button>
    </div>
  );
};
