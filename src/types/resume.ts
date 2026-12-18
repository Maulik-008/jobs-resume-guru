export type ResumeTemplateId =
  | 'jakes-classic'
  | 'modern-clean'
  | 'executive-impact'
  | 'preserve-latex';

export type TailoringDepth = 'conservative' | 'balanced' | 'pivot';
export type PageBudget = 'one-page' | 'one-to-two' | 'two-page';
export type AIProviderId = 'local' | 'gemini' | 'openai' | 'anthropic' | 'custom';

export type ExistingResumeFormat = 'latex' | 'markdown' | 'text' | 'pdf' | 'docx';

export interface ContactInfo {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  website: string;
  headline: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
  technologies: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  subtitle: string;
  url: string;
  date: string;
  bullets: string[];
  technologies: string[];
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  location: string;
  date: string;
  gpa: string;
  highlights: string[];
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface CertificationItem {
  name: string;
  issuer: string;
  date: string;
}

export interface ParsedContext {
  rawMarkdown: string;
  contact: ContactInfo;
  summary: string;
  targetRoles: string[];
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  skillGroups: SkillGroup[];
  certifications: CertificationItem[];
  awards: string[];
  constraints: string[];
  allFactsText: string;
}

export interface ParsedExistingResume {
  rawText: string;
  fileName: string;
  format: ExistingResumeFormat;
  latexPreamble: string;
  latexCustomCommands: string;
  contact: Partial<ContactInfo>;
  summary: string;
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  skillGroups: SkillGroup[];
  certifications: CertificationItem[];
  sectionOrder: string[];
}

export interface JobPosting {
  id: string;
  url: string;
  source: string;
  title: string;
  company: string;
  location: string;
  employmentType: string;
  salaryRange: string;
  rawText: string;
  extractedAt: number;
  requiredSkills: string[];
  preferredSkills: string[];
  responsibilities: string[];
  keywords: string[];
}

export interface TailoredExperience extends ExperienceItem {
  relevanceScore: number;
  matchedKeywords: string[];
  included: boolean;
}

export interface TailoredProject extends ProjectItem {
  relevanceScore: number;
  matchedKeywords: string[];
  included: boolean;
}

export interface ATSAnalysis {
  overallScore: number;
  baselineScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  strongAlignments: string[];
  recommendations: string[];
}

export interface GroundingReport {
  verified: boolean;
  confidence: 'high' | 'medium' | 'review-needed';
  unverifiedClaims: string[];
  newTermsIntroduced: string[];
  notes: string[];
}

export interface TailoredResume {
  id: string;
  createdAt: number;
  jobId: string;
  jobTitle: string;
  company: string;
  template: ResumeTemplateId;
  depth: TailoringDepth;
  pageBudget: PageBudget;
  modeUsed: AIProviderId;
  contact: ContactInfo;
  summary: string;
  experiences: TailoredExperience[];
  projects: TailoredProject[];
  education: EducationItem[];
  skillGroups: SkillGroup[];
  certifications: CertificationItem[];
  awards: string[];
  tailoringRationale: string[];
  recruiterPitch: string;
  ats: ATSAnalysis;
  grounding: GroundingReport;
}

export interface TailoringOptions {
  template: ResumeTemplateId;
  depth: TailoringDepth;
  pageBudget: PageBudget;
  customInstructions: string;
  includeProjects: boolean;
  includeSummary: boolean;
}

export interface AISettings {
  provider: AIProviderId;
  apiKey: string;
  model: string;
  customBaseUrl: string;
}

export interface UserProfile {
  id: string;
  name: string;
  updatedAt: number;
  contextMarkdown: string;
  existingResumeText: string;
  existingResumeFileName: string;
  existingResumeFormat: ExistingResumeFormat;
}

export interface SavedGeneration {
  id: string;
  createdAt: number;
  job: JobPosting;
  tailored: TailoredResume;
}
