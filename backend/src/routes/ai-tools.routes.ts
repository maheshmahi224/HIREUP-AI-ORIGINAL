import { Router } from 'express';
import { z } from 'zod';
import { authenticate, csrf } from '../middleware/auth.js';
import { asyncRoute, fail, getValidated, ok, validate } from '../utils/http.js';
import { groqChat } from '../services/groq.js';

const router = Router();
router.use(authenticate);

// ─── HireUp AI client (OpenAI-compat) ──────────────────────────────────────
async function aiChat(messages: Array<{ role: string; content: string }>, temperature = 0.2): Promise<string> {
  const json = messages.some(m => m.role === 'system' && m.content.includes('valid JSON'));
  return groqChat(messages, { temperature, json, maxTokens: json ? 8192 : 2048 });
}

// ─── 1. Generate / Improve Summary ───────────────────────────────────────────
const summarySchema = z.object({
  resumeData: z.record(z.unknown()),
  jobTitle: z.string().optional(),
});

router.post('/generate-summary', csrf, validate(summarySchema), asyncRoute(async (req, res) => {
  const { resumeData, jobTitle } = getValidated<typeof summarySchema._output>(req);
  const personal = (resumeData.personal as Record<string, string>) || {};
  const experience = (resumeData.experience as any[]) || [];
  const skills = (resumeData.skills as string[]) || [];
  const education = (resumeData.education as any[]) || [];

  const context = JSON.stringify({ targetRole: jobTitle || '', resume: resumeData });

  const result = await aiChat([
    {
      role: 'system',
      content: `Write a professional resume summary in 2-3 sentences, 45-75 words. Use an implied first-person resume voice without I, my, third-person pronouns, or the candidate name. Lead with the candidate's supplied area of study or professional focus. Select two or three concrete, relevant skills or contributions from the supplied education, projects, internships or employment. A target role is an aspiration, not an existing qualification. State years of experience only when explicitly supplied. For freshers, foreground education and projects without implying professional experience. Do not force tech terminology onto non-technical applicants. Avoid cliches and keyword stuffing. If source details are sparse, write a shorter factual summary instead of padding. Return ONLY plain summary text, no heading, markdown or explanation.`,
    },
    {
      role: 'user',
      content: `Generate a professional summary for this candidate:\n\n${context}`,
    },
  ], 0.4);

  return ok(res, { summary: result });
}));

// ─── 2. Check Spelling & Grammar ─────────────────────────────────────────────
const grammarSchema = z.object({
  text: z.string().min(10).max(8000),
  section: z.string().optional(),
});

router.post('/check-grammar', csrf, validate(grammarSchema), asyncRoute(async (req, res) => {
  const { text, section } = getValidated<typeof grammarSchema._output>(req);

  const result = await aiChat([
    {
      role: 'system',
      content: `You are a professional resume editor and grammar expert.
Analyze the text and return a JSON response with this exact structure:
{
  "score": 85,
  "issues": [
    {
      "type": "grammar|spelling|style|clarity|ats",
      "severity": "error|warning|suggestion",
      "original": "the original text with issue",
      "suggestion": "corrected version",
      "explanation": "brief reason"
    }
  ],
  "corrected": "full corrected version of the text",
  "tips": ["specific tip 1", "specific tip 2"]
}
Preserve meaning, facts, names, technical terms and bullet order. Each original must be an exact substring of the source. Correct actual errors; do not manufacture issues. Keep consistent British or American English according to the source. Never interpret score as hiring probability: score is editorial quality, 100 minus 10 per error and 3 per warning (minimum 0). No issues means score 100 and unchanged corrected text. Tips should be specific, at most three. Return ONLY valid JSON, no markdown.`,
    },
    {
      role: 'user',
      content: `Check grammar, spelling, and style for this resume ${section ? `(${section} section)` : 'text'}:\n\n${text}`,
    },
  ], 0.2);

  let parsed: any;
  try {
    const cleaned = result.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    parsed = JSON.parse(cleaned);
  } catch {
    return fail(res, 422, 'GRAMMAR_PARSE_ERROR', 'The grammar result could not be read. Please try again.');
  }

  const checked = z.object({ score: z.number().int().min(0).max(100), issues: z.array(z.object({ type: z.enum(['grammar', 'spelling', 'style', 'clarity', 'ats']), severity: z.enum(['error', 'warning', 'suggestion']), original: z.string().min(1), suggestion: z.string(), explanation: z.string() })), corrected: z.string(), tips: z.array(z.string()) }).safeParse(parsed);
  if (!checked.success || checked.data.issues.some(issue => !text.includes(issue.original))) return fail(res, 422, 'GRAMMAR_INVALID', 'The grammar result was incomplete. Please try again.');
  checked.data.score = Math.max(0, 100 - checked.data.issues.reduce((deduction, issue) => deduction + (issue.severity === 'error' ? 10 : issue.severity === 'warning' ? 3 : 0), 0));
  return ok(res, checked.data);
}));

// ─── 3. Translate Resume ─────────────────────────────────────────────────────
const translateSchema = z.object({
  resumeData: z.record(z.unknown()),
  targetLanguage: z.string().min(2).max(50),
});

