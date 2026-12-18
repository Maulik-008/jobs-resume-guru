import type {
  GroundingReport,
  ParsedContext,
  ParsedExistingResume,
  TailoredResume,
} from '../../types/resume';
import { extractCatalogSkills, normalizeToken } from './keywords';

export function verifyGrounding(
  tailored: Pick<
    TailoredResume,
    'contact' | 'summary' | 'experiences' | 'projects' | 'education' | 'skillGroups'
  >,
  context: ParsedContext,
  existingResume: ParsedExistingResume | null
): GroundingReport {
  const sourceCorpus = [
    context.rawMarkdown,
    existingResume?.rawText || '',
  ]
    .join('\n')
    .toLowerCase();

  const normalizedCorpus = normalizeToken(sourceCorpus);
  const unverifiedClaims: string[] = [];
  const notes: string[] = [];

  // 1. Verify companies & institutions
  for (const exp of tailored.experiences) {
    if (!exp.included) continue;
    const companyNorm = normalizeToken(exp.company);
    if (companyNorm && !normalizedCorpus.includes(companyNorm)) {
      unverifiedClaims.push(`Company not found in context or existing resume: "${exp.company}"`);
    }
  }

  for (const edu of tailored.education) {
    const instNorm = normalizeToken(edu.institution);
    if (instNorm && !normalizedCorpus.includes(instNorm)) {
      unverifiedClaims.push(`Institution not found in context or existing resume: "${edu.institution}"`);
    }
  }

  // 2. Check technical skills introduced vs source facts
  const tailoredText = [
    tailored.summary,
    ...tailored.experiences.filter((e) => e.included).flatMap((e) => [e.role, ...e.bullets]),
    ...tailored.projects.filter((p) => p.included).flatMap((p) => [p.name, p.subtitle, ...p.bullets]),
    ...tailored.skillGroups.flatMap((g) => g.items),
  ].join('\n');

  const sourceSkills = new Set(
    extractCatalogSkills([context.rawMarkdown, existingResume?.rawText || ''].join('\n')).map((s) =>
      s.toLowerCase()
    )
  );
  const tailoredSkills = extractCatalogSkills(tailoredText);
  const newTermsIntroduced = tailoredSkills.filter((skill) => {
    const lower = skill.toLowerCase();
    return !sourceSkills.has(lower) && !sourceCorpus.includes(lower);
  });

  if (newTermsIntroduced.length > 0) {
    notes.push(
      `New catalog terms not explicitly in source docs: ${newTermsIntroduced.join(', ')}. Review before sending.`
    );
  }

  if (unverifiedClaims.length === 0 && newTermsIntroduced.length === 0) {
    notes.push('All employers, education, and technical skills trace back to your context.md and existing resume.');
  }

  let confidence: GroundingReport['confidence'] = 'high';
  if (unverifiedClaims.length > 0) {
    confidence = 'review-needed';
  } else if (newTermsIntroduced.length > 2) {
    confidence = 'review-needed';
  } else if (newTermsIntroduced.length > 0) {
    confidence = 'medium';
  }

  return {
    verified: unverifiedClaims.length === 0 && newTermsIntroduced.length === 0,
    confidence,
    unverifiedClaims,
    newTermsIntroduced,
    notes,
  };
}
