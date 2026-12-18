import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  FolderPlus,
  History,
  Radar,
  Settings,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  AISettings,
  JobPosting,
  SavedGeneration,
  TailoredResume,
  TailoringOptions,
  UserProfile,
} from '../../types/resume';
import { ContextEditor } from '../../components/ContextEditor';
import { JobScanner } from '../../components/JobScanner';
import { ResultsWorkspace } from '../../components/ResultsWorkspace';
import { SettingsModal } from '../../components/SettingsModal';
import { TailorStudio } from '../../components/TailorStudio';
import { generateAITailoredResume } from '../../lib/engine/aiTailor';
import { generateLocalTailoredResume } from '../../lib/engine/localTailor';
import { parseContextMarkdown } from '../../lib/parsers/contextParser';
import { parseExistingResumeText } from '../../lib/parsers/resumeParser';
import {
  getInitialState,
  loadAppState,
  saveAppState,
  type StoredAppState,
} from '../../lib/storage/chromeStorage';
import { createBlankContextTemplate } from '../../lib/storage/defaults';

type MainStep = 'context' | 'job' | 'tailor' | 'results';

export const SidePanelApp: React.FC = () => {
  const [state, setState] = useState<StoredAppState>(getInitialState);
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState<MainStep>('context');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    loadAppState().then((s) => {
      setState(s);
      if (s.activeTailored) setStep('results');
      else if (s.currentJob) setStep('tailor');
      setLoaded(true);
    });

    if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
      const listener = (msg: { type?: string; job?: JobPosting }) => {
        if (msg?.type === 'JOB_EXTRACTED' && msg.job) {
          setState((prev) => ({ ...prev, currentJob: msg.job! }));
          setStep('job');
        }
      };
      chrome.runtime.onMessage.addListener(listener);
      return () => chrome.runtime.onMessage.removeListener(listener);
    }
    return undefined;
  }, []);

  const persist = (updater: (prev: StoredAppState) => StoredAppState) => {
    setState((prev) => {
      const next = updater(prev);
      saveAppState(next).catch(() => {});
      return next;
    });
  };

  const activeProfile: UserProfile = useMemo(
    () =>
      state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0],
    [state.profiles, state.activeProfileId]
  );

  const parsedContext = useMemo(
    () => parseContextMarkdown(activeProfile.contextMarkdown),
    [activeProfile.contextMarkdown]
  );

  const parsedExisting = useMemo(
    () =>
      activeProfile.existingResumeText.trim()
        ? parseExistingResumeText(
            activeProfile.existingResumeText,
            activeProfile.existingResumeFileName,
            activeProfile.existingResumeFormat
          )
        : null,
    [
      activeProfile.existingResumeText,
      activeProfile.existingResumeFileName,
      activeProfile.existingResumeFormat,
    ]
  );

  const handleUpdateProfile = (patch: Partial<UserProfile>) => {
    persist((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === activeProfile.id ? { ...p, ...patch, updatedAt: Date.now() } : p
      ),
    }));
  };

  const handleCreateProfile = () => {
    const newId = `profile-${Date.now()}`;
    const num = state.profiles.length + 1;
    const newProfile: UserProfile = {
      id: newId,
      name: `Profile ${num}`,
      updatedAt: Date.now(),
      contextMarkdown: createBlankContextTemplate(),
      existingResumeText: '',
      existingResumeFileName: '',
      existingResumeFormat: 'text',
    };
    persist((prev) => ({
      ...prev,
      profiles: [...prev.profiles, newProfile],
      activeProfileId: newId,
    }));
    setStep('context');
  };

  const handleGenerate = async () => {
    if (!state.currentJob) return;
    setGenerating(true);
    setGenError('');
    try {
      let tailored: TailoredResume;
      if (state.aiSettings.provider === 'local') {
        tailored = generateLocalTailoredResume(
          parsedContext,
          parsedExisting,
          state.currentJob,
          state.tailoringOptions
        );
      } else {
        tailored = await generateAITailoredResume(
          parsedContext,
          parsedExisting,
          state.currentJob,
          state.tailoringOptions,
          state.aiSettings
        );
      }

      const historyItem: SavedGeneration = {
        id: tailored.id,
        createdAt: tailored.createdAt,
        job: state.currentJob,
        tailored,
      };

      persist((prev) => ({
        ...prev,
        activeTailored: tailored,
        history: [historyItem, ...prev.history].slice(0, 25),
      }));
      setStep('results');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to generate resume.');
    } finally {
      setGenerating(false);
    }
  };

  const openPreviewStudio = async (printImmediately = false) => {
    await saveAppState(state);
    const query = printImmediately ? '?print=1' : '';
    if (typeof chrome !== 'undefined' && chrome.tabs?.create && chrome.runtime?.getURL) {
      chrome.tabs.create({ url: chrome.runtime.getURL(`preview.html${query}`) });
    } else {
      window.open(`preview.html${query}`, '_blank');
    }
  };

  if (!loaded) {
    return (
      <div className="flex h-screen items-center justify-center text-xs text-[#6B625A]">
        Loading Jobs Resume Guru...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col text-[#2B2623]">
      {/* Warm Stationery Header */}
      <header className="sticky top-0 z-20 border-b border-[#E6DDD0] bg-[#FBF8F3]/95 backdrop-blur px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7B6FD0] via-[#8F84DC] to-[#68B28E] text-white shadow-sm ring-1 ring-black/5">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-editorial text-[13.5px] font-bold tracking-tight text-[#2B2623] truncate">
                Jobs Resume Guru
              </h1>
              <div className="flex items-center gap-1">
                <select
                  value={activeProfile.id}
                  onChange={(e) =>
                    persist((prev) => ({ ...prev, activeProfileId: e.target.value }))
                  }
                  className="bg-transparent text-[11px] font-medium text-[#6B625A] hover:text-[#2B2623] focus:outline-none cursor-pointer max-w-[155px] truncate"
                >
                  {state.profiles.map((p) => (
                    <option key={p.id} value={p.id} className="bg-white text-[#2B2623]">
                      {p.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleCreateProfile}
                  title="New Career Profile"
                  className="rounded p-0.5 text-[#8A7F75] hover:bg-[#EFE8DC] hover:text-[#4A4191] transition"
                >
                  <FolderPlus className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>

          <button
            onClick={() => setSettingsOpen(true)}
            title="AI Engine & Saved History"
            className="flex items-center gap-1.5 rounded-full border border-[#E2D8C8] bg-white px-2.5 py-1 text-[11px] font-medium text-[#524942] shadow-xs hover:bg-[#F5EFE6] transition"
          >
            <History className="h-3.5 w-3.5 text-[#428A67]" />
            <Settings className="h-3.5 w-3.5 text-[#6D62B8]" />
          </button>
        </div>

        {/* Paper Index Tabs */}
        <nav className="mt-2.5 grid grid-cols-4 gap-1 rounded-xl bg-[#F0E9DD] p-1 border border-[#E4DAC9]">
          {[
            { id: 'context', label: '1. Context', icon: FileText },
            { id: 'job', label: '2. Job', icon: Radar },
            { id: 'tailor', label: '3. Tailor', icon: Wand2 },
            { id: 'results', label: '4. Export', icon: Sparkles, disabled: !state.activeTailored },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = step === tab.id;
            return (
              <button
                key={tab.id}
                disabled={tab.disabled}
                onClick={() => setStep(tab.id as MainStep)}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'bg-white text-[#463D94] shadow-xs ring-1 ring-[#DED4C5]'
                    : 'text-[#6B625A] hover:text-[#2B2623] hover:bg-white/50 disabled:opacity-40 disabled:cursor-not-allowed'
                }`}
              >
                <Icon className={`h-3 w-3 shrink-0 ${active ? 'text-[#5B51A8]' : ''}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Stationery Workspace */}
      <main className="flex-1 p-3.5 pb-6">
        {step === 'context' && (
          <ContextEditor
            profile={activeProfile}
            onUpdateProfile={handleUpdateProfile}
            onContinue={() => setStep('job')}
          />
        )}

        {step === 'job' && (
          <JobScanner
            job={state.currentJob}
            context={parsedContext}
            existingResume={parsedExisting}
            onJobChange={(job) => persist((prev) => ({ ...prev, currentJob: job }))}
            onContinue={() => setStep('tailor')}
          />
        )}

        {step === 'tailor' && (
          <TailorStudio
            job={state.currentJob}
            existingResume={parsedExisting}
            options={state.tailoringOptions}
            aiSettings={state.aiSettings}
            generating={generating}
            error={genError}
            onChangeOptions={(patch: Partial<TailoringOptions>) =>
              persist((prev) => ({
                ...prev,
                tailoringOptions: { ...prev.tailoringOptions, ...patch },
              }))
            }
            onOpenSettings={() => setSettingsOpen(true)}
            onGenerate={handleGenerate}
            onNeedJob={() => setStep('job')}
          />
        )}

        {step === 'results' && state.activeTailored && (
          <ResultsWorkspace
            tailored={state.activeTailored}
            job={state.currentJob}
            existingResume={parsedExisting}
            onUpdateTailored={(updated) =>
              persist((prev) => ({ ...prev, activeTailored: updated }))
            }
            onOpenStudio={openPreviewStudio}
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        aiSettings={state.aiSettings}
        history={state.history}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={(next: AISettings) =>
          persist((prev) => ({ ...prev, aiSettings: next }))
        }
        onLoadGeneration={(item) => {
          persist((prev) => ({
            ...prev,
            currentJob: item.job,
            activeTailored: item.tailored,
          }));
          setStep('results');
        }}
        onDeleteGeneration={(id) =>
          persist((prev) => ({
            ...prev,
            history: prev.history.filter((h) => h.id !== id),
          }))
        }
      />
    </div>
  );
};
