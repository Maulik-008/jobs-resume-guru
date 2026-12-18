import { describe, expect, it } from 'vitest';
import {
  detectResumeFormat,
  parseExistingResumeText,
} from '../src/lib/parsers/resumeParser';
import { STARTER_EXISTING_RESUME_TEX } from '../src/lib/storage/defaults';

describe('resumeParser', () => {
  it('detects LaTeX format and extracts preamble, experience, and education', () => {
    const format = detectResumeFormat('my_cv.tex', STARTER_EXISTING_RESUME_TEX);
    expect(format).toBe('latex');

    const parsed = parseExistingResumeText(STARTER_EXISTING_RESUME_TEX, 'my_cv.tex');
    expect(parsed.format).toBe('latex');
    expect(parsed.latexPreamble).toContain('\\documentclass[letterpaper,11pt]{article}');
    expect(parsed.latexPreamble).toContain('\\newcommand{\\resumeSubheading}');
    expect(parsed.contact.name).toBe('Alex Rivera');
    expect(parsed.contact.email).toBe('alex.rivera@example.com');
    expect(parsed.experiences.length).toBe(2);
    expect(parsed.experiences[0].role).toBe('Senior Software Engineer');
    expect(parsed.experiences[0].company).toBe('NovaCloud Systems');
    expect(parsed.experiences[0].bullets[0]).toContain('42%');
    expect(parsed.education.length).toBe(1);
    expect(parsed.education[0].institution).toBe('University of Texas at Austin');
  });

  it('parses markdown/plain-text resumes cleanly', () => {
    const txt = `Jordan Lee
jordan@dev.org | San Diego, CA

EXPERIENCE
Backend Engineer | CloudCore | 2021 - 2024
- Built FastAPI microservices with PostgreSQL and Redis.

SKILLS
Languages: Python, TypeScript, SQL
`;
    const parsed = parseExistingResumeText(txt, 'resume.txt');
    expect(parsed.format).toBe('text');
    expect(parsed.contact.name).toBe('Jordan Lee');
    expect(parsed.contact.email).toBe('jordan@dev.org');
    expect(parsed.experiences.length).toBe(1);
    expect(parsed.experiences[0].bullets[0]).toContain('FastAPI');
    expect(parsed.skillGroups[0].items).toContain('Python');
  });
});
