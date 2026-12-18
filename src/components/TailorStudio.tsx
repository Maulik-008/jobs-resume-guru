import React from 'react';
import {
  AlertTriangle,
  Cpu,
  LayoutTemplate,
  Settings,
  Sparkles,
  Wand2,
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
        <div className="rounded-2xl border border-[#D8D1F5] bg-[#F4F1FD] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-[#5B51A8] font-bold">
              Tailoring For
            </div>
            <div className="text-xs font-semibold text-[#2B2623] truncate">
              {job.title} — <span className="text-[#6B625A] font-normal">{job.company}</span>
            </div>
          </div>
          <button
            onClick={onNeedJob}
            className="text-[11px] font-medium text-[#5B51A8] hover:text-[#3E3582] underline shrink-0"
          >
            Change
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#EDE0A8] bg-[#FCF5DA] p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7A5912]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Scan or paste a job posting first.</span>
          </div>
          <button
            onClick={onNeedJob}
            className="rounded-xl bg-white border border-[#E5D494] px-2.5 py-1 text-xs font-semibold text-[#7A5912] hover:bg-[#FAF1CE]"
          >
            Go to Job →
          </button>
        </div>
      )}

      {/* Engine Status Card */}
      <div className="paper-card rounded-2xl p-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="rounded-xl border border-[#D8D1F5] bg-[#EFECFC] p-2 text-[#5B51A8]">
            {aiSettings.provider === 'local' ? (
              <Cpu className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#2B2623]">
              {aiSettings.provider === 'local'
                ? 'Instant Local ATS Engine'
                : `AI Mode: ${aiSettings.provider.toUpperCase()} (${aiSettings.model})`}
            </div>
            <div className="text-[10.5px] text-[#6B625A] truncate">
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
          className="shrink-0 flex items-center gap-1 rounded-xl border border-[#E2D8C8] bg-[#FAF6EE] px-2.5 py-1.5 text-[11px] font-semibold text-[#3D352E] hover:bg-[#F2ECE0]"
        >
          <Settings className="h-3 w-3 text-[#5B51A8]" />
          Engine
        </button>
      </div>

      {/* Template Picker */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3D352E]">
          <LayoutTemplate className="h-3.5 w-3.5 text-[#5B51A8]" />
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
                className={`text-left rounded-2xl border p-2.5 transition ${
                  selected
                    ? 'border-[#7B6FD0] bg-[#F4F1FD] ring-1 ring-[#D4CCF3]'
                    : 'border-[#E6DDD0] bg-white hover:border-[#D4C7B4] hover:bg-[#FCF9F3]'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-semibold ${
                      selected ? 'text-[#463D94]' : 'text-[#2B2623]'
                    }`}
                  >
                    {tpl.label}
                  </span>
                  {tpl.id === 'preserve-latex' && (
                    <span className="text-[10px] rounded-full border border-[#E2D8C8] bg-[#FAF6EE] px-2 py-0.5 text-[#6B625A]">
                      {hasLatexPreamble ? '.tex Ready' : 'Upload .tex first'}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-[#6B625A]">{tpl.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tailoring Depth & Page Budget */}
      <div className="grid grid-cols-2 gap-2">
        <div className="paper-card rounded-2xl p-2.5">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A7F75]">
            Tailoring Depth
          </label>
          <select
            value={options.depth}
            onChange={(e) =>
              onChangeOptions({ depth: e.target.value as TailoringOptions['depth'] })
            }
            className="mt-1.5 w-full rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] px-2 py-1.5 text-xs text-[#2B2623] focus:border-[#7B6FD0] focus:outline-none"
          >
            <option value="conservative">Conservative (Minimal edits)</option>
            <option value="balanced">Balanced (Recommended)</option>
            <option value="pivot">Role Pivot (Reframe skills)</option>
          </select>
        </div>

        <div className="paper-card rounded-2xl p-2.5">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A7F75]">
            Page Density
          </label>
          <select
            value={options.pageBudget}
            onChange={(e) =>
              onChangeOptions({ pageBudget: e.target.value as TailoringOptions['pageBudget'] })
            }
            className="mt-1.5 w-full rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] px-2 py-1.5 text-xs text-[#2B2623] focus:border-[#7B6FD0] focus:outline-none"
          >
            <option value="one-page">1 Page (Tight ATS)</option>
            <option value="one-to-two">1–2 Pages (Standard)</option>
            <option value="two-page">2 Pages (Comprehensive)</option>
          </select>
        </div>
      </div>

      {/* Section Toggles */}
      <div className="paper-card flex items-center gap-4 rounded-2xl px-3.5 py-2.5 text-xs">
        <label className="flex items-center gap-2 cursor-pointer font-medium text-[#3D352E]">
          <input
            type="checkbox"
            checked={options.includeSummary}
            onChange={(e) => onChangeOptions({ includeSummary: e.target.checked })}
            className="rounded border-[#D4C7B4] accent-[#5B51A8]"
          />
          Tailored Summary
        </label>
        <label className="flex items-center gap-2 cursor-pointer font-medium text-[#3D352E]">
          <input
            type="checkbox"
            checked={options.includeProjects}
            onChange={(e) => onChangeOptions({ includeProjects: e.target.checked })}
            className="rounded border-[#D4C7B4] accent-[#5B51A8]"
          />
          Top Projects
        </label>
      </div>

      {/* Custom Instructions */}
      <div className="paper-card rounded-2xl p-3">
        <label className="block text-[11px] font-semibold text-[#524942] mb-1.5">
          Optional Custom Instructions for this Job
        </label>
        <textarea
          value={options.customInstructions}
          onChange={(e) => onChangeOptions({ customInstructions: e.target.value })}
          rows={2}
          placeholder="e.g., Emphasize distributed caching, open-source work, and metrics; keep summary to 2 lines."
          className="w-full rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] p-2.5 text-xs text-[#2B2623] placeholder-[#A89E94] focus:border-[#7B6FD0] focus:bg-white focus:outline-none"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-[#F2BDBD] bg-[#FDEBEB] p-2.5 text-xs text-[#9C3333]">
          {error}
        </div>
      )}

      <button
        onClick={onGenerate}
        disabled={!job || generating}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5B51A8] to-[#3D8B66] py-2.5 text-sm font-semibold text-white shadow-sm hover:from-[#4C4394] hover:to-[#337857] disabled:opacity-50 transition"
      >
        <Wand2 className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
        {generating ? 'Designing Tailored Resume...' : 'Generate Tailored Resume'}
      </button>
    </div>
  );
};
