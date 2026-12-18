import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileCode2,
  FileText,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { ExistingResumeFormat, UserProfile } from '../types/resume';
import { parseContextMarkdown } from '../lib/parsers/contextParser';
import {
  detectResumeFormat,
  extractTextFromDocxArrayBuffer,
  extractTextFromPdfArrayBuffer,
  parseExistingResumeText,
} from '../lib/parsers/resumeParser';
import { createBlankContextTemplate, STARTER_CONTEXT_MD } from '../lib/storage/defaults';

interface ContextEditorProps {
  profile: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onContinue: () => void;
}

export const ContextEditor: React.FC<ContextEditorProps> = ({
  profile,
  onUpdateProfile,
  onContinue,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'context' | 'existing'>('context');
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');
  const contextInputRef = useRef<HTMLInputElement | null>(null);
  const resumeInputRef = useRef<HTMLInputElement | null>(null);

  const parsedContext = useMemo(
    () => parseContextMarkdown(profile.contextMarkdown),
    [profile.contextMarkdown]
  );

  const parsedResume = useMemo(
    () =>
      profile.existingResumeText.trim()
        ? parseExistingResumeText(
            profile.existingResumeText,
            profile.existingResumeFileName,
            profile.existingResumeFormat
          )
        : null,
    [profile.existingResumeText, profile.existingResumeFileName, profile.existingResumeFormat]
  );

  const totalBullets = parsedContext.experiences.reduce((acc, e) => acc + e.bullets.length, 0);
  const totalSkills = parsedContext.skillGroups.reduce((acc, g) => acc + g.items.length, 0);

  const handleContextUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const text = await file.text();
      onUpdateProfile({ contextMarkdown: text });
      setUploadStatus(`Loaded ${file.name} (${text.length.toLocaleString()} chars)`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to read context file.');
    }
    e.target.value = '';
  };

  const handleExistingResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploadStatus('Parsing resume file...');
    try {
      const lower = file.name.toLowerCase();
      let extractedText = '';
      let format: ExistingResumeFormat = 'text';

      if (lower.endsWith('.pdf')) {
        const buf = await file.arrayBuffer();
        extractedText = await extractTextFromPdfArrayBuffer(buf);
        format = 'pdf';
      } else if (lower.endsWith('.docx')) {
        const buf = await file.arrayBuffer();
        extractedText = await extractTextFromDocxArrayBuffer(buf);
        format = 'docx';
      } else {
        extractedText = await file.text();
        format = detectResumeFormat(file.name, extractedText);
      }

      onUpdateProfile({
        existingResumeText: extractedText,
        existingResumeFileName: file.name,
        existingResumeFormat: format,
      });
      setUploadStatus(`Imported ${file.name} as ${format.toUpperCase()}`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to parse uploaded resume.');
      setUploadStatus('');
    }
    e.target.value = '';
  };

  const downloadContextMd = () => {
    const blob = new Blob([profile.contextMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'context.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      {/* Warm Cotton Summary Card */}
      <div className="paper-card rounded-2xl p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#BCE0CA] bg-[#E6F4EC] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#235F42]">
              <CheckCircle2 className="h-3 w-3" />
              Background Knowledge Ready
            </div>
            <p className="mt-1.5 font-editorial text-[13.5px] font-bold text-[#2B2623] truncate">
              {parsedContext.contact.name || 'Unnamed Candidate'}
            </p>
            {parsedContext.contact.headline && (
              <p className="text-[11px] text-[#6B625A] truncate">{parsedContext.contact.headline}</p>
            )}
          </div>
          <button
            onClick={onContinue}
            className="shrink-0 rounded-xl bg-[#5B51A8] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#4C4394] transition"
          >
            Next: Job →
          </button>
        </div>

        {/* Pastel Stationery Stat Tiles */}
        <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
          <div className="rounded-xl border border-[#D8D1F5] bg-[#EFECFC] px-2 py-1.5">
            <div className="text-sm font-bold text-[#43398C]">{parsedContext.experiences.length}</div>
            <div className="text-[10px] font-medium text-[#6056A8]">Roles</div>
          </div>
          <div className="rounded-xl border border-[#F3D2BE] bg-[#FCEFE7] px-2 py-1.5">
            <div className="text-sm font-bold text-[#944724]">{totalBullets}</div>
            <div className="text-[10px] font-medium text-[#AD5E3A]">Bullets</div>
          </div>
          <div className="rounded-xl border border-[#BFE0CD] bg-[#E7F4EC] px-2 py-1.5">
            <div className="text-sm font-bold text-[#225E40]">{parsedContext.projects.length}</div>
            <div className="text-[10px] font-medium text-[#367555]">Projects</div>
          </div>
          <div className="rounded-xl border border-[#EDE0A8] bg-[#FCF5DA] px-2 py-1.5">
            <div className="text-sm font-bold text-[#7A5912]">{totalSkills}</div>
            <div className="text-[10px] font-medium text-[#916E22]">Skills</div>
          </div>
        </div>

        {parsedContext.constraints.length > 0 && (
          <div className="mt-2.5 rounded-xl border border-[#EEDFA6] bg-[#FCF6DF] px-2.5 py-1.5 text-[11px] text-[#6E5112]">
            <strong>Guardrails active:</strong> {parsedContext.constraints[0]}
          </div>
        )}
      </div>

      {/* Sub-tabs: Master Context MD vs Existing Resume */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#E4DAC9] bg-[#F0E9DD] p-1">
        <button
          onClick={() => setActiveSubTab('context')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
            activeSubTab === 'context'
              ? 'bg-white text-[#463D94] shadow-xs'
              : 'text-[#6B625A] hover:text-[#2B2623]'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          1. Context (.md)
        </button>
        <button
          onClick={() => setActiveSubTab('existing')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
            activeSubTab === 'existing'
              ? 'bg-white text-[#463D94] shadow-xs'
              : 'text-[#6B625A] hover:text-[#2B2623]'
          }`}
        >
          <FileCode2 className="h-3.5 w-3.5" />
          2. Existing Resume
        </button>
      </div>

      {uploadStatus && (
        <div className="rounded-xl border border-[#BCE0CA] bg-[#E6F4EC] px-3 py-1.5 text-xs font-medium text-[#225E40]">
          {uploadStatus}
        </div>
      )}
      {uploadError && (
        <div className="flex items-start gap-2 rounded-xl border border-[#F2BDBD] bg-[#FDEBEB] px-3 py-2 text-xs text-[#9C3333]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{uploadError}</span>
        </div>
      )}

      {activeSubTab === 'context' ? (
        <div className="paper-card rounded-2xl p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-[11px] font-medium text-[#6B625A]">
              Master background sheet (<code className="text-[#463D94]">context.md</code>)
            </span>
            <div className="flex items-center gap-1">
              <input
                ref={contextInputRef}
                type="file"
                accept=".md,.markdown,.txt"
                className="hidden"
                onChange={handleContextUpload}
              />
              <button
                onClick={() => contextInputRef.current?.click()}
                className="flex items-center gap-1 rounded-lg border border-[#E2D8C8] bg-[#FAF6EE] px-2 py-1 text-[11px] font-medium text-[#3D352E] hover:bg-[#F2ECE0]"
              >
                <Upload className="h-3 w-3 text-[#5B51A8]" />
                Upload .md
              </button>
              <button
                onClick={() => onUpdateProfile({ contextMarkdown: createBlankContextTemplate() })}
                className="rounded-lg border border-[#E2D8C8] bg-[#FAF6EE] px-2 py-1 text-[11px] font-medium text-[#3D352E] hover:bg-[#F2ECE0]"
              >
                Blank
              </button>
              <button
                onClick={() => onUpdateProfile({ contextMarkdown: STARTER_CONTEXT_MD })}
                title="Load rich example context.md"
                className="flex items-center gap-1 rounded-lg border border-[#D4CCF3] bg-[#EFECFC] px-2 py-1 text-[11px] font-semibold text-[#463D94] hover:bg-[#E5E0FA]"
              >
                <Sparkles className="h-3 w-3" />
                Sample
              </button>
              <button
                onClick={downloadContextMd}
                title="Download context.md"
                className="rounded-lg border border-[#E2D8C8] bg-[#FAF6EE] p-1 text-[#524942] hover:bg-[#F2ECE0]"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <textarea
            value={profile.contextMarkdown}
            onChange={(e) => onUpdateProfile({ contextMarkdown: e.target.value })}
            rows={15}
            spellCheck={false}
            placeholder="# Your Name&#10;Email: ...&#10;## Experience&#10;### Role — Company | Dates"
            className="w-full rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] p-3 font-mono text-[11.5px] leading-relaxed text-[#2B2623] placeholder-[#A89E94] focus:border-[#7B6FD0] focus:bg-white focus:outline-none"
          />
        </div>
      ) : (
        <div className="paper-card rounded-2xl p-3 space-y-2.5">
          <div className="rounded-xl border border-dashed border-[#D6C9B6] bg-[#FAF6EE] p-3.5 text-center">
            <input
              ref={resumeInputRef}
              type="file"
              accept=".tex,.latex,.pdf,.docx,.md,.txt"
              className="hidden"
              onChange={handleExistingResumeUpload}
            />
            <p className="text-xs font-semibold text-[#2B2623]">
              Upload your existing resume (`.tex`, `.pdf`, `.docx`, `.md`, `.txt`)
            </p>
            <p className="mt-0.5 text-[11px] text-[#6B625A]">
              Upload a `.tex` file to preserve your custom LaTeX preamble &amp; macros.
            </p>
            <div className="mt-2.5 flex justify-center gap-2">
              <button
                onClick={() => resumeInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-xl bg-[#5B51A8] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#4C4394]"
              >
                <Upload className="h-3.5 w-3.5" />
                Choose Resume File
              </button>
              {profile.existingResumeText && (
                <button
                  onClick={() =>
                    onUpdateProfile({
                      existingResumeText: '',
                      existingResumeFileName: '',
                      existingResumeFormat: 'text',
                    })
                  }
                  className="rounded-xl border border-[#E2D8C8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#6B625A] hover:bg-[#F5EFE6]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {parsedResume && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="rounded-full border border-[#D4CCF3] bg-[#EFECFC] px-2.5 py-0.5 text-[#463D94] font-semibold">
                {profile.existingResumeFileName || 'pasted-resume'} ({parsedResume.format.toUpperCase()})
              </span>
              {parsedResume.latexPreamble && (
                <span className="rounded-full border border-[#BCE0CA] bg-[#E6F4EC] px-2.5 py-0.5 text-[#225E40] font-medium">
                  LaTeX Preamble Preserved
                </span>
              )}
              <span className="text-[#6B625A]">
                {parsedResume.experiences.length} roles • {parsedResume.education.length} education
              </span>
            </div>
          )}

          <textarea
            value={profile.existingResumeText}
            onChange={(e) => {
              const val = e.target.value;
              onUpdateProfile({
                existingResumeText: val,
                existingResumeFormat: detectResumeFormat(
                  profile.existingResumeFileName || 'pasted.txt',
                  val
                ),
              });
            }}
            rows={12}
            spellCheck={false}
            placeholder="Or paste your existing LaTeX (.tex), Markdown, or plain-text resume directly here..."
            className="w-full rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] p-3 font-mono text-[11.5px] leading-relaxed text-[#2B2623] placeholder-[#A89E94] focus:border-[#7B6FD0] focus:bg-white focus:outline-none"
          />
        </div>
      )}
    </div>
  );
};
