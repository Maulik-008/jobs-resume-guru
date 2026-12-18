import type {
  CertificationItem,
  ContactInfo,
  EducationItem,
  ExperienceItem,
  ParsedContext,
  ProjectItem,
  SkillGroup,
} from '../../types/resume';
import { extractCatalogSkills } from '../engine/keywords';
import { stripMarkdownFormatting } from '../exporters/textSanitizer';

function emptyContact(): ContactInfo {
  return {
    name: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    website: '',
    headline: '',
  };
}

function makeId(prefix: string, index: number): string {
  return `${prefix}-${index + 1}`;
}

function extractInlineContactField(line: string, contact: ContactInfo): boolean {
  const emailMatch = line.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  if (emailMatch && !contact.email) contact.email = emailMatch[1];

  const phoneMatch = line.match(/(\+?\d[\d\s\-().]{7,}\d)/);
  if (phoneMatch && !contact.phone && !/20\d{2}\s*-\s*20\d{2}/.test(line)) {
    contact.phone = phoneMatch[1].trim();
  }

  const linkedinMatch = line.match(/((?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s|),]+)/i);
  if (linkedinMatch && !contact.linkedin) contact.linkedin = linkedinMatch[1];

  const githubMatch = line.match(/((?:https?:\/\/)?(?:www\.)?github\.com\/[^\s|),]+)/i);
  if (githubMatch && !contact.github) contact.github = githubMatch[1];

  const kvMatch = line.match(/^(?:-|\*)?\s*\*{0,2}(name|email|phone|location|city|linkedin|github|website|portfolio|headline|title)\*{0,2}\s*[:：]\s*(.+)$/i);
  if (kvMatch) {
    const key = kvMatch[1].toLowerCase();
    const val = stripMarkdownFormatting(kvMatch[2]);
    if (key === 'name') contact.name = val;
    else if (key === 'email') contact.email = val;
    else if (key === 'phone') contact.phone = val;
    else if (key === 'location' || key === 'city') contact.location = val;
    else if (key === 'linkedin') contact.linkedin = val;
    else if (key === 'github') contact.github = val;
    else if (key === 'website' || key === 'portfolio') contact.website = val;
    else if (key === 'headline' || key === 'title') contact.headline = val;
    return true;
  }

  const urlMatch = line.match(/(https?:\/\/[^\s|),]+)/i);
  if (urlMatch && !urlMatch[1].includes('linkedin.com') && !urlMatch[1].includes('github.com') && !contact.website) {
    contact.website = urlMatch[1];
  }

  return Boolean(emailMatch || linkedinMatch || githubMatch);
}

function parseHeaderCompanyRole(heading: string): { role: string; company: string; date: string; location: string } {
  let clean = stripMarkdownFormatting(heading).replace(/^#+\s*/, '').trim();
  let date = '';
  let location = '';

  const parenDate = clean.match(/\(([^)]*(?:19|20)\d{2}[^)]*)\)\s*$/);
  if (parenDate) {
    date = parenDate[1].trim();
    clean = clean.slice(0, parenDate.index).trim();
  }

  const parts = clean.split(/\s+\|\s+/);
  if (parts.length >= 2) {
    const main = parts[0];
    const rest = parts.slice(1);
    for (const seg of rest) {
      if (/(?:19|20)\d{2}|present|current/i.test(seg) && !date) {
        date = seg.trim();
      } else if (!location) {
        location = seg.trim();
      }
    }
    clean = main;
  }

  const atSplit = clean.split(/\s+(?:@|at)\s+/i);
  if (atSplit.length === 2) {
    return { role: atSplit[0].trim(), company: atSplit[1].trim(), date, location };
  }

  const dashSplit = clean.split(/\s+[—–-]\s+/);
  if (dashSplit.length >= 2) {
    return {
      role: dashSplit[0].trim(),
      company: dashSplit.slice(1).join(' - ').trim(),
      date,
      location,
    };
  }

  const commaSplit = clean.split(/,\s+/);
  if (commaSplit.length === 2) {
    return { role: commaSplit[0].trim(), company: commaSplit[1].trim(), date, location };
  }

  return { role: clean, company: '', date, location };
}

