import { getAuthenticatedUser } from '@/lib/utils/auth'
import { getAppointmentsByBusinessId } from '@/lib/utils/db'
import { AppointmentList } from '@/components/dashboard/appointment-list'
import { PageContainer } from '@/components/dashboard/page-container'

export default async function AppointmentsPage() {
  const { business, supabase } = await getAuthenticatedUser({
    businessFields: 'id, timezone'
  })

  if (!business) {
    return null // Should not happen due to redirect in getAuthenticatedUser
  }

  // Get all appointments
  const appointments = await getAppointmentsByBusinessId(supabase, business.id, {
    fields: 'id, customer_name, customer_phone, customer_email, scheduled_at, status, duration_minutes, preferred_language, service:services(name)'
  })

  return (
    <PageContainer>
      <div className="mb-6 lg:mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-lg lg:text-xl font-normal text-gray-900 mb-2">Appointments</h1>
          <p className="text-sm text-gray-600">
            View and manage all your appointments
          </p>
        </div>
      </div>

      <AppointmentList 
        appointments={appointments || []} 
        timezone={business.timezone} 
      />
    </PageContainer>
  )
}

