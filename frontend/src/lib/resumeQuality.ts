type Data = Record<string, any>;
export interface QualityCheck { label: string; passed: boolean; points: number; advice: string; }
const filled = (value: unknown) => typeof value === 'string' && value.trim().length > 0;
const entries = (value: unknown): Data[] => Array.isArray(value) ? value.filter(item => item && typeof item === 'object') : [];

/** A transparent content checklist, not an ATS prediction or hiring probability. */
export function assessResume(data: Data) {
  const personal = data.personal || {};
  const experience = [...entries(data.experience), ...entries(data.internships)];
  const projects = entries(data.projects);
  const evidence = [...experience, ...projects];
  const bullets = evidence.flatMap(item => [...(Array.isArray(item.highlights) ? item.highlights : []), ...(Array.isArray(item.bullets) ? item.bullets : []), item.description || '']).filter(filled);
  const checks: QualityCheck[] = [
    { label: 'Name and contact', passed: filled(personal.name) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personal.email || ''), points: 20, advice: 'Add your full name and a valid email address.' },
    { label: 'Target role', passed: filled(personal.jobTitle), points: 10, advice: 'Use a clear professional title for the role you want.' },
    { label: 'Professional summary', passed: filled(data.summary) && data.summary.trim().split(/\s+/).length >= 15, points: 15, advice: 'Write at least 15 words introducing your relevant experience and strengths.' },
    { label: 'Experience or projects', passed: evidence.some(item => filled(item.company) || filled(item.name) || filled(item.title)), points: 20, advice: 'Add a work experience entry or a project that shows what you can do.' },
    { label: 'Education', passed: entries(data.education).some(item => filled(item.institution) || filled(item.school)), points: 10, advice: 'Add an institution and your qualification, if relevant.' },
    { label: 'Relevant skills', passed: Array.isArray(data.skills) && data.skills.filter(item => filled(item) || (item && typeof item === 'object' && (filled(item.name) || item.items?.length))).length >= 3, points: 10, advice: 'Include at least three relevant skills you can demonstrate.' },
    { label: 'Concrete evidence', passed: bullets.some(text => /\d/.test(text)), points: 10, advice: 'Include a real outcome, amount, duration, or scale where it helps. Never invent a number.' },
    { label: 'Dates included', passed: evidence.some(item => filled(item.startDate) && filled(item.endDate)), points: 5, advice: 'Include start and end dates for a role or project.' },
  ];
  return { score: checks.reduce((sum, c) => sum + (c.passed ? c.points : 0), 0), checks };
}
const stopwords = new Set('the and for with you your our are will that this from have has not but all can their they them who what where when which into about more also work working role team company candidate experience skills ability required requirements responsibilities looking join using years year including preferred strong excellent knowledge understanding must should across within such related relevant highly good new ensure support business job description position people we to of in a an is be on as or by at it us'.split(' '));
export function matchJobKeywords(data: Data, description: string) {
  const tokenize = (text: string) => text.toLowerCase().match(/[a-z][a-z0-9+#.-]*/g)?.map(t => t.replace(/[.-]+$/, '')).filter(t => t.length >= 2 && !stopwords.has(t)) || [];
  const frequency = new Map<string, number>();
  tokenize(description).forEach(term => frequency.set(term, (frequency.get(term) || 0) + 1));
  const terms = [...frequency.entries()].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 30).map(([term]) => term);
  const { customization, targetJobDescription, ...content } = data;
  const values = (value: unknown): string => typeof value === 'string' ? value : Array.isArray(value) ? value.map(values).join(' ') : value && typeof value === 'object' ? Object.values(value).map(values).join(' ') : '';
  const resumeTerms = new Set(tokenize(values(content)));
  const matched = terms.filter(term => resumeTerms.has(term));
  return { terms, matched, missing: terms.filter(term => !resumeTerms.has(term)), score: terms.length ? Math.round(matched.length / terms.length * 100) : null };
}
