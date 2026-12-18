import { describe, expect, it } from 'vitest';
import { parseContextMarkdown } from '../src/lib/parsers/contextParser';
import { STARTER_CONTEXT_MD } from '../src/lib/storage/defaults';

describe('parseContextMarkdown', () => {
  it('extracts contact info, roles, projects, skills, education, and guardrails from starter context.md', () => {
    const parsed = parseContextMarkdown(STARTER_CONTEXT_MD);

    expect(parsed.contact.name).toBe('Alex Rivera');
    expect(parsed.contact.email).toBe('alex.rivera@example.com');
    expect(parsed.contact.linkedin).toContain('linkedin.com/in/alex-rivera-dev');
    expect(parsed.contact.github).toContain('github.com/alexrivera');

    expect(parsed.experiences.length).toBe(3);
    expect(parsed.experiences[0].role).toBe('Senior Software Engineer');
    expect(parsed.experiences[0].company).toBe('NovaCloud Systems');
    expect(parsed.experiences[0].bullets.length).toBe(4);
    expect(parsed.experiences[0].technologies).toContain('TypeScript');

    expect(parsed.projects.length).toBe(2);
    expect(parsed.projects[0].name).toBe('ResumeCraft CLI');
    expect(parsed.projects[0].url).toContain('github.com/alexrivera/resumecraft');

    expect(parsed.skillGroups.length).toBe(4);
    expect(parsed.education.length).toBe(1);
    expect(parsed.certifications.length).toBe(1);
    expect(parsed.constraints.length).toBe(2);
  });

  it('supports YAML frontmatter and flexible headings', () => {
    const md = `---
name: Priya Nair
email: priya@example.io
location: Bengaluru, India
---

## About Me
Staff backend engineer specializing in distributed storage and Go.

## Work History
### Staff Engineer @ ScaleDB (2022 - Present)
- Built Raft-backed metadata cluster handling 250k QPS.

## Stack
- Languages: Go, Rust, SQL
`;
    const parsed = parseContextMarkdown(md);
    expect(parsed.contact.name).toBe('Priya Nair');
    expect(parsed.contact.email).toBe('priya@example.io');
    expect(parsed.summary).toContain('distributed storage');
    expect(parsed.experiences[0].role).toBe('Staff Engineer');
    expect(parsed.experiences[0].company).toBe('ScaleDB');
    expect(parsed.skillGroups[0].items).toEqual(['Go', 'Rust', 'SQL']);
  });
});
