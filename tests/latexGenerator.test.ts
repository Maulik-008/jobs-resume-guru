import { describe, expect, it } from 'vitest';
import { generateLocalTailoredResume } from '../src/lib/engine/localTailor';
import { generateLatex } from '../src/lib/exporters/latexGenerator';
import { parseContextMarkdown } from '../src/lib/parsers/contextParser';
import { buildJobPosting } from '../src/lib/parsers/jobExtractor';
import { parseExistingResumeText } from '../src/lib/parsers/resumeParser';
import {
  DEFAULT_TAILORING_OPTIONS,
  STARTER_CONTEXT_MD,
  STARTER_EXISTING_RESUME_TEX,
} from '../src/lib/storage/defaults';

describe('latexGenerator', () => {
  it('generates valid escaped Jake classic LaTeX output', () => {
    const context = parseContextMarkdown(STARTER_CONTEXT_MD);
    const existing = parseExistingResumeText(STARTER_EXISTING_RESUME_TEX, 'resume.tex');
    const job = buildJobPosting({
      title: 'Senior Full-Stack Engineer',
      company: 'Acme & Co',
      rawText: 'Need TypeScript, React, Python, PostgreSQL, AWS.',
    });

    const tailored = generateLocalTailoredResume(context, existing, job, {
      ...DEFAULT_TAILORING_OPTIONS,
      template: 'jakes-classic',
    });
    const tex = generateLatex(tailored, existing);

    expect(tex).toContain('\\documentclass[letterpaper,11pt]{article}');
    expect(tex).toContain('\\begin{document}');
    expect(tex).toContain('\\end{document}');
    expect(tex).toContain('Alex Rivera');
    // Percentages and dollars should be escaped in LaTeX
    expect(tex).toContain('42\\%');
    expect(tex).toContain('\\$420M+');
  });

  it('preserves user custom preamble when preserve-latex template is chosen', () => {
    const customTex = `\\documentclass[10pt]{article}
\\newcommand{\\myCustomMarker}{1}
\\begin{document}
\\section{Experience}
\\end{document}`;
    const existing = parseExistingResumeText(customTex, 'custom.tex');
    const context = parseContextMarkdown(STARTER_CONTEXT_MD);
    const job = buildJobPosting({
      title: 'Platform Engineer',
      company: 'Beta',
      rawText: 'Python, AWS, Docker',
    });

    const tailored = generateLocalTailoredResume(context, existing, job, {
      ...DEFAULT_TAILORING_OPTIONS,
      template: 'preserve-latex',
    });
    const out = generateLatex(tailored, existing);
    expect(out).toContain('\\newcommand{\\myCustomMarker}{1}');
    expect(out).toContain('\\begin{document}');
    expect(out).toContain('Alex Rivera');
  });
});
