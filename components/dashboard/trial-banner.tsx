'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface SubscriptionStatus {
  subscription_status: string
  trial_active: boolean
  subscription_active: boolean
  can_access: boolean
  days_remaining: number | null
  trial_ends_at: string | null
  subscription_current_period_end: string | null
}

export function TrialBanner() {
  const router = useRouter()
  const [status, setStatus] = useState<SubscriptionStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const response = await fetch('/api/subscriptions/status')
        if (response.ok) {
          const data = await response.json()
          setStatus(data)
        }
      } catch (error) {
        console.error('Error fetching subscription status:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchStatus()
  }, [])

  if (loading || !status) {
    return null
  }

  // Only show banner if in trial
  if (!status.trial_active) {
    return null
  }

  const daysRemaining = status.days_remaining ?? 0
  const isEndingSoon = daysRemaining <= 7

  return (
    <div className={`mb-6 rounded-lg border p-4 ${
      isEndingSoon
        ? 'bg-yellow-50 border-yellow-200'
        : 'bg-blue-50 border-blue-200'
    }`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            isEndingSoon ? 'bg-yellow-100' : 'bg-blue-100'
          }`}>
            {isEndingSoon ? (
              <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </div>
          <div>
            <p className={`font-medium ${
              isEndingSoon ? 'text-yellow-900' : 'text-blue-900'
            }`}>
              {isEndingSoon
                ? `Trial ending in ${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'}`
                : `${daysRemaining} days left in your free trial`}
            </p>
            <p className={`text-sm ${
              isEndingSoon ? 'text-yellow-700' : 'text-blue-700'
            }`}>
              {isEndingSoon
                ? 'Subscribe now to continue using DosPing after your trial ends'
                : 'Subscribe anytime to ensure uninterrupted service'}
            </p>
          </div>
        </div>
        <Link
          href="/app/subscription"
          className="btn-primary text-sm whitespace-nowrap"
        >
          Subscribe
        </Link>
      </div>
    </div>
  )
}





