const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

// Primary + fallback models. Free tier allows only ~20 requests/day per model,
// and each model has its own separate quota — so when the main flash models are
// exhausted (instant 429s), we fall through to the flash-lite variants.
const MODELS = [
  'gemini-3.5-flash',
  'gemini-3.6-flash',
  'gemini-3.7-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
];
const MAX_RETRIES_PER_MODEL = 2;
const RETRY_DELAY_MS = 400;
const REQUEST_TIMEOUT_MS = 55_000;
// After every model has been tried once, wait out the spike and try primaries again.
const FINAL_ROUND_DELAY_MS = 2500;

// Groq — ultra-fast inference, used as primary when configured.
const GROQ_BASE_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
  'gemma2-9b-it',
];
const GROQ_TIMEOUT_MS = 15_000;

// Keep output small for speed — enough for a clean answer but no fluff.
const TEXT_MAX_OUTPUT_TOKENS = 2048;
const IMAGE_MAX_OUTPUT_TOKENS = 2048;

const LEVEL_MAX_OUTPUT_TOKENS: Record<string, number> = {
  simple: 1024,
  standard: 1536,
  detailed: 2048,
  exam: 1024,
};

function apiKey(): string {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) throw new Error('GEMINI_API_KEY is not configured');
  return key;
}

