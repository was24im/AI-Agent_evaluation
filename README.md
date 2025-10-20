# Agent Evaluation Dashboard

Multi-tenant Next.js application for managing and monitoring AI agent evaluation metrics.

## Features

✅ **Multi-tenant Authentication**: Supabase Auth with Row Level Security  
✅ **Configuration Management**: Run policies, sampling rates, PII masking  
✅ **Evaluation Ingestion API**: REST endpoint for evaluation data  
✅ **Analytics Dashboard**: Trends, KPIs, and performance metrics (7/14/30 day views)  
✅ **Drill-down Views**: Detailed evaluation inspection with PII masking  
✅ **Performance Optimized**: Handles 20,000+ evaluation records with pagination  
✅ **Responsive Design**: Works on desktop, tablet, and mobile  

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth with RLS
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Deployment**: Vercel

## Quick Start

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.local.example .env.local
# Edit .env.local with your Supabase credentials

# Run development server
npm run dev

# Seed database with test data
npm run seed
```

Visit http://localhost:3000

## Project Structure

```
agent-eval-dashboard/
├── app/
│   ├── api/
│   │   └── evals/
│   │       └──# Agent Evaluation Dashboard

Multi-tenant Next.js application for managing and monitoring AI agent evaluation metrics.

## Features

- **Multi-tenant Authentication**: Supabase Auth with Row Level Security
- **Configuration Management**: Run policies, sampling rates, PII masking
- **Evaluation Ingestion API**: REST endpoint for evaluation data
- **Analytics Dashboard**: Trends, KPIs, and performance metrics
- **Drill-down Views**: Detailed evaluation inspection with PII masking
- **Performance Optimized**: Handles 20,000+ evaluation records

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth with RLS
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Deployment**: Vercel

## Database Schema

### Tables

#### `user_configs`
```sql
CREATE TABLE user_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  run_policy TEXT NOT NULL CHECK (run_policy IN ('always', 'sampled')),
  sample_rate_pct INTEGER NOT NULL CHECK (sample_rate_pct >= 0 AND sample_rate_pct <= 100),
  obfuscate_pii BOOLEAN NOT NULL DEFAULT true,
  max_eval_per_day INTEGER NOT NULL DEFAULT 1000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)
);

-- RLS Policies
ALTER TABLE user_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own config"
  ON user_configs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own config"
  ON user_configs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own config"
  ON user_configs FOR UPDATE
  USING (auth.uid() = user_id);
```

#### `evaluations`
```sql
CREATE TABLE evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  interaction_id TEXT NOT NULL,
  prompt TEXT NOT NULL,
  response TEXT NOT NULL,
  score DECIMAL(5,4) NOT NULL CHECK (score >= 0 AND score <= 1),
  latency_ms INTEGER NOT NULL CHECK (latency_ms >= 0),
  flags TEXT[] DEFAULT '{}',
  pii_tokens_redacted INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_evaluations_user_id ON evaluations(user_id);
CREATE INDEX idx_evaluations_created_at ON evaluations(created_at DESC);
CREATE INDEX idx_evaluations_user_created ON evaluations(user_id, created_at DESC);

-- RLS Policies
ALTER TABLE evaluations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own evaluations"
  ON evaluations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own evaluations"
  ON evaluations FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

## Setup Instructions

### 1. Prerequisites

- Node.js 18+ installed
- Supabase account
- Vercel account (for deployment)

### 2. Clone and Install

```bash
git clone <your-repo>
cd agent-eval-dashboard
npm install
```

### 3. Supabase Setup

1. Create a new Supabase project at https://supabase.com
2. Go to SQL Editor and run the schema from above
3. Enable Email Auth in Authentication settings
4. Copy your project URL and anon key

### 4. Environment Variables

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 5. Run Development Server

```bash
npm run dev
```

Visit http://localhost:3000

### 6. Seed Database

Generate synthetic evaluation data:

```bash
npm run seed
```

This creates 1000 evaluation records for testing.

### 7. Deploy to Vercel

```bash
vercel deploy
```

Add environment variables in Vercel dashboard.

## API Usage

### Ingest Evaluations

**Endpoint**: `POST /api/evals/ingest`

**Headers**:
```
Authorization: Bearer <user_jwt_token>
Content-Type: application/json
```

**Body**:
```json
{
  "interaction_id": "int_12345",
  "prompt": "What are your pricing plans?",
  "response": "We offer three plans: Basic, Pro, and Enterprise...",
  "score": 0.92,
  "latency_ms": 847,
  "flags": [],
  "pii_tokens_redacted": 0
}
```

**Response**:
```json
{
  "success": true,
  "id": "eval_uuid"
}
```

## Project Structure

```
agent-eval-dashboard/
├── app/
│   ├── api/
│   │   └── evals/
│   │       └── ingest/
│   │           └── route.ts
│   ├── dashboard/
│   │   └── page.tsx
│   ├── evaluations/
│   │   ├── page.tsx
│   │   └── [id]/
│   │       └── page.tsx
│   ├── settings/
│   │   └── page.tsx
│   ├── login/
│   │   └── page.tsx
│   └── layout.tsx
├── components/
│   ├── DashboardStats.tsx
│   ├── TrendCharts.tsx
│   ├── EvaluationTable.tsx
│   └── ConfigForm.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   └── server.ts
│   └── utils.ts
├── scripts/
│   └── seed.ts
└── package.json
```

## Performance Considerations

- **Pagination**: 20 items per page
- **Indexes**: Optimized for user_id + created_at queries
- **RLS**: Database-level security for multi-tenancy
- **API Rate Limiting**: Respect max_eval_per_day config

## Security

- All routes protected with Supabase Auth
- Row Level Security enforces data isolation
- PII masking applied at query time when enabled
- Service role key only used in API routes (server-side)

## Testing Seed Data

The seed script generates realistic data:
- 1000 evaluation records
- Random scores (70-100% with some failures)
- Latency between 200-2200ms
- Occasional flags (10% hallucination, 5% policy violations)
- Random PII redaction counts

## License

MIT
