import JSZip from 'jszip';
import type {
  CertificationItem,
  ContactInfo,
  EducationItem,
  ExistingResumeFormat,
  ExperienceItem,
  ParsedExistingResume,
  ProjectItem,
  SkillGroup,
} from '../../types/resume';
import { extractCatalogSkills } from '../engine/keywords';
import { stripMarkdownFormatting } from '../exporters/textSanitizer';

export function detectResumeFormat(fileName: string, content: string): ExistingResumeFormat {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.tex') || lower.endsWith('.latex')) return 'latex';
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.docx')) return 'docx';
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) return 'markdown';
  if (/\\documentclass|\\begin\{document\}|\\section\{/.test(content)) return 'latex';
  if (/^#{1,3}\s+/m.test(content)) return 'markdown';
  return 'text';
}

function unescapeLatexText(tex: string): string {
  return tex
    .replace(/\\href\{[^}]*\}\{([^}]*)\}/g, '$1')
    .replace(/\\textbf\{([^}]*)\}/g, '$1')
    .replace(/\\textit\{([^}]*)\}/g, '$1')
    .replace(/\\emph\{([^}]*)\}/g, '$1')
    .replace(/\\underline\{([^}]*)\}/g, '$1')
    .replace(/\\small\b|\\footnotesize\b|\\large\b|\\Large\b|\\Huge\b|\\scshape\b|\\bfseries\b/g, '')
    .replace(/\\&/g, '&')
    .replace(/\\%/g, '%')
    .replace(/\\\$/g, '$')
    .replace(/\\_/g, '_')
    .replace(/\\#/g, '#')
    .replace(/--+/g, '-')
    .replace(/\\\\/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLatexComments(tex: string): string {
  return tex
    .split(/\r?\n/)
    .map((line) => {
      // Remove unescaped % comments
      return line.replace(/(^|[^\\])%.*$/, '$1');
    })
    .join('\n');
}

function extractBraceGroups(str: string, startIdx: number, count: number): { groups: string[]; nextIdx: number } {
  const groups: string[] = [];
  let idx = startIdx;
  for (let g = 0; g < count; g++) {
    while (idx < str.length && /\s/.test(str[idx])) idx++;
    if (str[idx] !== '{') break;
    let depth = 0;
    const contentStart = idx + 1;
    while (idx < str.length) {
      if (str[idx] === '{' && str[idx - 1] !== '\\') depth++;
      else if (str[idx] === '}' && str[idx - 1] !== '\\') {
        depth--;
        if (depth === 0) {
          groups.push(str.slice(contentStart, idx));
          idx++;
          break;
        }
      }
      idx++;
    }
  }
  return { groups, nextIdx: idx };
}

function extractLatexBullets(block: string): string[] {
  const bullets: string[] = [];
  const itemMatches = [...block.matchAll(/\\(?:resumeItem|item)\b/g)];
  for (let i = 0; i < itemMatches.length; i++) {
    let idx = (itemMatches[i].index ?? 0) + itemMatches[i][0].length;
    while (idx < block.length && /\s/.test(block[idx])) idx++;
    let rawBullet = '';
    if (block[idx] === '{') {
      const { groups } = extractBraceGroups(block, idx, 1);
      rawBullet = groups[0] || '';
    } else {
      const nextBoundary =
        i + 1 < itemMatches.length ? (itemMatches[i + 1].index ?? block.length) : block.length;
      const slice = block.slice(idx, nextBoundary);
      rawBullet = slice.split(/\r?\n|\\end\{/)[0] || '';
    }
    const clean = unescapeLatexText(rawBullet);
    if (clean.length > 3) {
      bullets.push(clean);
    }
  }
  return bullets;
}

function parseLatexResume(rawTex: string, fileName: string): ParsedExistingResume {
  const beginDocIdx = rawTex.indexOf('\\begin{document}');
  const endDocIdx = rawTex.indexOf('\\end{document}');
  const latexPreamble = beginDocIdx >= 0 ? rawTex.slice(0, beginDocIdx) : '';

  const customCmdMatches = latexPreamble.match(/\\(?:newcommand|renewcommand|def)\b[^\n]*(?:\n[^\n\\]*)*?/g) || [];
  const latexCustomCommands = customCmdMatches.join('\n');

  const docBody = stripLatexComments(
    beginDocIdx >= 0
      ? rawTex.slice(beginDocIdx + '\\begin{document}'.length, endDocIdx >= 0 ? endDocIdx : undefined)
      : rawTex
  );

  const contact: Partial<ContactInfo> = {};
  const emailM = docBody.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  if (emailM) contact.email = emailM[1];
  const liM = docBody.match(/((?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s}|\\]+)/i);
  if (liM) contact.linkedin = liM[1];
  const ghM = docBody.match(/((?:https?:\/\/)?(?:www\.)?github\.com\/[^\s}|\\]+)/i);
  if (ghM) contact.github = ghM[1];
  const phoneM = docBody.match(/(\+?\d[\d\s\-().]{7,}\d)/);
  if (phoneM) contact.phone = phoneM[1].trim();

  // Attempt to grab name from \Huge or \Large or \textbf near top before first \section
  const firstSecIdx = docBody.search(/\\section\*?\{/);
  const headerChunk = firstSecIdx >= 0 ? docBody.slice(0, firstSecIdx) : docBody.slice(0, 600);
  const nameMatch = headerChunk.match(/\\(?:Huge|LARGE|Large)\s*(?:\\scshape\s*)?([^}\n\\]{2,60})/);
  if (nameMatch) {
    contact.name = unescapeLatexText(nameMatch[1]);
  }

  // Split sections
  const sectionRegex = /\\section\*?\{([^}]+)\}/g;
  const matches = [...docBody.matchAll(sectionRegex)];
  const sectionOrder: string[] = [];
  const experiences: ExperienceItem[] = [];
  const projects: ProjectItem[] = [];
  const education: EducationItem[] = [];
  const skillGroups: SkillGroup[] = [];
  const certifications: CertificationItem[] = [];
  let summary = '';

  for (let i = 0; i < matches.length; i++) {
    const secTitle = unescapeLatexText(matches[i][1]);
    sectionOrder.push(secTitle);
    const start = (matches[i].index ?? 0) + matches[i][0].length;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? docBody.length) : docBody.length;
    const secBody = docBody.slice(start, end);
    const lowerTitle = secTitle.toLowerCase();

    if (/summary|profile|objective|about/.test(lowerTitle)) {
      summary = unescapeLatexText(secBody);
      continue;
    }

    if (/experience|work|employment/.test(lowerTitle)) {
      const subMatches = [...secBody.matchAll(/\\resumeSubheading\b|\\cventry\b/g)];
      if (subMatches.length > 0) {
        for (let j = 0; j < subMatches.length; j++) {
          const cmdStart = (subMatches[j].index ?? 0) + subMatches[j][0].length;
          const { groups, nextIdx } = extractBraceGroups(secBody, cmdStart, 4);
          const blockEnd = j + 1 < subMatches.length ? (subMatches[j + 1].index ?? secBody.length) : secBody.length;
          const block = secBody.slice(nextIdx, blockEnd);
          const bullets = extractLatexBullets(block);
          const [roleOrInst, dateStr, companyOrSub, loc] = groups.map(unescapeLatexText);
          const dates = (dateStr || '').split(/\s*(?:-|–|—)\s*/);
          experiences.push({
            id: `tex-exp-${experiences.length + 1}`,
            role: roleOrInst || '',
            company: companyOrSub || '',
            location: loc || '',
            startDate: dates[0]?.trim() || dateStr || '',
            endDate: dates[1]?.trim() || '',
            bullets,
            technologies: extractCatalogSkills(bullets.join(' ')),
          });
        }
      } else {
        // Generic LaTeX items
        const bullets = [...secBody.matchAll(/\\item\s+([^\n]+)/g)]
          .map((m) => unescapeLatexText(m[1]))
          .filter(Boolean);
        if (bullets.length > 0) {
          experiences.push({
            id: 'tex-exp-1',
            role: 'Experience Highlights',
            company: '',
            location: '',
            startDate: '',
            endDate: '',
            bullets,
            technologies: extractCatalogSkills(bullets.join(' ')),
          });
        }
      }
      continue;
    }

    if (/project/.test(lowerTitle)) {
      const projMatches = [...secBody.matchAll(/\\resumeProjectHeading\b|\\resumeSubheading\b/g)];
      if (projMatches.length > 0) {
        for (let j = 0; j < projMatches.length; j++) {
          const isProjHeading = projMatches[j][0].includes('ProjectHeading');
          const cmdStart = (projMatches[j].index ?? 0) + projMatches[j][0].length;
          const { groups, nextIdx } = extractBraceGroups(secBody, cmdStart, isProjHeading ? 2 : 4);
          const blockEnd = j + 1 < projMatches.length ? (projMatches[j + 1].index ?? secBody.length) : secBody.length;
          const block = secBody.slice(nextIdx, blockEnd);
          const bullets = extractLatexBullets(block);
          const rawHeader = groups[0] || '';
          const parts = unescapeLatexText(rawHeader).split('|');
          projects.push({
            id: `tex-proj-${projects.length + 1}`,
            name: parts[0]?.trim() || 'Project',
            subtitle: parts.slice(1).join(' | ').trim(),
            url: '',
            date: unescapeLatexText(groups[1] || ''),
            bullets,
            technologies: extractCatalogSkills(`${rawHeader} ${bullets.join(' ')}`),
          });
        }
      }
      continue;
    }

    if (/education/.test(lowerTitle)) {
      const eduMatches = [...secBody.matchAll(/\\resumeSubheading\b/g)];
      for (const m of eduMatches) {
        const { groups } = extractBraceGroups(secBody, (m.index ?? 0) + m[0].length, 4);
        const [inst, loc, deg, date] = groups.map(unescapeLatexText);
        education.push({
          id: `tex-edu-${education.length + 1}`,
          institution: inst || '',
          location: loc || '',
          degree: deg || '',
          date: date || '',
          gpa: '',
          highlights: [],
        });
      }
      continue;
    }

    if (/skill|technolog|tools/.test(lowerTitle)) {
      const lines = secBody.split(/\\\\|\r?\n/).map(unescapeLatexText).filter((l) => l.length > 2);
      for (const line of lines) {
        const colonIdx = line.indexOf(':');
        if (colonIdx > 0 && colonIdx < 35) {
          skillGroups.push({
            category: line.slice(0, colonIdx).trim(),
            items: line.slice(colonIdx + 1).split(/[,;]/).map((s) => s.trim()).filter(Boolean),
          });
        } else {
          const items = line.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
          if (items.length > 0) {
            skillGroups.push({ category: 'Technical Skills', items });
          }
        }
      }
      continue;
    }

    if (/certif|award/.test(lowerTitle)) {
      const items = secBody.split(/\\item|\\\\|\r?\n/).map(unescapeLatexText).filter((l) => l.length > 3);
      for (const item of items) {
        certifications.push({ name: item, issuer: '', date: '' });
      }
    }
  }

  return {
    rawText: rawTex,
    fileName,
    format: 'latex',
    latexPreamble,
    latexCustomCommands,
    contact,
    summary,
    experiences,
    projects,
    education,
    skillGroups,
    certifications,
    sectionOrder,
  };
}

