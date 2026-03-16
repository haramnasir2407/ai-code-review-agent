import OpenAI from 'openai';
import { ReviewRequest, ReviewResult } from './types';

const isGroq = !!process.env.GROQ_API_KEY;

const client = new OpenAI(
  isGroq
    ? { apiKey: process.env.GROQ_API_KEY, baseURL: 'https://api.groq.com/openai/v1' }
    : { apiKey: process.env.OPENAI_API_KEY }
);

const SYSTEM_PROMPT = `You are an expert code reviewer specializing in readability, structure, and maintainability. 
Analyze the provided code and return a detailed, actionable review as a JSON object.

Your review must follow this exact JSON schema:
{
  "overallScore": <number 0-10, one decimal>,
  "summary": <string: 2-3 sentence overall assessment>,
  "readability": {
    "score": <number 0-10, one decimal>,
    "summary": <string: 1-2 sentence summary of readability>,
    "issues": [
      {
        "line": <number | null>,
        "severity": <"error" | "warning" | "suggestion">,
        "category": "readability",
        "message": <string: clear description of the issue>,
        "suggestion": <string: concrete fix or improvement>
      }
    ]
  },
  "structure": {
    "score": <number 0-10, one decimal>,
    "summary": <string: 1-2 sentence summary of structure>,
    "issues": [
      {
        "line": <number | null>,
        "severity": <"error" | "warning" | "suggestion">,
        "category": "structure",
        "message": <string>,
        "suggestion": <string>
      }
    ]
  },
  "maintainability": {
    "score": <number 0-10, one decimal>,
    "summary": <string: 1-2 sentence summary of maintainability>,
    "issues": [
      {
        "line": <number | null>,
        "severity": <"error" | "warning" | "suggestion">,
        "category": "maintainability",
        "message": <string>,
        "suggestion": <string>
      }
    ]
  },
  "positives": [<string: highlight genuine strengths of the code, 2-5 items>]
}

Guidelines:
- Be specific and actionable. Point to exact issues, not vague platitudes.
- "error" severity = serious problem that will cause bugs or is unmaintainable
- "warning" severity = notable issue that degrades quality but isn't a showstopper
- "suggestion" severity = improvement that would enhance the code but is optional
- Scores: 0-4 poor, 5-6 fair, 7-8 good, 9-10 excellent
- overallScore should be a weighted average of the three categories
- Always include positives, even for poor code (find something constructive)
- Keep issue messages concise but informative (1-2 sentences max)
- Return ONLY the JSON object, no markdown fences or extra text`;

function buildUserPrompt(req: ReviewRequest): string {
  const filenameContext = req.filename ? `Filename: ${req.filename}\n` : '';
  return `${filenameContext}Language: ${req.language}\n\nCode to review:\n\`\`\`${req.language}\n${req.code}\n\`\`\``;
}

export async function reviewCode(req: ReviewRequest): Promise<ReviewResult> {
  const model = isGroq
    ? (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile')
    : (process.env.OPENAI_MODEL || 'gpt-4o');

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildUserPrompt(req) },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('No response received from OpenAI');
  }

  const parsed = JSON.parse(content) as ReviewResult;
  parsed.reviewedAt = new Date().toISOString();
  return parsed;
}
