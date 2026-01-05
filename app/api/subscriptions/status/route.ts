import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import {
  isTrialActive,
  isSubscriptionActive,
  canAccessPlatform,
  getDaysRemaining,
} from '@/lib/utils/subscription'
import type { Business } from '@/lib/types'

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get business with subscription fields
    const { data: business, error: businessError } = await supabase
      .from('businesses')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (businessError || !business) {
      return NextResponse.json(
        { error: 'Business not found' },
        { status: 404 }
      )
    }

    // Calculate subscription status using utility functions
    const trialActive = isTrialActive(business as Business)
    const subscriptionActive = isSubscriptionActive(business as Business)
    const canAccess = canAccessPlatform(business as Business)
    const daysRemaining = getDaysRemaining(business as Business)

    return NextResponse.json({
      subscription_status: business.subscription_status,
      trial_active: trialActive,
      subscription_active: subscriptionActive,
      can_access: canAccess,
      days_remaining: daysRemaining,
      trial_ends_at: business.trial_ends_at,
      subscription_current_period_end: business.subscription_current_period_end,
    })
  } catch (error) {
    console.error('Error fetching subscription status:', error)
    return NextResponse.json(
      { error: 'Failed to fetch subscription status' },
      { status: 500 }
    )
  }
}
