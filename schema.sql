-- Enable Row Level Security
ALTER TABLE IF EXISTS auth.users ENABLE ROW LEVEL SECURITY;

-- Create user_configs table
CREATE TABLE IF NOT EXISTS public.user_configs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    run_policy TEXT CHECK (run_policy IN ('always', 'sampled')) DEFAULT 'sampled' NOT NULL,
    sample_rate_pct INTEGER DEFAULT 25 CHECK (sample_rate_pct >= 0 AND sample_rate_pct <= 100) NOT NULL,
    obfuscate_pii BOOLEAN DEFAULT true NOT NULL,
    max_eval_per_day INTEGER DEFAULT 1000 CHECK (max_eval_per_day >= 0) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    UNIQUE(user_id)
);

-- Create evaluations table
CREATE TABLE IF NOT EXISTS public.evaluations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    interaction_id TEXT NOT NULL,
    prompt TEXT NOT NULL,
    response TEXT NOT NULL,
    score DECIMAL(3,2) CHECK (score >= 0 AND score <= 1) NOT NULL,
    latency_ms INTEGER CHECK (latency_ms >= 0) NOT NULL,
    flags TEXT[] DEFAULT '{}' NOT NULL,
    pii_tokens_redacted INTEGER DEFAULT 0 CHECK (pii_tokens_redacted >= 0) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_evaluations_user_id ON public.evaluations(user_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_created_at ON public.evaluations(created_at);
CREATE INDEX IF NOT EXISTS idx_evaluations_interaction_id ON public.evaluations(interaction_id);
CREATE INDEX IF NOT EXISTS idx_user_configs_user_id ON public.user_configs(user_id);

-- Enable Row Level Security on our tables
ALTER TABLE public.user_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_configs
CREATE POLICY "Users can view their own config" ON public.user_configs
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own config" ON public.user_configs
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own config" ON public.user_configs
    FOR UPDATE USING (auth.uid() = user_id);

-- Create RLS policies for evaluations
CREATE POLICY "Users can view their own evaluations" ON public.evaluations
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own evaluations" ON public.evaluations
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for user_configs updated_at
CREATE TRIGGER update_user_configs_updated_at 
    BEFORE UPDATE ON public.user_configs 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
