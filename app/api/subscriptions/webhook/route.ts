import { type NextRequest, NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { stripe, isStripeConfigured } from '@/lib/stripe'
import { createAdminClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

function logSupabaseError(prefix: string, error: any) {
  // supabase-js errors usually have: code, message, details, hint
  console.error(prefix, {
    code: error?.code,
    message: error?.message,
    details: error?.details,
    hint: error?.hint,
  })
}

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

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
    if (!webhookSecret) {
      console.error('[Webhook] STRIPE_WEBHOOK_SECRET is not set')
      return NextResponse.json(
        { error: 'Webhook secret not configured' },
        { status: 500 }
      )
    }

    const body = await request.text()
    const signature = request.headers.get('stripe-signature')

    if (!signature) {
      return NextResponse.json(
        { error: 'No signature provided' },
        { status: 400 }
      )
    }

    let event: Stripe.Event

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err) {
      console.error('[Webhook] Signature verification failed:', err)
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      )
    }

    const adminSupabase = createAdminClient()
    if (!adminSupabase) {
      console.error(
        '[Webhook] Supabase admin client not configured. Check NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your local env.'
      )
      return NextResponse.json(
        { error: 'Supabase admin client not configured' },
        { status: 500 }
      )
    }

    const resolveBusinessId = async (opts: {
      customerId: string
      subscriptionMetadataBusinessId?: string | null
    }): Promise<string | null> => {
      const { customerId, subscriptionMetadataBusinessId } = opts

      if (subscriptionMetadataBusinessId) {
        return subscriptionMetadataBusinessId
      }

      // 1) Try DB lookup by stripe_customer_id (most reliable after first checkout)
      const { data: businessByCustomer, error: businessByCustomerError } =
        await adminSupabase
          .from('businesses')
          .select('id')
          .eq('stripe_customer_id', customerId)
          .single()

      if (businessByCustomer?.id) {
        return businessByCustomer.id
      }

      if (
        businessByCustomerError &&
        businessByCustomerError.code !== 'PGRST116' // no rows
      ) {
        logSupabaseError(
          '[Webhook] Error looking up business by stripe_customer_id:',
          businessByCustomerError
        )
      }

      // 2) Fallback: retrieve Stripe customer and use metadata
      try {
        const customer = await stripe.customers.retrieve(customerId)
        if (customer && typeof customer !== 'string' && !('deleted' in customer)) {
          const businessId = (customer as Stripe.Customer).metadata?.business_id
          if (businessId) {
            return businessId
          }
        }
      } catch (err) {
        console.error('[Webhook] Error retrieving Stripe customer for metadata fallback:', err)
      }

      return null
    }

    // Handle different event types
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        
        if (session.mode === 'subscription' && session.subscription) {
          const subscriptionId = typeof session.subscription === 'string'
            ? session.subscription
            : session.subscription.id

          const businessId = session.metadata?.business_id

          if (!businessId) {
            console.error('[Webhook] No business_id in checkout session metadata')
            break
          }

          // Get subscription details from Stripe
          const retrievedSubscription = await stripe.subscriptions.retrieve(subscriptionId) as any
          const subscription = retrievedSubscription
          const customerId = typeof subscription.customer === 'string'
            ? subscription.customer
            : subscription.customer.id

          // Prepare subscription data for subscriptions table
          const subscriptionData = {
            business_id: businessId,
            stripe_subscription_id: subscriptionId,
            stripe_customer_id: customerId,
            status: subscription.status,
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            cancel_at_period_end: subscription.cancel_at_period_end || false,
            updated_at: new Date().toISOString(),
          }

          const { error: subUpsertError } = await adminSupabase
            .from('subscriptions')
            .upsert(subscriptionData, { onConflict: 'stripe_subscription_id' })

          if (subUpsertError) {
            logSupabaseError('[Webhook] Error upserting subscription record:', subUpsertError)
            throw new Error('Failed to upsert subscription record')
          } else {
            console.log(`[Webhook] Upserted subscription record for ${subscriptionId}`)
          }

          // Update business with subscription info
          const subscriptionStatus = subscription.status === 'active' || subscription.status === 'trialing'
            ? 'active'
            : subscription.status === 'past_due'
            ? 'past_due'
            : 'incomplete'

          const { error: updateError } = await adminSupabase
            .from('businesses')
            .update({
              subscription_status: subscriptionStatus,
              stripe_customer_id: customerId,
              stripe_subscription_id: subscriptionId,
              subscription_current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            })
            .eq('id', businessId)

          if (updateError) {
            logSupabaseError('[Webhook] Error updating business:', updateError)
            throw new Error('Failed to update business subscription fields')
          } else {
            console.log(`[Webhook] Updated business ${businessId} with subscription ${subscriptionId}`)
          }
        }
        break
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        let subscription = event.data.object as any
        const customerId = typeof subscription.customer === 'string'
          ? subscription.customer
          : subscription.customer.id

        const businessId = await resolveBusinessId({
          customerId,
          subscriptionMetadataBusinessId: subscription.metadata?.business_id || null,
        })

        if (!businessId) {
          console.error('[Webhook] No business_id resolved for customer:', customerId)
          break
        }

        // Some events can deliver partial subscription objects; ensure period timestamps are present
        if (
          !isFiniteNumber(subscription.current_period_start) ||
          !isFiniteNumber(subscription.current_period_end)
        ) {
          try {
            subscription = await stripe.subscriptions.retrieve(subscription.id) as any
          } catch (err) {
            console.error('[Webhook] Error retrieving subscription to fill period timestamps:', err)
          }
        }

        if (
          !isFiniteNumber(subscription.current_period_start) ||
          !isFiniteNumber(subscription.current_period_end)
        ) {
          throw new Error(
            `[Webhook] Subscription ${subscription.id} missing current_period_start/end`
          )
        }

        // Prepare subscription data for subscriptions table
        const subscriptionData = {
          business_id: businessId,
          stripe_subscription_id: subscription.id,
          stripe_customer_id: customerId,
          status: subscription.status,
          current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
          current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          cancel_at_period_end: subscription.cancel_at_period_end || false,
          updated_at: new Date().toISOString(),
        }

        const { error: subUpsertError } = await adminSupabase
          .from('subscriptions')
          .upsert(subscriptionData, { onConflict: 'stripe_subscription_id' })

        if (subUpsertError) {
          logSupabaseError('[Webhook] Error upserting subscription record:', subUpsertError)
          throw new Error('Failed to upsert subscription record')
        } else {
          console.log(`[Webhook] Upserted subscription record for ${subscription.id}`)
        }

        // Update business with subscription info
        const subscriptionStatus = subscription.status === 'active' || subscription.status === 'trialing'
          ? 'active'
          : subscription.status === 'past_due'
          ? 'past_due'
          : subscription.status === 'canceled'
          ? 'canceled'
          : 'incomplete'

        const { error: updateError } = await adminSupabase
          .from('businesses')
          .update({
            subscription_status: subscriptionStatus,
            stripe_customer_id: customerId,
            stripe_subscription_id: subscription.id,
            subscription_current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          })
          .eq('id', businessId)

        if (updateError) {
          logSupabaseError('[Webhook] Error updating business:', updateError)
          throw new Error('Failed to update business subscription fields')
        } else {
          console.log(`[Webhook] Updated business ${businessId} subscription status to ${subscriptionStatus}`)
        }
        break
      }

      case 'customer.subscription.deleted': {
        let subscription = event.data.object as any
        const customerId = typeof subscription.customer === 'string'
          ? subscription.customer
          : subscription.customer.id

        const businessId = await resolveBusinessId({
          customerId,
          subscriptionMetadataBusinessId: subscription.metadata?.business_id || null,
        })

        if (!businessId) {
          console.error(
            '[Webhook] No business_id resolved for deleted subscription customer:',
            customerId
          )
          break
        }

        // Ensure period timestamps are present (some delete events can be partial)
        if (
          !isFiniteNumber(subscription.current_period_start) ||
          !isFiniteNumber(subscription.current_period_end)
        ) {
          try {
            subscription = await stripe.subscriptions.retrieve(subscription.id) as any
          } catch (err) {
            console.error('[Webhook] Error retrieving deleted subscription to fill period timestamps:', err)
          }
        }

        if (
          !isFiniteNumber(subscription.current_period_start) ||
          !isFiniteNumber(subscription.current_period_end)
        ) {
          throw new Error(
            `[Webhook] Deleted subscription ${subscription.id} missing current_period_start/end`
          )
        }

        // Update subscription record to canceled status
        const subscriptionData = {
          business_id: businessId,
          stripe_subscription_id: subscription.id,
          stripe_customer_id: customerId,
          status: 'canceled' as const,
          current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
          current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          cancel_at_period_end: false,
          updated_at: new Date().toISOString(),
        }

        const { error: subUpsertError } = await adminSupabase
          .from('subscriptions')
          .upsert(subscriptionData, { onConflict: 'stripe_subscription_id' })

        if (subUpsertError) {
          logSupabaseError(
            '[Webhook] Error upserting canceled subscription record:',
            subUpsertError
          )
          throw new Error('Failed to upsert canceled subscription record')
        } else {
          console.log(`[Webhook] Upserted canceled subscription record for ${subscription.id}`)
        }

        // Update business
        const { error: updateError } = await adminSupabase
          .from('businesses')
          .update({
            subscription_status: 'canceled',
            stripe_subscription_id: null,
            subscription_current_period_end: null,
          })
          .eq('id', businessId)

        if (updateError) {
          logSupabaseError('[Webhook] Error updating business:', updateError)
          throw new Error('Failed to update business canceled fields')
        } else {
          console.log(`[Webhook] Marked subscription as canceled for business ${businessId}`)
        }
        break
      }

      default:
        console.log(`[Webhook] Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('[Webhook] Error processing webhook:', error)
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    )
  }
}
