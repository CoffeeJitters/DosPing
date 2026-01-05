'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { navItems } from './nav-items'

interface DashboardNavClientProps {
  business: { id: string; business_name: string } | null
}

export function DashboardNavClient({ business }: DashboardNavClientProps) {
  const pathname = usePathname()
  const router = useRouter()
  
  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const handleCopyLink = () => {
    if (business && typeof window !== 'undefined') {
      navigator.clipboard.writeText(`${window.location.origin}/book/${business.id}`)
    }
  }

  // Check if nav item is active
  const isActive = (href: string) => {
    if (href === '/app') return pathname === href
    return pathname.startsWith(href)
  }

  return (
    <>
      {/* Navigation */}
      <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2.5 text-sm font-normal min-h-[44px] transition-colors ${
                active
                  ? 'bg-white text-gray-900 border-l-2 border-gray-900'
                  : 'text-gray-600 hover:bg-white hover:text-gray-900'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Booking Link */}
      {business && (
        <div className="px-4 py-3 border-t border-gray-200">
          <p className="text-xs text-gray-500 mb-1.5">Booking page</p>
          <code className="text-xs text-gray-700 break-all font-mono">
            /book/{business.id}
          </code>
          <button
            onClick={handleCopyLink}
            className="mt-2 text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1 min-h-[44px] px-2 -ml-2"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Copy
          </button>
        </div>
      )}

      {/* Sign Out */}
      <div className="px-4 py-3 border-t border-gray-200">
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2.5 px-3 py-2.5 text-sm font-normal text-gray-600 hover:bg-white hover:text-gray-900 w-full min-h-[44px] transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span>Sign Out</span>
        </button>
      </div>
    </>
  )
}

