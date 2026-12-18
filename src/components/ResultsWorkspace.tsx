import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Maximize2,
  Printer,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { JobPosting, ParsedExistingResume, TailoredResume } from '../types/resume';
import { computeATSScore } from '../lib/engine/localTailor';
import { generateDocxBlob } from '../lib/exporters/docxExporter';
import { generateStandaloneHtml } from '../lib/exporters/htmlExporter';
import { generateLatex } from '../lib/exporters/latexGenerator';
import { generateMarkdown } from '../lib/exporters/markdownExporter';
import { slugifyFilename } from '../lib/exporters/textSanitizer';
import { ResumePreview } from './ResumePreview';

interface ResultsWorkspaceProps {
  tailored: TailoredResume;
  job: JobPosting | null;
  existingResume: ParsedExistingResume | null;
  onUpdateTailored: (updated: TailoredResume) => void;
  onOpenStudio: (printImmediately?: boolean) => void;
}

export const ResultsWorkspace: React.FC<ResultsWorkspaceProps> = ({
  tailored,
  job,
  existingResume,
  onUpdateTailored,
  onOpenStudio,
}) => {
  const [viewTab, setViewTab] = useState<'visual' | 'latex' | 'edit' | 'ats'>('visual');
  const [copiedId, setCopiedId] = useState<string>('');
  const overleafFormRef = useRef<HTMLFormElement | null>(null);

  const latexSource = useMemo(
    () => generateLatex(tailored, existingResume),
    [tailored, existingResume]
  );

  const markdownSource = useMemo(() => generateMarkdown(tailored), [tailored]);

  const baseFileName = useMemo(
    () =>
      `${slugifyFilename(tailored.contact.name, 'resume')}-${slugifyFilename(
        tailored.company,
        'company'
      )}-${slugifyFilename(tailored.jobTitle, 'role')}`,
    [tailored.contact.name, tailored.company, tailored.jobTitle]
  );

  const copyText = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(label);
    setTimeout(() => setCopiedId(''), 1800);
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadTex = () => {
    triggerDownload(new Blob([latexSource], { type: 'application/x-tex;charset=utf-8' }), `${baseFileName}.tex`);
  };

  const downloadMd = () => {
    triggerDownload(new Blob([markdownSource], { type: 'text/markdown;charset=utf-8' }), `${baseFileName}.md`);
  };

  const downloadHtml = () => {
    const html = generateStandaloneHtml(tailored);
    triggerDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), `${baseFileName}.html`);
  };

  const downloadDocx = async () => {
    const blob = await generateDocxBlob(tailored);
    triggerDownload(blob, `${baseFileName}.docx`);
  };

  const recomputeAndSave = (next: TailoredResume) => {
    if (!job) {
      onUpdateTailored(next);
      return;
    }
    const text = [
      next.summary,
      ...next.experiences.filter((e) => e.included).flatMap((e) => [e.role, e.company, ...e.bullets]),
      ...next.projects.filter((p) => p.included).flatMap((p) => [p.name, p.subtitle, ...p.bullets]),
      ...next.skillGroups.flatMap((g) => g.items),
    ].join('\n');
    const refreshedAts = computeATSScore(text, job);
    refreshedAts.baselineScore = next.ats.baselineScore;
    onUpdateTailored({ ...next, ats: refreshedAts });
  };

  const delta = tailored.ats.overallScore - tailored.ats.baselineScore;

  return (
    <div className="space-y-3">
      {/* Score & Grounding Header */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold text-emerald-400">
                {tailored.ats.overallScore}%
              </span>
              <span className="text-xs font-semibold text-slate-200">ATS Match</span>
              {delta !== 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    delta > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {delta > 0 ? `+${delta}%` : `${delta}%`} vs base
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
              {tailored.grounding.confidence === 'high' ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Fact-grounded in your context
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Review {tailored.grounding.newTermsIntroduced.length + tailored.grounding.unverifiedClaims.length} note(s)
                </span>
              )}
            </div>
          </div>

          <button
            onClick={() => onOpenStudio(false)}
            className="flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Studio
          </button>
        </div>

        {/* Instant Export Bar */}
        <div className="mt-2.5 grid grid-cols-5 gap-1.5">
          <button
            onClick={() => onOpenStudio(true)}
            title="Open Print-Ready PDF Export"
            className="flex flex-col items-center justify-center rounded-lg bg-emerald-600 px-1.5 py-1.5 text-[10.5px] font-semibold text-white hover:bg-emerald-500"
          >
            <Printer className="h-3.5 w-3.5 mb-0.5" />
            PDF
          </button>
          <button
            onClick={downloadTex}
            title="Download LaTeX (.tex)"
            className="flex flex-col items-center justify-center rounded-lg border border-slate-700 bg-slate-800 px-1.5 py-1.5 text-[10.5px] font-semibold text-slate-100 hover:bg-slate-700"
          >
            <FileCode2 className="h-3.5 w-3.5 mb-0.5 text-indigo-400" />
            .TEX
          </button>
          <button
            onClick={downloadDocx}
            title="Download Word (.docx)"
            className="flex flex-col items-center justify-center rounded-lg border border-slate-700 bg-slate-800 px-1.5 py-1.5 text-[10.5px] font-semibold text-slate-100 hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5 mb-0.5 text-sky-400" />
            .DOCX
          </button>
          <button
            onClick={downloadMd}
            title="Download Markdown (.md)"
            className="flex flex-col items-center justify-center rounded-lg border border-slate-700 bg-slate-800 px-1.5 py-1.5 text-[10.5px] font-semibold text-slate-100 hover:bg-slate-700"
          >
            <FileText className="h-3.5 w-3.5 mb-0.5 text-amber-400" />
            .MD
          </button>
          <button
            onClick={downloadHtml}
            title="Download Standalone HTML"
            className="flex flex-col items-center justify-center rounded-lg border border-slate-700 bg-slate-800 px-1.5 py-1.5 text-[10.5px] font-semibold text-slate-100 hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5 mb-0.5 text-emerald-400" />
            .HTML
          </button>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-900 p-1 border border-slate-800">
        {[
          { id: 'visual', label: 'Preview' },
          { id: 'latex', label: 'LaTeX' },
          { id: 'edit', label: 'Edit' },
          { id: 'ats', label: 'ATS & Pitch' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setViewTab(tab.id as typeof viewTab)}
            className={`rounded-lg py-1.5 text-[11px] font-medium transition ${
              viewTab === tab.id
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {viewTab === 'visual' && (
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-2.5 overflow-x-auto flex justify-center">
          <ResumePreview resume={tailored} scale={0.42} />
        </div>
      )}

      {viewTab === 'latex' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-[11px] text-slate-400">Compilable LaTeX Source</span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => copyText(latexSource, 'tex')}
                className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
              >
                {copiedId === 'tex' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copiedId === 'tex' ? 'Copied' : 'Copy .tex'}
              </button>
              <button
                onClick={downloadTex}
                className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
              >
                <Download className="h-3 w-3" />
                Save
              </button>
              <form
                ref={overleafFormRef}
                action="https://www.overleaf.com/docs"
                method="POST"
                target="_blank"
                className="inline"
              >
                <input type="hidden" name="snip" value={latexSource} />
                <input type="hidden" name="snip_name" value={`${baseFileName}.tex`} />
                <button
                  type="submit"
                  className="flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-500"
                >
                  <ExternalLink className="h-3 w-3" />
                  Overleaf
                </button>
              </form>
            </div>
          </div>

          <pre className="max-h-96 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono text-[10.5px] leading-relaxed text-emerald-200">
            {latexSource}
          </pre>
        </div>
      )}

      {viewTab === 'edit' && (
        <div className="space-y-2.5">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5 space-y-1.5">
            <label className="block text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              Headline &amp; Summary
            </label>
            <input
              type="text"
              value={tailored.contact.headline}
              onChange={(e) =>
                recomputeAndSave({
                  ...tailored,
                  contact: { ...tailored.contact, headline: e.target.value },
                })
              }
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2 py-1 text-xs text-slate-100"
            />
            <textarea
              rows={3}
              value={tailored.summary}
              onChange={(e) => recomputeAndSave({ ...tailored, summary: e.target.value })}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 text-xs text-slate-200"
            />
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-300">Experience Selection</div>
            {tailored.experiences.map((exp, idx) => (
              <div
                key={exp.id}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={exp.included}
                      onChange={(e) => {
                        const exps = [...tailored.experiences];
                        exps[idx] = { ...exp, included: e.target.checked };
                        recomputeAndSave({ ...tailored, experiences: exps });
                      }}
                    />
                    {exp.role} — {exp.company}
                  </label>
                  <span className="text-[10px] text-slate-400">Score {exp.relevanceScore}</span>
                </div>
                {exp.included && (
                  <textarea
                    rows={Math.min(6, Math.max(2, exp.bullets.length + 1))}
                    value={exp.bullets.join('\n')}
                    onChange={(e) => {
                      const exps = [...tailored.experiences];
                      exps[idx] = {
                        ...exp,
                        bullets: e.target.value.split(/\r?\n/).filter((b) => b.trim().length > 0),
                      };
                      recomputeAndSave({ ...tailored, experiences: exps });
                    }}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2 text-[11px] text-slate-200 leading-relaxed"
                  />
                )}
              </div>
            ))}
          </div>

          {tailored.projects.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-slate-300">Projects Selection</div>
              {tailored.projects.map((proj, idx) => (
                <div
                  key={proj.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5 flex items-center justify-between"
                >
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={proj.included}
                      onChange={(e) => {
                        const projs = [...tailored.projects];
                        projs[idx] = { ...proj, included: e.target.checked };
                        recomputeAndSave({ ...tailored, projects: projs });
                      }}
                    />
                    <span>
                      <strong>{proj.name}</strong>
                      {proj.subtitle ? ` — ${proj.subtitle}` : ''}
                    </span>
                  </label>
                  <span className="text-[10px] text-slate-400">Score {proj.relevanceScore}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {viewTab === 'ats' && (
        <div className="space-y-2.5 text-xs">
          {/* Matched & Missing Keywords */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2">
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-emerald-400">
                Matched Keywords ({tailored.ats.matchedKeywords.length})
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {tailored.ats.matchedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10.5px] text-emerald-300"
                  >
                    ✓ {kw}
                  </span>
                ))}
              </div>
            </div>

            {tailored.ats.missingKeywords.length > 0 && (
              <div>
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-amber-400">
                  Gap / Missing Keywords ({tailored.ats.missingKeywords.length})
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {tailored.ats.missingKeywords.slice(0, 12).map((kw) => (
                    <span
                      key={kw}
                      className="rounded bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 text-[10.5px] text-amber-200"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Grounding Check */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-slate-100">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              Truth &amp; Grounding Audit
            </div>
            {tailored.grounding.notes.map((n, i) => (
              <p key={i} className="text-[11px] text-slate-300">
                {n}
              </p>
            ))}
            {tailored.grounding.unverifiedClaims.map((c, i) => (
              <p key={i} className="text-[11px] text-rose-300">
                ⚠ {c}
              </p>
            ))}
          </div>

          {/* Tailoring Rationale */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-slate-100">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
              Why These Choices Were Made
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-300">
              {tailored.tailoringRationale.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>

          {/* Recruiter Pitch */}
          {tailored.recruiterPitch && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-100">Quick Recruiter / Cover Note</span>
                <button
                  onClick={() => copyText(tailored.recruiterPitch, 'pitch')}
                  className="flex items-center gap-1 text-[11px] text-indigo-300 hover:text-indigo-200"
                >
                  {copiedId === 'pitch' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedId === 'pitch' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">{tailored.recruiterPitch}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
