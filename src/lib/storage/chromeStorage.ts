import type {
  AISettings,
  JobPosting,
  SavedGeneration,
  TailoredResume,
  TailoringOptions,
  UserProfile,
} from '../../types/resume';
import {
  createStarterProfile,
  DEFAULT_AI_SETTINGS,
  DEFAULT_TAILORING_OPTIONS,
} from './defaults';

export interface StoredAppState {
  profiles: UserProfile[];
  activeProfileId: string;
  currentJob: JobPosting | null;
  activeTailored: TailoredResume | null;
  history: SavedGeneration[];
  aiSettings: AISettings;
  tailoringOptions: TailoringOptions;
}

const STORAGE_KEY = 'jobs_resume_guru_state_v1';

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
}

export function getInitialState(): StoredAppState {
  const starter = createStarterProfile();
  return {
    profiles: [starter],
    activeProfileId: starter.id,
    currentJob: null,
    activeTailored: null,
    history: [],
    aiSettings: { ...DEFAULT_AI_SETTINGS },
    tailoringOptions: { ...DEFAULT_TAILORING_OPTIONS },
  };
}

export async function loadAppState(): Promise<StoredAppState> {
  const fallback = getInitialState();
  try {
    if (hasChromeStorage()) {
      const result = await chrome.storage.local.get(STORAGE_KEY);
      const saved = result[STORAGE_KEY] as Partial<StoredAppState> | undefined;
      if (saved && Array.isArray(saved.profiles) && saved.profiles.length > 0) {
        return { ...fallback, ...saved };
      }
      return fallback;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredAppState>;
      if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        return { ...fallback, ...parsed };
      }
    }
  } catch {
    // Return defaults if storage read fails
  }
  return fallback;
}

export async function saveAppState(state: StoredAppState): Promise<void> {
  const trimmed: StoredAppState = {
    ...state,
    history: state.history.slice(0, 25),
  };
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [STORAGE_KEY]: trimmed });
  } else {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  }
}

export async function saveActiveTailored(tailored: TailoredResume): Promise<void> {
  const state = await loadAppState();
  state.activeTailored = tailored;
  await saveAppState(state);
}
