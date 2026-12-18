import { describe, expect, it } from 'vitest';
import { generateLocalTailoredResume } from '../src/lib/engine/localTailor';
import { generateDocxArrayBuffer, generateDocxBlob } from '../src/lib/exporters/docxExporter';
import { parseContextMarkdown } from '../src/lib/parsers/contextParser';
import { buildJobPosting } from '../src/lib/parsers/jobExtractor';
import { extractTextFromDocxArrayBuffer } from '../src/lib/parsers/resumeParser';
import { DEFAULT_TAILORING_OPTIONS, STARTER_CONTEXT_MD } from '../src/lib/storage/defaults';

describe('docxExporter & docx round-trip', () => {
  it('generates a valid .docx archive that parses back cleanly', async () => {
    const context = parseContextMarkdown(STARTER_CONTEXT_MD);
    const job = buildJobPosting({
      title: 'Full-Stack Engineer',
      company: 'CloudBurst',
      rawText: 'React, TypeScript, Node.js, PostgreSQL, Docker',
    });
    const tailored = generateLocalTailoredResume(context, null, job, DEFAULT_TAILORING_OPTIONS);

    const blob = await generateDocxBlob(tailored);
    expect(blob.size).toBeGreaterThan(500);

    const buffer = await generateDocxArrayBuffer(tailored);
    const extracted = await extractTextFromDocxArrayBuffer(buffer);
    expect(extracted).toContain('Alex Rivera');
    expect(extracted).toContain('NovaCloud Systems');
    expect(extracted).toContain('EXPERIENCE');
  });
});
