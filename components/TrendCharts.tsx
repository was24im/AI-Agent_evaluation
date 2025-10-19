'use client'

import { useMemo } from 'react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { format, parseISO } from 'date-fns'

type Evaluation = {
  score: number
  latency_ms: number
  created_at: string
}

export default function TrendCharts({
  evaluations,
  days
}: {
  evaluations: Evaluation[]
  days: number
}) {
  const trendData = useMemo(() => {
    const dayMap: Record<string, { scores: number[], latencies: number[] }> = {}
    
    evaluations.forEach(e => {
      const date = format(parseISO(e.created_at), 'MMM dd')
      
      if (!dayMap[date]) {
        dayMap[date] = { scores: [], latencies: [] }
      }
      
      dayMap[date].scores.push(e.score)
      dayMap[date].latencies.push(e.latency_ms)
    })

    return Object.entries(dayMap)
      .map(([date, data]) => ({
        date,
        avgScore: parseFloat((data.scores.reduce((a, b) => a + b, 0) / data.scores.length).toFixed(3)),
        avgLatency: Math.round(data.latencies.reduce((a, b) => a + b, 0) / data.latencies.length),
        count: data.scores.length
      }))
      .slice(-days)
  }, [evaluations, days])

  if (trendData.length === 0) {
    return null
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Score Trend</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis 
              dataKey="date" 
              tick={{ fontSize: 12 }}
              stroke="#6b7280"
            />
            <YAxis 
              domain={[0, 1]}
              tick={{ fontSize: 12 }}
              stroke="#6b7280"
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px'
              }}
              formatter={(value: number) => `${(value * 100).toFixed(1)}%`}
            />
            <Line 
              type="monotone" 
              dataKey="avgScore" 
              stroke="#3b82f6" 
              strokeWidth={2} 
              dot={{ r: 4, fill: '#3b82f6' }}
              name="Avg Score"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Latency Trend</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis 
              dataKey="date" 
              tick={{ fontSize: 12 }}
              stroke="#6b7280"
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              stroke="#6b7280"
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px'
              }}
              formatter={(value: number) => `${value}ms`}
            />
            <Bar 
              dataKey="avgLatency" 
              fill="#8b5cf6" 
              radius={[4, 4, 0, 0]}
              name="Avg Latency"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}