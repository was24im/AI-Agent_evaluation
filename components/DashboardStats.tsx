'use client'

import { TrendingUp, Clock, AlertTriangle, Shield } from 'lucide-react'

type Evaluation = {
  score: number
  latency_ms: number
  flags: string[]
  pii_tokens_redacted: number
}

type Config = {
  obfuscate_pii: boolean
} | null

export default function DashboardStats({
  evaluations,
  config
}: {
  evaluations: Evaluation[]
  config: Config
}) {
  const total = evaluations.length
  
  if (total === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
        <p className="text-gray-600">No evaluations found for this time period.</p>
      </div>
    )
  }

  const avgScore = evaluations.reduce((sum, e) => sum + e.score, 0) / total
  const avgLatency = evaluations.reduce((sum, e) => sum + e.latency_ms, 0) / total
  const flaggedCount = evaluations.filter(e => e.flags.length > 0).length
  const piiRedacted = evaluations.reduce((sum, e) => sum + e.pii_tokens_redacted, 0)
  const successRate = (evaluations.filter(e => e.score >= 0.7).length / total) * 100

  const stats = [
    {
      label: 'Total Evaluations',
      value: total.toLocaleString(),
      icon: TrendingUp,
      color: 'blue',
      subtext: 'Total processed'
    },
    {
      label: 'Average Score',
      value: `${(avgScore * 100).toFixed(1)}%`,
      icon: TrendingUp,
      color: 'green',
      subtext: `${successRate.toFixed(1)}% success rate`
    },
    {
      label: 'Avg Latency',
      value: `${Math.round(avgLatency)}ms`,
      icon: Clock,
      color: 'purple',
      subtext: 'Response time'
    },
    {
      label: 'Flagged',
      value: flaggedCount.toString(),
      icon: AlertTriangle,
      color: 'red',
      subtext: `${((flaggedCount / total) * 100).toFixed(1)}% of total`
    }
  ]

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-600">{stat.label}</span>
                <Icon className={`w-5 h-5 text-${stat.color}-500`} />
              </div>
              <p className="text-3xl font-bold text-gray-900 mb-1">{stat.value}</p>
              <p className="text-sm text-gray-500">{stat.subtext}</p>
            </div>
          )
        })}
      </div>

      {config?.obfuscate_pii && piiRedacted > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-6 h-6 text-green-600" />
            <h3 className="text-lg font-semibold text-gray-900">PII Protection</h3>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-1">Tokens Redacted</p>
              <p className="text-3xl font-bold text-gray-900">{piiRedacted.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Obfuscation Rate</p>
              <p className="text-3xl font-bold text-gray-900">
                {((evaluations.filter(e => e.pii_tokens_redacted > 0).length / total) * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}