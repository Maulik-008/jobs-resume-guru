import { describe, expect, it } from 'vitest';
import { generateLocalTailoredResume } from '../src/lib/engine/localTailor';
import { parseContextMarkdown } from '../src/lib/parsers/contextParser';
import { buildJobPosting } from '../src/lib/parsers/jobExtractor';
import { parseExistingResumeText } from '../src/lib/parsers/resumeParser';
import {
  DEFAULT_TAILORING_OPTIONS,
  STARTER_CONTEXT_MD,
  STARTER_EXISTING_RESUME_TEX,
} from '../src/lib/storage/defaults';

describe('localTailor', () => {
  it('tailors experience, projects, skills, and improves or matches ATS score truthfully', () => {
    const context = parseContextMarkdown(STARTER_CONTEXT_MD);
    const existing = parseExistingResumeText(STARTER_EXISTING_RESUME_TEX, 'resume.tex');
    const job = buildJobPosting({
      title: 'Senior AI & Full-Stack Engineer',
      company: 'VectorScale',
      rawText: `Requirements:
      - 4+ years building TypeScript, React, Python, FastAPI, and PostgreSQL systems.
      - Production experience with RAG, LLM, Embeddings, Docker, and AWS.
      - Experience with Rust or semantic search is a plus.`,
    });

    const tailored = generateLocalTailoredResume(context, existing, job, {
      ...DEFAULT_TAILORING_OPTIONS,
      pageBudget: 'one-page',
    });

    expect(tailored.company).toBe('VectorScale');
    expect(tailored.ats.overallScore).toBeGreaterThanOrEqual(75);
    expect(tailored.ats.matchedKeywords).toContain('TypeScript');
    expect(tailored.ats.matchedKeywords).toContain('RAG');
    expect(tailored.grounding.verified).toBe(true);

    // VectorPulse project mentions Rust & Embeddings, so it should rank strongly
    const includedProjects = tailored.projects.filter((p) => p.included);
    expect(includedProjects.some((p) => p.name === 'VectorPulse')).toBe(true);
  });
});
