# Manual Database Setup

Since the service role key isn't set up, you need to create the database tables manually in Supabase:

## Step 1: Go to Supabase Dashboard
1. Open https://supabase.com/dashboard
2. Select your project
3. Go to **SQL Editor** in the left sidebar

## Step 2: Run This SQL Code
Copy and paste this entire SQL code into the SQL Editor and click **Run**:

```sql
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

-- Enable Row Level Security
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
```

## Step 3: Test Signup
After running the SQL:
1. Go to http://localhost:3000/login
2. Click "Sign Up" tab
3. Create a new account
4. You should be redirected to `/dashboard`

## Step 4: (Optional) Disable Email Confirmation
If you want immediate signup without email confirmation:
1. Go to **Authentication** → **Settings** in Supabase dashboard
2. Turn off **"Enable email confirmations"**
3. Save changes
