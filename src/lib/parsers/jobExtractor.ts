import type { JobPosting } from '../../types/resume';
import { extractJobKeywords } from '../engine/keywords';

export interface RawBrowserJobPayload {
  url: string;
  source: string;
  title: string;
  company: string;
  location: string;
  employmentType: string;
  salaryRange: string;
  rawText: string;
}

/**
 * Self-contained DOM extractor executed inside the target browser tab via chrome.scripting.executeScript.
 * Must NOT reference any outer imports or module-level variables so Chrome can serialize it directly.
 */
export function extractJobPageInBrowser(): RawBrowserJobPayload {
  const cleanText = (value: string | null | undefined): string =>
    (value || '').replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

  const htmlToText = (html: string): string => {
    if (!html) return '';
    const div = document.createElement('div');
    div.innerHTML = html
      .replace(/<\/(p|div|li|h[1-6]|tr|br)>/gi, '</$1>\n')
      .replace(/<li[^>]*>/gi, '• ');
    return cleanText(div.innerText || div.textContent || '');
  };

  const getFirstText = (selectors: string[]): string => {
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) {
        const txt = cleanText((el as HTMLElement).innerText || el.textContent);
        if (txt) return txt;
      }
    }
    return '';
  };

  const url = window.location.href;
  const host = window.location.hostname.toLowerCase();
  const selectionText = cleanText(window.getSelection()?.toString() || '');

  let source = 'Web Page';
  if (host.includes('linkedin.com')) source = 'LinkedIn';
  else if (host.includes('indeed.com')) source = 'Indeed';
  else if (host.includes('greenhouse.io')) source = 'Greenhouse';
  else if (host.includes('lever.co')) source = 'Lever';
  else if (host.includes('ashbyhq.com')) source = 'Ashby';
  else if (host.includes('myworkdayjobs.com') || host.includes('workday.com')) source = 'Workday';
  else if (host.includes('wellfound.com') || host.includes('ycombinator.com')) source = 'Wellfound / YC';

  let title = '';
  let company = '';
  let location = '';
  let employmentType = '';
  let salaryRange = '';
  let rawText = '';

  // 1. JSON-LD JobPosting schema (highest signal when present)
  const ldScripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
  for (const script of ldScripts) {
    try {
      const parsed = JSON.parse(script.textContent || '');
      const stack = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (stack.length > 0) {
        const item = stack.shift();
        if (!item || typeof item !== 'object') continue;
        if (Array.isArray(item['@graph'])) stack.push(...item['@graph']);
        const typeVal = Array.isArray(item['@type']) ? item['@type'].join(' ') : String(item['@type'] || '');
        if (/JobPosting/i.test(typeVal)) {
          if (!title && item.title) title = cleanText(String(item.title));
          if (!company && item.hiringOrganization?.name) company = cleanText(String(item.hiringOrganization.name));
          if (!employmentType && item.employmentType) {
            employmentType = Array.isArray(item.employmentType)
              ? item.employmentType.join(', ')
              : String(item.employmentType);
          }
          if (!location && item.jobLocation) {
            const locObj = Array.isArray(item.jobLocation) ? item.jobLocation[0] : item.jobLocation;
            const addr = locObj?.address;
            if (typeof addr === 'string') location = addr;
            else if (addr) {
              location = [addr.addressLocality, addr.addressRegion, addr.addressCountry].filter(Boolean).join(', ');
            }
          }
          if (!salaryRange && item.baseSalary?.value) {
            const v = item.baseSalary.value;
            const cur = item.baseSalary.currency || '';
            if (v.minValue && v.maxValue) salaryRange = `${cur} ${v.minValue} - ${v.maxValue}`;
            else if (v.value) salaryRange = `${cur} ${v.value}`;
          }
          if (!rawText && item.description) {
            rawText = htmlToText(String(item.description));
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  // 2. Site-specific selectors to refine or fill gaps
  if (!title) {
    title = getFirstText([
      '.job-details-jobs-unified-top-card__job-title h1',
      '.job-details-jobs-unified-top-card__job-title',
      '.jobs-unified-top-card__job-title',
      '.top-card-layout__title',
      '[data-testid="jobsearch-JobInfoHeader-title"]',
      '[data-automation-id="jobPostingHeader"]',
      '.posting-headline h2',
      '#header .app-title',
      'h1',
    ]);
  }

  if (!company) {
    company = getFirstText([
      '.job-details-jobs-unified-top-card__company-name a',
      '.job-details-jobs-unified-top-card__company-name',
      '.topcard__org-name-link',
      '[data-testid="inlineHeader-companyName"]',
      '#header .company-name',
      '[data-qa="company-name"]',
    ]);
  }
  if (!company) {
    const ogSite = document.querySelector('meta[property="og:site_name"]')?.getAttribute('content');
    if (ogSite && !/linkedin|indeed|greenhouse|lever|ashby|workday/i.test(ogSite)) {
      company = cleanText(ogSite);
    }
  }

  if (!location) {
    location = getFirstText([
      '.job-details-jobs-unified-top-card__primary-description-container .tvm__text',
      '.topcard__flavor--bullet',
      '[data-testid="inlineHeader-companyLocation"]',
      '.posting-categories .location',
      '#header .location',
    ]);
  }

  // 3. Description body
  if (selectionText.length > 180) {
    rawText = selectionText;
  } else if (!rawText || rawText.length < 150) {
    const candidateBody = getFirstText([
      '.jobs-description__content .jobs-box__html-content',
      '.jobs-description-content__text',
      '.show-more-less-html__markup',
      '#jobDescriptionText',
      '[data-qa="job-description"]',
      '[data-automation-id="jobPostingDescription"]',
      '#content',
      '.posting-page',
      'article',
      'main',
    ]);

    if (candidateBody.length > rawText.length) {
      rawText = candidateBody;
    }
  }

  if (!rawText || rawText.length < 120) {
    const cloned = document.body.cloneNode(true) as HTMLElement;
    cloned.querySelectorAll('script, style, nav, footer, header, noscript, iframe, svg').forEach((n) => n.remove());
    const fallbackText = cleanText(cloned.innerText || cloned.textContent || '').slice(0, 18000);
    if (fallbackText.length > rawText.length) {
      rawText = fallbackText;
    }
  }

  if (!title && document.title) {
    title = cleanText(document.title.split(/\s+[|\-–—]\s+/)[0]);
  }

  if (!company) {
    // Try extracting company from Lever/Greenhouse/Ashby URL path
    const pathMatch = window.location.pathname.match(/^\/([^/]+)/);
    if ((host.includes('lever.co') || host.includes('greenhouse.io') || host.includes('ashbyhq.com')) && pathMatch) {
      company = pathMatch[1].replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }

  return {
    url,
    source,
    title: title || 'Untitled Role',
    company: company || 'Target Company',
    location,
    employmentType,
    salaryRange,
    rawText: rawText.slice(0, 22000),
  };
}

export function buildJobPosting(payload: Partial<RawBrowserJobPayload> & { rawText: string }): JobPosting {
  const title = (payload.title || '').trim() || inferTitleFromText(payload.rawText);
  const company = (payload.company || '').trim() || inferCompanyFromText(payload.rawText);
  const { requiredSkills, preferredSkills, keywords, responsibilities } = extractJobKeywords(
    payload.rawText,
    title
  );

  return {
    id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    url: payload.url || '',
    source: payload.source || 'Manual Paste',
    title,
    company,
    location: payload.location || '',
    employmentType: payload.employmentType || '',
    salaryRange: payload.salaryRange || '',
    rawText: payload.rawText.trim(),
    extractedAt: Date.now(),
    requiredSkills,
    preferredSkills,
    responsibilities,
    keywords,
  };
}

function inferTitleFromText(text: string): string {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 5)) {
    if (line.length >= 4 && line.length <= 85 && !/^(about|overview|description)/i.test(line)) {
      return line;
    }
  }
  return 'Target Role';
}

function inferCompanyFromText(text: string): string {
  const match = text.match(/(?:at|join|about)\s+([A-Z][A-Za-z0-9&. ]{1,35})/);
  return match ? match[1].trim() : 'Target Company';
}

/**
 * Pure helper usable in Vitest/JSDOM unit tests without Chrome runtime.
 */
export function parseJobFromDocument(doc: Document, url = 'https://example.com/jobs/1'): JobPosting {
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true });
  Object.defineProperty(globalThis, 'window', {
    value: { location: new URL(url), getSelection: () => null },
    configurable: true,
  });
  try {
    const raw = extractJobPageInBrowser();
    return buildJobPosting(raw);
  } finally {
    Object.defineProperty(globalThis, 'document', { value: prevDoc, configurable: true });
    Object.defineProperty(globalThis, 'window', { value: prevWin, configurable: true });
  }
}
