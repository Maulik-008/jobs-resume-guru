import type {
  AISettings,
  JobPosting,
  ParsedContext,
  ParsedExistingResume,
  TailoredExperience,
  TailoredProject,
  TailoredResume,
  TailoringOptions,
} from '../../types/resume';
import { verifyGrounding } from './grounding';
import { computeATSScore, mergeKnowledgeBase } from './localTailor';

interface AIResumePayload {
  headline?: string;
  summary?: string;
  experiences?: Array<{
    company: string;
    role: string;
    location?: string;
    startDate?: string;
    endDate?: string;
    bullets: string[];
    technologies?: string[];
    included?: boolean;
  }>;
  projects?: Array<{
    name: string;
    subtitle?: string;
    url?: string;
    date?: string;
    bullets: string[];
    technologies?: string[];
    included?: boolean;
  }>;
  skillGroups?: Array<{
    category: string;
    items: string[];
  }>;
  education?: Array<{
    institution: string;
    degree: string;
    location?: string;
    date?: string;
    gpa?: string;
  }>;
  certifications?: Array<{
    name: string;
    issuer?: string;
    date?: string;
  }>;
  awards?: string[];
  tailoringRationale?: string[];
  recruiterPitch?: string;
}

export const DEFAULT_MODELS: Record<AISettings['provider'], string> = {
  local: 'built-in-ats',
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-sonnet-4-5',
  custom: 'llama3.1',
};

function buildPrompt(
  context: ParsedContext,
  existingResume: ParsedExistingResume | null,
  job: JobPosting,
  options: TailoringOptions
): { system: string; user: string } {
  const depthGuidance =
    options.depth === 'conservative'
      ? 'Keep wording close to the original bullets; focus mainly on selecting, reordering, and lightly sharpening phrasing.'
      : options.depth === 'pivot'
      ? 'Reframe transferable achievements and technical vocabulary toward the target role while staying 100% truthful to facts.'
      : 'Tighten bullets for action + impact + metrics, mirror exact terminology from the job posting where truthful, and prioritize highest-signal projects.';

  const system = `You are an expert technical resume architect and career coach.
Your job is to tailor a candidate's resume to a specific target job using ONLY verified facts from the candidate's context.md and existing resume.

STRICT GROUNDING RULES:
1. NEVER invent employers, titles, dates, degrees, certifications, metrics, numbers, or tools that are not present in context.md or the existing resume.
2. Respect any explicit constraints/guardrails listed in the candidate's context.md.
3. Optimize for ATS readability, concise high-impact action verbs, and the requested page budget (${options.pageBudget}).
4. Tailoring depth: ${depthGuidance}
5. Return ONLY valid JSON matching the exact requested schema — no prose outside JSON.`;

  const user = `## TARGET JOB
Title: ${job.title}
Company: ${job.company}
Location: ${job.location || 'Not specified'}
Required Skills Detected: ${job.requiredSkills.join(', ') || 'See description'}
Preferred Skills Detected: ${job.preferredSkills.join(', ') || 'See description'}

Job Description:
${job.rawText.slice(0, 9000)}

## CANDIDATE MASTER CONTEXT (context.md)
${context.rawMarkdown.slice(0, 12000)}

## CANDIDATE EXISTING RESUME (${existingResume?.format || 'none'})
${existingResume?.rawText ? existingResume.rawText.slice(0, 9000) : 'None provided'}

## TAILORING SETTINGS
- Include Summary: ${options.includeSummary}
- Include Projects: ${options.includeProjects}
- Page Budget: ${options.pageBudget}
- Custom Instructions: ${options.customInstructions || 'None'}

Return JSON with this exact structure:
{
  "headline": "Short targeted role headline",
  "summary": "2-3 sentence tailored summary (or empty string if includeSummary=false)",
  "experiences": [
    {
      "company": "Exact company name",
      "role": "Role title",
      "location": "City, State or Remote",
      "startDate": "Start",
      "endDate": "End",
      "bullets": ["Strong action-impact bullet 1", "Bullet 2"],
      "technologies": ["Tech1", "Tech2"],
      "included": true
    }
  ],
  "projects": [
    {
      "name": "Project name",
      "subtitle": "Short stack or tagline",
      "url": "URL if available",
      "date": "Date if available",
      "bullets": ["Impact bullet"],
      "technologies": ["Tech"],
      "included": true
    }
  ],
  "skillGroups": [
    { "category": "Languages", "items": ["..."] }
  ],
  "education": [
    { "institution": "...", "degree": "...", "location": "...", "date": "...", "gpa": "..." }
  ],
  "certifications": [
    { "name": "...", "issuer": "...", "date": "..." }
  ],
  "awards": ["..."],
  "tailoringRationale": ["Explain 2-4 key tailoring choices made for this job"],
  "recruiterPitch": "A concise 2-3 sentence recruiter intro note tailored to this job"
}`;

  return { system, user };
}

