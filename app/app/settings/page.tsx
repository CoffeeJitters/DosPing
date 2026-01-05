'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Business, Language } from '@/lib/types'
import { TIMEZONES, LANGUAGES } from '@/lib/constants'
import { PageContainer } from '@/components/dashboard/page-container'

export default function SettingsPage() {
  const router = useRouter()
  const [business, setBusiness] = useState<Business | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [formData, setFormData] = useState({
    business_name: '',
    timezone: 'America/New_York',
    default_language: 'en' as Language,
  })

  useEffect(() => {
    async function loadBusiness() {
      const supabase = createClient()
      
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data } = await supabase
        .from('businesses')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (data) {
        setBusiness(data)
        setFormData({
          business_name: data.business_name,
          timezone: data.timezone,
          default_language: data.default_language as Language,
        })
      }
      
      setLoading(false)
    }

    loadBusiness()
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!business) return

    setError(null)
    setSuccess(false)
    setSaving(true)

    try {
      const supabase = createClient()

      const { error: updateError } = await supabase
        .from('businesses')
        .update({
          business_name: formData.business_name.trim(),
          timezone: formData.timezone,
          default_language: formData.default_language,
        })
        .eq('id', business.id)

      if (updateError) throw updateError

      setBusiness({ ...business, ...formData })
      setSuccess(true)
      router.refresh()

      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <PageContainer>
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-gray-200 rounded" />
          <div className="h-4 w-64 bg-gray-200 rounded" />
          <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
            <div className="h-10 bg-gray-200 rounded" />
            <div className="h-10 bg-gray-200 rounded" />
            <div className="h-10 bg-gray-200 rounded" />
          </div>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <div className="mb-6 lg:mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-lg lg:text-xl font-normal text-gray-900 mb-2">Settings</h1>
          <p className="text-sm text-gray-600">
            Manage your business settings
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card space-y-6">
          <h2 className="font-semibold text-lg">Business Information</h2>

          {error && (
            <div className="p-4 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="p-4 rounded-md bg-green-50 border border-green-200 text-green-700 text-sm">
              Settings saved successfully!
            </div>
          )}

          <div>
            <label htmlFor="businessName">Business Name</label>
            <input
              id="businessName"
              type="text"
              value={formData.business_name}
              onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
              required
            />
          </div>

          <div>
            <label htmlFor="timezone">Timezone</label>
            <select
              id="timezone"
              value={formData.timezone}
              onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
              required
            >
              {TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="defaultLanguage">Default Language</label>
            <select
              id="defaultLanguage"
              value={formData.default_language}
              onChange={(e) => setFormData({ ...formData, default_language: e.target.value as Language })}
              required
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label} ({lang.nativeLabel})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 border-t border-gray-200">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary flex items-center gap-2"
            >
              {saving ? (
                <>
                  <span className="spinner" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Booking Link Section */}
      {business && (
        <div className="bg-white border border-gray-200 rounded-lg p-6 mt-6">
          <h2 className="font-medium text-sm mb-4">Your Booking Page</h2>
          <p className="text-sm text-gray-600 mb-4">
            Share this link with your customers so they can book appointments.
          </p>
          <div className="flex items-center gap-3">
            <code className="flex-1 px-4 py-3 rounded-md bg-gray-50 border border-gray-200 text-sm break-all text-gray-900">
              {typeof window !== 'undefined' ? window.location.origin : ''}/book/{business.id}
            </code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/book/${business.id}`)
              }}
              className="btn-secondary flex-shrink-0"
            >
              Copy
            </button>
          </div>
        </div>
      )}
    </PageContainer>
  )
}