function parsePlainOrMarkdownResume(
  rawText: string,
  fileName: string,
  format: ExistingResumeFormat
): ParsedExistingResume {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const contact: Partial<ContactInfo> = {};
  const emailM = rawText.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  if (emailM) contact.email = emailM[1];
  const liM = rawText.match(/((?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s|),]+)/i);
  if (liM) contact.linkedin = liM[1];
  const ghM = rawText.match(/((?:https?:\/\/)?(?:www\.)?github\.com\/[^\s|),]+)/i);
  if (ghM) contact.github = ghM[1];
  const phoneM = rawText.match(/(\+?\d[\d\s\-().]{7,}\d)/);
  if (phoneM) contact.phone = phoneM[1].trim();

  if (lines[0] && lines[0].length < 60 && !/@/.test(lines[0])) {
    contact.name = stripMarkdownFormatting(lines[0].replace(/^#+\s*/, ''));
  }

  const sectionOrder: string[] = [];
  const experiences: ExperienceItem[] = [];
  const projects: ProjectItem[] = [];
  const education: EducationItem[] = [];
  const skillGroups: SkillGroup[] = [];
  const certifications: CertificationItem[] = [];
  let summary = '';

  const sectionHeadingRegex = /^(?:#{1,3}\s+([A-Za-z &/]+)|([A-Z][A-Z\s&/]{3,35}))$/;
  let section = 'header';
  let activeExp: ExperienceItem | null = null;
  let activeProj: ProjectItem | null = null;

  const flush = () => {
    if (activeExp) {
      activeExp.technologies = extractCatalogSkills(activeExp.bullets.join(' '));
      experiences.push(activeExp);
      activeExp = null;
    }
    if (activeProj) {
      activeProj.technologies = extractCatalogSkills(activeProj.bullets.join(' '));
      projects.push(activeProj);
      activeProj = null;
    }
  };

  for (const line of lines.slice(1)) {
    const clean = stripMarkdownFormatting(line);
    const secM = line.match(sectionHeadingRegex);
    if (secM) {
      const heading = (secM[1] || secM[2] || '').trim();
      if (/summary|profile|experience|work|project|skill|education|certif|award|about/i.test(heading)) {
        flush();
        sectionOrder.push(heading);
        section = heading.toLowerCase();
        continue;
      }
    }

    if (/summary|profile|about/.test(section)) {
      summary = summary ? `${summary} ${clean}` : clean;
      continue;
    }

    if (/experience|work|employment/.test(section)) {
      if (/^[-*•▪◦]\s*/.test(line)) {
        if (!activeExp) {
          activeExp = {
            id: `res-exp-${experiences.length + 1}`,
            role: 'Experience',
            company: '',
            location: '',
            startDate: '',
            endDate: '',
            bullets: [],
            technologies: [],
          };
        }
        activeExp.bullets.push(clean.replace(/^[-*•▪◦]\s*/, '').trim());
      } else {
        // Possible role / company line
        if (activeExp && activeExp.bullets.length === 0 && !activeExp.company) {
          activeExp.company = clean;
        } else {
          flush();
          const parts = clean.split(/\s+\|\s+|\s+[—–-]\s+|\s+@\s+/);
          activeExp = {
            id: `res-exp-${experiences.length + 1}`,
            role: parts[0]?.trim() || clean,
            company: parts[1]?.trim() || '',
            location: '',
            startDate: parts[2]?.trim() || '',
            endDate: '',
            bullets: [],
            technologies: [],
          };
        }
      }
      continue;
    }

    if (/project/.test(section)) {
      if (/^[-*•▪◦]\s*/.test(line)) {
        if (!activeProj) {
          activeProj = {
            id: `res-proj-${projects.length + 1}`,
            name: 'Project',
            subtitle: '',
            url: '',
            date: '',
            bullets: [],
            technologies: [],
          };
        }
        activeProj.bullets.push(clean.replace(/^[-*•▪◦]\s*/, '').trim());
      } else {
        flush();
        const parts = clean.split(/\s+\|\s+|\s+[—–-]\s+/);
        activeProj = {
          id: `res-proj-${projects.length + 1}`,
          name: parts[0]?.trim() || clean,
          subtitle: parts.slice(1).join(' — '),
          url: '',
          date: '',
          bullets: [],
          technologies: [],
        };
      }
      continue;
    }

    if (/education/.test(section)) {
      const parts = clean.replace(/^[-*•]\s*/, '').split(/\s+\|\s+|\s+[—–-]\s+/);
      education.push({
        id: `res-edu-${education.length + 1}`,
        institution: parts[0]?.trim() || clean,
        degree: parts[1]?.trim() || '',
        location: '',
        date: parts[2]?.trim() || '',
        gpa: '',
        highlights: [],
      });
      continue;
    }

    if (/skill|tech|tools/.test(section)) {
      const normalized = clean.replace(/^[-*•]\s*/, '');
      const colonIdx = normalized.indexOf(':');
      if (colonIdx > 0 && colonIdx < 35) {
        skillGroups.push({
          category: normalized.slice(0, colonIdx).trim(),
          items: normalized.slice(colonIdx + 1).split(/[,;|]/).map((s) => s.trim()).filter(Boolean),
        });
      } else {
        skillGroups.push({
          category: 'Skills',
          items: normalized.split(/[,;|]/).map((s) => s.trim()).filter(Boolean),
        });
      }
      continue;
    }

    if (/certif|award/.test(section)) {
      certifications.push({
        name: clean.replace(/^[-*•]\s*/, ''),
        issuer: '',
        date: '',
      });
    }
  }

  flush();

  return {
    rawText,
    fileName,
    format,
    latexPreamble: '',
    latexCustomCommands: '',
    contact,
    summary,
    experiences,
    projects,
    education,
    skillGroups,
    certifications,
    sectionOrder,
  };
}

export function parseExistingResumeText(
  rawText: string,
  fileName = 'resume.txt',
  explicitFormat?: ExistingResumeFormat
): ParsedExistingResume {
  const format = explicitFormat || detectResumeFormat(fileName, rawText);
  if (format === 'latex') {
    return parseLatexResume(rawText, fileName);
  }
  return parsePlainOrMarkdownResume(rawText, fileName, format);
}

export async function extractTextFromDocxArrayBuffer(buffer: ArrayBuffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('Invalid .docx archive: missing word/document.xml');
  }
  const xmlText = await docFile.async('string');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
  const paragraphs = Array.from(xmlDoc.getElementsByTagName('w:p'));
  const lines: string[] = [];
  for (const p of paragraphs) {
    const runs = Array.from(p.getElementsByTagName('w:t'));
    const text = runs.map((r) => r.textContent || '').join('').trim();
    if (text) lines.push(text);
  }
  return lines.join('\n');
}

export async function extractTextFromPdfArrayBuffer(buffer: ArrayBuffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pagesText: string[] = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const linesByY = new Map<number, { x: number; text: string }[]>();

    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const y = Math.round(item.transform[5] / 3) * 3;
      const x = item.transform[4];
      const bucket = linesByY.get(y) || [];
      bucket.push({ x, text: item.str });
      linesByY.set(y, bucket);
    }

    const sortedYs = Array.from(linesByY.keys()).sort((a, b) => b - a);
    const pageLines = sortedYs.map((y) => {
      const chunks = (linesByY.get(y) || []).sort((a, b) => a.x - b.x);
      return chunks.map((c) => c.text).join(' ').replace(/\s+/g, ' ').trim();
    });
    pagesText.push(pageLines.join('\n'));
  }

  return pagesText.join('\n\n');
}
