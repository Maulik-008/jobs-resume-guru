import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Building2,
  ClipboardPaste,
  Globe,
  MapPin,
  Radar,
  Sparkles,
} from 'lucide-react';
import type { JobPosting, ParsedContext, ParsedExistingResume } from '../types/resume';
import { computeATSScore } from '../lib/engine/localTailor';
import { buildJobPosting } from '../lib/parsers/jobExtractor';

interface JobScannerProps {
  job: JobPosting | null;
  context: ParsedContext;
  existingResume: ParsedExistingResume | null;
  onJobChange: (job: JobPosting) => void;
  onContinue: () => void;
}

const SAMPLE_JOB_DESCRIPTION = `Senior Full-Stack AI Engineer
Company: ApexFlow AI
Location: San Francisco, CA (Hybrid)

About the Role:
We are looking for a Senior Full-Stack AI Engineer to own our workflow orchestration platform and LLM developer tooling.

Responsibilities:
- Build low-latency React and TypeScript interfaces for real-time agent orchestration and observability.
- Design scalable backend APIs in Python (FastAPI) and Node.js backed by PostgreSQL and Redis.
- Architect production RAG pipelines, vector embeddings, and automated evaluation suites using OpenAI and Gemini models.
- Deploy containerized services on AWS with Docker, Kubernetes, and GitHub Actions CI/CD.

Requirements:
- 4+ years of production experience with TypeScript, React, and Python or Go.
- Strong experience with PostgreSQL, REST APIs or GraphQL, and distributed systems.
- Hands-on experience building LLM, RAG, or generative AI features in production.
- Familiarity with AWS, Docker, and automated testing (Playwright or Vitest).

Preferred:
- Experience with Kafka, Next.js, or open-source developer tools.`;

