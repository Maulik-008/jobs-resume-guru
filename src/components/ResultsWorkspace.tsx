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
  ShieldAlert,
  ShieldCheck,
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
    triggerDownload(
      new Blob([latexSource], { type: 'application/x-tex;charset=utf-8' }),
      `${baseFileName}.tex`
    );
  };

  const downloadMd = () => {
    triggerDownload(
      new Blob([markdownSource], { type: 'text/markdown;charset=utf-8' }),
      `${baseFileName}.md`
    );
  };

  const downloadHtml = () => {
    const html = generateStandaloneHtml(tailored);
    triggerDownload(
      new Blob([html], { type: 'text/html;charset=utf-8' }),
      `${baseFileName}.html`
    );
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
      {/* Score & Export Stationery Header */}
      <div className="paper-card rounded-2xl p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-editorial text-xl font-extrabold text-[#235F42]">
                {tailored.ats.overallScore}%
              </span>
              <span className="text-xs font-semibold text-[#2B2623]">ATS Match</span>
              {delta !== 0 && (
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    delta > 0
                      ? 'border-[#BCE0CA] bg-[#E6F4EC] text-[#225E40]'
                      : 'border-[#E6DDD0] bg-[#FAF6EE] text-[#6B625A]'
                  }`}
                >
                  {delta > 0 ? `+${delta}%` : `${delta}%`} vs base
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
              {tailored.grounding.confidence === 'high' ? (
                <span className="inline-flex items-center gap-1 font-medium text-[#2A6F4D]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Fact-grounded in your context
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-[#8C6414]">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Review{' '}
                  {tailored.grounding.newTermsIntroduced.length +
                    tailored.grounding.unverifiedClaims.length}{' '}
                  note(s)
                </span>
              )}
            </div>
          </div>

          <button
            onClick={() => onOpenStudio(false)}
            className="flex items-center gap-1 rounded-xl border border-[#D4CCF3] bg-[#EFECFC] px-2.5 py-1.5 text-xs font-semibold text-[#463D94] hover:bg-[#E5E0FA]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Studio
          </button>
        </div>

        {/* Pastel Stationery Export Bar */}
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          <button
            onClick={() => onOpenStudio(true)}
            title="Open Print-Ready PDF Export"
            className="flex flex-col items-center justify-center rounded-xl bg-[#3D8B66] px-1.5 py-1.5 text-[10.5px] font-semibold text-white shadow-xs hover:bg-[#337857]"
          >
            <Printer className="h-3.5 w-3.5 mb-0.5" />
            PDF
          </button>
          <button
            onClick={downloadTex}
            title="Download LaTeX (.tex)"
            className="flex flex-col items-center justify-center rounded-xl border border-[#D4CCF3] bg-[#F4F1FD] px-1.5 py-1.5 text-[10.5px] font-semibold text-[#463D94] hover:bg-[#EAE4FB]"
          >
            <FileCode2 className="h-3.5 w-3.5 mb-0.5" />
            .TEX
          </button>
          <button
            onClick={downloadDocx}
            title="Download Word (.docx)"
            className="flex flex-col items-center justify-center rounded-xl border border-[#C3DCF0] bg-[#ECF5FC] px-1.5 py-1.5 text-[10.5px] font-semibold text-[#285E88] hover:bg-[#E0EFFA]"
          >
            <Download className="h-3.5 w-3.5 mb-0.5" />
            .DOCX
          </button>
          <button
            onClick={downloadMd}
            title="Download Markdown (.md)"
            className="flex flex-col items-center justify-center rounded-xl border border-[#EDE0A8] bg-[#FCF6DF] px-1.5 py-1.5 text-[10.5px] font-semibold text-[#7A5912] hover:bg-[#F9EFCC]"
          >
            <FileText className="h-3.5 w-3.5 mb-0.5" />
            .MD
          </button>
          <button
            onClick={downloadHtml}
            title="Download Standalone HTML"
            className="flex flex-col items-center justify-center rounded-xl border border-[#F3D2BE] bg-[#FCEFE7] px-1.5 py-1.5 text-[10.5px] font-semibold text-[#8E4322] hover:bg-[#FAE4D7]"
          >
            <Download className="h-3.5 w-3.5 mb-0.5" />
            .HTML
          </button>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-[#E4DAC9] bg-[#F0E9DD] p-1">
        {[
          { id: 'visual', label: 'Preview' },
          { id: 'latex', label: 'LaTeX' },
          { id: 'edit', label: 'Edit' },
          { id: 'ats', label: 'ATS & Pitch' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setViewTab(tab.id as typeof viewTab)}
            className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
              viewTab === tab.id
                ? 'bg-white text-[#463D94] shadow-xs'
                : 'text-[#6B625A] hover:text-[#2B2623]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {viewTab === 'visual' && (
        <div className="rounded-2xl border border-[#E2D8C8] bg-[#EFE8DC] p-3 overflow-x-auto flex justify-center">
          <ResumePreview resume={tailored} scale={0.42} />
        </div>
      )}

      {viewTab === 'latex' && (
        <div className="paper-card rounded-2xl p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-[11px] font-medium text-[#6B625A]">Compilable LaTeX Source</span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => copyText(latexSource, 'tex')}
                className="flex items-center gap-1 rounded-lg border border-[#E2D8C8] bg-[#FAF6EE] px-2 py-1 text-[11px] font-medium text-[#3D352E] hover:bg-[#F2ECE0]"
              >
                {copiedId === 'tex' ? (
                  <Check className="h-3 w-3 text-[#2A6F4D]" />
                ) : (
                  <Copy className="h-3 w-3 text-[#5B51A8]" />
                )}
                {copiedId === 'tex' ? 'Copied' : 'Copy .tex'}
              </button>
              <button
                onClick={downloadTex}
                className="flex items-center gap-1 rounded-lg border border-[#E2D8C8] bg-[#FAF6EE] px-2 py-1 text-[11px] font-medium text-[#3D352E] hover:bg-[#F2ECE0]"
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
                  className="flex items-center gap-1 rounded-lg bg-[#3D8B66] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#337857]"
                >
                  <ExternalLink className="h-3 w-3" />
                  Overleaf
                </button>
              </form>
            </div>
          </div>

          <pre className="max-h-96 overflow-auto rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] p-3 font-mono text-[10.5px] leading-relaxed text-[#254E3A]">
            {latexSource}
          </pre>
        </div>
      )}

      {viewTab === 'edit' && (
        <div className="space-y-2.5">
          <div className="paper-card rounded-2xl p-3 space-y-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A7F75]">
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
              className="w-full rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] px-2.5 py-1.5 text-xs text-[#2B2623] focus:border-[#7B6FD0] focus:bg-white focus:outline-none"
            />
            <textarea
              rows={3}
              value={tailored.summary}
              onChange={(e) => recomputeAndSave({ ...tailored, summary: e.target.value })}
              className="w-full rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] p-2.5 text-xs text-[#2B2623] focus:border-[#7B6FD0] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-[#524942]">Experience Selection</div>
            {tailored.experiences.map((exp, idx) => (
              <div key={exp.id} className="paper-card rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#2B2623] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={exp.included}
                      className="accent-[#5B51A8]"
                      onChange={(e) => {
                        const exps = [...tailored.experiences];
                        exps[idx] = { ...exp, included: e.target.checked };
                        recomputeAndSave({ ...tailored, experiences: exps });
                      }}
                    />
                    {exp.role} — {exp.company}
                  </label>
                  <span className="rounded-full bg-[#EFECFC] px-2 py-0.5 text-[10px] font-semibold text-[#463D94]">
                    Score {exp.relevanceScore}
                  </span>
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
                    className="w-full rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] p-2.5 text-[11px] text-[#2B2623] leading-relaxed focus:border-[#7B6FD0] focus:bg-white focus:outline-none"
                  />
                )}
              </div>
            ))}
          </div>

          {tailored.projects.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-[#524942]">Projects Selection</div>
              {tailored.projects.map((proj, idx) => (
                <div
                  key={proj.id}
                  className="paper-card rounded-2xl p-2.5 flex items-center justify-between"
                >
                  <label className="flex items-center gap-2 text-xs text-[#2B2623] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={proj.included}
                      className="accent-[#5B51A8]"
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
                  <span className="rounded-full bg-[#E6F4EC] px-2 py-0.5 text-[10px] font-semibold text-[#225E40]">
                    Score {proj.relevanceScore}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {viewTab === 'ats' && (
        <div className="space-y-2.5 text-xs">
          {/* Matched & Missing Keywords */}
          <div className="paper-card rounded-2xl p-3.5 space-y-2.5">
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#225E40]">
                Matched Keywords ({tailored.ats.matchedKeywords.length})
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {tailored.ats.matchedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-lg border border-[#BCE0CA] bg-[#E6F4EC] px-2 py-0.5 text-[10.5px] font-medium text-[#225E40]"
                  >
                    ✓ {kw}
                  </span>
                ))}
              </div>
            </div>

            {tailored.ats.missingKeywords.length > 0 && (
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#8C6414]">
                  Gap / Missing Keywords ({tailored.ats.missingKeywords.length})
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {tailored.ats.missingKeywords.slice(0, 12).map((kw) => (
                    <span
                      key={kw}
                      className="rounded-lg border border-[#EDE0A8] bg-[#FCF5DA] px-2 py-0.5 text-[10.5px] text-[#7A5912]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Grounding Check */}
          <div className="paper-card rounded-2xl p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[#2B2623]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#3D8B66]" />
              Truth &amp; Grounding Audit
            </div>
            {tailored.grounding.notes.map((n, i) => (
              <p key={i} className="text-[11px] text-[#524942]">
                {n}
              </p>
            ))}
            {tailored.grounding.unverifiedClaims.map((c, i) => (
              <p key={i} className="text-[11px] text-[#9C3333]">
                ⚠ {c}
              </p>
            ))}
          </div>

          {/* Tailoring Rationale */}
          <div className="paper-card rounded-2xl p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[#2B2623]">
              <Sparkles className="h-3.5 w-3.5 text-[#5B51A8]" />
              Why These Choices Were Made
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#524942]">
              {tailored.tailoringRationale.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>

          {/* Recruiter Pitch */}
          {tailored.recruiterPitch && (
            <div className="rounded-2xl border border-[#D8D1F5] bg-[#F4F1FD] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#463D94]">Quick Recruiter / Cover Note</span>
                <button
                  onClick={() => copyText(tailored.recruiterPitch, 'pitch')}
                  className="flex items-center gap-1 rounded-lg bg-white border border-[#D4CCF3] px-2 py-0.5 text-[11px] font-medium text-[#463D94] hover:bg-[#FAF8FF]"
                >
                  {copiedId === 'pitch' ? (
                    <Check className="h-3 w-3 text-[#2A6F4D]" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedId === 'pitch' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-[11px] text-[#3D352E] leading-relaxed">{tailored.recruiterPitch}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
