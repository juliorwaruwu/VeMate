import { createClient } from 'jsr:@supabase/supabase-js@2';
import { followUpQuestion } from '../_shared/gemini.ts';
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
    const { problem_id, follow_up } = body;

    if (!problem_id || typeof follow_up !== 'string' || !follow_up.trim()) {
      return errorResponse('Provide problem_id and follow_up text', 422);
    }

    if (follow_up.length > 2000) {
      return errorResponse('Follow-up must be at most 2000 characters', 422);
    }

    // Fetch the original problem and solution
    const { data: problem, error: fetchError } = await supabase
      .from('problems')
      .select('question, solutions(answer)')
      .eq('id', problem_id)
      .single();

    if (fetchError || !problem) {
      return errorResponse('Problem not found', 404);
    }

    const originalAnswer = problem.solutions?.[0]?.answer ?? '';

    const answer = await followUpQuestion(problem.question, originalAnswer, follow_up.trim());
    if (!answer) {
      return errorResponse('Could not generate a response. Please try again.', 502);
    }

    return json({ answer });
  } catch (err) {
    console.error('follow-up function error:', err);
    return errorResponse(err instanceof Error ? err.message : 'Failed to process follow-up');
  }
});
