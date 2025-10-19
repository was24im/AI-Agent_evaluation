const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing environment variables!')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function createTables() {
  console.log('🔧 Creating database tables...')
  
  try {
    // Test connection first
    const { data: testData, error: testError } = await supabase
      .from('auth.users')
      .select('count')
      .limit(1)
    
    if (testError) {
      console.log('⚠️  Connection test failed:', testError.message)
    } else {
      console.log('✅ Connected to Supabase')
    }

    // Try to create tables using direct SQL execution
    console.log('📝 Attempting to create tables...')
    
    // Note: This approach might not work with anon key due to RLS
    // But let's try it first
    console.log('⚠️  Note: You may need to create tables manually in Supabase dashboard')
    console.log('📋 Copy this SQL and run it in Supabase SQL Editor:')
    console.log('')
    console.log('-- Create user_configs table')
    console.log('CREATE TABLE IF NOT EXISTS public.user_configs (')
    console.log('    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,')
    console.log('    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,')
    console.log('    run_policy TEXT CHECK (run_policy IN (\'always\', \'sampled\')) DEFAULT \'sampled\' NOT NULL,')
    console.log('    sample_rate_pct INTEGER DEFAULT 25 CHECK (sample_rate_pct >= 0 AND sample_rate_pct <= 100) NOT NULL,')
    console.log('    obfuscate_pii BOOLEAN DEFAULT true NOT NULL,')
    console.log('    max_eval_per_day INTEGER DEFAULT 1000 CHECK (max_eval_per_day >= 0) NOT NULL,')
    console.log('    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,')
    console.log('    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,')
    console.log('    UNIQUE(user_id)')
    console.log(');')
    console.log('')
    console.log('-- Create evaluations table')
    console.log('CREATE TABLE IF NOT EXISTS public.evaluations (')
    console.log('    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,')
    console.log('    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,')
    console.log('    interaction_id TEXT NOT NULL,')
    console.log('    prompt TEXT NOT NULL,')
    console.log('    response TEXT NOT NULL,')
    console.log('    score DECIMAL(3,2) CHECK (score >= 0 AND score <= 1) NOT NULL,')
    console.log('    latency_ms INTEGER CHECK (latency_ms >= 0) NOT NULL,')
    console.log('    flags TEXT[] DEFAULT \'{}\' NOT NULL,')
    console.log('    pii_tokens_redacted INTEGER DEFAULT 0 CHECK (pii_tokens_redacted >= 0) NOT NULL,')
    console.log('    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL')
    console.log(');')
    console.log('')
    console.log('-- Enable Row Level Security')
    console.log('ALTER TABLE public.user_configs ENABLE ROW LEVEL SECURITY;')
    console.log('ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;')
    console.log('')
    console.log('-- Create RLS policies')
    console.log('CREATE POLICY "Users can view their own config" ON public.user_configs')
    console.log('    FOR SELECT USING (auth.uid() = user_id);')
    console.log('')
    console.log('CREATE POLICY "Users can insert their own config" ON public.user_configs')
    console.log('    FOR INSERT WITH CHECK (auth.uid() = user_id);')
    console.log('')
    console.log('CREATE POLICY "Users can update their own config" ON public.user_configs')
    console.log('    FOR UPDATE USING (auth.uid() = user_id);')
    console.log('')
    console.log('CREATE POLICY "Users can view their own evaluations" ON public.evaluations')
    console.log('    FOR SELECT USING (auth.uid() = user_id);')
    console.log('')
    console.log('CREATE POLICY "Users can insert their own evaluations" ON public.evaluations')
    console.log('    FOR INSERT WITH CHECK (auth.uid() = user_id);')
    console.log('')
    console.log('🎯 After running the SQL above, try signing up at http://localhost:3000/login')
    
  } catch (error) {
    console.error('❌ Error:', error.message)
  }
}

createTables()
