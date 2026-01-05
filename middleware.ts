import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  try {
    // Update session for auth
    const response = await updateSession(request)
    
    // Protected routes check
    const protectedPaths = ['/app', '/api/admin']
    const isProtectedPath = protectedPaths.some(path => 
      request.nextUrl.pathname.startsWith(path)
    )

    if (isProtectedPath) {
      // Session check is handled by the page/API itself
      // This middleware just ensures cookies are refreshed
    }

    return response
  } catch (error) {
    // Log error and return a response to prevent 500 errors
    console.error('Middleware error:', error)
    return NextResponse.next()
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next (all Next.js internal files)
     * - favicon.ico (favicon file)
     * - static files (images, etc.)
     */
    '/((?!_next|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
