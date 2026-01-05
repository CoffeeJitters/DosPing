import { getAuthenticatedUser } from '@/lib/utils/auth'
import { getAvailabilityRulesByBusinessId } from '@/lib/utils/db'
import { PageContainer } from '@/components/dashboard/page-container'
import { AvailabilityEditor } from '@/components/dashboard/availability-editor'

export default async function AvailabilityPage() {
  const { business, supabase } = await getAuthenticatedUser({
    businessFields: 'id',
  })

  if (!business) return null

  const rules = await getAvailabilityRulesByBusinessId(supabase, business.id)

  return (
    <PageContainer>
      <div className="mb-6 lg:mb-8">
        <h1 className="text-lg lg:text-xl font-normal text-gray-900 mb-2">Availability</h1>
        <p className="text-sm text-gray-600">
          Choose the days and hours customers can book. Your booking page will only show times inside this schedule.
        </p>
      </div>

      <AvailabilityEditor businessId={business.id} rules={rules || []} />
    </PageContainer>
  )
}


