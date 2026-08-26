import { createClient } from 'jsr:@supabase/supabase-js@2';
import { checkAnswerWithGemini } from '../_shared/gemini.ts';
import { errorResponse, handleOptions, json } from '../_shared/http.ts';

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
    const problemId: string | undefined = body.problem_id;
    const answer: string | undefined = body.answer;

    if (!problemId || typeof answer !== 'string' || !answer.trim()) {
      return errorResponse('problem_id and answer are required', 422);
    }
    if (answer.length > 5000) {
      return errorResponse('Answer must be at most 5000 characters', 422);
    }

    const { data: problem, error: problemError } = await supabase
      .from('problems')
      .select('id, question, solutions(answer)')
      .eq('id', problemId)
      .maybeSingle();
    if (problemError) throw problemError;
    if (!problem) return errorResponse('Problem not found', 404);

    const correctAnswer =
      (Array.isArray(problem.solutions)
        ? problem.solutions[0]?.answer
        : problem.solutions?.answer) ?? '';

    const result = await checkAnswerWithGemini(problem.question, answer, correctAnswer);

    const { data: userAnswer, error: insertError } = await supabase
      .from('user_answers')
      .insert({
        user_id: user.id,
        problem_id: problemId,
        answer,
        is_correct: result?.is_correct ?? null,
        feedback: result?.feedback ?? null,
      })
      .select()
      .single();
    if (insertError) throw insertError;

    return json({ user_answer: userAnswer, correct_answer: correctAnswer });
  } catch (err) {
    console.error('check-answer function error:', err);
    return errorResponse(err instanceof Error ? err.message : 'Failed to check the answer');
  }
});
