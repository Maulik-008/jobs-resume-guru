import type {
  ATSAnalysis,
  ContactInfo,
  JobPosting,
  ParsedContext,
  ParsedExistingResume,
  SkillGroup,
  TailoredExperience,
  TailoredProject,
  TailoredResume,
  TailoringOptions,
} from '../../types/resume';
import { verifyGrounding } from './grounding';
import { extractCatalogSkills, textContainsKeyword, tokenizeWords } from './keywords';

export function mergeKnowledgeBase(
  context: ParsedContext,
  existing: ParsedExistingResume | null
): {
  contact: ContactInfo;
  summary: string;
  experiences: ParsedContext['experiences'];
  projects: ParsedContext['projects'];
  education: ParsedContext['education'];
  skillGroups: SkillGroup[];
  certifications: ParsedContext['certifications'];
  awards: string[];
} {
  const contact: ContactInfo = {
    name: context.contact.name || existing?.contact.name || 'Candidate Name',
    email: context.contact.email || existing?.contact.email || '',
    phone: context.contact.phone || existing?.contact.phone || '',
    location: context.contact.location || existing?.contact.location || '',
    linkedin: context.contact.linkedin || existing?.contact.linkedin || '',
    github: context.contact.github || existing?.contact.github || '',
    website: context.contact.website || existing?.contact.website || '',
    headline: context.contact.headline || existing?.contact.headline || '',
  };

  const experiences =
    context.experiences.length > 0
      ? context.experiences
      : existing?.experiences || [];

  const projects =
    context.projects.length > 0
      ? context.projects
      : existing?.projects || [];

  const education =
    context.education.length > 0
      ? context.education
      : existing?.education || [];

  const skillGroups = mergeSkillGroups(context.skillGroups, existing?.skillGroups || []);
  const certifications =
    context.certifications.length > 0
      ? context.certifications
      : existing?.certifications || [];

  return {
    contact,
    summary: context.summary || existing?.summary || '',
    experiences,
    projects,
    education,
    skillGroups,
    certifications,
    awards: context.awards,
  };
}

function mergeSkillGroups(primary: SkillGroup[], secondary: SkillGroup[]): SkillGroup[] {
  const byCategory = new Map<string, string[]>();
  const seenGlobal = new Set<string>();

  for (const group of [...primary, ...secondary]) {
    const category = group.category || 'Technical Skills';
    const existing = byCategory.get(category) || [];
    for (const item of group.items) {
      const key = item.trim().toLowerCase();
      if (key && !seenGlobal.has(key)) {
        seenGlobal.add(key);
        existing.push(item.trim());
      }
    }
    if (existing.length > 0) {
      byCategory.set(category, existing);
    }
  }

  return Array.from(byCategory.entries()).map(([category, items]) => ({ category, items }));
}

