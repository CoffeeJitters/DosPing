import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { DashboardNav } from '@/components/dashboard/nav-server'
import { MobileHeader } from '@/components/dashboard/mobile-header'
import { TrialBanner } from '@/components/dashboard/trial-banner'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createServerSupabaseClient()
  
  if (!supabase) {
    redirect('/login')
  }
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  // Check if user has a business - only select needed fields
  const { data: business } = await supabase
    .from('businesses')
    .select('id, business_name, timezone')
    .eq('user_id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-white">
      {/* Mobile Header - Only on mobile */}
      <MobileHeader business={business} />
      
      {/* Desktop Sidebar Navigation - Only on desktop */}
      <div className="hidden lg:block">
        <DashboardNav business={business} />
      </div>
      
      {/* Main Content */}
      <main className="lg:ml-64 pt-14 lg:pt-0">
        <div className="w-full py-4 lg:py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <TrialBanner />
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}

