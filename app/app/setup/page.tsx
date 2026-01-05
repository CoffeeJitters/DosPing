'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { TIMEZONES, LANGUAGES } from '@/lib/constants'
import { Language } from '@/lib/types'

export default function SetupPage() {
  const router = useRouter()
  const [businessName, setBusinessName] = useState('')
  const [timezone, setTimezone] = useState('America/New_York')
  const [defaultLanguage, setDefaultLanguage] = useState<Language>('en')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (businessName.trim().length < 2) {
      setError('Business name must be at least 2 characters')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()
      
      if (!supabase) {
        setError('Supabase is not configured. Please check your environment variables.')
        return
      }
      
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (!user) {
        setError('Not authenticated')
        return
      }

      // Check if business already exists
      const { data: existingBusiness, error: checkError } = await supabase
        .from('businesses')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (checkError && checkError.code !== 'PGRST116') {
        // PGRST116 is "not found" which is fine - means no existing business
        
        if (checkError.message.includes('schema cache') || checkError.message.includes('relation') || checkError.message.includes('does not exist')) {
          setError('Database schema not found. Please run the SQL schema in your Supabase project. Go to Supabase Dashboard > SQL Editor and run the contents of supabase/schema.sql')
        } else {
          setError(checkError.message)
        }
        return
      }

      if (existingBusiness) {
        // Business already exists, redirect to dashboard
        router.push('/app')
        return
      }

      // Create business
      const { error: insertError } = await supabase
        .from('businesses')
        .insert({
          user_id: user.id,
          business_name: businessName.trim(),
          timezone,
          default_language: defaultLanguage,
          enabled_languages: ['en', 'es'],
          reminder_offsets: [24, 2],
        })

      if (insertError) {
        if (insertError.message.includes('schema cache') || insertError.message.includes('relation') || insertError.message.includes('does not exist')) {
          setError('Database schema not found. Please run the SQL schema in your Supabase project:\n\n1. Go to Supabase Dashboard > SQL Editor\n2. Copy and paste the contents of supabase/schema.sql\n3. Click "Run" to execute the schema\n4. Refresh this page and try again')
        } else {
          setError(insertError.message)
        }
        return
      }

      // Redirect to dashboard
      router.push('/app')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="card">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <h1 className="font-display text-2xl font-bold mb-2">Set up your business</h1>
            <p className="text-[var(--text-secondary)]">
              Let's get your booking page ready
            </p>
          </div>

          <form onSubmit={handleSetup} className="space-y-6">
            {error && (
              <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="businessName">Business Name</label>
              <input
                id="businessName"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Acme Services"
                required
                autoFocus
              />
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                This will be shown on your booking page
              </p>
            </div>

            <div>
              <label htmlFor="timezone">Timezone</label>
              <select
                id="timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                required
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                Used for scheduling and message times
              </p>
            </div>

            <div>
              <label htmlFor="defaultLanguage">Default Language</label>
              <select
                id="defaultLanguage"
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value as Language)}
                required
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label} ({lang.nativeLabel})
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                Customers can still choose their preferred language when booking
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="spinner" />
                  Setting up...
                </>
              ) : (
                'Create Business'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

