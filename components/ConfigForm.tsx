'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Settings, Save } from 'lucide-react'

type Config = {
  id: string
  run_policy: 'always' | 'sampled'
  sample_rate_pct: number
  obfuscate_pii: boolean
  max_eval_per_day: number
}

export default function ConfigForm({ initialConfig }: { initialConfig: Config | null }) {
  const [config, setConfig] = useState<Config | null>(initialConfig)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const supabase = createClient()

  const handleSave = async () => {
    if (!config) return

    setSaving(true)
    setMessage(null)

    const { error } = await (supabase as any)
      .from('user_configs')
      .update({
        run_policy: config.run_policy,
        sample_rate_pct: config.sample_rate_pct,
        obfuscate_pii: config.obfuscate_pii,
        max_eval_per_day: config.max_eval_per_day,
        updated_at: new Date().toISOString()
      })
      .eq('id', config.id)

    setSaving(false)

    if (error) {
      setMessage({ type: 'error', text: 'Failed to save configuration' })
    } else {
      setMessage({ type: 'success', text: 'Configuration saved successfully' })
      setTimeout(() => setMessage(null), 3000)
    }
  }

  if (!config) {
    return <div>Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <Settings className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">Evaluation Configuration</h2>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Run Policy */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Run Policy
            </label>
            <select
              value={config.run_policy}
              onChange={(e) => setConfig({ ...config, run_policy: e.target.value as 'always' | 'sampled' })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="always">Always Run</option>
              <option value="sampled">Sampled</option>
            </select>
            <p className="mt-1 text-sm text-gray-500">
              {config.run_policy === 'always' 
                ? 'Run evaluation on every interaction' 
                : 'Run evaluation on a percentage of interactions'}
            </p>
          </div>

          {/* Sample Rate */}
          {config.run_policy === 'sampled' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sample Rate: {config.sample_rate_pct}%
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={config.sample_rate_pct}
                onChange={(e) => setConfig({ ...config, sample_rate_pct: parseInt(e.target.value) })}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>
          )}

          {/* Obfuscate PII */}
          <div className="flex items-center justify-between py-4 border-t border-gray-200">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Obfuscate PII
              </label>
              <p className="text-sm text-gray-500 mt-1">
                Mask personal information in stored evaluation data
              </p>
            </div>
            <button
              onClick={() => setConfig({ ...config, obfuscate_pii: !config.obfuscate_pii })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                config.obfuscate_pii ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  config.obfuscate_pii ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Max Evals Per Day */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Evaluations Per Day
            </label>
            <input
              type="number"
              value={config.max_eval_per_day}
              onChange={(e) => setConfig({ ...config, max_eval_per_day: parseInt(e.target.value) || 0 })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              min="0"
            />
            <p className="mt-1 text-sm text-gray-500">
              Limit the number of evaluations that can be ingested per day
            </p>
          </div>

          {/* Save Button */}
          <div className="flex items-center gap-3 pt-6 border-t border-gray-200">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Configuration'}
            </button>
            {message && (
              <span
                className={`text-sm font-medium ${
                  message.type === 'success' ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {message.text}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* API Information */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-3">API Endpoint</h3>
        <div className="bg-white rounded-lg p-4 mb-4">
          <code className="text-sm text-gray-800 block overflow-x-auto">
            POST /api/evals/ingest
          </code>
        </div>
        <p className="text-sm text-blue-800 mb-4">
          Send evaluation data to this endpoint with your JWT token in the Authorization header.
        </p>
        <details className="text-sm">
          <summary className="font-medium text-blue-900 cursor-pointer mb-2">
            Example Request
          </summary>
          <pre className="bg-white rounded-lg p-4 overflow-x-auto text-xs">
{`curl -X POST https://your-app.vercel.app/api/evals/ingest \\
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "interaction_id": "int_12345",
    "prompt": "What are your pricing plans?",
    "response": "We offer three plans...",
    "score": 0.92,
    "latency_ms": 847,
    "flags": [],
    "pii_tokens_redacted": 0
  }'`}
          </pre>
        </details>
      </div>
    </div>
  )
}