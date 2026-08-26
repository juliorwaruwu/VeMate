import { createClient } from 'jsr:@supabase/supabase-js@2';
import { generatePracticeQuestions } from '../_shared/gemini.ts';
import { errorResponse, handleOptions, json } from '../_shared/http.ts';

const VALID_DIFFICULTIES = ['easy', 'medium', 'hard', 'advanced'];

Deno.serve(async (req) => {
  const optionsResponse = handleOptions(req);
  if (optionsResponse) return optionsResponse;

  try {
    const authorization = req.headers.get('Authorization');
    if (!authorization) return errorResponse('Missing authorization header', 401);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      {
        global: { headers: { Authorization: authorization } },
        auth: { persistSession: false },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return errorResponse('Unauthorized', 401);

    const body = await req.json();
    const subject: string | undefined = body.subject;
    const topic: string | undefined = body.topic;
    const difficulty: string | undefined = body.difficulty;
    const count = Math.min(Math.max(Number(body.count) || 5, 1), 20);

    if (!subject || !topic || !difficulty) {
      return errorResponse('subject, topic and difficulty are required', 422);
    }
    if (!VALID_DIFFICULTIES.includes(difficulty)) {
      return errorResponse('difficulty must be one of: easy, medium, hard, advanced', 422);
    }

    const questions = await generatePracticeQuestions(subject, topic, difficulty, count);
    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return errorResponse('Failed to generate practice questions.');
    }

    const saved = [];
    for (const q of questions) {
      const questionText =
        typeof q === 'string'
          ? q
          : typeof q?.question === 'string'
            ? q.question
            : JSON.stringify(q);
      const correctAnswer =
        typeof q === 'object' && q !== null ? String(q.correct_answer ?? '') : '';
      const explanation =
        typeof q === 'object' && q !== null
          ? ((q.explanation as string | undefined) ?? null)
          : null;

      const { data: row, error } = await supabase
        .from('practice_questions')
        .insert({
          subject,
          topic,
          difficulty,
          question: questionText,
          correct_answer: correctAnswer,
          explanation,
        })
        .select()
        .single();
      if (error) throw error;
      saved.push(row);
    }

    return json({ questions: saved });
  } catch (err) {
    console.error('practice-generate function error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Failed to generate practice questions.'
    );
  }
});
