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
      <div className="flex h-screen items-center justify-center text-sm text-[#6B625A]">
        Loading Resume Studio...
      </div>
    );
  }

  if (!tailored) {
    return (
      <div className="flex h-screen flex-col items-center justify-center text-center p-6">
        <div className="rounded-2xl border border-[#D8D1F5] bg-[#EFECFC] p-3 mb-3">
          <Sparkles className="h-8 w-8 text-[#5B51A8]" />
        </div>
        <h1 className="font-editorial text-lg font-bold text-[#2B2623]">
          No Tailored Resume Generated Yet
        </h1>
        <p className="mt-1 text-sm text-[#6B625A] max-w-md">
          Open the Jobs Resume Guru side panel on any job posting, review your `context.md`, and click Generate Tailored Resume.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[#2B2623]">
      {/* Studio Toolbar (hidden automatically when printing to PDF) */}
      <header className="no-print sticky top-0 z-30 border-b border-[#E6DDD0] bg-[#FBF8F3]/95 backdrop-blur px-6 py-3">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-editorial text-base font-bold text-[#2B2623]">
                Resume Studio
              </span>
              <span className="rounded-full border border-[#BCE0CA] bg-[#E6F4EC] px-2.5 py-0.5 text-xs font-semibold text-[#225E40]">
                {tailored.ats.overallScore}% ATS Match
              </span>
            </div>
            <p className="text-xs text-[#6B625A]">
              {tailored.jobTitle} at {tailored.company}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={tailored.template}
              onChange={(e) => updateTemplate(e.target.value as ResumeTemplateId)}
              className="rounded-xl border border-[#E2D8C8] bg-white px-3 py-1.5 text-xs font-medium text-[#2B2623]"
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
              className="flex items-center gap-1.5 rounded-xl bg-[#3D8B66] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#337857]"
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
              className="flex items-center gap-1.5 rounded-xl border border-[#D4CCF3] bg-[#F4F1FD] px-3 py-1.5 text-xs font-semibold text-[#463D94] hover:bg-[#EAE4FB]"
            >
              <FileCode2 className="h-3.5 w-3.5" />
              Download .TEX
            </button>

            <button
              onClick={async () => {
                const blob = await generateDocxBlob(tailored);
                triggerDownload(blob, `${fileBase}.docx`);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-[#C3DCF0] bg-[#ECF5FC] px-3 py-1.5 text-xs font-semibold text-[#285E88] hover:bg-[#E0EFFA]"
            >
              <Download className="h-3.5 w-3.5" />
              .DOCX
            </button>

            <button
              onClick={() =>
                triggerDownload(
                  new Blob([markdownSource], { type: 'text/markdown;charset=utf-8' }),
                  `${fileBase}.md`
                )
              }
              className="flex items-center gap-1.5 rounded-xl border border-[#EDE0A8] bg-[#FCF6DF] px-3 py-1.5 text-xs font-semibold text-[#7A5912] hover:bg-[#F9EFCC]"
            >
              <FileText className="h-3.5 w-3.5" />
              .MD
            </button>

            <button
              onClick={() =>
                triggerDownload(
                  new Blob([generateStandaloneHtml(tailored)], { type: 'text/html;charset=utf-8' }),
                  `${fileBase}.html`
                )
              }
              className="flex items-center gap-1.5 rounded-xl border border-[#F3D2BE] bg-[#FCEFE7] px-3 py-1.5 text-xs font-semibold text-[#8E4322] hover:bg-[#FAE4D7]"
            >
              <Download className="h-3.5 w-3.5" />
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
                className="flex items-center gap-1.5 rounded-xl bg-[#5B51A8] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#4C4394]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in Overleaf
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Split Drafting Desk */}
      <div className="mx-auto max-w-7xl p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 flex justify-center overflow-x-auto">
          <ResumePreview resume={tailored} scale={1} />
        </div>

        <aside className="no-print paper-card xl:col-span-4 rounded-2xl p-4 space-y-3 sticky top-20">
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#E4DAC9] bg-[#F0E9DD] p-1">
            {[
              { id: 'latex', label: 'LaTeX (.tex)' },
              { id: 'markdown', label: 'Markdown' },
              { id: 'diff', label: 'Original vs New' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSideTab(t.id as typeof sideTab)}
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                  sideTab === t.id
                    ? 'bg-white text-[#463D94] shadow-xs'
                    : 'text-[#6B625A] hover:text-[#2B2623]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {sideTab === 'latex' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#6B625A]">Ready for pdflatex / Overleaf</span>
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(latexSource);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  }}
                  className="flex items-center gap-1 rounded-lg border border-[#E2D8C8] bg-[#FAF6EE] px-2.5 py-1 text-xs font-medium text-[#3D352E] hover:bg-[#F2ECE0]"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#2A6F4D]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#5B51A8]" />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="max-h-[70vh] overflow-auto rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] p-3 font-mono text-[11px] leading-relaxed text-[#254E3A]">
                {latexSource}
              </pre>
            </div>
          )}

          {sideTab === 'markdown' && (
            <pre className="max-h-[70vh] overflow-auto rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] p-3 font-mono text-[11px] leading-relaxed text-[#2B2623]">
              {markdownSource}
            </pre>
          )}

          {sideTab === 'diff' && (
            <div className="space-y-3 max-h-[70vh] overflow-auto text-xs">
              <div className="rounded-xl border border-[#BCE0CA] bg-[#E6F4EC] p-3">
                <div className="font-semibold text-[#225E40] mb-1">Tailoring Rationale</div>
                <ul className="list-disc pl-4 space-y-1 text-[#2A523D] text-[11.5px]">
                  {tailored.tailoringRationale.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-[#E2D8C8] bg-[#FAF6EE] p-3">
                <div className="font-semibold text-[#2B2623] mb-1">Original Uploaded Resume</div>
                <pre className="max-h-60 overflow-auto whitespace-pre-wrap font-mono text-[10.5px] text-[#6B625A]">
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
