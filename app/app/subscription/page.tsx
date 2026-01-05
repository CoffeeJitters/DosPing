import { getAuthenticatedUser } from '@/lib/utils/auth'
import { PageContainer } from '@/components/dashboard/page-container'
import { SubscriptionPageClient } from '@/components/subscription/subscription-page-client'
import { stripe, isStripeConfigured } from '@/lib/stripe'

interface SubscriptionPageProps {
  searchParams: Promise<{
    success?: string
    canceled?: string
  }>
}

export default async function SubscriptionPage({ searchParams }: SubscriptionPageProps) {
  const { business } = await getAuthenticatedUser({
    businessFields: 'id, business_name, subscription_status, trial_ends_at, subscription_current_period_end, stripe_customer_id, stripe_subscription_id'
  })

  if (!business) {
    return null // Should not happen due to redirect in getAuthenticatedUser
  }

  const params = await searchParams

  let cancelAtPeriodEnd: boolean | null = null
  if (isStripeConfigured() && business.stripe_subscription_id) {
    try {
      const subscription = await stripe.subscriptions.retrieve(
        business.stripe_subscription_id
      )
      cancelAtPeriodEnd = !!subscription.cancel_at_period_end
    } catch {
      cancelAtPeriodEnd = null
    }
  }

  return (
    <PageContainer>
      <div className="mb-6 lg:mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-lg lg:text-xl font-normal text-gray-900 mb-2">Subscription</h1>
          <p className="text-sm text-gray-600">
            Manage your subscription and billing
          </p>
        </div>
      </div>

      <SubscriptionPageClient
        business={business}
        success={params.success === 'true'}
        canceled={params.canceled === 'true'}
        cancelAtPeriodEnd={cancelAtPeriodEnd}
      />
    </PageContainer>
  )
}