function groqApiKey(): string | null {
  return Deno.env.get('GROQ_API_KEY') ?? null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface GeminiOptions {
  maxOutputTokens?: number;
  plainText?: boolean;
}

// ─── Groq (ultra-fast) ────────────────────────────────────────────────

async function requestGroq(
  model: string,
  prompt: string,
  maxTokens: number,
  jsonMode = false
): Promise<string> {
  const key = groqApiKey();
  if (!key) throw new Error('GROQ_API_KEY not configured');

  const url = GROQ_BASE_URL;
  const body: Record<string, unknown> = {
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: maxTokens,
  };
  if (jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(GROQ_TIMEOUT_MS),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const err = new Error(`Groq (${model}) responded ${response.status}: ${body.slice(0, 200)}`);
    (err as any).status = response.status;
    throw err;
  }

  const json = await response.json();
  const text: string = json?.choices?.[0]?.message?.content ?? '';

  if (!text.trim()) {
    const err = new Error('Groq returned empty content');
    (err as any).status = 502;
    throw err;
  }
  return text;
}

async function callGroq(prompt: string, maxTokens: number, jsonMode = false): Promise<string | null> {
  if (!groqApiKey()) return null;

  for (const model of GROQ_MODELS) {
    try {
      const text = await requestGroq(model, prompt, maxTokens, jsonMode);
      if (text.trim()) return text;
    } catch (err: any) {
      const status: number = err.status ?? 0;
      const retryable = [429, 500, 502, 503, 504].includes(status);
      console.error(`Groq call failed (model=${model}):`, err.message);
      if (!retryable) break;
      await sleep(200);
    }
  }
  return null;
}

async function requestModel(
  model: string,
  payload: Record<string, unknown>
): Promise<string> {
  const url = `${GEMINI_BASE_URL}/${model}:generateContent?key=${apiKey()}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const err = new Error(
      `Gemini (${model}) responded ${response.status}: ${body.slice(0, 200)}`
    );
    (err as any).status = response.status;
    throw err;
  }

  const json = await response.json();
  const candidate = json?.candidates?.[0];
  const text: string =
    candidate?.content?.parts?.map((p: any) => p?.text ?? '').join('') ?? '';

  if (!text.trim()) {
    const reason =
      candidate?.finishReason ?? json?.promptFeedback?.blockReason ?? 'EMPTY';
    const err = new Error(`Gemini returned no content (finishReason=${reason})`);
    (err as any).status = 502;
    throw err;
  }
  return text;
}

async function callGeminiPayload(payload: Record<string, unknown>, skipJsonMode = false): Promise<string> {
  if (skipJsonMode) {
    // For plain text responses, don't force JSON mode
    return withRetries(payload);
  }

  // Low-latency config: skip hidden reasoning tokens and force pure JSON output.
  // If a model rejects these fields (400), fall back to the plain payload.
  const generationConfig = payload.generationConfig as Record<string, unknown> | undefined;
  const enhanced: Record<string, unknown> = {
    ...payload,
    generationConfig: {
      ...generationConfig,
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingBudget: 0 },
    },
  };

  try {
    return await withRetries(enhanced);
  } catch (err: any) {
    if (err?.status === 400) {
      console.error('Gemini rejected low-latency config, retrying without it:', err.message);
      return await withRetries(payload);
    }
    throw err;
  }
}

async function withRetries(payload: Record<string, unknown>): Promise<string> {
  let lastError: Error | null = null;

  const runPass = async () => {
    for (const model of MODELS) {
      for (let attempt = 1; attempt <= MAX_RETRIES_PER_MODEL; attempt++) {
        try {
          return await requestModel(model, payload);
        } catch (err: any) {
          lastError = err;
          const status: number = err.status ?? 0;
          const retryable = [429, 500, 502, 503, 504].includes(status);
          console.error(
            `Gemini call failed (model=${model}, attempt=${attempt}):`,
            err.message
          );
          if (!retryable || attempt === MAX_RETRIES_PER_MODEL) break;
          await sleep(RETRY_DELAY_MS * attempt);
        }
      }
    }
    return null;
  };

  const firstPass = await runPass();
  if (firstPass !== null) return firstPass;

  // Every model was busy — wait briefly and give the primary models one more chance.
  console.error(`All Gemini models busy; final retry round in ${FINAL_ROUND_DELAY_MS}ms`);
  await sleep(FINAL_ROUND_DELAY_MS);
  for (const model of MODELS.slice(0, 2)) {
    try {
      return await requestModel(model, payload);
    } catch (err: any) {
      lastError = err;
      console.error(`Gemini final-round call failed (model=${model}):`, err.message);
    }
  }

  throw new Error(
    `The AI service is busy or unavailable right now. Please try again in a moment. (${
      lastError?.message ?? 'unknown error'
    })`
  );
}

async function callGemini(prompt: string, options?: GeminiOptions): Promise<string> {
  const maxTokens = options?.maxOutputTokens ?? TEXT_MAX_OUTPUT_TOKENS;
  // Detect if the prompt expects JSON output
  const expectsJson = !options?.plainText && (
    prompt.includes('Return your response as JSON') ||
    prompt.includes('Return ONLY a valid JSON') ||
    prompt.includes('Return JSON:') ||
    prompt.includes('"is_correct"') ||
    prompt.includes('JSON array:')
  );

  // Try Groq first — much faster inference
  const groqResult = await callGroq(prompt, maxTokens, expectsJson);
  if (groqResult) return groqResult;

  // Fall back to Gemini
  if (options?.plainText) {
    // For plain text responses, skip JSON mode
    return callGeminiPayload({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: maxTokens,
      },
    }, true);
  }

  return callGeminiPayload({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: maxTokens,
    },
  });
}

async function callGeminiWithImage(
  prompt: string,
  imageBase64: string,
  mimeType: string
): Promise<string> {
  return callGeminiPayload({
    contents: [
      {
        parts: [
          { text: prompt },
          { inline_data: { mime_type: mimeType, data: imageBase64 } },
        ],
      },
    ],
    generationConfig: { temperature: 0.3, maxOutputTokens: IMAGE_MAX_OUTPUT_TOKENS },
  });
}

function containsCorruptingControls(value: unknown): boolean {
  if (typeof value === 'string') {
    // \b and \f are VALID JSON escapes (backspace/form-feed) but almost always
    // signal LaTeX corruption here (\frac, \beta, \boxed were mangled).
    return /[\u0008\u000c]/.test(value);
  }
  if (Array.isArray(value)) return value.some(containsCorruptingControls);
  if (value && typeof value === 'object') return Object.values(value).some(containsCorruptingControls);
  return false;
}

function parseJsonFromResponse(text: string): unknown | null {
  let cleaned = text.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
  }

  // Escape stray backslashes that are not valid JSON escapes (\p -> \\p).
  const escapeStrayBackslashes = (s: string) =>
    s.replace(/\\(?![\\/"bfnrtu])/g, '\\\\');

  // Double backslash-letter sequences (\frac -> \\frac) so LaTeX survives parsing.
  const escapeLatexCommands = (s: string) =>
    s.replace(/\\([a-zA-Z])/g, '\\\\$1');

  const candidates = [
    cleaned,
    escapeStrayBackslashes(cleaned),
    escapeLatexCommands(cleaned),
  ];

  // Accept the first parse that is free of corrupting control characters;
  // keep a corrupted parse only as a last resort.
  let fallbackParsed;
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (!containsCorruptingControls(parsed)) return parsed;
      if (fallbackParsed === undefined) fallbackParsed = parsed;
    } catch {
      // keep trying
    }
  }
  if (fallbackParsed !== undefined) return fallbackParsed;

  const match = cleaned.match(/\{[\s\S]*\}/) ?? cleaned.match(/\[[\s\S]*\]/);
  if (match) {
    for (const candidate of [
      match[0],
      escapeStrayBackslashes(match[0]),
      escapeLatexCommands(match[0]),
    ]) {
      try {
        const parsed = JSON.parse(candidate);
        if (!containsCorruptingControls(parsed)) return parsed;
        if (fallbackParsed === undefined) fallbackParsed = parsed;
      } catch {
        // keep trying
      }
    }
    if (fallbackParsed !== undefined) return fallbackParsed;
  }
  return null;
}

const LEVEL_INSTRUCTIONS: Record<string, string> = {
  simple: `STYLE — SIMPLE: Plain everyday language. Explain technical terms in parentheses. One short sentence per step. Add a real-life analogy. Summarize in 2 friendly sentences.`,
  standard: `STYLE — STANDARD: Clear high-school level. Name the rule/formula at each step. 1–2 sentences per step (what + why). Define symbols on first use. Summarize in 2–3 sentences.`,
  detailed: `STYLE — DETAILED: Explain what, why, and when at each step. Reference theorems by name. Show intermediate calculations. Summarize with strategy, key concepts, and common mistakes.`,
  exam: `STYLE — EXAM: Tight model answer. Mostly math work lines with minimal justification. No commentary. One-sentence summary.`,
};

function levelInstruction(level: string): string {
  return (
    LEVEL_INSTRUCTIONS[level] ??
    `${LEVEL_INSTRUCTIONS.standard}\n(The requested style "${level}" is unknown, so use the standard style.)`
  );
}

export async function solveProblem(
  question: string,
  explanationLevel = 'standard'
): Promise<Record<string, unknown> | null> {
  const style = levelInstruction(explanationLevel);

  const prompt = `Solve this problem. Be concise and direct.

${style}

RULES:
- Match the language of the question (Indonesian→Indonesian, English→English). Never mix languages.
- LaTeX in "formula" and step "math" fields only (no $ delimiters). Use \\frac{}{}, ^, \\sqrt{}, \\times, \\div, =.
- "answer" field: clean plain text, no LaTeX. Use comma for Indonesian decimals, period for English.
- Steps: clear sentences (what + why). No "Step X:" prefix.
- For Biology/General Knowledge: set formula="", steps=[], answer=direct text summary.

Question: ${question}

JSON response:
{"subject":"...","topic":"...","answer":"...","formula":"...","steps":[{"step":1,"description":"...","math":"..."}],"explanation":"..."}

Return JSON only.`;

  const response = await callGemini(prompt, {
    maxOutputTokens: LEVEL_MAX_OUTPUT_TOKENS[explanationLevel] ?? TEXT_MAX_OUTPUT_TOKENS,
  });
  const parsed = parseJsonFromResponse(response) as Record<string, unknown> | null;
  if (parsed) return parsed;

  // One retry — occasionally the model wraps JSON in prose or breaks escaping.
  console.error('solveProblem: first response was not parseable JSON, retrying');
  const retry = await callGemini(prompt, {
    maxOutputTokens: LEVEL_MAX_OUTPUT_TOKENS[explanationLevel] ?? TEXT_MAX_OUTPUT_TOKENS,
  });
  return parseJsonFromResponse(retry) as Record<string, unknown> | null;
}

export async function analyzeImage(
  imageBase64: string,
  mimeType: string
): Promise<{ question: string; subject?: string; topic?: string }[] | null> {
  const text = await callGeminiWithImage(
    `Analyze this homework image. Detect the language of the content. Extract all mathematical, scientific or general knowledge questions. For each question, identify: 1) The exact question text (preserve the original language), 2) The subject (Mathematics/Physics/Chemistry/Biology/General Knowledge), 3) The specific topic. Return as JSON array: [{"question": "...", "subject": "...", "topic": "..."}]`,
    imageBase64,
    mimeType
  );
  return parseJsonFromResponse(text) as {
    question: string;
    subject?: string;
    topic?: string;
  }[] | null;
}

export async function checkAnswerWithGemini(
  question: string,
  userAnswer: string,
  correctAnswer: string
): Promise<{ is_correct: boolean; feedback: string } | null> {
  const prompt = `Grade this student answer. Be lenient.

