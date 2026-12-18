import type { AISettings, TailoringOptions, UserProfile } from '../../types/resume';

export const STARTER_CONTEXT_MD = `# Alex Rivera
Email: alex.rivera@example.com
Phone: +1 (415) 555-0194
Location: San Francisco, CA
LinkedIn: linkedin.com/in/alex-rivera-dev
GitHub: github.com/alexrivera
Website: alexrivera.dev
Headline: Senior Full-Stack & AI Systems Engineer

## Summary
Product-minded Senior Software Engineer with 6+ years building high-throughput TypeScript/React web applications, distributed Python/Go backends, and production LLM workflows. Known for owning end-to-end architecture and shipping measurable latency and conversion wins.

## Target Roles
- Senior Software Engineer
- Full-Stack AI Engineer
- Staff Frontend / Platform Engineer

## Experience

### Senior Software Engineer — NovaCloud Systems | Jan 2023 - Present | San Francisco, CA
- Architected a real-time workflow orchestration studio in React, TypeScript, and GraphQL serving 180k+ monthly active enterprise users, cutting p95 interaction latency by 42%.
- Built an internal RAG copilot and evaluation pipeline using Python, FastAPI, PostgreSQL (pgvector), and OpenAI/Gemini APIs, reducing customer support escalations by 31%.
- Led migration from legacy REST monolith to event-driven microservices on AWS ECS and Kafka, improving deployment frequency from weekly to 12+ zero-downtime releases/day.
- Mentored 5 engineers across frontend architecture, automated Playwright E2E testing, and observability with Datadog.
Tech: TypeScript, React, Next.js, Python, FastAPI, PostgreSQL, Redis, Kafka, AWS, Docker, Kubernetes, Playwright

### Software Engineer II — PulsePay Financial | Jun 2020 - Dec 2022 | Remote
- Engineered high-reliability checkout and fraud-scoring APIs in Node.js, Go, and PostgreSQL processing $420M+ annual transaction volume at 99.99% uptime.
- Designed a self-serve merchant analytics dashboard with Next.js and Tailwind CSS, lifting merchant activation by 19%.
- Reduced CI pipeline build and test runtimes by 55% using GitHub Actions caching and Vitest parallelization.
Tech: TypeScript, Node.js, Go, Next.js, PostgreSQL, Redis, Docker, GitHub Actions, Vitest

### Software Engineer — BrightSpark Labs | Jul 2018 - May 2020 | Austin, TX
- Developed collaborative document editing components in React and WebSockets for 45k daily active users.
- Automated PDF/HTML reporting services in Python and AWS Lambda, saving 14 hours/week of manual operations.
Tech: JavaScript, React, Python, AWS Lambda, WebSockets, SQL

## Projects

### ResumeCraft CLI — Open-Source ATS & LaTeX Pipeline | https://github.com/alexrivera/resumecraft
- Built an open-source TypeScript & LaTeX parser/generator with automated keyword scoring and 1,400+ GitHub stars.
- Implemented strict schema validation and zero-dependency AST transforms for Jake's Resume LaTeX templates.
Tech: TypeScript, Node.js, LaTeX, Vitest

### VectorPulse — Local Semantic Search Engine | https://github.com/alexrivera/vectorpulse
- Created a hybrid BM25 + dense vector retrieval engine in Rust and Python achieving sub-18ms p99 query latency over 1M embeddings.
Tech: Python, Rust, FastAPI, Embeddings, Docker

## Technical Skills
- Languages: TypeScript, JavaScript, Python, Go, SQL, HTML, CSS
- Frontend: React, Next.js, Tailwind CSS, GraphQL, Vite, Chrome Extensions, Playwright, Vitest
- Backend & Data: Node.js, FastAPI, PostgreSQL, Redis, Kafka, REST APIs, Microservices, WebSockets
- Cloud & AI: AWS, Docker, Kubernetes, CI/CD, GitHub Actions, LLM, RAG, Embeddings, Prompt Engineering

## Education
### B.S. in Computer Science — University of Texas at Austin | 2014 - 2018
- GPA: 3.84/4.0, Dean's Honors

## Certifications
- AWS Certified Solutions Architect – Associate | Amazon Web Services | 2023

## Guardrails
- Never invent employers, metrics, or skills not listed in this context or my existing resume.
- Prefer 1-page dense technical resumes unless applying for Staff/Principal roles.
`;

