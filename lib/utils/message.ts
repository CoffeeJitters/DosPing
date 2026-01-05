import { formatDate, formatTime } from './date'
import type { Appointment, Business, MessageTemplate, Language } from '../types'

// =============================================================================
// Message Template Processing
// =============================================================================

interface TemplateVariables {
  customer_name: string
  business_name: string
  date: string
  time: string
}

/**
 * Replace template variables with actual values
 * Optimized: precompute escaped patterns for better performance
 */
export function processTemplate(template: string, variables: TemplateVariables): string {
  const replacements = new Map([
    [/\{customer_name\}/g, variables.customer_name],
    [/\{business_name\}/g, variables.business_name],
    [/\{date\}/g, variables.date],
    [/\{time\}/g, variables.time],
  ])
  
  let result = template
  for (const [pattern, value] of replacements) {
    result = result.replace(pattern, value)
  }
  
  return result
}

/**
 * Build message from appointment and template
 */
export function buildMessage(
  appointment: Appointment,
  business: Business,
  template: MessageTemplate
): string {
  const variables: TemplateVariables = {
    customer_name: appointment.customer_name,
    business_name: business.business_name,
    date: formatDate(appointment.scheduled_at, business.timezone, appointment.preferred_language),
    time: formatTime(appointment.scheduled_at, business.timezone, appointment.preferred_language),
  }
  
  return processTemplate(template.template, variables)
}

/**
 * Format phone number to E.164 format
 * Optimized: single regex pass, early returns
 */
export function formatPhoneE164(phone: string): string {
  // Remove all non-digit characters in one pass
  const digits = phone.replace(/\D/g, '')
  
  // Early returns for common cases
  if (digits.length === 11 && digits[0] === '1') {
    return `+${digits}`
  }
  
  if (digits.length === 10) {
    return `+1${digits}`
  }
  
  if (digits.length > 10) {
    return `+${digits}`
  }
  
  // Fallback: return as-is with + prefix
  return `+${digits}`
}

/**
 * Validate phone number format
 */
export function isValidPhone(phone: string): boolean {
  const formatted = formatPhoneE164(phone)
  // E.164 format: + followed by 1-15 digits
  return /^\+[1-9]\d{1,14}$/.test(formatted)
}

/**
 * Get preview of message with sample data
 */
export function getTemplatePreview(template: string, language: Language = 'en'): string {
  const sampleVariables: TemplateVariables = {
    customer_name: language === 'es' ? 'Juan García' : 'John Smith',
    business_name: 'Acme Services',
    date: language === 'es' ? '15 Ene 2025' : 'Jan 15, 2025',
    time: language === 'es' ? '14:00' : '2:00 PM',
  }
  
  return processTemplate(template, sampleVariables)
}

