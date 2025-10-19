import { createClient } from '@supabase/supabase-js'
import { Database } from '../types/database'

type UserConfigInsert = Database['public']['Tables']['user_configs']['Insert']
type EvaluationInsert = Database['public']['Tables']['evaluations']['Insert']

const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const PROMPTS = [
  'What are your pricing plans?',
  'How do I integrate your API?',
  'Can you help me with account setup?',
  'What features are included in the Pro plan?',
  'How do I cancel my subscription?',
  'Tell me about your data security practices',
  'What payment methods do you accept?',
  'How can I upgrade my account?',
  'Do you offer enterprise solutions?',
  'What is your refund policy?'
]

const RESPONSES = [
  'We offer three pricing tiers: Basic at $29/month, Pro at $99/month, and Enterprise with custom pricing...',
  'Our API integration is straightforward. First, obtain your API key from the dashboard...',
  'I\'d be happy to help you set up your account. Let\'s start by verifying your email...',
  'The Pro plan includes advanced analytics, priority support, custom integrations, and up to 10 team members...',
  'You can cancel your subscription anytime from your account settings. Go to Billing > Manage Subscription...',
  'We take data security seriously. All data is encrypted at rest and in transit using industry-standard protocols...',
  'We accept all major credit cards, PayPal, and for Enterprise customers, we can arrange wire transfers...',
  'Upgrading is easy! Just go to your account settings and select the plan you want. You\'ll be prorated...',
  'Yes, we have a comprehensive Enterprise solution with dedicated support, custom SLAs, and on-premise options...',
  'We offer a 30-day money-back guarantee. If you\'re not satisfied, contact support for a full refund...'
]

const FLAGS = ['hallucination', 'policy_violation', 'bias_detected', 'unsafe_content']

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function generateEvaluation(userId: string, timestamp: Date): EvaluationInsert {
  const score = Math.random() > 0.15 
    ? 0.7 + Math.random() * 0.3  // Good score
    : Math.random() * 0.5         // Poor score
  
  const hasFlags = Math.random() > 0.9
  const hasPiiRedaction = Math.random() > 0.7

  return {
    user_id: userId,
    interaction_id: `int_${Math.random().toString(36).substr(2, 9)}`,
    prompt: randomElement(PROMPTS),
    response: randomElement(RESPONSES),
    score: parseFloat(score.toFixed(4)),
    latency_ms: Math.floor(200 + Math.random() * 2000),
    flags: hasFlags ? [randomElement(FLAGS)] : [],
    pii_tokens_redacted: hasPiiRedaction ? Math.floor(Math.random() * 5) : 0,
    created_at: timestamp.toISOString()
  }
}

async function seed() {
  console.log('🌱 Starting seed process...')

  // Get the first user (you'll need to have at least one user in your auth.users table)
  const { data: users, error: usersError } = await supabase.auth.admin.listUsers()
  
  if (usersError || !users || users.users.length === 0) {
    console.error('❌ No users found. Please create a user account first.')
    process.exit(1)
  }

  const userId = users.users[0].id
  console.log(`📝 Seeding data for user: ${userId}`)

  // Create user config if doesn't exist
  const { error: configError } = await (supabase as any)
    .from('user_configs')
    .upsert({
      user_id: userId,
      run_policy: 'sampled',
      sample_rate_pct: 25,
      obfuscate_pii: true,
      max_eval_per_day: 1000,
      updated_at: new Date().toISOString()
    })

  if (configError) {
    console.error('❌ Error creating config:', configError)
  } else {
    console.log('✅ User config created')
  }

  // Generate evaluations over the past 30 days
  const evaluations: EvaluationInsert[] = []
  const now = Date.now()
  const thirtyDaysAgo = now - (30 * 24 * 60 * 60 * 1000)

  console.log('📊 Generating 1000 evaluation records...')
  
  for (let i = 0; i < 1000; i++) {
    const timestamp = new Date(thirtyDaysAgo + Math.random() * (now - thirtyDaysAgo))
    evaluations.push(generateEvaluation(userId, timestamp))
  }

  // Insert in batches of 100
  const batchSize = 100
  for (let i = 0; i < evaluations.length; i += batchSize) {
    const batch: EvaluationInsert[] = evaluations.slice(i, i + batchSize)
    const { error } = await (supabase as any)
      .from('evaluations')
      .insert(batch)

    if (error) {
      console.error(`❌ Error inserting batch ${i / batchSize + 1}:`, error)
    } else {
      console.log(`✅ Inserted batch ${i / batchSize + 1}/${Math.ceil(evaluations.length / batchSize)}`)
    }
  }

  console.log('🎉 Seed complete!')
  console.log(`📈 Total evaluations created: ${evaluations.length}`)
  
  // Show some stats
  const avgScore = evaluations.reduce((sum, e) => sum + e.score, 0) / evaluations.length
  const flaggedCount = evaluations.filter(e => (e.flags?.length ?? 0) > 0).length
  const piiRedactedCount = evaluations.filter(e => (e.pii_tokens_redacted ?? 0) > 0).length
  
  console.log(`📊 Average score: ${(avgScore * 100).toFixed(1)}%`)
  console.log(`🚩 Flagged evaluations: ${flaggedCount}`)
  console.log(`🔒 Evaluations with PII redaction: ${piiRedactedCount}`)
  
  process.exit(0)
}

seed().catch((error) => {
  console.error('❌ Seed failed:', error)
  process.exit(1)
})