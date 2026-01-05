// =============================================================================
// Core Types for DosPing Scheduling MVP
// =============================================================================

export type Language = 'en' | 'es'

// MessageType can be 'confirmation', 'reminder', or any custom string value
// Standard types are 'confirmation' and 'reminder', but custom types are allowed
export type MessageType = 'confirmation' | 'reminder' | string

export type MessageStatus = 'queued' | 'sent' | 'failed'

export type AppointmentStatus = 'confirmed' | 'cancelled' | 'completed'

export type SubscriptionStatus = 'trial' | 'active' | 'past_due' | 'canceled' | 'incomplete'

// =============================================================================
// Database Types
// =============================================================================

export interface Business {
  id: string
  user_id: string
  business_name: string
  timezone: string
  default_language: Language
  enabled_languages: Language[]
  reminder_offsets: number[] // hours before appointment
  // Subscription fields
  trial_started_at?: string | null
  trial_ends_at?: string | null
  subscription_status: SubscriptionStatus
  stripe_customer_id?: string | null
  stripe_subscription_id?: string | null
  subscription_current_period_end?: string | null
  created_at: string
  updated_at: string
}

export interface Service {
  id: string
  business_id: string
  name: string
  duration_minutes: number
  active: boolean
  created_at: string
  updated_at: string
}

export interface AvailabilityRule {
  id: string
  business_id: string
  day_of_week: number // 0 = Sunday, 6 = Saturday
  start_time: string // HH:MM format
  end_time: string // HH:MM format
  created_at: string
}

export interface Appointment {
  id: string
  business_id: string
  service_id: string
  customer_name: string
  customer_phone: string
  customer_email: string | null
  preferred_language: Language
  scheduled_at: string // ISO timestamp
  duration_minutes: number
  status: AppointmentStatus
  created_at: string
  updated_at: string
  // Joined data
  service?: Service
  business?: Business
}

export interface MessageTemplate {
  id: string
  business_id: string
  message_type: MessageType
  language: Language
  template: string
  created_at: string
  updated_at: string
}

export interface MessageJob {
  id: string
  appointment_id: string
  message_type: MessageType
  send_at: string // ISO timestamp
  status: MessageStatus
  attempts: number
  last_error: string | null
  created_at: string
  updated_at: string
  // Joined data
  appointment?: Appointment
}

export interface MessageLog {
  id: string
  message_job_id: string
  appointment_id: string
  message_type: MessageType
  phone_number: string
  message_body: string
  status: MessageStatus
  twilio_sid: string | null
  error_message: string | null
  sent_at: string
  // Joined data
  appointment?: Appointment
}

export interface Subscription {
  id: string
  business_id: string
  stripe_subscription_id: string
  stripe_customer_id: string
  status: 'active' | 'canceled' | 'incomplete' | 'incomplete_expired' | 'past_due' | 'trialing' | 'unpaid'
  current_period_start: string
  current_period_end: string
  cancel_at_period_end: boolean
  created_at: string
  updated_at: string
}

// =============================================================================
// API Types
// =============================================================================

export interface TimeSlot {
  time: string // ISO timestamp
  display: string // Formatted time for display
  available: boolean
}

export interface BookingFormData {
  service_id: string
  scheduled_at: string
  customer_name: string
  customer_phone: string
  customer_email?: string
  preferred_language: Language
}

export interface CreateServiceData {
  name: string
  duration_minutes: number
  active?: boolean
}

export interface UpdateServiceData extends Partial<CreateServiceData> {
  id: string
}

export interface UpdateTemplateData {
  id: string
  template: string
}

export interface BusinessSetupData {
  business_name: string
  timezone: string
  default_language: Language
}

// =============================================================================
// UI Types
// =============================================================================

export interface AlertProps {
  type: 'success' | 'error' | 'warning' | 'info'
  message: string
  onClose?: () => void
}

export interface FormFieldProps {
  label: string
  error?: string
  required?: boolean
  children: React.ReactNode
}

