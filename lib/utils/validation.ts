import { PHONE_REGEX, MIN_SERVICE_DURATION, MAX_SERVICE_DURATION } from '../constants'
import type { Language, BookingFormData, CreateServiceData } from '../types'

// =============================================================================
// Validation Utilities
// =============================================================================

export interface ValidationError {
  field: string
  message: string
}

export interface ValidationResult {
  valid: boolean
  errors: ValidationError[]
}

/**
 * Validate booking form data
 */
export function validateBooking(data: Partial<BookingFormData>): ValidationResult {
  const errors: ValidationError[] = []

  if (!data.service_id) {
    errors.push({ field: 'service_id', message: 'Please select a service' })
  }

  if (!data.scheduled_at) {
    errors.push({ field: 'scheduled_at', message: 'Please select an appointment time' })
  }

  if (!data.customer_name || data.customer_name.trim().length < 2) {
    errors.push({ field: 'customer_name', message: 'Please enter your name (at least 2 characters)' })
  }

  if (!data.customer_phone) {
    errors.push({ field: 'customer_phone', message: 'Please enter your phone number' })
  } else if (!isValidPhoneNumber(data.customer_phone)) {
    errors.push({ field: 'customer_phone', message: 'Please enter a valid phone number' })
  }

  if (data.customer_email && !isValidEmail(data.customer_email)) {
    errors.push({ field: 'customer_email', message: 'Please enter a valid email address' })
  }

  if (!data.preferred_language || !['en', 'es'].includes(data.preferred_language)) {
    errors.push({ field: 'preferred_language', message: 'Please select a language' })
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate service creation data
 */
export function validateService(data: Partial<CreateServiceData>): ValidationResult {
  const errors: ValidationError[] = []

  if (!data.name || data.name.trim().length < 2) {
    errors.push({ field: 'name', message: 'Service name must be at least 2 characters' })
  }

  if (!data.duration_minutes) {
    errors.push({ field: 'duration_minutes', message: 'Please specify a duration' })
  } else if (data.duration_minutes < MIN_SERVICE_DURATION) {
    errors.push({ field: 'duration_minutes', message: `Duration must be at least ${MIN_SERVICE_DURATION} minutes` })
  } else if (data.duration_minutes > MAX_SERVICE_DURATION) {
    errors.push({ field: 'duration_minutes', message: `Duration cannot exceed ${MAX_SERVICE_DURATION} minutes` })
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate phone number
 * Optimized: combine cleaning and regex in one pass where possible
 */
export function isValidPhoneNumber(phone: string): boolean {
  // Remove formatting characters - single regex pass
  const cleaned = phone.replace(/[\s\-\(\)\.]/g, '')
  return PHONE_REGEX.test(cleaned)
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Sanitize string input
 */
export function sanitizeString(input: string): string {
  return input.trim().replace(/[<>]/g, '')
}

/**
 * Validate business name
 */
export function validateBusinessName(name: string): ValidationResult {
  const errors: ValidationError[] = []
  
  if (!name || name.trim().length < 2) {
    errors.push({ field: 'business_name', message: 'Business name must be at least 2 characters' })
  }
  
  if (name.length > 100) {
    errors.push({ field: 'business_name', message: 'Business name cannot exceed 100 characters' })
  }
  
  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Validate timezone
 */
export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz })
    return true
  } catch {
    return false
  }
}

