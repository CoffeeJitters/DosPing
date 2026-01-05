// =============================================================================
// Application Constants
// =============================================================================

import { Language, MessageType } from './types'

// Timezone options (common US timezones)
export const TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Phoenix', label: 'Arizona (MST)' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HST)' },
] as const

// Supported languages
export const LANGUAGES: { value: Language; label: string; nativeLabel: string }[] = [
  { value: 'en', label: 'English', nativeLabel: 'English' },
  { value: 'es', label: 'Spanish', nativeLabel: 'Español' },
]

// Default reminder offsets (in hours before appointment)
export const DEFAULT_REMINDER_OFFSETS = [24, 2]

// Reminder settings constants
export const MAX_REMINDERS = 5 // Maximum number of reminders allowed
export const MIN_REMINDER_OFFSET_HOURS = 0.5 // Minimum time before appointment (30 minutes)
export const MAX_REMINDER_OFFSET_HOURS = 168 // Maximum time before appointment (7 days)

// Default availability (Mon-Fri, 9am-5pm)
export const DEFAULT_AVAILABILITY = [
  { day_of_week: 1, start_time: '09:00', end_time: '17:00' }, // Monday
  { day_of_week: 2, start_time: '09:00', end_time: '17:00' }, // Tuesday
  { day_of_week: 3, start_time: '09:00', end_time: '17:00' }, // Wednesday
  { day_of_week: 4, start_time: '09:00', end_time: '17:00' }, // Thursday
  { day_of_week: 5, start_time: '09:00', end_time: '17:00' }, // Friday
]

// Day names for display
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const DAY_NAMES_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

// Default message templates
export const DEFAULT_TEMPLATES: Record<MessageType, Record<Language, string>> = {
  confirmation: {
    en: 'Hi {customer_name}, your appointment with {business_name} is confirmed for {date} at {time}. Reply STOP to opt out.',
    es: 'Hola {customer_name}, su cita con {business_name} está confirmada para el {date} a las {time}. Responda STOP para dejar de recibir mensajes.',
  },
  reminder: {
    en: 'Reminder: you have an appointment with {business_name} on {date} at {time}. See you soon.',
    es: 'Recordatorio: tiene una cita con {business_name} el {date} a las {time}. Nos vemos pronto.',
  },
}

// Template Library - Pre-written templates for users to choose from
export interface TemplateLibraryItem {
  id: string
  messageType: 'confirmation' | 'reminder'
  language: Language
  category: 'professional' | 'friendly' | 'casual' | 'formal'
  name: string
  template: string
}

