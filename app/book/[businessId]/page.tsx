import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/server'
import { BookingForm } from '@/components/booking/booking-form'

interface BookingPageProps {
  params: Promise<{ businessId: string }>
}

export async function generateMetadata({ params }: BookingPageProps) {
  const { businessId } = await params
  const supabase = createAdminClient()
  
  const { data: business } = await supabase
    .from('businesses')
    .select('business_name')
    .eq('id', businessId)
    .single()

  if (!business) {
    return { title: 'Business Not Found' }
  }

  return {
    title: `Book with ${business.business_name} | DosPing`,
    description: `Schedule an appointment with ${business.business_name}`,
  }
}

export default async function BookingPage({ params }: BookingPageProps) {
  const { businessId } = await params
  const supabase = createAdminClient()
  
  // Fetch business - only select needed fields
  const { data: business } = await supabase
    .from('businesses')
    .select('id, business_name, timezone, default_language, enabled_languages')
    .eq('id', businessId)
    .single()

  if (!business) {
    notFound()
  }

  // Fetch active services - only select needed fields
  const { data: services } = await supabase
    .from('services')
    .select('id, name, duration_minutes')
    .eq('business_id', business.id)
    .eq('active', true)
    .order('name')

  // Fetch availability rules - only select needed fields
  const { data: availability } = await supabase
    .from('availability_rules')
    .select('day_of_week, start_time, end_time')
    .eq('business_id', business.id)
    .order('day_of_week')

  return (
    <div className="min-h-screen booking-page">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <span className="text-white font-bold text-lg">
                {business.business_name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-gray-900">
                {business.business_name}
              </h1>
              <p className="text-sm text-gray-500">Book an appointment</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 py-8">
        {services && services.length > 0 ? (
          <BookingForm
            business={business}
            services={services}
            availability={availability || []}
          />
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              No services available
            </h2>
            <p className="text-gray-500">
              This business hasn't set up any bookable services yet.
            </p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-auto">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <p className="text-center text-sm text-gray-500">
            Powered by{' '}
            <a href="/" className="text-indigo-600 hover:underline">
              DosPing
            </a>
          </p>
        </div>
      </footer>
    </div>
  )
}

