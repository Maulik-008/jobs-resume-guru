import React from 'react';
import {
  Cpu,
  LayoutTemplate,
  Settings,
  Sparkles,
  Wand2,
  AlertTriangle,
} from 'lucide-react';
import type {
  AISettings,
  JobPosting,
  ParsedExistingResume,
  ResumeTemplateId,
  TailoringOptions,
} from '../types/resume';

interface TailorStudioProps {
  job: JobPosting | null;
  existingResume: ParsedExistingResume | null;
  options: TailoringOptions;
  aiSettings: AISettings;
  generating: boolean;
  error: string;
  onChangeOptions: (patch: Partial<TailoringOptions>) => void;
  onOpenSettings: () => void;
  onGenerate: () => void;
  onNeedJob: () => void;
}

const TEMPLATES: Array<{ id: ResumeTemplateId; label: string; desc: string }> = [
  {
    id: 'jakes-classic',
    label: "Jake's Classic LaTeX",
    desc: 'Crisp single-page serif layout trusted by ATS parsers & engineering teams',
  },
  {
    id: 'modern-clean',
    label: 'Modern Clean',
    desc: 'Deep navy accents with modern sans typography for product & tech roles',
  },
  {
    id: 'executive-impact',
    label: 'Executive Impact',
    desc: 'Leadership & summary-forward hierarchy for senior & staff roles',
  },
  {
    id: 'preserve-latex',
    label: 'Preserve My .tex Style',
    desc: 'Keeps your uploaded LaTeX preamble & macros while updating tailored sections',
  },
];

export const TailorStudio: React.FC<TailorStudioProps> = ({
  job,
  existingResume,
  options,
  aiSettings,
  generating,
  error,
  onChangeOptions,
  onOpenSettings,
  onGenerate,
  onNeedJob,
}) => {
  const hasLatexPreamble = Boolean(existingResume?.latexPreamble?.trim());

  return (
    <div className="space-y-3">
      {/* Target Job Pill */}
      {job ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-indigo-400 font-semibold">
              Tailoring For
            </div>
            <div className="text-xs font-semibold text-white truncate">
              {job.title} — <span className="text-slate-300 font-normal">{job.company}</span>
            </div>
          </div>
          <button
            onClick={onNeedJob}
            className="text-[11px] text-slate-400 hover:text-white underline shrink-0"
          >
            Change
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Scan or paste a job posting first.</span>
          </div>
          <button
            onClick={onNeedJob}
            className="rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-500/30"
          >
            Go to Job →
          </button>
        </div>
      )}

      {/* Engine Status */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="rounded-lg bg-indigo-500/15 p-1.5 text-indigo-400">
            {aiSettings.provider === 'local' ? (
              <Cpu className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-100">
              {aiSettings.provider === 'local'
                ? 'Instant Local ATS Engine'
                : `AI Mode: ${aiSettings.provider.toUpperCase()} (${aiSettings.model})`}
            </div>
            <div className="text-[10.5px] text-slate-400 truncate">
              {aiSettings.provider === 'local'
                ? 'Zero API key needed — ranks bullets, skills & projects locally'
                : aiSettings.apiKey || aiSettings.provider === 'custom'
                ? 'Deep semantic bullet rewriting + grounding check'
                : 'Missing API key — configure in Settings'}
            </div>
          </div>
        </div>
        <button
          onClick={onOpenSettings}
          className="shrink-0 flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
        >
          <Settings className="h-3 w-3" />
          Engine
        </button>
      </div>

      {/* Template Picker */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <LayoutTemplate className="h-3.5 w-3.5 text-indigo-400" />
          Resume Format &amp; LaTeX Template
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {TEMPLATES.map((tpl) => {
            const disabled = tpl.id === 'preserve-latex' && !hasLatexPreamble;
            const selected = options.template === tpl.id;
            return (
              <button
                key={tpl.id}
                disabled={disabled}
                onClick={() => onChangeOptions({ template: tpl.id })}
                className={`text-left rounded-xl border p-2.5 transition ${
                  selected
                    ? 'border-indigo-500 bg-indigo-500/15'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                } ${disabled ? 'opacity-45 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-100">{tpl.label}</span>
                  {tpl.id === 'preserve-latex' && (
                    <span className="text-[10px] rounded bg-slate-800 px-1.5 py-0.5 text-slate-400">
                      {hasLatexPreamble ? '.tex Ready' : 'Upload .tex first'}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">{tpl.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tailoring Depth & Page Budget */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5">
          <label className="block text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
            Tailoring Depth
          </label>
          <select
            value={options.depth}
            onChange={(e) =>
              onChangeOptions({ depth: e.target.value as TailoringOptions['depth'] })
            }
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="conservative">Conservative (Minimal edits)</option>
            <option value="balanced">Balanced (Recommended)</option>
            <option value="pivot">Role Pivot (Reframe skills)</option>
          </select>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5">
          <label className="block text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
            Page Density
          </label>
          <select
            value={options.pageBudget}
            onChange={(e) =>
              onChangeOptions({ pageBudget: e.target.value as TailoringOptions['pageBudget'] })
            }
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
          >
            <option value="one-page">1 Page (Tight ATS)</option>
            <option value="one-to-two">1–2 Pages (Standard)</option>
            <option value="two-page">2 Pages (Comprehensive)</option>
          </select>
        </div>
      </div>

      {/* Section Toggles */}
      <div className="flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs">
        <label className="flex items-center gap-2 cursor-pointer text-slate-200">
          <input
            type="checkbox"
            checked={options.includeSummary}
            onChange={(e) => onChangeOptions({ includeSummary: e.target.checked })}
            className="rounded border-slate-600 bg-slate-950 text-indigo-500"
          />
          Tailored Summary
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-slate-200">
          <input
            type="checkbox"
            checked={options.includeProjects}
            onChange={(e) => onChangeOptions({ includeProjects: e.target.checked })}
            className="rounded border-slate-600 bg-slate-950 text-indigo-500"
          />
          Top Projects
        </label>
      </div>

      {/* Custom Instructions */}
      <div>
        <label className="block text-[11px] font-medium text-slate-300 mb-1">
          Optional Custom Instructions for this Job
        </label>
        <textarea
          value={options.customInstructions}
          onChange={(e) => onChangeOptions({ customInstructions: e.target.value })}
          rows={2}
          placeholder="e.g., Emphasize distributed caching, open-source work, and metrics; keep summary to 2 lines."
          className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      <button
        onClick={onGenerate}
        disabled={!job || generating}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/50 hover:from-indigo-500 hover:to-emerald-500 disabled:opacity-50 transition"
      >
        <Wand2 className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
        {generating ? 'Designing Tailored Resume...' : 'Generate Tailored Resume'}
      </button>
    </div>
  );
};