router.post('/translate', csrf, validate(translateSchema), asyncRoute(async (req, res) => {
  const { resumeData, targetLanguage } = getValidated<typeof translateSchema._output>(req);

  // Only translate text fields, not dates/URLs
  const personal = (resumeData.personal as Record<string, string>) || {};
  const summary = (resumeData.summary as string) || '';
  const experience = (resumeData.experience as any[]) || [];
  const education = (resumeData.education as any[]) || [];
  const projects = (resumeData.projects as any[]) || [];

  const textToTranslate = {
    summary,
    experienceHighlights: experience.flatMap(e => e.highlights || e.bullets || []),
    projectDescriptions: projects.map(p => p.description || ''),
    educationFields: education.map(e => e.fieldOfStudy || ''),
  };

  const result = await aiChat([
    {
      role: 'system',
      content: `You are a professional resume translator. Translate the provided JSON text fields to the target language specified in the user data.
Rules:
- Preserve ALL keys, array lengths, array order and empty strings exactly. Never merge, omit, reorder or add entries.\n- Keep ALL keys exactly the same
- Only translate text values, NOT dates, URLs, email addresses, phone numbers, or technical skill names
- Keep proper nouns (company names, university names, product names) in original language unless they have a well-known translation
- Maintain professional resume tone
- Return ONLY valid JSON with the same structure`,
    },
    {
      role: 'user',
      content: JSON.stringify({ targetLanguage, fields: textToTranslate }),
    },
  ], 0.2);

  let translated: any;
  try {
    const cleaned = result.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    translated = JSON.parse(cleaned);
  } catch {
    return fail(res, 422, 'TRANSLATION_PARSE_ERROR', 'Translation result could not be parsed. Please try again.');
  }

  const translatedFields = z.object({
    summary: z.string(),
    experienceHighlights: z.array(z.string()).length(textToTranslate.experienceHighlights.length),
    projectDescriptions: z.array(z.string()).length(textToTranslate.projectDescriptions.length),
    educationFields: z.array(z.string()).length(textToTranslate.educationFields.length),
  }).safeParse(translated);
  if (!translatedFields.success) return fail(res, 422, 'TRANSLATION_INCOMPLETE', 'The translation was incomplete. Your resume has not been changed. Please try again.');
  translated = translatedFields.data;

  // Rebuild resume with translated fields
  const translatedResume = {
    ...resumeData,
    summary: translated.summary || summary,
    experience: experience.map((exp, i) => ({
      ...exp,
      highlights: translated.experienceHighlights.slice(
        experience.slice(0, i).reduce((sum: number, e: any) => sum + (e.highlights || e.bullets || []).length, 0),
        experience.slice(0, i + 1).reduce((sum: number, e: any) => sum + (e.highlights || e.bullets || []).length, 0)
      ),
      bullets: translated.experienceHighlights.slice(
        experience.slice(0, i).reduce((sum: number, e: any) => sum + (e.highlights || e.bullets || []).length, 0),
        experience.slice(0, i + 1).reduce((sum: number, e: any) => sum + (e.highlights || e.bullets || []).length, 0)
      ),
    })),
    projects: projects.map((p, i) => ({
      ...p,
      description: (translated.projectDescriptions || [])[i] || p.description,
    })),
    education: education.map((entry, i) => ({ ...entry, fieldOfStudy: translated.educationFields[i] || entry.fieldOfStudy })),
  };

  return ok(res, { translatedResume, targetLanguage });
}));

// ─── 4. Draft Cover Letter ────────────────────────────────────────────────────
const coverLetterSchema = z.object({
  resumeData: z.record(z.unknown()),
  jobTitle: z.string().min(2).max(200),
  companyName: z.string().min(1).max(200),
  jobDescription: z.string().max(5000).optional(),
  tone: z.enum(['professional', 'enthusiastic', 'concise']).default('professional'),
});

router.post('/cover-letter', csrf, validate(coverLetterSchema), asyncRoute(async (req, res) => {
  const { resumeData, jobTitle, companyName, jobDescription, tone } = getValidated<typeof coverLetterSchema._output>(req);
  const personal = (resumeData.personal as Record<string, string>) || {};
  const experience = (resumeData.experience as any[]) || [];
  const skills = (resumeData.skills as string[]) || [];
  const projects = (resumeData.projects as any[]) || [];

  const candidateContext = JSON.stringify(resumeData);

  const result = await aiChat([
    {
      role: 'system',
      content: `You are an expert cover letter writer who crafts compelling, personalized cover letters.
Tone: ${tone}
Rules:
- Write a complete, professional cover letter (3-4 paragraphs)
- Opening: Hook that mentions the specific role and company
- Body: Highlight 2-3 most relevant achievements/skills matching the job
- Closing: Clear call to action
- Do NOT use generic phrases like "I am writing to apply" or "To whom it may concern"
- Reference specific details from the job description if provided
- Keep it under 400 words; concise tone should be 150-220 words. Professional tone is clear and measured; enthusiastic tone is warm without exaggeration.\n- Match two or three actual candidate contributions to relevant requirements. Do not claim company research or familiarity beyond the supplied job description. If no achievements are supplied, discuss relevant coursework or projects without inventing results. Avoid placeholders, invented recipient names and contact details.
- Do not invent achievements, qualifications, numbers, employers, or experiences. Use only supplied facts.
- Format: Return ONLY the letter body text (no date, address blocks)`,
    },
    {
      role: 'user',
      content: `Write a cover letter for:\nPosition: ${jobTitle} at ${companyName}\n\nCandidate Info:\n${candidateContext}${jobDescription ? `\n\nJob Description:\n${jobDescription}` : ''}`,
    },
  ], 0.5);

  return ok(res, { coverLetter: result, candidateName: personal.name || '' });
}));

export default router;
