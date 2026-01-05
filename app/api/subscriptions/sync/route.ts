import { type NextRequest, NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { stripe, isStripeConfigured } from '@/lib/stripe'
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server'

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export async function POST(request: NextRequest) {
  try {
    if (!isStripeConfigured()) {
      return NextResponse.json(
        { error: 'Stripe is not configured' },
        { status: 500 }
      )
    }

    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get business
    const { data: business, error: businessError } = await supabase
      .from('businesses')
      .select('id, stripe_customer_id')
      .eq('user_id', user.id)
      .single()

    if (businessError || !business) {
      return NextResponse.json(
        { error: 'Business not found' },
        { status: 404 }
      )
    }

    if (!business.stripe_customer_id) {
      return NextResponse.json(
        { error: 'No Stripe customer found' },
        { status: 400 }
      )
    }

    // Fetch subscriptions from Stripe
    const subscriptions = await stripe.subscriptions.list({
      customer: business.stripe_customer_id,
      limit: 10,
    })

    if (subscriptions.data.length === 0) {
      return NextResponse.json(
        { error: 'No subscriptions found in Stripe' },
        { status: 404 }
      )
    }

    // Use the most recent active subscription
    const rawSubscription = subscriptions.data.find(sub => sub.status === 'active') || subscriptions.data[0]
    
    if (!rawSubscription || typeof rawSubscription === 'string' || 'deleted' in rawSubscription) {
      return NextResponse.json(
        { error: 'Invalid subscription data' },
        { status: 400 }
      )
    }
    
    // Retrieve full subscription to ensure all properties are present
    let subscription = await stripe.subscriptions.retrieve(rawSubscription.id) as any
    
    // Ensure period timestamps are present
    if (
      !isFiniteNumber(subscription.current_period_start) ||
      !isFiniteNumber(subscription.current_period_end)
    ) {
      try {
        subscription = await stripe.subscriptions.retrieve(subscription.id) as any
      } catch (err) {
        console.error('[Sync] Error retrieving subscription to fill period timestamps:', err)
      }
    }
    
    if (
      !isFiniteNumber(subscription.current_period_start) ||
      !isFiniteNumber(subscription.current_period_end)
    ) {
      return NextResponse.json(
        { error: 'Subscription missing required period timestamps' },
        { status: 400 }
      )
    }
    
    // Get business_id from metadata or use the business.id
    const businessId = subscription.metadata?.business_id || business.id

    const adminSupabase = createAdminClient()

    // Create or update subscription record
    const subscriptionData = {
      business_id: businessId,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: subscription.customer as string,
      status: subscription.status,
      current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      cancel_at_period_end: subscription.cancel_at_period_end || false,
      updated_at: new Date().toISOString(),
    }

    // Check if subscription exists
    const { data: existingSubscription } = await adminSupabase
      .from('subscriptions')
      .select('id')
      .eq('stripe_subscription_id', subscription.id)
      .single()

    if (existingSubscription) {
      const { error: updateError } = await adminSupabase
        .from('subscriptions')
        .update(subscriptionData)
        .eq('id', existingSubscription.id)

      if (updateError) {
        console.error('[Sync] Error updating subscription:', updateError)
        return NextResponse.json(
          { error: 'Failed to update subscription', details: updateError.message },
          { status: 500 }
        )
      }
    } else {
      const { error: insertError } = await adminSupabase
        .from('subscriptions')
        .insert(subscriptionData)
        .select()
        .single()

      if (insertError) {
        console.error('[Sync] Error inserting subscription:', insertError)
        return NextResponse.json(
          { error: 'Failed to create subscription', details: insertError.message },
          { status: 500 }
        )
      }
    }

    // Update business subscription status
    const subscriptionStatus = subscription.status === 'active' || subscription.status === 'trialing' 
      ? 'active' 
      : subscription.status === 'past_due' 
        ? 'past_due' 
        : subscription.status === 'canceled' 
          ? 'canceled' 
          : 'incomplete'

    const { error: businessUpdateError } = await adminSupabase
      .from('businesses')
      .update({
        subscription_status: subscriptionStatus,
        stripe_subscription_id: subscription.id,
        subscription_current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      })
      .eq('id', business.id)

    if (businessUpdateError) {
      console.error('[Sync] Error updating business:', businessUpdateError)
      return NextResponse.json(
        { error: 'Failed to update business', details: businessUpdateError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Subscription synced successfully',
      subscription: {
        id: subscription.id,
        status: subscription.status,
      },
    })
  } catch (error) {
    console.error('[Sync] Error syncing subscription:', error)
    return NextResponse.json(
      { error: 'Failed to sync subscription', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}