export const TEMPLATE_LIBRARY: TemplateLibraryItem[] = [
  // Confirmation Templates - English
  {
    id: 'conf-en-prof-1',
    messageType: 'confirmation',
    language: 'en',
    category: 'professional',
    name: 'Professional Confirmation',
    template: 'Hello {customer_name}, your appointment with {business_name} has been confirmed for {date} at {time}. We look forward to seeing you. Reply STOP to unsubscribe.',
  },
  {
    id: 'conf-en-friendly-1',
    messageType: 'confirmation',
    language: 'en',
    category: 'friendly',
    name: 'Friendly Confirmation',
    template: 'Hi {customer_name}! Your appointment with {business_name} is all set for {date} at {time}. Can\'t wait to see you! Reply STOP to opt out.',
  },
  {
    id: 'conf-en-casual-1',
    messageType: 'confirmation',
    language: 'en',
    category: 'casual',
    name: 'Casual Confirmation',
    template: 'Hey {customer_name}! Your {business_name} appointment is confirmed for {date} at {time}. See you then! Reply STOP to stop messages.',
  },
  {
    id: 'conf-en-formal-1',
    messageType: 'confirmation',
    language: 'en',
    category: 'formal',
    name: 'Formal Confirmation',
    template: 'Dear {customer_name}, This confirms your scheduled appointment with {business_name} on {date} at {time}. Please arrive on time. Reply STOP to unsubscribe from messages.',
  },
  {
    id: 'conf-en-friendly-2',
    messageType: 'confirmation',
    language: 'en',
    category: 'friendly',
    name: 'Warm Confirmation',
    template: 'Great news, {customer_name}! Your appointment with {business_name} is confirmed for {date} at {time}. We\'re excited to serve you. Reply STOP to opt out.',
  },
  
  // Confirmation Templates - Spanish
  {
    id: 'conf-es-prof-1',
    messageType: 'confirmation',
    language: 'es',
    category: 'professional',
    name: 'Confirmación Profesional',
    template: 'Hola {customer_name}, su cita con {business_name} ha sido confirmada para el {date} a las {time}. Esperamos verle. Responda STOP para cancelar la suscripción.',
  },
  {
    id: 'conf-es-friendly-1',
    messageType: 'confirmation',
    language: 'es',
    category: 'friendly',
    name: 'Confirmación Amigable',
    template: '¡Hola {customer_name}! Su cita con {business_name} está confirmada para el {date} a las {time}. ¡Nos vemos pronto! Responda STOP para dejar de recibir mensajes.',
  },
  {
    id: 'conf-es-casual-1',
    messageType: 'confirmation',
    language: 'es',
    category: 'casual',
    name: 'Confirmación Casual',
    template: '¡Hola {customer_name}! Su cita con {business_name} está confirmada para el {date} a las {time}. ¡Nos vemos! Responda STOP para dejar de recibir mensajes.',
  },
  {
    id: 'conf-es-formal-1',
    messageType: 'confirmation',
    language: 'es',
    category: 'formal',
    name: 'Confirmación Formal',
    template: 'Estimado/a {customer_name}, Se confirma su cita programada con {business_name} el {date} a las {time}. Por favor, llegue puntual. Responda STOP para cancelar la suscripción.',
  },
  {
    id: 'conf-es-friendly-2',
    messageType: 'confirmation',
    language: 'es',
    category: 'friendly',
    name: 'Confirmación Cálida',
    template: '¡Buenas noticias, {customer_name}! Su cita con {business_name} está confirmada para el {date} a las {time}. Estamos emocionados de atenderle. Responda STOP para dejar de recibir mensajes.',
  },
  
  // Reminder Templates - English
  {
    id: 'rem-en-prof-1',
    messageType: 'reminder',
    language: 'en',
    category: 'professional',
    name: 'Professional Reminder',
    template: 'Reminder: You have an appointment with {business_name} on {date} at {time}. Please confirm your attendance or reschedule if needed.',
  },
  {
    id: 'rem-en-friendly-1',
    messageType: 'reminder',
    language: 'en',
    category: 'friendly',
    name: 'Friendly Reminder',
    template: 'Just a friendly reminder: Your appointment with {business_name} is coming up on {date} at {time}. See you soon!',
  },
  {
    id: 'rem-en-casual-1',
    messageType: 'reminder',
    language: 'en',
    category: 'casual',
    name: 'Casual Reminder',
    template: 'Hey {customer_name}! Don\'t forget your {business_name} appointment on {date} at {time}. See you there!',
  },
  {
    id: 'rem-en-formal-1',
    messageType: 'reminder',
    language: 'en',
    category: 'formal',
    name: 'Formal Reminder',
    template: 'This is a reminder that you have a scheduled appointment with {business_name} on {date} at {time}. We look forward to your visit.',
  },
  {
    id: 'rem-en-friendly-2',
    messageType: 'reminder',
    language: 'en',
    category: 'friendly',
    name: 'Warm Reminder',
    template: 'Hi {customer_name}! Just wanted to remind you about your appointment with {business_name} on {date} at {time}. Can\'t wait to see you!',
  },
  
  // Reminder Templates - Spanish
  {
    id: 'rem-es-prof-1',
    messageType: 'reminder',
    language: 'es',
    category: 'professional',
    name: 'Recordatorio Profesional',
    template: 'Recordatorio: Tiene una cita con {business_name} el {date} a las {time}. Por favor, confirme su asistencia o reprograme si es necesario.',
  },
  {
    id: 'rem-es-friendly-1',
    messageType: 'reminder',
    language: 'es',
    category: 'friendly',
    name: 'Recordatorio Amigable',
    template: 'Solo un recordatorio amigable: Su cita con {business_name} se acerca el {date} a las {time}. ¡Nos vemos pronto!',
  },
  {
    id: 'rem-es-casual-1',
    messageType: 'reminder',
    language: 'es',
    category: 'casual',
    name: 'Recordatorio Casual',
    template: '¡Hola {customer_name}! No olvide su cita con {business_name} el {date} a las {time}. ¡Nos vemos!',
  },
  {
    id: 'rem-es-formal-1',
    messageType: 'reminder',
    language: 'es',
    category: 'formal',
    name: 'Recordatorio Formal',
    template: 'Este es un recordatorio de que tiene una cita programada con {business_name} el {date} a las {time}. Esperamos su visita.',
  },
  {
    id: 'rem-es-friendly-2',
    messageType: 'reminder',
    language: 'es',
    category: 'friendly',
    name: 'Recordatorio Cálido',
    template: '¡Hola {customer_name}! Solo queríamos recordarle su cita con {business_name} el {date} a las {time}. ¡Nos vemos pronto!',
  },
]

// Message job retry settings
export const MAX_RETRY_ATTEMPTS = 3
export const RETRY_BACKOFF_MINUTES = [1, 5, 15] // Backoff intervals in minutes

// Rate limiting
export const BOOKING_RATE_LIMIT = {
  maxRequests: 5,
  windowMs: 60 * 1000, // 1 minute
}

// Validation
export const PHONE_REGEX = /^\+?[1-9]\d{1,14}$/ // E.164 format
export const MIN_SERVICE_DURATION = 15
export const MAX_SERVICE_DURATION = 480
export const MIN_ADVANCE_BOOKING_HOURS = 1
export const MAX_ADVANCE_BOOKING_DAYS = 60

// Subscription and trial settings
export const TRIAL_DAYS = 30
export const TRIAL_ENDING_WARNING_DAYS = 7