export function computeATSScore(resumeText: string, job: JobPosting): ATSAnalysis {
  const targets = Array.from(
    new Set([...job.requiredSkills, ...job.preferredSkills, ...job.keywords])
  ).filter(Boolean);

  if (targets.length === 0) {
    return {
      overallScore: 75,
      baselineScore: 70,
      matchedKeywords: [],
      missingKeywords: [],
      strongAlignments: [],
      recommendations: ['Add more detailed job description text to calculate a full ATS keyword match.'],
    };
  }

  let weightedMatched = 0;
  let totalWeight = 0;
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of targets) {
    const isRequired = job.requiredSkills.some((s) => s.toLowerCase() === kw.toLowerCase());
    const isPreferred = job.preferredSkills.some((s) => s.toLowerCase() === kw.toLowerCase());
    const weight = isRequired ? 3 : isPreferred ? 2 : 1;
    totalWeight += weight;

    if (textContainsKeyword(resumeText, kw)) {
      weightedMatched += weight;
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const ratio = totalWeight > 0 ? weightedMatched / totalWeight : 0;
  const overallScore = Math.min(98, Math.max(18, Math.round(ratio * 100)));

  const strongAlignments = matchedKeywords
    .filter((kw) => job.requiredSkills.some((r) => r.toLowerCase() === kw.toLowerCase()))
    .slice(0, 6);

  const recommendations: string[] = [];
  if (missingKeywords.length > 0) {
    recommendations.push(
      `If you have real experience with ${missingKeywords.slice(0, 4).join(', ')}, add them to your context.md so future versions highlight them.`
    );
  }
  if (overallScore >= 80) {
    recommendations.push('Strong keyword alignment with the target role requirements.');
  } else if (overallScore >= 55) {
    recommendations.push('Solid core overlap — consider emphasizing transferable architecture or metrics in your summary.');
  } else {
    recommendations.push('Moderate direct skill overlap — highlight relevant projects and domain impact prominently.');
  }

  return {
    overallScore,
    baselineScore: overallScore,
    matchedKeywords,
    missingKeywords,
    strongAlignments,
    recommendations,
  };
}

function scoreTextRelevance(text: string, job: JobPosting): { score: number; matched: string[] } {
  const matched: string[] = [];
  let score = 0;

  for (const skill of job.requiredSkills) {
    if (textContainsKeyword(text, skill)) {
      score += 5;
      matched.push(skill);
    }
  }
  for (const skill of job.preferredSkills) {
    if (textContainsKeyword(text, skill)) {
      score += 3;
      matched.push(skill);
    }
  }

  const titleTokens = new Set(tokenizeWords(job.title));
  const textTokens = tokenizeWords(text);
  for (const tok of textTokens) {
    if (titleTokens.has(tok)) score += 2;
  }

  for (const kw of job.keywords) {
    if (!matched.includes(kw) && textContainsKeyword(text, kw)) {
      score += 1.5;
      matched.push(kw);
    }
  }

  // Boost quantified impact bullets (numbers, %, $, ms, x)
  if (/\b\d+(?:\.\d+)?(?:%|x|k|m|ms|s|\+)\b/i.test(text)) {
    score += 2;
  }

  return { score, matched: Array.from(new Set(matched)) };
}

function tailorSummary(
  baseSummary: string,
  contact: ContactInfo,
  job: JobPosting,
  matchedSkills: string[],
  depth: TailoringOptions['depth']
): string {
  const topSkills = matchedSkills.slice(0, 5);
  const roleLabel = job.title || contact.headline || 'Software Engineer';

  if (depth === 'conservative' && baseSummary) {
    return baseSummary;
  }

  if (baseSummary && topSkills.length > 0) {
    const skillPhrase = `Core strengths aligned to this ${roleLabel} role include ${topSkills.join(', ')}.`;
    if (baseSummary.length < 260) {
      return `${baseSummary.replace(/\.?$/, '.')} ${skillPhrase}`;
    }
    return baseSummary;
  }

  if (baseSummary) return baseSummary;

  if (topSkills.length > 0) {
    return `Results-driven professional targeting ${roleLabel} at ${job.company}, bringing hands-on experience across ${topSkills.join(', ')} with a focus on measurable impact and reliable execution.`;
  }

  return `Experienced builder targeting ${roleLabel} at ${job.company}, combining deep technical execution with strong product delivery.`;
}

function orderSkillsForJob(skillGroups: SkillGroup[], job: JobPosting, allText: string): SkillGroup[] {
  const targetKeywords = [...job.requiredSkills, ...job.preferredSkills, ...job.keywords];
  const discoveredFromFacts = extractCatalogSkills(allText);

  const groups = skillGroups.map((g) => ({ ...g, items: [...g.items] }));

  // Ensure matching catalog skills mentioned in bullets appear in skills section too
  const existingSkillLower = new Set(groups.flatMap((g) => g.items.map((i) => i.toLowerCase())));
  const missingButProven = discoveredFromFacts.filter(
    (skill) =>
      !existingSkillLower.has(skill.toLowerCase()) &&
      targetKeywords.some((k) => k.toLowerCase() === skill.toLowerCase())
  );

  if (missingButProven.length > 0) {
    if (groups.length > 0) {
      groups[0].items = [...missingButProven, ...groups[0].items];
    } else {
      groups.push({ category: 'Core Technologies', items: missingButProven });
    }
  }

  // Sort items within each group so job-matched skills come first
  return groups
    .map((group) => {
      const sorted = [...group.items].sort((a, b) => {
        const aReq = job.requiredSkills.some((k) => k.toLowerCase() === a.toLowerCase()) ? 3 : 0;
        const bReq = job.requiredSkills.some((k) => k.toLowerCase() === b.toLowerCase()) ? 3 : 0;
        const aPref = targetKeywords.some((k) => k.toLowerCase() === a.toLowerCase()) ? 1 : 0;
        const bPref = targetKeywords.some((k) => k.toLowerCase() === b.toLowerCase()) ? 1 : 0;
        return bReq + bPref - (aReq + aPref);
      });
      return { category: group.category, items: sorted };
    })
    .filter((g) => g.items.length > 0);
}

export function generateLocalTailoredResume(
  context: ParsedContext,
  existingResume: ParsedExistingResume | null,
  job: JobPosting,
  options: TailoringOptions
): TailoredResume {
  const merged = mergeKnowledgeBase(context, existingResume);
  const baselineText = [
    existingResume?.rawText || context.rawMarkdown,
  ].join('\n');
  const baselineATS = computeATSScore(baselineText, job);

  const bulletCapPerExp =
    options.pageBudget === 'one-page' ? 4 : options.pageBudget === 'one-to-two' ? 5 : 6;
  const maxExperiences = options.pageBudget === 'one-page' ? 4 : 6;
  const maxProjects =
    !options.includeProjects ? 0 : options.pageBudget === 'one-page' ? 2 : 4;

  // Score and reorder experience bullets by relevance
  const scoredExperiences: TailoredExperience[] = merged.experiences.map((exp, idx) => {
    const rankedBullets = exp.bullets
      .map((b, bIdx) => {
        const res = scoreTextRelevance(`${exp.role} ${b}`, job);
        return { bullet: b, score: res.score, matched: res.matched, origIdx: bIdx };
      })
      .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.origIdx - b.origIdx));

    const keptBullets = rankedBullets.slice(0, bulletCapPerExp).map((x) => x.bullet);
    const expScore =
      scoreTextRelevance(`${exp.role} ${exp.company} ${exp.technologies.join(' ')}`, job).score +
      rankedBullets.slice(0, bulletCapPerExp).reduce((sum, x) => sum + x.score, 0);

    const matchedKeywords = Array.from(
      new Set(rankedBullets.flatMap((r) => r.matched))
    );

    return {
      ...exp,
      bullets: keptBullets,
      relevanceScore: Math.round(expScore * 10) / 10,
      matchedKeywords,
      included: idx < maxExperiences,
    };
  });

  // Score projects and prioritize best matching ones
  const scoredProjects: TailoredProject[] = merged.projects
    .map((proj) => {
      const rankedBullets = proj.bullets
        .map((b) => ({ bullet: b, ...scoreTextRelevance(b, job) }))
        .sort((a, b) => b.score - a.score);
      const headerRel = scoreTextRelevance(
        `${proj.name} ${proj.subtitle} ${proj.technologies.join(' ')}`,
        job
      );
      const totalScore =
        headerRel.score + rankedBullets.slice(0, 3).reduce((acc, item) => acc + item.score, 0);
      const matched = Array.from(
        new Set([...headerRel.matched, ...rankedBullets.flatMap((r) => r.matched)])
      );
      return {
        ...proj,
        bullets: rankedBullets.slice(0, options.pageBudget === 'one-page' ? 2 : 3).map((r) => r.bullet),
        relevanceScore: Math.round(totalScore * 10) / 10,
        matchedKeywords: matched,
        included: false,
      };
    })
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .map((p, idx) => ({ ...p, included: idx < maxProjects }));

  const orderedSkillGroups = orderSkillsForJob(
    merged.skillGroups,
    job,
    `${context.rawMarkdown}\n${existingResume?.rawText || ''}`
  );

  const allMatchedInCandidate = Array.from(
    new Set([
      ...scoredExperiences.flatMap((e) => e.matchedKeywords),
      ...scoredProjects.flatMap((p) => p.matchedKeywords),
      ...orderedSkillGroups.flatMap((g) =>
        g.items.filter((i) =>
          [...job.requiredSkills, ...job.preferredSkills].some(
            (k) => k.toLowerCase() === i.toLowerCase()
          )
        )
      ),
    ])
  );

  const summary = options.includeSummary
    ? tailorSummary(merged.summary, merged.contact, job, allMatchedInCandidate, options.depth)
    : '';

  const tailoredText = [
    summary,
    ...scoredExperiences.filter((e) => e.included).flatMap((e) => [e.role, e.company, ...e.bullets]),
    ...scoredProjects.filter((p) => p.included).flatMap((p) => [p.name, p.subtitle, ...p.bullets]),
    ...orderedSkillGroups.flatMap((g) => g.items),
  ].join('\n');

  const finalATS = computeATSScore(tailoredText, job);
  finalATS.baselineScore = baselineATS.overallScore;

  const grounding = verifyGrounding(
    {
      contact: merged.contact,
      summary,
      experiences: scoredExperiences,
      projects: scoredProjects,
      education: merged.education,
      skillGroups: orderedSkillGroups,
    },
    context,
    existingResume
  );

  const rationale: string[] = [
    `Prioritized ${scoredExperiences.filter((e) => e.included).length} relevant roles and capped bullets to fit a ${options.pageBudget} layout.`,
  ];
  if (scoredProjects.some((p) => p.included)) {
    rationale.push(
      `Selected top-matching projects (${scoredProjects
        .filter((p) => p.included)
        .map((p) => p.name)
        .join(', ')}) based on overlap with ${job.title} requirements.`
    );
  }
  if (finalATS.matchedKeywords.length > 0) {
    rationale.push(
      `Reordered technical skills to surface ${finalATS.matchedKeywords.slice(0, 6).join(', ')} first for ATS scanners.`
    );
  }
  if (options.customInstructions.trim()) {
    rationale.push(
      `Custom instruction noted: "${options.customInstructions.trim()}" (connect an AI provider in Settings for deep semantic rewrites).`
    );
  }

  const recruiterPitch = `Hi team — I noticed you're hiring a ${job.title} at ${job.company}. With hands-on experience in ${
    allMatchedInCandidate.slice(0, 4).join(', ') || 'full-stack engineering'
  }, I've tailored my resume to highlight the most relevant projects and measurable outcomes from my background.`;

  return {
    id: `tailored-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
    jobId: job.id,
    jobTitle: job.title,
    company: job.company,
    template: options.template,
    depth: options.depth,
    pageBudget: options.pageBudget,
    modeUsed: 'local',
    contact: {
      ...merged.contact,
      headline: merged.contact.headline || job.title,
    },
    summary,
    experiences: scoredExperiences,
    projects: scoredProjects,
    education: merged.education,
    skillGroups: orderedSkillGroups,
    certifications: merged.certifications,
    awards: merged.awards,
    tailoringRationale: rationale,
    recruiterPitch,
    ats: finalATS,
    grounding,
  };
}
