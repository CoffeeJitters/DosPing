import { getAuthenticatedUser } from '@/lib/utils/auth'
import { getServicesByBusinessId } from '@/lib/utils/db'
import { ServiceList } from '@/components/dashboard/service-list'
import { PageContainer } from '@/components/dashboard/page-container'

export default async function ServicesPage() {
  const { business, supabase } = await getAuthenticatedUser({
    businessFields: 'id'
  })

  if (!business) {
    return null // Should not happen due to redirect in getAuthenticatedUser
  }

  // Get services
  const services = await getServicesByBusinessId(supabase, business.id, {
    fields: 'id, name, duration_minutes, active, created_at'
  })

  return (
    <PageContainer>
      <div className="mb-6 lg:mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-lg lg:text-xl font-normal text-gray-900 mb-2">Services</h1>
          <p className="text-sm text-gray-600">
            Manage the services customers can book
          </p>
        </div>
      </div>

      <ServiceList services={services || []} businessId={business.id} />
    </PageContainer>
  )
}

