import React from 'react';
import { History, KeyRound, Trash2, X } from 'lucide-react';
import type { AIProviderId, AISettings, SavedGeneration } from '../types/resume';
import { DEFAULT_MODELS } from '../lib/engine/aiTailor';

interface SettingsModalProps {
  open: boolean;
  aiSettings: AISettings;
  history: SavedGeneration[];
  onClose: () => void;
  onSaveSettings: (next: AISettings) => void;
  onLoadGeneration: (item: SavedGeneration) => void;
  onDeleteGeneration: (id: string) => void;
}

const PROVIDERS: Array<{ id: AIProviderId; label: string; hint: string }> = [
  { id: 'local', label: 'Instant Local ATS (Free / Offline)', hint: 'No API key required' },
  { id: 'gemini', label: 'Google Gemini API', hint: 'gemini-2.5-flash / gemini-2.5-pro' },
  { id: 'openai', label: 'OpenAI API', hint: 'gpt-4.1-mini / gpt-4.1' },
  { id: 'anthropic', label: 'Anthropic Claude API', hint: 'claude-sonnet-4-5' },
  { id: 'custom', label: 'Custom OpenAI-Compatible / Ollama', hint: 'http://localhost:11434/v1 or OpenRouter' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  aiSettings,
  history,
  onClose,
  onSaveSettings,
  onLoadGeneration,
  onDeleteGeneration,
}) => {
  if (!open) return null;

  const handleProviderChange = (provider: AIProviderId) => {
    onSaveSettings({
      ...aiSettings,
      provider,
      model: DEFAULT_MODELS[provider],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <KeyRound className="h-4 w-4 text-indigo-400" />
            AI Engine &amp; Saved History
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Provider Selection */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-300">Tailoring Engine</label>
          <select
            value={aiSettings.provider}
            onChange={(e) => handleProviderChange(e.target.value as AIProviderId)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
          >
            {PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-400">
            {PROVIDERS.find((p) => p.id === aiSettings.provider)?.hint}
          </p>
        </div>

        {aiSettings.provider !== 'local' && (
          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            {aiSettings.provider === 'custom' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  OpenAI-Compatible Base URL
                </label>
                <input
                  type="text"
                  value={aiSettings.customBaseUrl}
                  onChange={(e) => onSaveSettings({ ...aiSettings, customBaseUrl: e.target.value })}
                  placeholder="http://localhost:11434/v1"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Model Name
              </label>
              <input
                type="text"
                value={aiSettings.model}
                onChange={(e) => onSaveSettings({ ...aiSettings, model: e.target.value })}
                placeholder={DEFAULT_MODELS[aiSettings.provider]}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                API Key (stored locally in chrome.storage.local only)
              </label>
              <input
                type="password"
                value={aiSettings.apiKey}
                onChange={(e) => onSaveSettings({ ...aiSettings, apiKey: e.target.value })}
                placeholder={
                  aiSettings.provider === 'custom'
                    ? 'Optional for local Ollama'
                    : 'Paste your API key...'
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
              />
            </div>
          </div>
        )}

        {/* Saved History */}
        <div className="space-y-2 border-t border-slate-800 pt-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <History className="h-3.5 w-3.5 text-emerald-400" />
            Recent Tailored Resumes ({history.length})
          </div>
          {history.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              Generated resumes appear here so you can switch back or re-export anytime.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-2"
                >
                  <button
                    onClick={() => {
                      onLoadGeneration(item);
                      onClose();
                    }}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {item.job.title} — {item.job.company}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {item.tailored.ats.overallScore}% ATS •{' '}
                      {new Date(item.createdAt).toLocaleDateString()}
                    </div>
                  </button>
                  <button
                    onClick={() => onDeleteGeneration(item.id)}
                    className="p-1 text-slate-500 hover:text-rose-400"
                    title="Delete entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
