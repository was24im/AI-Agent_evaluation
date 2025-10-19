import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DashboardStats from '@/components/DashboardStats'
import TrendCharts from '@/components/TrendCharts'

export default async function DashboardPage({
  searchParams
}: {
  searchParams: { days?: string }
}) {
  const supabase = createServerClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const days = parseInt(searchParams.days || '7')
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - days)

  // Fetch evaluations
  const { data: evaluations, error } = await supabase
    .from('evaluations')
    .select('*')
    .eq('user_id', user.id)
    .gte('created_at', cutoffDate.toISOString())
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching evaluations:', error)
    return <div>Error loading dashboard</div>
  }

  // Fetch user config for PII settings
  const { data: config } = await supabase
    .from('user_configs')
    .select('*')
    .eq('user_id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <div className="flex gap-2">
            {[7, 14, 30].map((d) => (
              <a
                key={d}
                href={`?days=${d}`}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${
                  days === d
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {d}d
              </a>
            ))}
          </div>
        </div>

        <DashboardStats evaluations={evaluations || []} config={config} />
        <TrendCharts evaluations={evaluations || []} days={days} />
      </div>
    </div>
  )
}