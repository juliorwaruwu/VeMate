-- VeMate Database Schema for Supabase PostgreSQL
-- Run this whole file in the Supabase SQL Editor (Dashboard -> SQL Editor)
--
-- Users are managed by Supabase Auth (auth.users). No public.users table needed.
-- All app tables reference auth.users(id) and are protected by Row Level Security.

-- ============================================================
-- Tables
-- ============================================================

CREATE TABLE IF NOT EXISTS problems (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    subject VARCHAR(255) NULL,
    topic VARCHAR(255) NULL,
    difficulty VARCHAR(255) DEFAULT 'medium',
    question TEXT NOT NULL,
    source_type VARCHAR(255) DEFAULT 'text',
    image_path VARCHAR(255) NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS solutions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID NOT NULL UNIQUE REFERENCES problems(id) ON DELETE CASCADE,
    answer TEXT NOT NULL,
    explanation TEXT NULL,
    steps JSONB NULL,
    formula TEXT NULL,
    explanation_level TEXT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    answer TEXT NOT NULL,
    is_correct BOOLEAN NULL,
    feedback TEXT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, problem_id)
);

CREATE TABLE IF NOT EXISTS practice_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject VARCHAR(255) NOT NULL,
    topic VARCHAR(255) NOT NULL,
    difficulty VARCHAR(255) DEFAULT 'medium',
    question TEXT NOT NULL,
    correct_answer TEXT NOT NULL,
    explanation TEXT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- Indexes
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_problems_user_id ON problems(user_id);
CREATE INDEX IF NOT EXISTS idx_problems_subject ON problems(subject);
CREATE INDEX IF NOT EXISTS idx_solutions_problem_id ON solutions(problem_id);
CREATE INDEX IF NOT EXISTS idx_user_answers_user_id ON user_answers(user_id);
CREATE INDEX IF NOT EXISTS idx_user_answers_problem_id ON user_answers(problem_id);
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_practice_questions_subject_topic ON practice_questions(subject, topic);

-- ============================================================
-- updated_at trigger
-- ============================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_problems_updated_at ON problems;
CREATE TRIGGER trg_problems_updated_at
    BEFORE UPDATE ON problems
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_solutions_updated_at ON solutions;
CREATE TRIGGER trg_solutions_updated_at
    BEFORE UPDATE ON solutions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_user_answers_updated_at ON user_answers;
CREATE TRIGGER trg_user_answers_updated_at
    BEFORE UPDATE ON user_answers
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_favorites_updated_at ON favorites;
CREATE TRIGGER trg_favorites_updated_at
    BEFORE UPDATE ON favorites
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- Row Level Security
-- ============================================================

ALTER TABLE problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE solutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE practice_questions ENABLE ROW LEVEL SECURITY;

-- problems: users see and manage only their own rows.
-- Edge Functions insert on behalf of the authenticated user (JWT-scoped client).
DROP POLICY IF EXISTS "Users can view own problems" ON problems;
CREATE POLICY "Users can view own problems" ON problems
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own problems" ON problems;
CREATE POLICY "Users can insert own problems" ON problems
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own problems" ON problems;
CREATE POLICY "Users can update own problems" ON problems
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own problems" ON problems;
CREATE POLICY "Users can delete own problems" ON problems
    FOR DELETE USING (auth.uid() = user_id);

-- solutions: readable if you own the parent problem; writable by the owner.
DROP POLICY IF EXISTS "Users can view solutions of own problems" ON solutions;
CREATE POLICY "Users can view solutions of own problems" ON solutions
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM problems p WHERE p.id = solutions.problem_id AND p.user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Users can insert solutions for own problems" ON solutions;
CREATE POLICY "Users can insert solutions for own problems" ON solutions
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM problems p WHERE p.id = solutions.problem_id AND p.user_id = auth.uid())
    );

-- user_answers: fully owned by the user.
DROP POLICY IF EXISTS "Users can view own answers" ON user_answers;
CREATE POLICY "Users can view own answers" ON user_answers
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own answers" ON user_answers;
CREATE POLICY "Users can insert own answers" ON user_answers
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- favorites: fully owned by the user.
DROP POLICY IF EXISTS "Users can view own favorites" ON favorites;
CREATE POLICY "Users can view own favorites" ON favorites
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own favorites" ON favorites;
CREATE POLICY "Users can insert own favorites" ON favorites
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own favorites" ON favorites;
CREATE POLICY "Users can delete own favorites" ON favorites
    FOR DELETE USING (auth.uid() = user_id);

-- practice_questions: generated by Edge Functions on behalf of authenticated users,
-- readable by any authenticated user so they can review generated sets.
DROP POLICY IF EXISTS "Authenticated users can view practice questions" ON practice_questions;
CREATE POLICY "Authenticated users can view practice questions" ON practice_questions
    FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert practice questions" ON practice_questions;
CREATE POLICY "Authenticated users can insert practice questions" ON practice_questions
    FOR INSERT TO authenticated WITH CHECK (true);

-- ============================================================
-- Storage bucket for homework images
-- ============================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('homework', 'homework', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Users can upload own homework images" ON storage.objects;
CREATE POLICY "Users can upload own homework images" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'homework' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Users can view own homework images" ON storage.objects;
CREATE POLICY "Users can view own homework images" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'homework' AND (storage.foldername(name))[1] = auth.uid()::text);