export const JobScanner: React.FC<JobScannerProps> = ({
  job,
  context,
  existingResume,
  onJobChange,
  onContinue,
}) => {
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [showManual, setShowManual] = useState(!job);
  const [manualTitle, setManualTitle] = useState(job?.title || '');
  const [manualCompany, setManualCompany] = useState(job?.company || '');
  const [manualText, setManualText] = useState(job?.rawText || '');

  const baselineAts = useMemo(() => {
    if (!job) return null;
    const text = existingResume?.rawText || context.rawMarkdown;
    return computeATSScore(text, job);
  }, [job, context.rawMarkdown, existingResume]);

  const handleScanCurrentTab = async () => {
    setScanning(true);
    setScanError('');
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
        const res = await chrome.runtime.sendMessage({ type: 'EXTRACT_ACTIVE_TAB_JOB' });
        if (res?.ok && res.job) {
          onJobChange(res.job);
          setManualTitle(res.job.title);
          setManualCompany(res.job.company);
          setManualText(res.job.rawText);
          setShowManual(false);
        } else {
          setScanError(res?.error || 'Could not extract job details from this tab.');
        }
      } else {
        setScanError('Tab scanning requires Chrome extension runtime. Use Paste JD or Sample JD below.');
      }
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Failed to scan tab.');
    } finally {
      setScanning(false);
    }
  };

  const applyManualJob = (title: string, company: string, text: string, source = 'Manual Paste') => {
    if (!text.trim()) {
      setScanError('Please paste a job description first.');
      return;
    }
    setScanError('');
    const parsed = buildJobPosting({
      title,
      company,
      rawText: text,
      source,
    });
    onJobChange(parsed);
    setShowManual(false);
  };

  return (
    <div className="space-y-3">
      {/* Pastel Stationery Job Capture Card */}
      <div className="rounded-2xl border border-[#D8D1F5] bg-gradient-to-br from-[#F3F0FC] via-[#FFFFFF] to-[#ECF6F0] p-3.5 shadow-xs">
        <div>
          <h2 className="font-editorial text-[13.5px] font-bold text-[#2B2623]">
            Read Job from Active Browser Tab
          </h2>
          <p className="mt-0.5 text-[11px] text-[#6B625A]">
            Works on LinkedIn, Greenhouse, Lever, Ashby, Indeed, Workday, or any career page.
          </p>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={handleScanCurrentTab}
            disabled={scanning}
            className="flex-1 min-w-[155px] flex items-center justify-center gap-1.5 rounded-xl bg-[#5B51A8] px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#4C4394] disabled:opacity-60 transition"
          >
            <Radar className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} />
            {scanning ? 'Reading Job Page...' : 'Scan Current Tab'}
          </button>
          <button
            onClick={() => setShowManual((v) => !v)}
            className="flex items-center gap-1 rounded-xl border border-[#E2D8C8] bg-white px-2.5 py-2 text-xs font-medium text-[#3D352E] hover:bg-[#FAF6EE]"
          >
            <ClipboardPaste className="h-3.5 w-3.5 text-[#9B4A27]" />
            {showManual ? 'Hide Paste' : 'Paste JD'}
          </button>
          <button
            onClick={() => {
              setManualTitle('Senior Full-Stack AI Engineer');
              setManualCompany('ApexFlow AI');
              setManualText(SAMPLE_JOB_DESCRIPTION);
              applyManualJob(
                'Senior Full-Stack AI Engineer',
                'ApexFlow AI',
                SAMPLE_JOB_DESCRIPTION,
                'Sample JD'
              );
            }}
            className="flex items-center gap-1 rounded-xl border border-[#BCE0CA] bg-[#E6F4EC] px-2.5 py-2 text-xs font-semibold text-[#225E40] hover:bg-[#D8EDE0]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Sample JD
          </button>
        </div>

        {scanError && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#F2BDBD] bg-[#FDEBEB] px-3 py-2 text-xs text-[#9C3333]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{scanError}</span>
          </div>
        )}
      </div>

      {/* Manual Paste Sheet */}
      {showManual && (
        <div className="paper-card rounded-2xl p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="Role title (e.g. Senior Engineer)"
              className="rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] px-2.5 py-1.5 text-xs text-[#2B2623] placeholder-[#A89E94] focus:border-[#7B6FD0] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={manualCompany}
              onChange={(e) => setManualCompany(e.target.value)}
              placeholder="Company name"
              className="rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] px-2.5 py-1.5 text-xs text-[#2B2623] placeholder-[#A89E94] focus:border-[#7B6FD0] focus:bg-white focus:outline-none"
            />
          </div>
          <textarea
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            rows={8}
            placeholder="Paste the full job description, responsibilities, and requirements here..."
            className="w-full rounded-xl border border-[#E2D8C8] bg-[#FCF9F3] p-2.5 text-xs text-[#2B2623] placeholder-[#A89E94] focus:border-[#7B6FD0] focus:bg-white focus:outline-none"
          />
          <button
            onClick={() => applyManualJob(manualTitle, manualCompany, manualText)}
            className="w-full rounded-xl bg-[#3D8B66] py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#337857] transition"
          >
            Analyze Job Description
          </button>
        </div>
      )}

      {/* Parsed Job Intelligence Card */}
      {job && (
        <div className="paper-card rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E2D8C8] bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-medium text-[#6B625A]">
                  <Globe className="h-2.5 w-2.5 text-[#5B51A8]" />
                  {job.source}
                </span>
                {baselineAts && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      baselineAts.overallScore >= 70
                        ? 'border-[#BCE0CA] bg-[#E6F4EC] text-[#225E40]'
                        : baselineAts.overallScore >= 45
                        ? 'border-[#EDE0A8] bg-[#FCF5DA] text-[#7A5912]'
                        : 'border-[#F2BDBD] bg-[#FDEBEB] text-[#9C3333]'
                    }`}
                  >
                    Baseline Match: {baselineAts.overallScore}%
                  </span>
                )}
              </div>
              <h3 className="mt-1.5 flex items-center gap-1.5 font-editorial text-sm font-bold text-[#2B2623] truncate">
                <Briefcase className="h-3.5 w-3.5 text-[#5B51A8] shrink-0" />
                <span className="truncate">{job.title}</span>
              </h3>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6B625A]">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {job.company}
                </span>
                {job.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {job.location}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={onContinue}
              className="shrink-0 rounded-xl bg-[#5B51A8] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#4C4394]"
            >
              Tailor →
            </button>
          </div>

          {job.requiredSkills.length > 0 && (
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8A7F75]">
                Required Skills Detected ({job.requiredSkills.length})
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {job.requiredSkills.map((skill) => {
                  const matched = baselineAts?.matchedKeywords.some(
                    (m) => m.toLowerCase() === skill.toLowerCase()
                  );
                  return (
                    <span
                      key={skill}
                      className={`rounded-lg px-2 py-0.5 text-[10.5px] font-medium border ${
                        matched
                          ? 'border-[#BCE0CA] bg-[#E6F4EC] text-[#225E40]'
                          : 'border-[#E6DDD0] bg-[#FAF6EE] text-[#524942]'
                      }`}
                    >
                      {matched ? '✓ ' : ''}
                      {skill}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {job.preferredSkills.length > 0 && (
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8A7F75]">
                Preferred / Bonus ({job.preferredSkills.length})
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {job.preferredSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-[#F3D2BE] bg-[#FCEFE7] px-2 py-0.5 text-[10.5px] text-[#8E4322]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          <details className="rounded-xl border border-[#E6DDD0] bg-[#FAF6EE] p-2.5">
            <summary className="cursor-pointer text-[11px] font-medium text-[#6B625A] hover:text-[#2B2623]">
              View captured job text ({job.rawText.length.toLocaleString()} chars)
            </summary>
            <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap text-[11px] text-[#3D352E] font-sans">
              {job.rawText}
            </pre>
          </details>
        </div>
      )}
    </div>
  );
};
