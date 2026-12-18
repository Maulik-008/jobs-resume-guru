/**
 * Keyword taxonomy, normalization, and job requirement extraction helpers.
 */

export const TECH_SKILLS_CATALOG: string[] = [
  // Languages
  'TypeScript', 'JavaScript', 'Python', 'Java', 'Go', 'Golang', 'Rust', 'C++', 'C#', 'C',
  'Ruby', 'PHP', 'Swift', 'Kotlin', 'Scala', 'SQL', 'HTML', 'CSS', 'Bash', 'Shell', 'R',
  // Frontend & Mobile
  'React', 'Next.js', 'Vue', 'Angular', 'Svelte', 'Tailwind CSS', 'Redux', 'GraphQL',
  'Webpack', 'Vite', 'React Native', 'Flutter', 'iOS', 'Android', 'WebAssembly', 'Chrome Extensions',
  // Backend & APIs
  'Node.js', 'Express', 'NestJS', 'FastAPI', 'Django', 'Flask', 'Spring Boot', 'ASP.NET',
  'gRPC', 'REST', 'REST APIs', 'Microservices', 'WebSockets', 'Event-Driven Architecture',
  // Data & Storage
  'PostgreSQL', 'MySQL', 'SQLite', 'MongoDB', 'Redis', 'Elasticsearch', 'Kafka', 'RabbitMQ',
  'DynamoDB', 'Cassandra', 'Snowflake', 'BigQuery', 'Spark', 'Airflow', 'dbt', 'Prisma',
  // Cloud & DevOps
  'AWS', 'GCP', 'Google Cloud', 'Azure', 'Docker', 'Kubernetes', 'Terraform', 'Ansible',
  'CI/CD', 'GitHub Actions', 'Jenkins', 'Linux', 'Nginx', 'Prometheus', 'Grafana', 'Datadog',
  'Serverless', 'Lambda', 'Cloudflare',
  // AI / ML
  'LLM', 'LLMs', 'Generative AI', 'RAG', 'LangChain', 'PyTorch', 'TensorFlow', 'Scikit-learn',
  'OpenAI', 'Gemini', 'Anthropic', 'Vector Databases', 'Embeddings', 'Fine-Tuning', 'NLP',
  'Computer Vision', 'Machine Learning', 'Deep Learning', 'MLOps', 'Prompt Engineering', 'Agents',
  // Testing & Practices
  'Playwright', 'Cypress', 'Jest', 'Vitest', 'Pytest', 'Unit Testing', 'TDD', 'Agile', 'Scrum',
  'System Design', 'Distributed Systems', 'Observability', 'Security', 'OAuth', 'JWT',
  // Product / Business / Design
  'Product Management', 'Roadmapping', 'A/B Testing', 'Figma', 'Analytics', 'Stakeholder Management',
  'Cross-Functional Leadership', 'Technical Leadership', 'Mentorship', 'Performance Optimization',
  'Accessibility', 'WCAG', 'SEO',
];

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'at', 'by', 'for', 'with',
  'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
  'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further',
  'once', 'here', 'there', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some',
  'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'can', 'will',
  'just', 'should', 'now', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
  'do', 'does', 'did', 'having', 'we', 'our', 'you', 'your', 'they', 'their', 'this', 'that',
  'these', 'those', 'who', 'what', 'which', 'whom', 'as', 'of', 'it', 'its', 'work', 'working',
  'team', 'teams', 'role', 'job', 'company', 'experience', 'years', 'year', 'strong', 'ability',
  'skills', 'including', 'using', 'build', 'building', 'help', 'make', 'new', 'well', 'high',
  'required', 'preferred', 'plus', 'bonus', 'responsibilities', 'qualifications', 'requirements',
  'must', 'good', 'great', 'excellent', 'looking', 'seeking', 'join', 'candidate', 'apply',
]);

export function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/[`'".,;!?()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeWords(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9+#./-]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  return cleaned;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractCatalogSkills(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const skill of TECH_SKILLS_CATALOG) {
    const escaped = escapeRegex(skill);
    // Use boundary matching that handles C++, C#, .js properly
    const pattern = new RegExp(`(^|[^a-zA-Z0-9+#])${escaped}($|[^a-zA-Z0-9+#])`, 'i');
    if (pattern.test(text)) {
      const canonical = skill === 'Golang' ? 'Go' : skill === 'LLMs' ? 'LLM' : skill;
      const key = canonical.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        found.push(canonical);
      }
    }
  }
  return found;
}

export function extractJobKeywords(jobText: string, title = ''): {
  requiredSkills: string[];
  preferredSkills: string[];
  keywords: string[];
  responsibilities: string[];
} {
  const lines = jobText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let mode: 'general' | 'required' | 'preferred' | 'responsibilities' = 'general';
  const requiredBlock: string[] = [];
  const preferredBlock: string[] = [];
  const responsibilities: string[] = [];

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (/^(what you['’]?ll do|responsibilities|your impact|in this role|duties|key responsibilities)/.test(lower)) {
      mode = 'responsibilities';
      continue;
    }
    if (/^(requirements|what you bring|qualifications|must have|basic qualifications|minimum qualifications|required)/.test(lower)) {
      mode = 'required';
      continue;
    }
    if (/^(nice to have|preferred|bonus|desired|good to have)/.test(lower)) {
      mode = 'preferred';
      continue;
    }

    if (mode === 'required') {
      requiredBlock.push(line);
    } else if (mode === 'preferred') {
      preferredBlock.push(line);
    } else if (mode === 'responsibilities') {
      const cleaned = line.replace(/^[-*•]\s*/, '').trim();
      if (cleaned.length > 15 && responsibilities.length < 10) {
        responsibilities.push(cleaned);
      }
    }
  }

  const allSkills = extractCatalogSkills(`${title}\n${jobText}`);
  const reqSkills = extractCatalogSkills(requiredBlock.join('\n'));
  const prefSkills = extractCatalogSkills(preferredBlock.join('\n')).filter(
    (s) => !reqSkills.some((r) => r.toLowerCase() === s.toLowerCase())
  );

  // Merge catalog skills into required if block parsing missed explicit heading
  const requiredSkills = reqSkills.length > 0 ? reqSkills : allSkills.slice(0, 12);
  const preferredSkills =
    prefSkills.length > 0
      ? prefSkills
      : allSkills.filter((s) => !requiredSkills.some((r) => r.toLowerCase() === s.toLowerCase())).slice(0, 8);

  // Extract frequent domain terms & capitalized multi-word terms beyond catalog
  const freq = new Map<string, number>();
  for (const tok of tokenizeWords(`${title} ${title} ${jobText}`)) {
    if (tok.length < 3 || /^\d+$/.test(tok)) continue;
    freq.set(tok, (freq.get(tok) || 0) + 1);
  }

  const topDomainTerms = Array.from(freq.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([term]) => term)
    .slice(0, 20);

  const keywordSet = new Set<string>();
  const keywords: string[] = [];

  for (const item of [...allSkills, ...topDomainTerms]) {
    const key = item.toLowerCase();
    if (!keywordSet.has(key)) {
      keywordSet.add(key);
      keywords.push(item);
    }
  }

  return {
    requiredSkills,
    preferredSkills,
    keywords: keywords.slice(0, 30),
    responsibilities,
  };
}

export function textContainsKeyword(text: string, keyword: string): boolean {
  if (!text || !keyword) return false;
  const escaped = escapeRegex(keyword.trim());
  const pattern = new RegExp(`(^|[^a-zA-Z0-9+#])${escaped}($|[^a-zA-Z0-9+#])`, 'i');
  return pattern.test(text);
}
