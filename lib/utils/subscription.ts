import { TRIAL_ENDING_WARNING_DAYS } from '@/lib/constants'
import type { Business } from '@/lib/types'

/**
 * Check if business is currently in trial period
 */
export function isTrialActive(business: Business): boolean {
  if (!business.trial_ends_at) {
    return false
  }
  
  const trialEndsAt = new Date(business.trial_ends_at)
  const now = new Date()
  
  return now < trialEndsAt && business.subscription_status === 'trial'
}

/**
 * Check if business has an active subscription
 */
export function isSubscriptionActive(business: Business): boolean {
  return business.subscription_status === 'active'
}

/**
 * Check if business can access the platform
 * (either in trial or has active subscription)
 */
export function canAccessPlatform(business: Business): boolean {
  return isTrialActive(business) || isSubscriptionActive(business)
}

/**
 * Get days remaining in trial or subscription
 */
export function getDaysRemaining(business: Business): number | null {
  if (isTrialActive(business) && business.trial_ends_at) {
    const trialEndsAt = new Date(business.trial_ends_at)
    const now = new Date()
    const diffTime = trialEndsAt.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return Math.max(0, diffDays)
  }
  
  if (isSubscriptionActive(business) && business.subscription_current_period_end) {
    const periodEnd = new Date(business.subscription_current_period_end)
    const now = new Date()
    const diffTime = periodEnd.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return Math.max(0, diffDays)
  }
  
  return null
}

/**
 * Check if trial is ending soon (within 7 days)
 */
export function isTrialEndingSoon(business: Business): boolean {
  const daysRemaining = getDaysRemaining(business)
  return daysRemaining !== null && daysRemaining <= TRIAL_ENDING_WARNING_DAYS && daysRemaining > 0
}





