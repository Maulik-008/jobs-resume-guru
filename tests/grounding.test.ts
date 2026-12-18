import { describe, expect, it } from 'vitest';
import { verifyGrounding } from '../src/lib/engine/grounding';
import { generateLocalTailoredResume } from '../src/lib/engine/localTailor';
import { parseContextMarkdown } from '../src/lib/parsers/contextParser';
import { buildJobPosting } from '../src/lib/parsers/jobExtractor';
import { DEFAULT_TAILORING_OPTIONS, STARTER_CONTEXT_MD } from '../src/lib/storage/defaults';

describe('verifyGrounding', () => {
  it('flags invented employers and newly introduced catalog skills', () => {
    const context = parseContextMarkdown(STARTER_CONTEXT_MD);
    const job = buildJobPosting({
      title: 'Staff Engineer',
      company: 'TestCo',
      rawText: 'TypeScript, React, Python',
    });
    const tailored = generateLocalTailoredResume(context, null, job, DEFAULT_TAILORING_OPTIONS);

    tailored.experiences[0] = {
      ...tailored.experiences[0],
      company: 'Fabricated Unicorn Corp',
      bullets: ['Built distributed pipelines in Elixir and Erlang with Terraform.'],
    };

    const report = verifyGrounding(tailored, context, null);
    expect(report.verified).toBe(false);
    expect(report.confidence).toBe('review-needed');
    expect(report.unverifiedClaims.some((c) => c.includes('Fabricated Unicorn Corp'))).toBe(true);
    expect(report.newTermsIntroduced).toContain('Terraform');
  });
});
