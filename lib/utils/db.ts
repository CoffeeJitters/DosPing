// =============================================================================
// Database Query Utilities
// =============================================================================
// Reusable database query functions to reduce duplication

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Business, Service, Appointment, MessageTemplate, MessageLog, MessageJob, AvailabilityRule } from '@/lib/types'

// Default field selections for common queries
const DEFAULT_BUSINESS_FIELDS_BASIC = 'id, timezone'
const DEFAULT_BUSINESS_FIELDS_FULL = 'id, business_name, timezone, default_language, enabled_languages'
const DEFAULT_SERVICE_FIELDS = 'id, name, duration_minutes, active, created_at'
const DEFAULT_AVAILABILITY_FIELDS = 'id, business_id, day_of_week, start_time, end_time, created_at'
const DEFAULT_APPOINTMENT_FIELDS = 'id, customer_name, customer_phone, customer_email, scheduled_at, status, duration_minutes, preferred_language, service:services(name)'
const DEFAULT_MESSAGE_TEMPLATE_FIELDS = 'id, message_type, language, template'
const DEFAULT_MESSAGE_LOG_FIELDS = 'id, message_type, phone_number, status, sent_at, error_message, appointment:appointments(customer_name, scheduled_at)'
const DEFAULT_MESSAGE_JOB_FIELDS = 'id, message_type, send_at, appointment:appointments(customer_name, customer_phone, scheduled_at)'

/**
 * Get business by user ID
 */
export async function getBusinessByUserId(
  supabase: SupabaseClient,
  userId: string,
  fields: string = DEFAULT_BUSINESS_FIELDS_BASIC
): Promise<Business | null> {
  const { data, error } = await supabase
    .from('businesses')
    .select(fields)
    .eq('user_id', userId)
    .single()

  if (error || !data) return null
  return data as unknown as Business
}

/**
 * Get business by ID
 */
export async function getBusinessById(
  supabase: SupabaseClient,
  businessId: string,
  fields: string = DEFAULT_BUSINESS_FIELDS_FULL
): Promise<Business | null> {
  const { data, error } = await supabase
    .from('businesses')
    .select(fields)
    .eq('id', businessId)
    .single()

  if (error || !data) return null
  return data as unknown as Business
}

/**
 * Get services for a business
 */
export async function getServicesByBusinessId(
  supabase: SupabaseClient,
  businessId: string,
  options?: {
    activeOnly?: boolean
    fields?: string
  }
): Promise<Service[]> {
  const { activeOnly = false, fields = DEFAULT_SERVICE_FIELDS } = options || {}
  
  let query = supabase
    .from('services')
    .select(fields)
    .eq('business_id', businessId)

  if (activeOnly) {
    query = query.eq('active', true)
  }

  const { data, error } = await query.order('created_at', { ascending: false })

  if (error || !data) return []
  return data as unknown as Service[]
}

/**
 * Get availability rules for a business
 */
export async function getAvailabilityRulesByBusinessId(
  supabase: SupabaseClient,
  businessId: string,
  options?: {
    fields?: string
  }
): Promise<AvailabilityRule[]> {
  const { fields = DEFAULT_AVAILABILITY_FIELDS } = options || {}

  const { data, error } = await supabase
    .from('availability_rules')
    .select(fields)
    .eq('business_id', businessId)
    .order('day_of_week', { ascending: true })
    .order('start_time', { ascending: true })

  if (error || !data) return []
  return data as unknown as AvailabilityRule[]
}

/**
 * Get appointments for a business
 */
export async function getAppointmentsByBusinessId(
  supabase: SupabaseClient,
  businessId: string,
  options?: {
    status?: string
    upcomingOnly?: boolean
    limit?: number
    fields?: string
  }
): Promise<Appointment[]> {
  const {
    status,
    upcomingOnly = false,
    limit,
    fields = DEFAULT_APPOINTMENT_FIELDS
  } = options || {}

  let query = supabase
    .from('appointments')
    .select(fields)
    .eq('business_id', businessId)

  if (status) {
    query = query.eq('status', status)
  }

  if (upcomingOnly) {
    query = query.gte('scheduled_at', new Date().toISOString())
  }

  query = query.order('scheduled_at', { ascending: true })

  if (limit) {
    query = query.limit(limit)
  }

  const { data, error } = await query

  if (error || !data) return []
  return data as unknown as Appointment[]
}

/**
 * Get message templates for a business
 */
export async function getMessageTemplatesByBusinessId(
  supabase: SupabaseClient,
  businessId: string,
  options?: {
    messageType?: string
    language?: string
    fields?: string
  }
): Promise<MessageTemplate[]> {
  const {
    messageType,
    language,
    fields = DEFAULT_MESSAGE_TEMPLATE_FIELDS
  } = options || {}

  let query = supabase
    .from('message_templates')
    .select(fields)
    .eq('business_id', businessId)

  if (messageType) {
    query = query.eq('message_type', messageType)
  }

  if (language) {
    query = query.eq('language', language)
  }

  const { data, error } = await query.order('message_type').order('language')

  if (error || !data) return []
  return data as unknown as MessageTemplate[]
}

/**
 * Get message logs
 */
export async function getMessageLogs(
  supabase: SupabaseClient,
  options?: {
    status?: string
    limit?: number
    fields?: string
  }
): Promise<MessageLog[]> {
  const {
    status,
    limit = 100,
    fields = DEFAULT_MESSAGE_LOG_FIELDS
  } = options || {}

  let query = supabase
    .from('message_logs')
    .select(fields)

  if (status) {
    query = query.eq('status', status)
  }

  const { data, error } = await query
    .order('sent_at', { ascending: false })
    .limit(limit)

  if (error || !data) return []
  return data as unknown as MessageLog[]
}

/**
 * Get pending message jobs
 */
export async function getPendingMessageJobs(
  supabase: SupabaseClient,
  options?: {
    limit?: number
    fields?: string
  }
): Promise<MessageJob[]> {
  const {
    limit = 20,
    fields = DEFAULT_MESSAGE_JOB_FIELDS
  } = options || {}

  const { data, error } = await supabase
    .from('message_jobs')
    .select(fields)
    .eq('status', 'queued')
    .order('send_at', { ascending: true })
    .limit(limit)

  if (error || !data) return []
  return data as unknown as MessageJob[]
}

/**
 * Count records with optional filters
 */
export async function countRecords(
  supabase: SupabaseClient,
  table: string,
  filters?: Record<string, any>
): Promise<number> {
  let query = supabase
    .from(table)
    .select('id', { count: 'exact', head: true })

  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        query = query.in(key, value)
      } else {
        query = query.eq(key, value)
      }
    })
  }

  const { count, error } = await query

  if (error) return 0
  return count || 0
}

