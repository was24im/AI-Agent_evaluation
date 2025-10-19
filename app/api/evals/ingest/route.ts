import { createServerClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const supabase = createServerClient()
    
    // Verify authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Parse request body
    const body = await request.json()
    const {
      interaction_id,
      prompt,
      response,
      score,
      latency_ms,
      flags = [],
      pii_tokens_redacted = 0
    } = body

    // Validate required fields
    if (!interaction_id || !prompt || !response || score === undefined || !latency_ms) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Validate score range
    if (score < 0 || score > 1) {
      return new Response(JSON.stringify({ error: 'Score must be between 0 and 1' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Get user config to check daily limit
    const { data: config } = await (supabase as any)
      .from('user_configs')
      .select('max_eval_per_day')
      .eq('user_id', user.id)
      .single()

    if (config) {
      // Check daily evaluation count
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      const { count } = await supabase
        .from('evaluations')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte('created_at', today.toISOString())

      if (count && count >= config.max_eval_per_day) {
        return new Response(JSON.stringify({ error: 'Daily evaluation limit reached' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json' }
        })
      }
    }

    // Insert evaluation
    const { data, error } = await (supabase as any)
      .from('evaluations')
      .insert({
        user_id: user.id,
        interaction_id,
        prompt,
        response,
        score,
        latency_ms,
        flags,
        pii_tokens_redacted
      })
      .select()
      .single()

    if (error) {
      console.error('Insert error:', error)
      return new Response(JSON.stringify({ error: 'Failed to insert evaluation' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    return new Response(JSON.stringify({ success: true, id: data.id }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
    
  } catch (error) {
    console.error('Ingest error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

export async function GET() {
  return new Response(JSON.stringify({ error: 'Method not allowed' }), {
    status: 405,
    headers: { 'Content-Type': 'application/json' }
  })
}