// @ts-ignore: Cannot find module or type declarations for side-effect import of './globals.css'.
import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { createServerClient } from '@/lib/supabase/server'
import Navigation from '@/components/Navigation'

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter'
})

export const metadata: Metadata = {
  title: 'Agent Evaluation Dashboard',
  description: 'Monitor and analyze AI agent performance',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans`}>
        {user && <Navigation />}
        {children}
      </body>
    </html>
  )
}

