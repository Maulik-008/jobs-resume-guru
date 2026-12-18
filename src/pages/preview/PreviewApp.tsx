import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Printer,
  Sparkles,
} from 'lucide-react';
import type { ResumeTemplateId, TailoredResume } from '../../types/resume';
import { ResumePreview } from '../../components/ResumePreview';
import { generateDocxBlob } from '../../lib/exporters/docxExporter';
import { generateStandaloneHtml } from '../../lib/exporters/htmlExporter';
import { generateLatex } from '../../lib/exporters/latexGenerator';
import { generateMarkdown } from '../../lib/exporters/markdownExporter';
import { slugifyFilename } from '../../lib/exporters/textSanitizer';
import { parseExistingResumeText } from '../../lib/parsers/resumeParser';
import { loadAppState, saveAppState, type StoredAppState } from '../../lib/storage/chromeStorage';

export const PreviewApp: React.FC = () => {
  const [state, setState] = useState<StoredAppState | null>(null);
  const [sideTab, setSideTab] = useState<'latex' | 'markdown' | 'diff'>('latex');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadAppState().then((s) => {
      setState(s);
      const params = new URLSearchParams(window.location.search);
      if (params.get('print') === '1' && s.activeTailored) {
        setTimeout(() => {
          window.print();
        }, 350);
      }
    });
  }, []);

  const activeProfile = useMemo(() => {
    if (!state) return null;
    return state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0];
  }, [state]);

  const parsedExisting = useMemo(() => {
    if (!activeProfile?.existingResumeText?.trim()) return null;
    return parseExistingResumeText(
      activeProfile.existingResumeText,
      activeProfile.existingResumeFileName,
      activeProfile.existingResumeFormat
    );
  }, [activeProfile]);

  const tailored: TailoredResume | null = state?.activeTailored || null;

  const latexSource = useMemo(() => {
    if (!tailored) return '';
    return generateLatex(tailored, parsedExisting);
  }, [tailored, parsedExisting]);

  const markdownSource = useMemo(() => {
    if (!tailored) return '';
    return generateMarkdown(tailored);
  }, [tailored]);

  const fileBase = tailored
    ? `${slugifyFilename(tailored.contact.name, 'resume')}-${slugifyFilename(
        tailored.company,
        'company'
      )}-${slugifyFilename(tailored.jobTitle, 'role')}`
    : 'resume';

  const updateTemplate = async (template: ResumeTemplateId) => {
    if (!state || !tailored) return;
    const nextState: StoredAppState = {
      ...state,
      activeTailored: { ...tailored, template },
      tailoringOptions: { ...state.tailoringOptions, template },
    };
    setState(nextState);
    await saveAppState(nextState);
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!state) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-sm text-slate-400">
        Loading Resume Studio...
      </div>
    );
  }

  if (!tailored) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-slate-950 text-center p-6">
        <Sparkles className="h-10 w-10 text-indigo-400 mb-3" />
        <h1 className="text-lg font-bold text-white">No Tailored Resume Generated Yet</h1>
        <p className="mt-1 text-sm text-slate-400 max-w-md">
          Open the Jobs Resume Guru side panel on any job posting, review your `context.md`, and click Generate Tailored Resume.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      {/* Studio Toolbar (hidden automatically when printing to PDF) */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur px-6 py-3">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">Resume Studio</span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                {tailored.ats.overallScore}% ATS Match
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {tailored.jobTitle} at {tailored.company}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={tailored.template}
              onChange={(e) => updateTemplate(e.target.value as ResumeTemplateId)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
            >
              <option value="jakes-classic">Jake&apos;s Classic LaTeX</option>
              <option value="modern-clean">Modern Clean</option>
              <option value="executive-impact">Executive Impact</option>
              <option value="preserve-latex" disabled={!parsedExisting?.latexPreamble}>
                Preserve My .tex Style
              </option>
            </select>

            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Printer className="h-3.5 w-3.5" />
              Save as PDF
            </button>

            <button
              onClick={() =>
                triggerDownload(
                  new Blob([latexSource], { type: 'application/x-tex;charset=utf-8' }),
                  `${fileBase}.tex`
                )
              }
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
            >
              <FileCode2 className="h-3.5 w-3.5 text-indigo-400" />
              Download .TEX
            </button>

            <button
              onClick={async () => {
                const blob = await generateDocxBlob(tailored);
                triggerDownload(blob, `${fileBase}.docx`);
              }}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" />
              .DOCX
            </button>

            <button
              onClick={() =>
                triggerDownload(
                  new Blob([markdownSource], { type: 'text/markdown;charset=utf-8' }),
                  `${fileBase}.md`
                )
              }
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
            >
              <FileText className="h-3.5 w-3.5 text-amber-400" />
              .MD
            </button>

            <button
              onClick={() =>
                triggerDownload(
                  new Blob([generateStandaloneHtml(tailored)], { type: 'text/html;charset=utf-8' }),
                  `${fileBase}.html`
                )
              }
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5 text-emerald-400" />
              .HTML
            </button>

            <form
              action="https://www.overleaf.com/docs"
              method="POST"
              target="_blank"
              className="inline"
            >
              <input type="hidden" name="snip" value={latexSource} />
              <input type="hidden" name="snip_name" value={`${fileBase}.tex`} />
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in Overleaf
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Split Studio */}
      <div className="mx-auto max-w-7xl p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 flex justify-center overflow-x-auto">
          <ResumePreview resume={tailored} scale={1} />
        </div>

        <aside className="no-print xl:col-span-4 rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-3 sticky top-20">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-900 p-1 border border-slate-800">
            {[
              { id: 'latex', label: 'LaTeX (.tex)' },
              { id: 'markdown', label: 'Markdown' },
              { id: 'diff', label: 'Original vs New' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSideTab(t.id as typeof sideTab)}
                className={`rounded-lg py-1.5 text-xs font-medium ${
                  sideTab === t.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {sideTab === 'latex' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Ready for pdflatex / Overleaf</span>
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(latexSource);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  }}
                  className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="max-h-[70vh] overflow-auto rounded-xl border border-slate-800 bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-emerald-200">
                {latexSource}
              </pre>
            </div>
          )}

          {sideTab === 'markdown' && (
            <pre className="max-h-[70vh] overflow-auto rounded-xl border border-slate-800 bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-200">
              {markdownSource}
            </pre>
          )}

          {sideTab === 'diff' && (
            <div className="space-y-3 max-h-[70vh] overflow-auto text-xs">
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
                <div className="font-semibold text-emerald-400 mb-1">Tailoring Rationale</div>
                <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[11.5px]">
                  {tailored.tailoringRationale.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
                <div className="font-semibold text-slate-200 mb-1">Original Uploaded Resume</div>
                <pre className="max-h-60 overflow-auto whitespace-pre-wrap font-mono text-[10.5px] text-slate-400">
                  {activeProfile?.existingResumeText || 'No existing resume uploaded yet.'}
                </pre>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
