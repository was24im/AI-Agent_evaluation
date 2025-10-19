import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import EvaluationTable from '@/components/EvaluationTable'

export default async function EvaluationsPage({
  searchParams
}: {
  searchParams: { page?: string, days?: string }
}) {
  const supabase = createServerClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const page = parseInt(searchParams.page || '1')
  const days = parseInt(searchParams.days || '7')
  const itemsPerPage = 20
  
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - days)

  // Get total count for pagination
  const { count } = await supabase
    .from('evaluations')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .gte('created_at', cutoffDate.toISOString())

  // Fetch evaluations with pagination
  const { data: evaluations, error } = await supabase
    .from('evaluations')
    .select('*')
    .eq('user_id', user.id)
    .gte('created_at', cutoffDate.toISOString())
    .order('created_at', { ascending: false })
    .range((page - 1) * itemsPerPage, page * itemsPerPage - 1)

  if (error) {
    console.error('Error fetching evaluations:', error)
    return <div>Error loading evaluations</div>
  }

  const totalPages = Math.ceil((count || 0) / itemsPerPage)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Evaluations</h1>
            <p className="text-gray-600 mt-1">{count || 0} total results</p>
          </div>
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

        <EvaluationTable 
          evaluations={evaluations || []} 
          currentPage={page}
          totalPages={totalPages}
          days={days}
        />
      </div>
    </div>
  )
}