function extractJsonObject(rawText: string): AIResumePayload {
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : rawText.trim();
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error('AI response did not contain a valid JSON object.');
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as AIResumePayload;
}

async function callGemini(settings: AISettings, system: string, user: string): Promise<string> {
  const model = settings.model.trim() || DEFAULT_MODELS.gemini;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: {
        temperature: 0.25,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 260)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned an empty response.');
  return text;
}

async function callOpenAICompatible(
  baseUrl: string,
  apiKey: string,
  model: string,
  system: string,
  user: string
): Promise<string> {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const endpoint = normalizedBase.endsWith('/chat/completions')
    ? normalizedBase
    : `${normalizedBase}/chat/completions`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey.trim()) {
    headers.Authorization = `Bearer ${apiKey.trim()}`;
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.25,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API error (${res.status}): ${errText.slice(0, 260)}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('Model returned an empty completion.');
  return text;
}

async function callAnthropic(settings: AISettings, system: string, user: string): Promise<string> {
  const model = settings.model.trim() || DEFAULT_MODELS.anthropic;
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': settings.apiKey.trim(),
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      temperature: 0.25,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Anthropic API error (${res.status}): ${errText.slice(0, 260)}`);
  }

  const data = await res.json();
  const text = data?.content?.[0]?.text;
  if (!text) throw new Error('Anthropic returned an empty response.');
  return text;
}

export async function generateAITailoredResume(
  context: ParsedContext,
  existingResume: ParsedExistingResume | null,
  job: JobPosting,
  options: TailoringOptions,
  settings: AISettings
): Promise<TailoredResume> {
  if (settings.provider === 'local') {
    throw new Error('AI tailoring requested while provider is set to local.');
  }
  if (settings.provider !== 'custom' && !settings.apiKey.trim()) {
    throw new Error(`Please add an API key for ${settings.provider} in Settings, or switch to Instant Local ATS mode.`);
  }

  const { system, user } = buildPrompt(context, existingResume, job, options);

  let rawResponse = '';
  if (settings.provider === 'gemini') {
    rawResponse = await callGemini(settings, system, user);
  } else if (settings.provider === 'openai') {
    rawResponse = await callOpenAICompatible(
      'https://api.openai.com/v1',
      settings.apiKey,
      settings.model.trim() || DEFAULT_MODELS.openai,
      system,
      user
    );
  } else if (settings.provider === 'anthropic') {
    rawResponse = await callAnthropic(settings, system, user);
  } else {
    const base = settings.customBaseUrl.trim() || 'http://localhost:11434/v1';
    rawResponse = await callOpenAICompatible(
      base,
      settings.apiKey,
      settings.model.trim() || DEFAULT_MODELS.custom,
      system,
      user
    );
  }

  const parsed = extractJsonObject(rawResponse);
  const merged = mergeKnowledgeBase(context, existingResume);
  const baselineATS = computeATSScore(existingResume?.rawText || context.rawMarkdown, job);

  const experiences: TailoredExperience[] = (parsed.experiences || merged.experiences).map((exp, idx) => ({
    id: `ai-exp-${idx + 1}`,
    company: exp.company || '',
    role: exp.role || '',
    location: exp.location || '',
    startDate: exp.startDate || '',
    endDate: exp.endDate || '',
    bullets: Array.isArray(exp.bullets) ? exp.bullets.filter(Boolean) : [],
    technologies: Array.isArray(exp.technologies) ? exp.technologies : [],
    relevanceScore: Math.max(5, 10 - idx),
    matchedKeywords: [],
    included: 'included' in exp ? exp.included !== false : true,
  }));

  const projects: TailoredProject[] = options.includeProjects
    ? (parsed.projects || merged.projects).map((proj, idx) => ({
        id: `ai-proj-${idx + 1}`,
        name: proj.name || '',
        subtitle: proj.subtitle || '',
        url: proj.url || '',
        date: proj.date || '',
        bullets: Array.isArray(proj.bullets) ? proj.bullets.filter(Boolean) : [],
        technologies: Array.isArray(proj.technologies) ? proj.technologies : [],
        relevanceScore: Math.max(5, 10 - idx),
        matchedKeywords: [],
        included: 'included' in proj ? proj.included !== false : true,
      }))
    : [];

  const skillGroups =
    Array.isArray(parsed.skillGroups) && parsed.skillGroups.length > 0
      ? parsed.skillGroups.filter((g) => g.category && Array.isArray(g.items) && g.items.length > 0)
      : merged.skillGroups;

  const education =
    Array.isArray(parsed.education) && parsed.education.length > 0
      ? parsed.education.map((e, i) => ({
          id: `ai-edu-${i + 1}`,
          institution: e.institution || '',
          degree: e.degree || '',
          location: e.location || '',
          date: e.date || '',
          gpa: e.gpa || '',
          highlights: [],
        }))
      : merged.education;

  const summary = options.includeSummary ? (parsed.summary ?? merged.summary) : '';

  const tailoredText = [
    summary,
    ...experiences.filter((e) => e.included).flatMap((e) => [e.role, e.company, ...e.bullets]),
    ...projects.filter((p) => p.included).flatMap((p) => [p.name, p.subtitle, ...p.bullets]),
    ...skillGroups.flatMap((g) => g.items),
  ].join('\n');

  const finalATS = computeATSScore(tailoredText, job);
  finalATS.baselineScore = baselineATS.overallScore;

  const grounding = verifyGrounding(
    {
      contact: merged.contact,
      summary,
      experiences,
      projects,
      education,
      skillGroups,
    },
    context,
    existingResume
  );

  return {
    id: `tailored-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
    jobId: job.id,
    jobTitle: job.title,
    company: job.company,
    template: options.template,
    depth: options.depth,
    pageBudget: options.pageBudget,
    modeUsed: settings.provider,
    contact: {
      ...merged.contact,
      headline: parsed.headline || merged.contact.headline || job.title,
    },
    summary,
    experiences,
    projects,
    education,
    skillGroups,
    certifications:
      Array.isArray(parsed.certifications) && parsed.certifications.length > 0
        ? parsed.certifications.map((c) => ({
            name: c.name,
            issuer: c.issuer || '',
            date: c.date || '',
          }))
        : merged.certifications,
    awards: Array.isArray(parsed.awards) && parsed.awards.length > 0 ? parsed.awards : merged.awards,
    tailoringRationale:
      Array.isArray(parsed.tailoringRationale) && parsed.tailoringRationale.length > 0
        ? parsed.tailoringRationale
        : ['Tailored experiences, skills, and summary directly to the target job posting.'],
    recruiterPitch: parsed.recruiterPitch || '',
    ats: finalATS,
    grounding,
  };
}
