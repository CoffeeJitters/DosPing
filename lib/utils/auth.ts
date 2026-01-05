// =============================================================================
// Authentication & Business Utilities
// =============================================================================
// Reusable functions for server-side authentication and business fetching

import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import type { Business } from '@/lib/types'

export interface AuthResult {
  user: { id: string; email?: string }
  business: Business | null
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>
}

/**
 * Get authenticated user and their business
 * Redirects to login if not authenticated
 * Redirects to setup if no business exists
 */
export async function getAuthenticatedUser(
  options?: {
    redirectToSetup?: boolean
    businessFields?: string
  }
): Promise<AuthResult> {
  const { redirectToSetup = true, businessFields = 'id, timezone' } = options || {}
  
  const supabase = await createServerSupabaseClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (!user || userError) {
    redirect('/login')
  }

  const { data: business } = await supabase
    .from('businesses')
    .select(businessFields)
    .eq('user_id', user.id)
    .single()

  if (!business && redirectToSetup) {
    redirect('/app/setup')
  }

  return {
    user,
    business,
    supabase,
  }
}

/**
 * Get authenticated user only (no business check)
 * Useful for pages that don't require a business
 */
export async function getUserOnly(): Promise<{
  user: { id: string; email?: string }
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>
}> {
  const supabase = await createServerSupabaseClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (!user || userError) {
    redirect('/login')
  }

  return { user, supabase }
}

