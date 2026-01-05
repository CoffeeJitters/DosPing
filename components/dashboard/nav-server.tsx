import Link from 'next/link'
import { DashboardNavClient } from './nav-client'

interface DashboardNavProps {
  business: { id: string; business_name: string } | null
}

export function DashboardNav({ business }: DashboardNavProps) {
  return (
    <aside className="hidden lg:flex fixed left-0 top-0 h-screen w-64 bg-gray-50 border-r border-gray-200 flex-col">
      {/* Logo */}
      <div className="px-4 py-3 border-b border-gray-200">
        <Link href="/app" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded border border-gray-300 bg-white flex items-center justify-center">
            <span className="text-xs font-normal text-gray-700">DP</span>
          </div>
          <span className="text-sm font-medium text-gray-900">DosPing</span>
        </Link>
      </div>

      {/* Business Name */}
      {business && (
        <div className="px-4 py-3 border-b border-gray-200">
          <p className="text-xs text-gray-500 mb-1">Business</p>
          <p className="text-sm font-normal text-gray-900 truncate">{business.business_name}</p>
        </div>
      )}

      {/* Navigation - Client component handles active states */}
      <DashboardNavClient business={business} />
    </aside>
  )
}

