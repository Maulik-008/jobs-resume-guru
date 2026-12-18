import type { TailoredResume } from '../../types/resume';

export function generateMarkdown(resume: TailoredResume): string {
  const lines: string[] = [];
  const c = resume.contact;

  lines.push(`# ${c.name}`);
  if (c.headline) {
    lines.push(`**${c.headline}**`);
  }

  const contactBits = [c.location, c.email, c.phone, c.linkedin, c.github, c.website].filter(Boolean);
  if (contactBits.length > 0) {
    lines.push(contactBits.join(' | '));
  }

  if (resume.summary) {
    lines.push('', '## Summary', resume.summary);
  }

  const includedExp = resume.experiences.filter((e) => e.included);
  if (includedExp.length > 0) {
    lines.push('', '## Experience');
    for (const exp of includedExp) {
      const dates = [exp.startDate, exp.endDate].filter(Boolean).join(' – ');
      const header = [`### ${exp.role}`, exp.company].filter(Boolean).join(' — ');
      lines.push('', header);
      const sub = [dates, exp.location].filter(Boolean).join(' | ');
      if (sub) lines.push(`*${sub}*`);
      for (const b of exp.bullets) {
        lines.push(`- ${b}`);
      }
    }
  }

  const includedProj = resume.projects.filter((p) => p.included);
  if (includedProj.length > 0) {
    lines.push('', '## Projects');
    for (const proj of includedProj) {
      const header = [`### ${proj.name}`, proj.subtitle].filter(Boolean).join(' | ');
      lines.push('', header);
      if (proj.url) lines.push(proj.url);
      for (const b of proj.bullets) {
        lines.push(`- ${b}`);
      }
    }
  }

  if (resume.skillGroups.length > 0) {
    lines.push('', '## Technical Skills');
    for (const g of resume.skillGroups) {
      lines.push(`- **${g.category}:** ${g.items.join(', ')}`);
    }
  }

  if (resume.education.length > 0) {
    lines.push('', '## Education');
    for (const edu of resume.education) {
      const parts = [edu.degree, edu.institution, edu.date, edu.gpa].filter(Boolean);
      lines.push(`- **${parts[0] || 'Education'}**${parts.length > 1 ? ` — ${parts.slice(1).join(' | ')}` : ''}`);
    }
  }

  if (resume.certifications.length > 0 || resume.awards.length > 0) {
    lines.push('', '## Certifications & Achievements');
    for (const cert of resume.certifications) {
      lines.push(`- **${cert.name}**${cert.issuer ? ` — ${cert.issuer}` : ''}${cert.date ? ` (${cert.date})` : ''}`);
    }
    for (const award of resume.awards) {
      lines.push(`- ${award}`);
    }
  }

  return lines.join('\n').trim() + '\n';
}
