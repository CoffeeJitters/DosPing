'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/alert'
import type { Business } from '@/lib/types'
import {
  isTrialActive,
  getDaysRemaining,
} from '@/lib/utils/subscription'

type CanonicalSubscriptionStatus =
  | 'trial'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'incomplete'

function getCanonicalStatus(business: Business): CanonicalSubscriptionStatus {
  // Trial is only shown if it is actually still active
  if (business.subscription_status === 'trial' && isTrialActive(business)) {
    return 'trial'
  }

  // Business schema constrains subscription_status to these values
  return (business.subscription_status || 'incomplete') as CanonicalSubscriptionStatus
}

function getStatusUi(status: CanonicalSubscriptionStatus): {
  label: string
  badgeClass: string
} {
  switch (status) {
    case 'active':
      return { label: 'Active', badgeClass: 'bg-green-100 text-green-800' }
    case 'trial':
      return { label: 'Trial', badgeClass: 'bg-blue-100 text-blue-800' }
    case 'past_due':
      return { label: 'Past Due', badgeClass: 'bg-yellow-100 text-yellow-800' }
    case 'canceled':
      return { label: 'Canceled', badgeClass: 'bg-gray-100 text-gray-800' }
    case 'incomplete':
    default:
      return { label: 'Incomplete', badgeClass: 'bg-gray-100 text-gray-800' }
  }
}

interface SubscriptionPageClientProps {
  business: Business
  success?: boolean
  canceled?: boolean
  cancelAtPeriodEnd?: boolean | null
}

export function SubscriptionPageClient({
  business,
  success,
  canceled,
  cancelAtPeriodEnd,
}: SubscriptionPageClientProps) {
  const [loading, setLoading] = useState(false)
  const canonicalStatus = getCanonicalStatus(business)
  const { label: baseStatusLabel, badgeClass: baseBadgeClass } = getStatusUi(canonicalStatus)
  const daysRemaining = getDaysRemaining(business)
  const trialActive = canonicalStatus === 'trial'
  const subscriptionActive = canonicalStatus === 'active'
  
  // Override status label and badge when cancellation is scheduled
  const statusLabel = subscriptionActive && cancelAtPeriodEnd && business.subscription_current_period_end
    ? `Active until ${new Date(business.subscription_current_period_end).toLocaleDateString()}`
    : baseStatusLabel
  const badgeClass = subscriptionActive && cancelAtPeriodEnd
    ? 'bg-yellow-50 text-yellow-900'
    : baseBadgeClass

  const handleSubscribe = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/subscriptions/create-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()

      if (!response.ok) {
        const errorMessage = data.error || 'Failed to create checkout session'
        throw new Error(errorMessage)
      }

      if (data.url) {
        window.location.href = data.url
      } else {
        throw new Error('No checkout URL received from server')
      }
    } catch (error) {
      console.error('Error creating checkout session:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to start checkout. Please try again.'
      alert(errorMessage)
      setLoading(false)
    }
  }

  const handleManageSubscription = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/subscriptions/create-portal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      const data = await response.json()

      if (!response.ok) {
        const errorMessage = data.error || 'Failed to create portal session'
        throw new Error(errorMessage)
      }

      if (data.url) {
        window.location.href = data.url
      } else {
        throw new Error('No portal URL received from server')
      }
    } catch (error) {
      console.error('Error creating portal session:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to open billing portal. Please try again.'
      alert(errorMessage)
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Success/Cancel Messages */}
      {success && (
        <Alert
          type="success"
          message="Subscription activated successfully! Your account is now active."
          autoClose={true}
          duration={5000}
        />
      )}
      {canceled && (
        <Alert
          type="warning"
          message="Checkout was canceled. You can try again anytime."
          autoClose={true}
          duration={5000}
        />
      )}

      {/* Subscription Status Card */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-1">
              Subscription Status
            </h2>
            <p className="text-sm text-gray-600">
              Current plan and billing information
            </p>
          </div>
          <div className={`px-3 py-1 rounded-full text-xs font-medium ${badgeClass}`}>
            {statusLabel}
          </div>
        </div>

        <div className="space-y-4">
          {/* Trial Status */}
          {trialActive && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-900">
                    Free Trial Active
                  </p>
                  <p className="text-sm text-blue-700 mt-1">
                    {daysRemaining !== null
                      ? `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} remaining`
                      : 'Trial period active'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Subscription Status */}
          {subscriptionActive && !cancelAtPeriodEnd && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-900">
                    Active Subscription
                  </p>
                  <p className="text-sm text-green-700 mt-1">
                    {daysRemaining !== null && business.subscription_current_period_end
                      ? `Renews on ${new Date(business.subscription_current_period_end).toLocaleDateString()}`
                      : 'Subscription is active'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Cancellation scheduled (Stripe keeps status=active until period end) */}
          {subscriptionActive && cancelAtPeriodEnd && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-900">
                    Cancellation Scheduled
                  </p>
                  <p className="text-sm text-yellow-700 mt-1">
                    {business.subscription_current_period_end
                      ? `Your subscription will cancel on ${new Date(business.subscription_current_period_end).toLocaleDateString()}.`
                      : 'Your subscription is set to cancel at the end of the billing period.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Past Due */}
          {canonicalStatus === 'past_due' && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-900">
                    Payment Past Due
                  </p>
                  <p className="text-sm text-yellow-700 mt-1">
                    Please update your payment method to avoid interruption.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Canceled */}
          {canonicalStatus === 'canceled' && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Subscription Canceled
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    Restart your subscription to regain access.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Incomplete */}
          {canonicalStatus === 'incomplete' && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    Subscription Incomplete
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    Complete checkout to activate your subscription.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            {!subscriptionActive && (
              <Button
                onClick={handleSubscribe}
                loading={loading}
                disabled={loading}
              >
                {trialActive ? 'Subscribe Now' : 'Start Subscription'}
              </Button>
            )}
            {(subscriptionActive || canonicalStatus === 'past_due') && business.stripe_customer_id && (
              <Button
                onClick={handleManageSubscription}
                loading={loading}
                disabled={loading}
                variant="secondary"
              >
                Manage Subscription
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Additional Information */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
        <h3 className="text-sm font-medium text-gray-900 mb-3">
          Subscription Details
        </h3>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-600">Status:</dt>
            <dd className="text-gray-900 font-medium">
              {statusLabel}
            </dd>
          </div>
          {business.trial_ends_at && !subscriptionActive && (
            <div className="flex justify-between">
              <dt className="text-gray-600">Trial Ends:</dt>
              <dd className="text-gray-900">
                {new Date(business.trial_ends_at).toLocaleDateString()}
              </dd>
            </div>
          )}
          {business.subscription_current_period_end && (
            <div className="flex justify-between">
              <dt className="text-gray-600">
                {subscriptionActive ? 'Next Billing Date:' : 'Period Ends:'}
              </dt>
              <dd className="text-gray-900">
                {new Date(business.subscription_current_period_end).toLocaleDateString()}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  )
}
