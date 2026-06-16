-- SQL Schema for Project Apex
-- Execute this script in your Supabase SQL Editor.

-- 1. Create Profiles Table (Linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username VARCHAR(100) UNIQUE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Allow public read access to profiles" 
ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Allow users to update own profile" 
ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Trigger to automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, username)
    VALUES (new.id, COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- 2. Create Collections Table
CREATE TABLE IF NOT EXISTS public.collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for Collections
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;

-- Owner security policy for collections
CREATE POLICY "Users can manage own collections" 
ON public.collections FOR ALL USING (auth.uid() = profile_id);


-- 3. Create Requests Table
CREATE TABLE IF NOT EXISTS public.requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL CHECK (method IN ('GET', 'POST', 'PUT', 'DELETE')),
    url TEXT NOT NULL,
    headers JSONB DEFAULT '{}'::jsonb,
    body TEXT,
    assertions JSONB DEFAULT '[]'::jsonb, -- Array of { type, target, expected }
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for Requests
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;

-- Owner security policy for requests
CREATE POLICY "Users can manage requests of own collections" 
ON public.requests FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.collections
        WHERE collections.id = requests.collection_id AND collections.profile_id = auth.uid()
    )
);


-- 4. Create Test Runs Table
CREATE TABLE IF NOT EXISTS public.test_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
    triggered_by VARCHAR(50) DEFAULT 'manual' CHECK (triggered_by IN ('manual', 'github_actions')),
    status VARCHAR(20) DEFAULT 'running' CHECK (status IN ('running', 'passed', 'failed')),
    started_at TIMESTAMPTZ DEFAULT NOW(),
    duration_ms INT DEFAULT 0,
    success_rate NUMERIC(5, 2) DEFAULT 0.00
);

-- Enable RLS for Test Runs
ALTER TABLE public.test_runs ENABLE ROW LEVEL SECURITY;

-- Owner security policy for test runs
CREATE POLICY "Users can view own test runs" 
ON public.test_runs FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.collections
        WHERE collections.id = test_runs.collection_id AND collections.profile_id = auth.uid()
    )
);

CREATE POLICY "Users can manage own test runs" 
ON public.test_runs FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.collections
        WHERE collections.id = test_runs.collection_id AND collections.profile_id = auth.uid()
    )
);


-- 5. Create Test Results Table
CREATE TABLE IF NOT EXISTS public.test_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    test_run_id UUID NOT NULL REFERENCES public.test_runs(id) ON DELETE CASCADE,
    request_id UUID NOT NULL REFERENCES public.requests(id) ON DELETE CASCADE,
    status VARCHAR(10) CHECK (status IN ('passed', 'failed')),
    status_code INT,
    response_time_ms INT,
    assertion_results JSONB DEFAULT '[]'::jsonb -- Details of matching assertions
);

-- Enable RLS for Test Results
ALTER TABLE public.test_results ENABLE ROW LEVEL SECURITY;

-- Owner security policy for test results
CREATE POLICY "Users can view own test results" 
ON public.test_results FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.test_runs
        JOIN public.collections ON collections.id = test_runs.collection_id
        WHERE test_runs.id = test_results.test_run_id AND collections.profile_id = auth.uid()
    )
);

CREATE POLICY "Users can manage own test results" 
ON public.test_results FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.test_runs
        JOIN public.collections ON collections.id = test_runs.collection_id
        WHERE test_runs.id = test_results.test_run_id AND collections.profile_id = auth.uid()
    )
);