Question: ${question}
Student: ${userAnswer}
Correct: ${correctAnswer}

Match language of question (ID→ID, EN→EN).

RULES:
- CORRECT if answer CONTAINS the correct answer anywhere (even with extra words/work).
- Ignore formatting, capitalization, units ("50 km/h" vs "50"), equivalent forms (0.5 vs 1/2).
- INCORRECT only if final result genuinely differs.
- When in doubt about formatting, choose CORRECT.

JSON: {"is_correct":true/false,"feedback":"..."}`;

  const response = await callGemini(prompt);
  return parseJsonFromResponse(response) as {
    is_correct: boolean;
    feedback: string;
  } | null;
}

export async function generatePracticeQuestions(
  subject: string,
  topic: string,
  difficulty: string,
  count: number
): Promise<
  { question: string; correct_answer: string; explanation?: string }[] | null
> {
  const prompt = `Generate ${count} ${difficulty} ${subject} - ${topic} practice questions.

Match language of topic (ID→Indonesian, EN→English).

Each: question, correct_answer (plain text, no LaTeX), explanation (1-2 sentences).
Use × for multiply, ÷ for divide, = for equals. Comma for ID decimals, period for EN.

JSON array: [{"question":"...","correct_answer":"...","explanation":"..."}]`;

  const response = await callGemini(prompt);
  return parseJsonFromResponse(response) as {
    question: string;
    correct_answer: string;
    explanation?: string;
  }[] | null;
}

export async function followUpQuestion(
  originalQuestion: string,
  originalAnswer: string,
  followUp: string
): Promise<string | null> {
  const prompt = `Answer this follow-up question concisely. Match the language of the original question.

Original: ${originalQuestion}
Answer: ${originalAnswer}
Follow-up: ${followUp}

Reply with the answer text only. No JSON, no markdown.`;

  const response = await callGemini(prompt, { maxOutputTokens: TEXT_MAX_OUTPUT_TOKENS, plainText: true });
  return response?.trim() || null;
}
