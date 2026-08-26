import { createClient } from 'jsr:@supabase/supabase-js@2';
import { analyzeImage, solveProblem } from '../_shared/gemini.ts';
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
    const explanationLevel = body.explanation_level ?? 'standard';

    async function saveProblemAndSolution(params: {
      question: string;
      subject: string | null;
      topic: string | null;
      sourceType: string;
      imagePath?: string | null;
    }) {
      const solution = await solveProblem(params.question, explanationLevel);
      if (!solution) {
        return errorResponse(
          'The AI could not generate a readable solution for this problem. Please try again.',
          502
        );
      }

      const { data: problem, error: problemError } = await supabase
        .from('problems')
        .insert({
          user_id: user.id,
          subject: params.subject ?? (solution?.subject as string | undefined) ?? null,
          topic: params.topic ?? (solution?.topic as string | undefined) ?? null,
          difficulty: 'medium',
          question: params.question,
          source_type: params.sourceType,
          image_path: params.imagePath ?? null,
        })
        .select()
        .single();
      if (problemError) throw problemError;

      if (solution) {
        const { data: solutionRow, error: solutionError } = await supabase
          .from('solutions')
          .insert({
            problem_id: problem.id,
            answer: (solution.answer as string) ?? '',
            explanation: (solution.explanation as string) ?? null,
            steps: (solution.steps as unknown) ?? null,
            formula: (solution.formula as string) ?? null,
            explanation_level: explanationLevel,
          })
          .select()
          .single();
        if (solutionError) throw solutionError;

        return { ...problem, solutions: [solutionRow] };
      }

      return problem;
    }

    if (typeof body.question === 'string' && body.question.trim()) {
      if (body.question.length > 5000) {
        return errorResponse('Question must be at most 5000 characters', 422);
      }
      const problem = await saveProblemAndSolution({
        question: body.question,
        subject: null,
        topic: null,
        sourceType: 'text',
      });
      return json({ problem });
    }

    if (body.image_base64) {
      const extracted = await analyzeImage(body.image_base64, body.mime_type ?? 'image/jpeg');
      if (!extracted || !Array.isArray(extracted) || extracted.length === 0) {
        return errorResponse('Could not extract questions from the image.', 422);
      }

      const results = [];
      for (const item of extracted) {
        const question =
          typeof item === 'string'
            ? item
            : typeof item?.question === 'string'
              ? item.question
              : JSON.stringify(item);
        results.push(
          await saveProblemAndSolution({
            question,
            subject: item?.subject ?? null,
            topic: item?.topic ?? null,
            sourceType: 'image',
            imagePath: body.image_path ?? null,
          })
        );
      }
      return json({ problems: results });
    }

    return errorResponse('Provide either "question" or "image_base64"', 422);
  } catch (err) {
    console.error('solve function error:', err);
    return errorResponse(err instanceof Error ? err.message : 'Failed to solve the problem');
  }
});
