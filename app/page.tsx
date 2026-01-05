import Link from 'next/link'
import { Container } from '@/components/landing/container'
import { FeatureCard } from '@/components/landing/feature-card'

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="border-b border-gray-200">
        <Container>
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded border border-gray-300 bg-gray-50 flex items-center justify-center">
                <span className="text-xs font-normal text-gray-700">DP</span>
              </div>
              <span className="text-sm font-medium text-gray-900">DosPing</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">
                Login
              </Link>
              <Link href="/signup" className="btn-primary">
                Start Free Trial
              </Link>
            </div>
          </div>
        </Container>
      </nav>

      {/* Hero Section */}
      <section className="py-16 sm:py-20">
        <Container>
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-gray-900 mb-4">
              Appointment Scheduling Made Simple
            </h1>
            <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto mb-8">
              Accept bookings online and automatically send confirmation and reminder SMS messages 
              in English and Spanish. Simple setup, runs on autopilot.
            </p>
            <div className="flex justify-center">
              <Link href="/signup" className="btn-primary">
                Get Started Free
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* Features Section */}
      <section className="py-12 sm:py-16">
        <Container>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FeatureCard
              title="Online Booking"
              description="Customers book appointments 24/7 from your personalized booking page. No phone tag required."
              icon={
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              }
            />
            <FeatureCard
              title="SMS Reminders"
              description="Automatic confirmation and reminder texts reduce no-shows. Customers never forget their appointments."
              icon={
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              }
            />
            <FeatureCard
              title="Bilingual Support"
              description="Messages in English or Spanish based on customer preference. Serve your community better."
              icon={
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                </svg>
              }
            />
          </div>
        </Container>
      </section>

      {/* Secondary Section */}
      <section className="py-12 sm:py-16">
        <Container>
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-semibold text-lg text-gray-900 mb-2">
              Perfect for Small Businesses
            </h2>
            <p className="text-sm text-gray-600">
              Hair salons, barbershops, medical offices, and service providers.
            </p>
          </div>
        </Container>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-gray-200">
        <Container>
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded border border-gray-300 bg-gray-50 flex items-center justify-center">
                <span className="text-xs font-normal text-gray-700">DP</span>
              </div>
              <span className="text-sm font-medium text-gray-900">DosPing</span>
            </div>
            <p className="text-sm text-gray-500">
              © {new Date().getFullYear()} DosPing. All rights reserved.
            </p>
          </div>
        </Container>
      </footer>
    </main>
  )
}

