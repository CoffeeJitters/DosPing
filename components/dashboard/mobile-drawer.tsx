'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { navItems } from './nav-items'

interface MobileDrawerProps {
  open: boolean
  onClose: () => void
  business: { id: string; business_name: string } | null
}

export function MobileDrawer({ open, onClose, business }: MobileDrawerProps) {
  const pathname = usePathname()
  const router = useRouter()

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const handleCopyLink = () => {
    if (business && typeof window !== 'undefined') {
      navigator.clipboard.writeText(`${window.location.origin}/book/${business.id}`)
      onClose()
    }
  }

  const isActive = (href: string) => {
    if (href === '/app') return pathname === href
    return pathname.startsWith(href)
  }

  const handleLinkClick = () => {
    onClose()
  }

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed top-0 left-0 h-full w-64 bg-gray-50 border-r border-gray-200 z-50 transform transition-transform duration-300 ease-in-out lg:hidden ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
            <Link href="/app" className="flex items-center gap-2" onClick={handleLinkClick}>
              <div className="w-7 h-7 rounded border border-gray-300 bg-white flex items-center justify-center">
                <span className="text-xs font-normal text-gray-700">DP</span>
              </div>
              <span className="text-sm font-medium text-gray-900">DosPing</span>
            </Link>
            <button
              onClick={onClose}
              className="p-3 text-gray-600 active:text-gray-900 min-w-[48px] min-h-[48px] flex items-center justify-center"
              aria-label="Close menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Business Name */}
          {business && (
            <div className="px-4 py-3 border-b border-gray-200">
              <p className="text-xs text-gray-500 mb-1">Business</p>
              <p className="text-sm font-normal text-gray-900 truncate">{business.business_name}</p>
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto">
            {navItems.map((item) => {
              const active = isActive(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleLinkClick}
                  className={`flex items-center gap-2.5 px-3 py-3 text-sm font-normal min-h-[48px] transition-colors ${
                    active
                      ? 'bg-white text-gray-900 border-l-2 border-gray-900'
                      : 'text-gray-600 active:bg-white active:text-gray-900'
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
              <code className="text-xs text-gray-700 break-all font-mono block mb-2">
                /book/{business.id}
              </code>
              <button
                onClick={handleCopyLink}
                className="text-xs text-gray-500 active:text-gray-700 flex items-center gap-1 min-h-[48px] px-2 -ml-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
              className="flex items-center gap-2.5 px-3 py-3 text-sm font-normal text-gray-600 active:bg-white active:text-gray-900 w-full min-h-[48px] transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

