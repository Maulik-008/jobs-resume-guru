import { describe, expect, it } from 'vitest';
import { parseJobFromDocument } from '../src/lib/parsers/jobExtractor';

describe('jobExtractor', () => {
  it('extracts structured JobPosting data from JSON-LD schema', () => {
    const doc = new DOMParser().parseFromString(
      `<!doctype html>
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "JobPosting",
              "title": "Staff Platform Engineer",
              "hiringOrganization": { "name": "Orbital Systems" },
              "employmentType": "FULL_TIME",
              "jobLocation": {
                "address": { "addressLocality": "Seattle", "addressRegion": "WA" }
              },
              "description": "<p>Requirements:</p><ul><li>5+ years with Go, Kubernetes, Terraform, and AWS.</li><li>Experience with Kafka and PostgreSQL.</li></ul>"
            }
          </script>
        </head>
        <body><h1>Fallback Heading</h1></body>
      </html>`,
      'text/html'
    );

    const job = parseJobFromDocument(doc, 'https://boards.greenhouse.io/orbital/jobs/123');
    expect(job.title).toBe('Staff Platform Engineer');
    expect(job.company).toBe('Orbital Systems');
    expect(job.location).toBe('Seattle, WA');
    expect(job.source).toBe('Greenhouse');
    expect(job.requiredSkills).toContain('Go');
    expect(job.requiredSkills).toContain('Kubernetes');
    expect(job.requiredSkills).toContain('Terraform');
    expect(job.requiredSkills).toContain('AWS');
  });

  it('falls back to semantic selectors when JSON-LD is absent', () => {
    const doc = new DOMParser().parseFromString(
      `<!doctype html>
      <html>
        <head><meta property="og:site_name" content="Vortex Labs" /></head>
        <body>
          <main>
            <h1>Frontend Engineer (React / TypeScript)</h1>
            <p>Requirements: Strong React, TypeScript, Next.js, GraphQL, and Playwright testing.</p>
          </main>
        </body>
      </html>`,
      'text/html'
    );

    const job = parseJobFromDocument(doc, 'https://vortexlabs.com/careers/fe');
    expect(job.title).toBe('Frontend Engineer (React / TypeScript)');
    expect(job.company).toBe('Vortex Labs');
    expect(job.requiredSkills).toContain('React');
    expect(job.requiredSkills).toContain('TypeScript');
    expect(job.requiredSkills).toContain('Playwright');
  });
});
