const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables!')
  console.error('Make sure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function setupDatabase() {
  console.log('🔧 Setting up database tables...')
  
  try {
    // Create user_configs table
    const { error: configError } = await supabase.rpc('exec_sql', {
      sql: `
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
      `
    })
    
    if (configError) {
      console.log('⚠️  user_configs table might already exist:', configError.message)
    } else {
      console.log('✅ Created user_configs table')
    }

    // Create evaluations table
    const { error: evalError } = await supabase.rpc('exec_sql', {
      sql: `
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
      `
    })
    
    if (evalError) {
      console.log('⚠️  evaluations table might already exist:', evalError.message)
    } else {
      console.log('✅ Created evaluations table')
    }

    // Enable RLS
    const { error: rlsError } = await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE public.user_configs ENABLE ROW LEVEL SECURITY;
        ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
      `
    })
    
    if (rlsError) {
      console.log('⚠️  RLS might already be enabled:', rlsError.message)
    } else {
      console.log('✅ Enabled Row Level Security')
    }

    console.log('🎉 Database setup complete!')
    console.log('Now try signing up at http://localhost:3000/login')
    
  } catch (error) {
    console.error('❌ Error setting up database:', error.message)
    console.log('\n📝 Manual setup required:')
    console.log('1. Go to https://supabase.com/dashboard')
    console.log('2. Select your project')
    console.log('3. Go to SQL Editor')
    console.log('4. Run the SQL from schema.sql file')
  }
}

setupDatabase()
