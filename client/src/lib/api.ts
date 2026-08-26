import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

async function invokeFn<T = any>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload: any = await error.context.json().catch(() => null);
      throw new Error(payload?.error || `Edge function "${name}" failed`);
    }
    throw new Error(
      `Cannot reach the "${name}" Edge Function. Deploy it with: supabase functions deploy ${name}`
    );
  }
  return data as T;
}

export function friendlyAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const msg = raw.toLowerCase();

  if (msg.includes('invalid login credentials')) {
    return 'Wrong email or password. Please try again.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Please confirm your email address first. Check your inbox for the confirmation link.';
  }
  if (msg.includes('already registered')) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (msg.includes('password should be at least') || msg.includes('too weak')) {
    return 'That password is too short or too weak. Use at least 6 characters.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (msg.includes('signups not allowed')) {
    return 'New registrations are currently disabled.';
  }
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed')) {
    return 'Cannot reach the server. Check your internet connection and try again.';
  }
  if (!raw || msg.includes('unknown')) {
    return 'Something went wrong. Please try again.';
  }
  return raw;
}

export interface Solution {
  id: string;
  problem_id: string;
  answer: string;
  explanation: string | null;
  steps: { step: number; description: string; math: string }[] | null;
  formula: string | null;
}

export interface Problem {
  id: string;
  user_id: string;
  subject: string | null;
  topic: string | null;
  difficulty: string;
  question: string;
  source_type: string;
  image_path: string | null;
  created_at: string;
  solutions?: Solution | Solution[] | null;
}

export interface ProblemWithSolution extends Problem {
  solution?: Solution | null;
}

export interface PracticeQuestionRow {
  id: string;
  subject: string;
  topic: string;
  difficulty: string;
  question: string;
  correct_answer: string;
  explanation: string | null;
}

export interface DailyPoint {
  date: string;
  count: number;
}

export interface Stats {
  total_problems: number;
  math_problems: number;
  physics_problems: number;
  chemistry_problems: number;
  biology_problems: number;
  general_problems: number;
  recent_problems: ProblemWithSolution[];
  subject_counts: Record<string, number>;
  topic_counts: Record<string, number>;
  daily_series: DailyPoint[];
  streak_days: number;
  week_delta_percent: number | null;
  answered_count: number;
  accuracy_percent: number | null;
  top_subject: string | null;
  top_subject_count: number;
}

const PAGE_SIZE = 20;

function withSolution(problem: Problem): ProblemWithSolution {
  const s = problem.solutions;
  const solution = Array.isArray(s) ? (s[0] ?? null) : (s ?? null);
  const { solutions: _omit, ...rest } = problem;
  return { ...rest, solution };
}

function trackActivity(key: string) {
  try {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      const fullKey = `vemate-${key}-${user.id}`;
      const current = parseInt(localStorage.getItem(fullKey) ?? '0');
      localStorage.setItem(fullKey, String(current + 1));
    });
  } catch { /* ignore */ }
}

export const auth = {
  user: async () => {
    const { data } = await supabase.auth.getUser();
    return data.user;
  },
};

