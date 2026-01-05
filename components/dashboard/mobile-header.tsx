'use client'

import { useState } from 'react'
import { MobileDrawer } from './mobile-drawer'

interface MobileHeaderProps {
  business: { id: string; business_name: string } | null
  pageTitle?: string
}

export function MobileHeader({ business, pageTitle = 'Dashboard' }: MobileHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <>
      <header className="sticky top-0 z-40 lg:hidden bg-white border-b border-gray-200">
        <div className="flex items-center justify-center h-14 px-4">
          <button
            onClick={() => setDrawerOpen(true)}
            className="absolute left-4 p-3 -ml-3 text-gray-600 active:text-gray-900 min-w-[48px] min-h-[48px] flex items-center justify-center"
            aria-label="Open menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="text-base font-normal text-gray-900">{pageTitle}</h1>
        </div>
      </header>
      <MobileDrawer 
        open={drawerOpen} 
        onClose={() => setDrawerOpen(false)}
        business={business}
      />
    </>
  )
}

