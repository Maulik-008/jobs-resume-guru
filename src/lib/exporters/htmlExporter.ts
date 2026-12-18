import type { TailoredResume } from '../../types/resume';
import { escapeHtml, normalizeUrl } from './textSanitizer';

export function generateStandaloneHtml(resume: TailoredResume): string {
  const c = resume.contact;
  const isModern = resume.template === 'modern-clean';
  const isExec = resume.template === 'executive-impact';

  const accent = isModern ? '#1e3a8a' : isExec ? '#0f172a' : '#111827';
  const fontFamily = isModern
    ? `'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif`
    : `'Georgia', 'Times New Roman', serif`;

  const contactItems: string[] = [];
  if (c.location) contactItems.push(escapeHtml(c.location));
  if (c.phone) contactItems.push(escapeHtml(c.phone));
  if (c.email) contactItems.push(`<a href="mailto:${escapeHtml(c.email)}">${escapeHtml(c.email)}</a>`);
  if (c.linkedin) {
    const label = c.linkedin.replace(/^https?:\/\/(www\.)?/i, '');
    contactItems.push(`<a href="${escapeHtml(normalizeUrl(c.linkedin))}">${escapeHtml(label)}</a>`);
  }
  if (c.github) {
    const label = c.github.replace(/^https?:\/\/(www\.)?/i, '');
    contactItems.push(`<a href="${escapeHtml(normalizeUrl(c.github))}">${escapeHtml(label)}</a>`);
  }
  if (c.website) {
    const label = c.website.replace(/^https?:\/\/(www\.)?/i, '');
    contactItems.push(`<a href="${escapeHtml(normalizeUrl(c.website))}">${escapeHtml(label)}</a>`);
  }

  const includedExp = resume.experiences.filter((e) => e.included);
  const includedProj = resume.projects.filter((p) => p.included);

  const expHtml = includedExp
    .map(
      (exp) => `
      <div class="entry">
        <div class="entry-row">
          <span class="entry-title">${escapeHtml(exp.role)}</span>
          <span class="entry-date">${escapeHtml([exp.startDate, exp.endDate].filter(Boolean).join(' – '))}</span>
        </div>
        <div class="entry-row sub">
          <span>${escapeHtml(exp.company)}</span>
          <span>${escapeHtml(exp.location)}</span>
        </div>
        ${
          exp.bullets.length > 0
            ? `<ul>${exp.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
            : ''
        }
      </div>`
    )
    .join('');

  const projHtml = includedProj
    .map(
      (proj) => `
      <div class="entry">
        <div class="entry-row">
          <span class="entry-title">${escapeHtml(proj.name)}${
        proj.subtitle ? ` <span class="muted">| ${escapeHtml(proj.subtitle)}</span>` : ''
      }</span>
          <span class="entry-date">${
            proj.url
              ? `<a href="${escapeHtml(normalizeUrl(proj.url))}">Link</a>`
              : escapeHtml(proj.date)
          }</span>
        </div>
        ${
          proj.bullets.length > 0
            ? `<ul>${proj.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
            : ''
        }
      </div>`
    )
    .join('');

  const skillsHtml = resume.skillGroups
    .map(
      (g) =>
        `<div class="skill-line"><strong>${escapeHtml(g.category)}:</strong> ${escapeHtml(
          g.items.join(', ')
        )}</div>`
    )
    .join('');

  const eduHtml = resume.education
    .map(
      (edu) => `
      <div class="entry compact">
        <div class="entry-row">
          <span class="entry-title">${escapeHtml(edu.institution || edu.degree)}</span>
          <span class="entry-date">${escapeHtml(edu.location)}</span>
        </div>
        <div class="entry-row sub">
          <span>${escapeHtml(edu.degree)}${edu.gpa ? ` (${escapeHtml(edu.gpa)})` : ''}</span>
          <span>${escapeHtml(edu.date)}</span>
        </div>
      </div>`
    )
    .join('');

  const certHtml =
    resume.certifications.length > 0 || resume.awards.length > 0
      ? `<ul>
          ${resume.certifications
            .map(
              (cert) =>
                `<li><strong>${escapeHtml(cert.name)}</strong>${
                  cert.issuer ? ` — ${escapeHtml(cert.issuer)}` : ''
                }${cert.date ? ` (${escapeHtml(cert.date)})` : ''}</li>`
            )
            .join('')}
          ${resume.awards.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}
        </ul>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(c.name)} - ${escapeHtml(resume.jobTitle)}</title>
  <style>
    @page { size: letter; margin: 0.45in 0.52in; }
    * { box-sizing: border-box; }
    body {
      font-family: ${fontFamily};
      color: #111827;
      margin: 0;
      padding: 0.45in 0.52in;
      line-height: 1.32;
      font-size: 10pt;
      background: #ffffff;
    }
    @media print {
      body { padding: 0; }
    }
    header { text-align: center; margin-bottom: 10px; }
    h1 {
      margin: 0;
      font-size: 20pt;
      letter-spacing: 0.03em;
      color: ${accent};
      font-variant: ${isModern ? 'normal' : 'small-caps'};
    }
    .headline { font-size: 9.5pt; color: #374151; margin-top: 2px; font-style: italic; }
    .contact { font-size: 9pt; margin-top: 4px; color: #1f2937; }
    .contact a { color: #1f2937; text-decoration: underline; }
    h2 {
      font-size: 10.5pt;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: ${accent};
      border-bottom: 1.2px solid ${accent};
      margin: 10px 0 5px 0;
      padding-bottom: 1px;
    }
    .summary { margin: 0 0 6px 0; font-size: 9.5pt; }
    .entry { margin-bottom: 6px; }
    .entry.compact { margin-bottom: 3px; }
    .entry-row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
    .entry-title { font-weight: 700; font-size: 10pt; }
    .entry-date { font-size: 9pt; color: #374151; white-space: nowrap; }
    .entry-row.sub { font-style: italic; font-size: 9.2pt; color: #374151; }
    .muted { font-weight: 400; color: #4b5563; font-style: italic; }
    ul { margin: 3px 0 4px 16px; padding: 0; }
    li { margin-bottom: 2px; font-size: 9.4pt; }
    .skill-line { font-size: 9.4pt; margin-bottom: 2px; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(c.name)}</h1>
    ${c.headline ? `<div class="headline">${escapeHtml(c.headline)}</div>` : ''}
    ${contactItems.length > 0 ? `<div class="contact">${contactItems.join(' &nbsp;|&nbsp; ')}</div>` : ''}
  </header>
  ${resume.summary ? `<h2>Summary</h2><p class="summary">${escapeHtml(resume.summary)}</p>` : ''}
  ${includedExp.length > 0 ? `<h2>Experience</h2>${expHtml}` : ''}
  ${includedProj.length > 0 ? `<h2>Projects</h2>${projHtml}` : ''}
  ${resume.skillGroups.length > 0 ? `<h2>Technical Skills</h2>${skillsHtml}` : ''}
  ${resume.education.length > 0 ? `<h2>Education</h2>${eduHtml}` : ''}
  ${certHtml ? `<h2>Certifications &amp; Achievements</h2>${certHtml}` : ''}
</body>
</html>`;
}