export const problems = {
  solveText: async (payload: { question: string; explanation_level?: string }) => {
    const data = await invokeFn('solve', payload);
    trackActivity('problems-solved');
    return { data };
  },

  solveImage: async (file: File, explanationLevel = 'standard') => {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
      reader.onerror = () => reject(new Error('Failed to read the image file'));
      reader.readAsDataURL(file);
    });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const ext = file.name.split('.').pop() || 'jpg';
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('homework')
      .upload(path, file, { contentType: file.type });
    if (uploadError) throw uploadError;

    const data = await invokeFn('solve', {
      image_base64: base64,
      mime_type: file.type,
      image_path: path,
      explanation_level: explanationLevel,
    });
    trackActivity('problems-solved');
    return { data };
  },

  getHistory: async (page = 1) => {
    const from = (page - 1) * PAGE_SIZE;
    const { data, count, error } = await supabase
      .from('problems')
      .select('*, solutions(*)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    return {
      data: (data ?? []).map(withSolution),
      last_page: Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE)),
    };
  },

  getOne: async (id: string) => {
    const { data, error } = await supabase
      .from('problems')
      .select('*, solutions(*)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Problem not found');
    return { data: { problem: withSolution(data as Problem) } };
  },

  toggleFavorite: async (id: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: existing } = await supabase
      .from('favorites')
      .select('id')
      .eq('user_id', user.id)
      .eq('problem_id', id)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase.from('favorites').delete().eq('id', existing.id);
      if (error) throw error;
      return { data: { favorited: false } };
    }

    const { error } = await supabase
      .from('favorites')
      .insert({ user_id: user.id, problem_id: id });
    if (error) throw error;
    return { data: { favorited: true } };
  },

  isFavorited: async (id: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    const { data } = await supabase
      .from('favorites')
      .select('id')
      .eq('user_id', user.id)
      .eq('problem_id', id)
      .maybeSingle();
    return !!data;
  },

  getFavorites: async () => {
    const { data, error } = await supabase
      .from('favorites')
      .select('created_at, problems!inner(*, solutions(*))')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return {
      data: (data ?? []).map((row) =>
        withSolution((row as { problems: unknown }).problems as Problem)
      ),
    };
  },

  getStats: async (): Promise<{ data: Stats }> => {
    const [problemsRes, answersRes] = await Promise.all([
      supabase
        .from('problems')
        .select('id, subject, topic, created_at, solutions(*)')
        .order('created_at', { ascending: false }),
      supabase.from('user_answers').select('is_correct, created_at'),
    ]);
    const { data, error } = problemsRes;
    if (error) throw error;

    const rows = (data ?? []) as unknown as Problem[];
    const subjectCounts: Record<string, number> = {};
    const topicCounts: Record<string, number> = {};
    for (const row of rows) {
      if (row.subject) subjectCounts[row.subject] = (subjectCounts[row.subject] ?? 0) + 1;
      if (row.topic) topicCounts[row.topic] = (topicCounts[row.topic] ?? 0) + 1;
    }
    const topTopics = Object.fromEntries(
      Object.entries(topicCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
    );

    const dayKey = (iso: string) => iso.slice(0, 10);
    const daily_series: DailyPoint[] = [];
    const countsByDay = new Map<string, number>();
    for (const row of rows) {
      const key = dayKey(row.created_at);
      countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
    }
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      daily_series.push({ date: key, count: countsByDay.get(key) ?? 0 });
    }

    const activeDays = new Set(rows.map((r) => dayKey(r.created_at)));
    let streak_days = 0;
    const cursor = new Date();
    if (!activeDays.has(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`)) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (true) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      if (!activeDays.has(key)) break;
      streak_days += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    const now = Date.now();
    const week = 7 * 24 * 60 * 60 * 1000;
    const thisWeek = rows.filter((r) => now - new Date(r.created_at).getTime() < week).length;
    const prevWeek = rows.filter((r) => {
      const age = now - new Date(r.created_at).getTime();
      return age >= week && age < 2 * week;
    }).length;
    const week_delta_percent =
      prevWeek > 0 ? Math.round(((thisWeek - prevWeek) / prevWeek) * 100) : thisWeek > 0 ? null : 0;

    const answers = answersRes.data ?? [];
    const correctCount = answers.filter((a) => a.is_correct === true).length;
    const accuracy_percent =
      answers.length > 0 ? Math.round((correctCount / answers.length) * 100) : null;

    const topEntry = Object.entries(subjectCounts).sort((a, b) => b[1] - a[1])[0];

    return {
      data: {
        total_problems: rows.length,
        math_problems: subjectCounts['Mathematics'] ?? 0,
        physics_problems: subjectCounts['Physics'] ?? 0,
        chemistry_problems: subjectCounts['Chemistry'] ?? 0,
        biology_problems: subjectCounts['Biology'] ?? 0,
        general_problems: subjectCounts['General Knowledge'] ?? 0,
        recent_problems: rows.slice(0, 5).map(withSolution),
        subject_counts: subjectCounts,
        topic_counts: topTopics,
        daily_series,
        streak_days,
        week_delta_percent,
        answered_count: answers.length,
        accuracy_percent,
        top_subject: topEntry?.[0] ?? null,
        top_subject_count: topEntry?.[1] ?? 0,
      },
    };
  },

  deleteProblem: async (id: string) => {
    const { error } = await supabase.from('problems').delete().eq('id', id);
    if (error) throw error;
  },
};

export const checkAnswer = async (payload: { problem_id: string; answer: string }) => {
  const data = await invokeFn('check-answer', payload);
  return { data };
};

export const followUp = async (payload: { problem_id: string; follow_up: string }) => {
  const data = await invokeFn('follow-up', payload);
  return { data };
};

export const practice = {
  generate: async (payload: {
    subject: string;
    topic: string;
    difficulty: string;
    count?: number;
  }) => {
    const data = await invokeFn('practice-generate', payload);
    return { data };
  },
};

export function trackPracticeSession() {
  trackActivity('practice-done');
}

export function trackStreak() {
  trackActivity('streak');
}

export default supabase;