function parseDateRange(dateText: string): { startDate: string; endDate: string } {
  const cleaned = stripMarkdownFormatting(dateText).trim();
  const rangeMatch = cleaned.match(/^(.+?)\s*(?:-|–|—|to)\s*(.+)$/i);
  if (rangeMatch) {
    return { startDate: rangeMatch[1].trim(), endDate: rangeMatch[2].trim() };
  }
  return { startDate: cleaned, endDate: '' };
}

function classifySection(heading: string): string {
  const h = heading.toLowerCase();
  if (/summary|about|profile|overview|bio|background/.test(h)) return 'summary';
  if (/target|preference|goal|looking for/.test(h)) return 'targets';
  if (/experience|work|employment|career|history|roles/.test(h)) return 'experience';
  if (/project|portfolio|open source|side project/.test(h)) return 'projects';
  if (/education|academic|university|degree/.test(h)) return 'education';
  if (/skill|tech|stack|competenc|tools|languages/.test(h)) return 'skills';
  if (/certif|licen|credential/.test(h)) return 'certifications';
  if (/award|honor|achiev|publication|patent/.test(h)) return 'awards';
  if (/rule|guardrail|constraint|do not|never|instruction/.test(h)) return 'constraints';
  if (/contact|header|personal/.test(h)) return 'contact';
  return 'other';
}

