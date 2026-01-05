import Link from 'next/link'
import { getAuthenticatedUser } from '@/lib/utils/auth'
import { getAppointmentsByBusinessId, countRecords } from '@/lib/utils/db'
import { formatDate, formatTime } from '@/lib/utils/date'
import { PageContainer } from '@/components/dashboard/page-container'
import { addDays, startOfDay } from 'date-fns'
import { utcToZonedTime, zonedTimeToUtc } from 'date-fns-tz'

export default async function DashboardPage() {
  const { business, supabase } = await getAuthenticatedUser({
    businessFields: 'id, timezone'
  })

  if (!business) {
    return null // Should not happen due to redirect in getAuthenticatedUser
  }

  // Get upcoming appointments
  const appointments = await getAppointmentsByBusinessId(supabase, business.id, {
    status: 'confirmed',
    upcomingOnly: true,
    limit: 5,
    fields: 'id, customer_name, scheduled_at, service:services(name)'
  })

  // Get stats - parallelize all queries for better performance
  const zonedNow = utcToZonedTime(new Date(), business.timezone)
  const zonedTodayStart = startOfDay(zonedNow)
  const zonedTomorrowStart = addDays(zonedTodayStart, 1)
  const zonedWeekEnd = addDays(zonedTodayStart, 7)

  const today = zonedTimeToUtc(zonedTodayStart, business.timezone)
  const tomorrow = zonedTimeToUtc(zonedTomorrowStart, business.timezone)
  const weekEnd = zonedTimeToUtc(zonedWeekEnd, business.timezone)

  // Get stats - parallelize all queries for better performance
  const [todayResult, weekResult, messagesResult, servicesResult] = await Promise.all([
    supabase
      .from('appointments')
      .select('id', { count: 'exact', head: true })
      .eq('business_id', business.id)
      .eq('status', 'confirmed')
      .gte('scheduled_at', today.toISOString())
      .lt('scheduled_at', tomorrow.toISOString()),
    supabase
      .from('appointments')
      .select('id', { count: 'exact', head: true })
      .eq('business_id', business.id)
      .eq('status', 'confirmed')
      .gte('scheduled_at', today.toISOString())
      .lt('scheduled_at', weekEnd.toISOString()),
    supabase
      .from('message_logs')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'sent'),
    supabase
      .from('services')
      .select('id', { count: 'exact', head: true })
      .eq('business_id', business.id)
      .eq('active', true),
  ])

  const todayCount = todayResult.count || 0
  const weekCount = weekResult.count || 0
  const sentMessages = messagesResult.count || 0
  const serviceCount = servicesResult.count || 0

  return (
    <PageContainer>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-lg font-normal text-gray-900">Dashboard</h1>
      </div>

      {/* Upcoming Appointments - Desktop Layout */}
      <div className="hidden lg:block bg-white border border-gray-200 rounded-lg mb-4">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-sm font-normal text-gray-700">Upcoming Appointments</h2>
          <Link href="/app/appointments" className="text-xs text-gray-500 hover:text-gray-700">
            View all
          </Link>
        </div>

        {appointments && appointments.length > 0 ? (
          <div className="divide-y divide-gray-200">
            {appointments.map((apt) => (
              <Link
                key={apt.id}
                href={`/app/appointments`}
                className="block px-4 py-3 hover:bg-gray-50"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded border border-gray-300 bg-gray-50 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-normal text-gray-600">
                        {apt.customer_name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-normal text-gray-900 truncate">{apt.customer_name}</p>
                      <p className="text-xs text-gray-500 truncate">
                        {apt.service?.name || 'Service'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-normal text-gray-900">
                      {formatDate(apt.scheduled_at, business.timezone)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatTime(apt.scheduled_at, business.timezone)}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-gray-500">No upcoming appointments</p>
          </div>
        )}
      </div>

      {/* Upcoming Appointments - Mobile Layout (Large Stacked Cards) */}
      <div className="lg:hidden mb-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-normal text-gray-900">Upcoming Appointments</h2>
          <Link href="/app/appointments" className="text-sm text-gray-600 min-h-[48px] flex items-center px-2 -mr-2">
            View all
          </Link>
        </div>

        {appointments && appointments.length > 0 ? (
          <div className="space-y-3">
            {appointments.map((apt) => (
              <Link
                key={apt.id}
                href={`/app/appointments`}
                className="block bg-white border border-gray-200 rounded-lg p-4 active:bg-gray-50"
              >
                <div className="space-y-3">
                  {/* Customer Name - Top, Bold */}
                  <div>
                    <p className="text-base font-semibold text-gray-900">{apt.customer_name}</p>
                  </div>

                  {/* Service */}
                  <div>
                    <p className="text-sm text-gray-600">
                      {apt.service?.name || 'Service'}
                    </p>
                  </div>

                  {/* Date & Time - Prominent */}
                  <div className="pt-2 border-t border-gray-200">
                    <p className="text-base font-medium text-gray-900">
                      {formatDate(apt.scheduled_at, business.timezone)}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      {formatTime(apt.scheduled_at, business.timezone)}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
            <p className="text-sm text-gray-500">No upcoming appointments</p>
          </div>
        )}
      </div>

      {/* Stats - Responsive: 2x2 Grid on Mobile, Vertical List on Desktop */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-1">
          <div className="px-4 py-3 lg:py-2.5 flex items-center justify-between min-h-[56px] lg:min-h-0 border-b border-r lg:border-r-0 border-gray-200">
            <span className="text-sm lg:text-xs text-gray-600 lg:text-gray-500">Today</span>
            <span className="text-base lg:text-sm font-normal text-gray-900">{todayCount || 0}</span>
          </div>
          <div className="px-4 py-3 lg:py-2.5 flex items-center justify-between min-h-[56px] lg:min-h-0 border-b lg:border-b border-gray-200">
            <span className="text-sm lg:text-xs text-gray-600 lg:text-gray-500">This week</span>
            <span className="text-base lg:text-sm font-normal text-gray-900">{weekCount || 0}</span>
          </div>
          <div className="px-4 py-3 lg:py-2.5 flex items-center justify-between min-h-[56px] lg:min-h-0 border-r lg:border-r-0 border-gray-200">
            <span className="text-sm lg:text-xs text-gray-600 lg:text-gray-500">Messages sent</span>
            <span className="text-base lg:text-sm font-normal text-gray-900">{sentMessages || 0}</span>
          </div>
          <div className="px-4 py-3 lg:py-2.5 flex items-center justify-between min-h-[56px] lg:min-h-0">
            <span className="text-sm lg:text-xs text-gray-600 lg:text-gray-500">Active services</span>
            <span className="text-base lg:text-sm font-normal text-gray-900">{serviceCount || 0}</span>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}

