import { NextRequest, NextResponse } from 'next/server'
import { stripe, isStripeConfigured } from '@/lib/stripe'
import { createServerSupabaseClient } from '@/lib/supabase/server'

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
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (businessError || !business) {
      return NextResponse.json(
        { error: 'Business not found' },
        { status: 404 }
      )
    }

    const priceId = process.env.NEXT_PUBLIC_STRIPE_PRICE_ID
    if (!priceId) {
      return NextResponse.json(
        { error: 'Stripe price ID not configured' },
        { status: 500 }
      )
    }

    // Create or retrieve Stripe customer
    let customerId = business.stripe_customer_id
    let customerValid = false

    if (customerId) {
      // Verify the customer exists in Stripe
      try {
        await stripe.customers.retrieve(customerId)
        customerValid = true
      } catch (error: any) {
        // Check if it's a "resource_missing" error (customer doesn't exist)
        if (error.code === 'resource_missing' || error.statusCode === 404) {
          console.warn(`Customer ${customerId} not found in Stripe, will create new customer`)
          // Clear invalid customer ID from database
          await supabase
            .from('businesses')
            .update({ stripe_customer_id: null })
            .eq('id', business.id)
          customerId = null
        } else {
          // Other error, rethrow it
          throw error
        }
      }
    }

    // Create new customer if we don't have a valid one
    if (!customerId || !customerValid) {
      const customer = await stripe.customers.create({
        email: user.email || undefined,
        metadata: {
          business_id: business.id,
          user_id: user.id,
        },
      })
      customerId = customer.id

      // Update business with customer ID
      await supabase
        .from('businesses')
        .update({ stripe_customer_id: customerId })
        .eq('id', business.id)
    }

    // Create checkout session with error handling for customer issues
    let session
    try {
      session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: 'subscription',
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        success_url: `${request.headers.get('origin')}/app/subscription?success=true`,
        cancel_url: `${request.headers.get('origin')}/app/subscription?canceled=true`,
        metadata: {
          business_id: business.id,
          user_id: user.id,
        },
        subscription_data: {
          metadata: {
            business_id: business.id,
            user_id: user.id,
          },
        },
      })
    } catch (checkoutError: any) {
      // If checkout fails due to invalid customer, create a new customer and retry
      if (checkoutError.code === 'resource_missing' && checkoutError.param === 'customer') {
        console.warn(`Checkout failed due to invalid customer ${customerId}, creating new customer`)
        
        // Clear invalid customer ID
        await supabase
          .from('businesses')
          .update({ stripe_customer_id: null })
          .eq('id', business.id)

        // Create new customer
        const newCustomer = await stripe.customers.create({
          email: user.email || undefined,
          metadata: {
            business_id: business.id,
            user_id: user.id,
          },
        })
        customerId = newCustomer.id

        // Update business with new customer ID
        await supabase
          .from('businesses')
          .update({ stripe_customer_id: customerId })
          .eq('id', business.id)

        // Retry checkout with new customer
        session = await stripe.checkout.sessions.create({
          customer: customerId,
          mode: 'subscription',
          line_items: [
            {
              price: priceId,
              quantity: 1,
            },
          ],
          success_url: `${request.headers.get('origin')}/app/subscription?success=true`,
          cancel_url: `${request.headers.get('origin')}/app/subscription?canceled=true`,
          metadata: {
            business_id: business.id,
            user_id: user.id,
          },
          subscription_data: {
            metadata: {
              business_id: business.id,
              user_id: user.id,
            },
          },
        })
      } else {
        // Re-throw other errors
        throw checkoutError
      }
    }

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Error creating checkout session:', error)
    const errorMessage = error instanceof Error ? error.message : 'Failed to create checkout session'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}