export function parseContextMarkdown(markdown: string): ParsedContext {
  const contact = emptyContact();
  const summaryLines: string[] = [];
  const targetRoles: string[] = [];
  const experiences: ExperienceItem[] = [];
  const projects: ProjectItem[] = [];
  const education: EducationItem[] = [];
  const skillGroups: SkillGroup[] = [];
  const certifications: CertificationItem[] = [];
  const awards: string[] = [];
  const constraints: string[] = [];

  // Strip optional YAML frontmatter and capture keys if present
  let body = markdown;
  const fmMatch = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (fmMatch) {
    for (const line of fmMatch[1].split(/\r?\n/)) {
      extractInlineContactField(line, contact);
    }
    body = markdown.slice(fmMatch[0].length);
  }

  const lines = body.split(/\r?\n/);
  let currentSection = 'header';
  let currentExp: ExperienceItem | null = null;
  let currentProj: ProjectItem | null = null;
  let currentEdu: EducationItem | null = null;

  const flushSubItems = () => {
    if (currentExp) {
      if (currentExp.technologies.length === 0) {
        currentExp.technologies = extractCatalogSkills(currentExp.bullets.join(' '));
      }
      experiences.push(currentExp);
      currentExp = null;
    }
    if (currentProj) {
      if (currentProj.technologies.length === 0) {
        currentProj.technologies = extractCatalogSkills(currentProj.bullets.join(' '));
      }
      projects.push(currentProj);
      currentProj = null;
    }
    if (currentEdu) {
      education.push(currentEdu);
      currentEdu = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // H1 heading: usually user's full name
    if (/^#\s+/.test(line) && !/^##/.test(line)) {
      const h1 = stripMarkdownFormatting(line.replace(/^#\s+/, ''));
      if (!contact.name && !/context|profile|resume|background/i.test(h1)) {
        contact.name = h1;
      }
      continue;
    }

    // H2 heading: major section
    if (/^##\s+/.test(line) && !/^###/.test(line)) {
      flushSubItems();
      const headingText = stripMarkdownFormatting(line.replace(/^##\s+/, ''));
      currentSection = classifySection(headingText);
      continue;
    }

    // H3 heading: sub-item inside experience / projects / education / skills
    if (/^###\s+/.test(line)) {
      const subText = line.replace(/^###\s+/, '').trim();
      if (currentSection === 'experience') {
        flushSubItems();
        const parsed = parseHeaderCompanyRole(subText);
        const dates = parseDateRange(parsed.date);
        currentExp = {
          id: makeId('exp', experiences.length),
          role: parsed.role,
          company: parsed.company,
          location: parsed.location,
          startDate: dates.startDate,
          endDate: dates.endDate,
          bullets: [],
          technologies: [],
        };
        continue;
      }
      if (currentSection === 'projects') {
        flushSubItems();
        const clean = stripMarkdownFormatting(subText);
        const urlMatch = subText.match(/(https?:\/\/[^\s)]+)/);
        const parts = clean.split(/\s+\|\s+|\s+[—–-]\s+/);
        currentProj = {
          id: makeId('proj', projects.length),
          name: parts[0]?.trim() || clean,
          subtitle: parts.slice(1).join(' — ').trim(),
          url: urlMatch ? urlMatch[1] : '',
          date: '',
          bullets: [],
          technologies: [],
        };
        continue;
      }
      if (currentSection === 'education') {
        flushSubItems();
        const clean = stripMarkdownFormatting(subText);
        const parts = clean.split(/\s+\|\s+|\s+[—–-]\s+/);
        currentEdu = {
          id: makeId('edu', education.length),
          degree: parts[0]?.trim() || clean,
          institution: parts[1]?.trim() || '',
          location: '',
          date: parts[2]?.trim() || '',
          gpa: '',
          highlights: [],
        };
        continue;
      }
      if (currentSection === 'skills') {
        skillGroups.push({
          category: stripMarkdownFormatting(subText),
          items: [],
        });
        continue;
      }
    }

    // Header or explicit contact section
    if (currentSection === 'header' || currentSection === 'contact') {
      const matched = extractInlineContactField(line, contact);
      if (!matched && currentSection === 'header' && !line.startsWith('-') && !line.startsWith('*')) {
        if (!contact.headline && line.length < 120) {
          contact.headline = stripMarkdownFormatting(line);
        } else {
          summaryLines.push(stripMarkdownFormatting(line));
        }
      }
      continue;
    }

    if (currentSection === 'summary') {
      summaryLines.push(stripMarkdownFormatting(line.replace(/^[-*]\s+/, '')));
      continue;
    }

    if (currentSection === 'targets') {
      const items = line
        .replace(/^[-*•]\s+/, '')
        .split(/[,|]/)
        .map((s) => stripMarkdownFormatting(s))
        .filter(Boolean);
      targetRoles.push(...items);
      continue;
    }

    if (currentSection === 'experience') {
      if (!currentExp) {
        // Handle bold header without ###
        const boldHeader = line.match(/^\*\*(.+?)\*\*(.*)$/);
        if (boldHeader) {
          const parsed = parseHeaderCompanyRole(`${boldHeader[1]} ${boldHeader[2]}`);
          const dates = parseDateRange(parsed.date);
          currentExp = {
            id: makeId('exp', experiences.length),
            role: parsed.role,
            company: parsed.company,
            location: parsed.location,
            startDate: dates.startDate,
            endDate: dates.endDate,
            bullets: [],
            technologies: [],
          };
          continue;
        }
      }
      if (currentExp) {
        if (/^[-*•]\s+/.test(line)) {
          const bullet = stripMarkdownFormatting(line.replace(/^[-*•]\s+/, ''));
          if (/^(tech|stack|technologies|tools)\s*:/i.test(bullet)) {
            const techText = bullet.replace(/^[^:]+:\s*/, '');
            currentExp.technologies.push(
              ...techText.split(/[,;]/).map((s) => s.trim()).filter(Boolean)
            );
          } else {
            currentExp.bullets.push(bullet);
          }
        } else if (/^(tech|stack|technologies|tools)\s*:/i.test(stripMarkdownFormatting(line))) {
          const techText = stripMarkdownFormatting(line).replace(/^[^:]+:\s*/, '');
          currentExp.technologies.push(
            ...techText.split(/[,;]/).map((s) => s.trim()).filter(Boolean)
          );
        } else if (!currentExp.startDate && /(?:19|20)\d{2}|present/i.test(line)) {
          const parts = stripMarkdownFormatting(line).split(/\s*\|\s*/);
          const dates = parseDateRange(parts[0] || line);
          currentExp.startDate = dates.startDate;
          currentExp.endDate = dates.endDate;
          if (parts[1] && !currentExp.location) currentExp.location = parts[1].trim();
        } else if (!currentExp.company && line.length < 100) {
          currentExp.company = stripMarkdownFormatting(line);
        }
      }
      continue;
    }

    if (currentSection === 'projects') {
      if (!currentProj && /^\*\*(.+?)\*\*/.test(line)) {
        const clean = stripMarkdownFormatting(line);
        currentProj = {
          id: makeId('proj', projects.length),
          name: clean,
          subtitle: '',
          url: '',
          date: '',
          bullets: [],
          technologies: [],
        };
        continue;
      }
      if (currentProj) {
        if (/^[-*•]\s+/.test(line)) {
          const bullet = stripMarkdownFormatting(line.replace(/^[-*•]\s+/, ''));
          if (/^(tech|stack|technologies|tools)\s*:/i.test(bullet)) {
            currentProj.technologies.push(
              ...bullet.replace(/^[^:]+:\s*/, '').split(/[,;]/).map((s) => s.trim()).filter(Boolean)
            );
          } else {
            currentProj.bullets.push(bullet);
          }
        } else if (/^(tech|stack|technologies|tools)\s*:/i.test(stripMarkdownFormatting(line))) {
          currentProj.technologies.push(
            ...stripMarkdownFormatting(line).replace(/^[^:]+:\s*/, '').split(/[,;]/).map((s) => s.trim()).filter(Boolean)
          );
        } else if (/^(link|url|repo)\s*:/i.test(stripMarkdownFormatting(line))) {
          const urlMatch = line.match(/(https?:\/\/[^\s)]+)/);
          if (urlMatch) currentProj.url = urlMatch[1];
        } else if (!currentProj.subtitle && line.length < 140) {
          currentProj.subtitle = stripMarkdownFormatting(line);
        }
      }
      continue;
    }

    if (currentSection === 'education') {
      if (currentEdu) {
        if (/^[-*•]\s+/.test(line)) {
          const clean = stripMarkdownFormatting(line.replace(/^[-*•]\s+/, ''));
          if (/gpa/i.test(clean) && !currentEdu.gpa) {
            currentEdu.gpa = clean;
          } else {
            currentEdu.highlights.push(clean);
          }
        } else if (!currentEdu.date && /(?:19|20)\d{2}/.test(line)) {
          currentEdu.date = stripMarkdownFormatting(line);
        } else if (!currentEdu.institution) {
          currentEdu.institution = stripMarkdownFormatting(line);
        }
      } else {
        const clean = stripMarkdownFormatting(line.replace(/^[-*•]\s+/, ''));
        const parts = clean.split(/\s+\|\s+|\s+[—–-]\s+/);
        education.push({
          id: makeId('edu', education.length),
          degree: parts[0]?.trim() || clean,
          institution: parts[1]?.trim() || '',
          location: '',
          date: parts[2]?.trim() || '',
          gpa: '',
          highlights: [],
        });
      }
      continue;
    }

    if (currentSection === 'skills') {
      const clean = stripMarkdownFormatting(line.replace(/^[-*•]\s+/, ''));
      const colonIdx = clean.indexOf(':');
      if (colonIdx > 0 && colonIdx < 40) {
        const category = clean.slice(0, colonIdx).trim();
        const items = clean
          .slice(colonIdx + 1)
          .split(/[,;|]/)
          .map((s) => s.trim())
          .filter(Boolean);
        skillGroups.push({ category, items });
      } else {
        const items = clean.split(/[,;|]/).map((s) => s.trim()).filter(Boolean);
        if (skillGroups.length > 0) {
          skillGroups[skillGroups.length - 1].items.push(...items);
        } else {
          skillGroups.push({ category: 'Technical Skills', items });
        }
      }
      continue;
    }

    if (currentSection === 'certifications') {
      const clean = stripMarkdownFormatting(line.replace(/^[-*•]\s+/, ''));
      const parts = clean.split(/\s+\|\s+|\s+[—–-]\s+/);
      certifications.push({
        name: parts[0]?.trim() || clean,
        issuer: parts[1]?.trim() || '',
        date: parts[2]?.trim() || '',
      });
      continue;
    }

    if (currentSection === 'awards') {
      awards.push(stripMarkdownFormatting(line.replace(/^[-*•]\s+/, '')));
      continue;
    }

    if (currentSection === 'constraints') {
      constraints.push(stripMarkdownFormatting(line.replace(/^[-*•]\s+/, '')));
    }
  }

  flushSubItems();

  return {
    rawMarkdown: markdown,
    contact,
    summary: summaryLines.join(' ').trim(),
    targetRoles,
    experiences,
    projects,
    education,
    skillGroups,
    certifications,
    awards,
    constraints,
    allFactsText: markdown,
  };
}