export const STARTER_EXISTING_RESUME_TEX = `\\documentclass[letterpaper,11pt]{article}
\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage[hidelinks]{hyperref}
\\usepackage{enumitem}

\\titleformat{\\section}{\\vspace{-4pt}\\scshape\\raggedright\\large}{}{0em}{}[\\titlerule \\vspace{-5pt}]
\\newcommand{\\resumeItem}[1]{\\item\\small{{#1 \\vspace{-2pt}}}}
\\newcommand{\\resumeSubheading}[4]{\\vspace{-2pt}\\item\\begin{tabular*}{0.97\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}\\textbf{#1} & #2 \\\\\\textit{\\small#3} & \\textit{\\small #4} \\\\\\end{tabular*}\\vspace{-7pt}}
\\newcommand{\\resumeSubHeadingListStart}{\\begin{itemize}[leftmargin=0.15in, label={}]}
\\newcommand{\\resumeSubHeadingListEnd}{\\end{itemize}}
\\newcommand{\\resumeItemListStart}{\\begin{itemize}}
\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{-5pt}}

\\begin{document}
\\begin{center}
  \\textbf{\\Huge \\scshape Alex Rivera} \\\\ \\vspace{2pt}
  \\small San Francisco, CA $|$ alex.rivera@example.com $|$ linkedin.com/in/alex-rivera-dev $|$ github.com/alexrivera
\\end{center}

\\section{Experience}
  \\resumeSubHeadingListStart
    \\resumeSubheading{Senior Software Engineer}{Jan 2023 -- Present}{NovaCloud Systems}{San Francisco, CA}
      \\resumeItemListStart
        \\resumeItem{Architected a real-time workflow orchestration studio in React and TypeScript serving 180k+ MAU, cutting p95 latency by 42\\%.}
        \\resumeItem{Built an internal RAG copilot using Python, FastAPI, and PostgreSQL, reducing support escalations by 31\\%.}
      \\resumeItemListEnd
    \\resumeSubheading{Software Engineer II}{Jun 2020 -- Dec 2022}{PulsePay Financial}{Remote}
      \\resumeItemListStart
        \\resumeItem{Engineered checkout APIs in Node.js and Go processing \\$420M+ annual volume at 99.99\\% uptime.}
      \\resumeItemListEnd
  \\resumeSubHeadingListEnd

\\section{Education}
  \\resumeSubHeadingListStart
    \\resumeSubheading{University of Texas at Austin}{Austin, TX}{B.S. in Computer Science}{2014 -- 2018}
  \\resumeSubHeadingListEnd
\\end{document}
`;

export const DEFAULT_TAILORING_OPTIONS: TailoringOptions = {
  template: 'jakes-classic',
  depth: 'balanced',
  pageBudget: 'one-page',
  customInstructions: '',
  includeProjects: true,
  includeSummary: true,
};

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'local',
  apiKey: '',
  model: 'gemini-2.5-flash',
  customBaseUrl: 'http://localhost:11434/v1',
};

export function createStarterProfile(): UserProfile {
  return {
    id: 'profile-default',
    name: 'Default Profile (Sample)',
    updatedAt: Date.now(),
    contextMarkdown: STARTER_CONTEXT_MD,
    existingResumeText: STARTER_EXISTING_RESUME_TEX,
    existingResumeFileName: 'alex_rivera_resume.tex',
    existingResumeFormat: 'latex',
  };
}

export function createBlankContextTemplate(): string {
  return `# Your Full Name
Email: you@example.com
Phone: +1 (555) 000-0000
Location: City, Country
LinkedIn: linkedin.com/in/your-handle
GitHub: github.com/your-handle
Website: yoursite.com
Headline: Target Role / Core Specialty

## Summary
2-4 sentences describing your entire career story, domain strengths, and what problems you love solving.

## Target Roles
- Senior Software Engineer
- Product Engineer

## Experience

### Job Title — Company Name | Jan 2023 - Present | City, State
- Describe key achievement with measurable impact (latency, revenue, reliability, scale).
- Include all projects and stories from this role — the extension picks the most relevant ones per job!
Tech: TypeScript, React, Python, PostgreSQL, AWS

## Projects

### Project Name — Short Tagline | https://github.com/you/project
- What you built, architectural decisions, and real results.
Tech: React, Node.js, Docker

## Technical Skills
- Languages: TypeScript, Python, SQL
- Frameworks: React, Next.js, FastAPI
- Infrastructure: AWS, Docker, PostgreSQL, CI/CD

## Education
### Degree Name — University Name | 2018 - 2022
- GPA: 3.8/4.0

## Certifications
- Certification Name | Issuer | Year

## Guardrails
- Never invent employers, dates, or tools not listed above.
`;
}
