import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ConfigForm from '@/components/ConfigForm'

export default async function SettingsPage() {
  const supabase = createServerClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Fetch or create user config
  let { data: config } = await supabase
    .from('user_configs')
    .select('*')
    .eq('user_id', user.id)
    .single()

  // Create default config if none exists
  if (!config) {
    const { data: newConfig, error } = await (supabase as any)
      .from('user_configs')
      .insert({
        user_id: user.id,
        run_policy: 'sampled',
        sample_rate_pct: 25,
        obfuscate_pii: true,
        max_eval_per_day: 1000
      })
      .select()
      .single()

    if (!error) {
      config = newConfig
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Settings</h1>
        <ConfigForm initialConfig={config} />
      </div>
    </div>
  )
}