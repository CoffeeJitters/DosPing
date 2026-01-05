'use client'

import { useState, useEffect, useMemo } from 'react'
import { Business, Service, AvailabilityRule, Language } from '@/lib/types'
import { generateTimeSlots, groupSlotsByDate, formatDate } from '@/lib/utils/date'
import { LANGUAGES } from '@/lib/constants'
import { addDays, format, parseISO } from 'date-fns'
import { formatInTimeZone } from 'date-fns-tz'

interface BookingFormProps {
  business: Business
  services: Service[]
  availability: AvailabilityRule[]
}

type Step = 'service' | 'datetime' | 'details' | 'confirmation'

// Memoize step array to avoid recreating on every render
const STEP_ORDER: Step[] = ['service', 'datetime', 'details']

export function BookingForm({ business, services, availability }: BookingFormProps) {
  const [step, setStep] = useState<Step>('service')
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [existingAppointments, setExistingAppointments] = useState<{ scheduled_at: string; duration_minutes: number }[]>([])
  
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    preferred_language: business.default_language as Language,
  })
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bookingComplete, setBookingComplete] = useState(false)
  const [bookedAppointment, setBookedAppointment] = useState<any>(null)

  // Fetch existing appointments when service is selected
  useEffect(() => {
    if (selectedService) {
      fetch(`/api/book/${business.id}/appointments?serviceId=${selectedService.id}`)
        .then(res => res.json())
        .then(data => {
          setExistingAppointments(data.appointments || [])
        })
        .catch(() => {
          setExistingAppointments([])
        })
    }
  }, [business.id, selectedService])

  // Generate available time slots
  const timeSlots = useMemo(() => {
    if (!selectedService || availability.length === 0) {
      return []
    }

    try {
      const startDate = new Date()
      // Limit to 30 days to prevent performance issues
      const endDate = addDays(startDate, 30)

      const slots = generateTimeSlots(
        startDate,
        endDate,
        selectedService.duration_minutes,
        availability.map(a => ({
          day_of_week: a.day_of_week,
          start_time: a.start_time,
          end_time: a.end_time,
        })),
        existingAppointments,
        business.timezone
      )
      return slots
    } catch (err) {
      console.error('Error generating time slots:', err)
      return []
    }
  }, [selectedService, availability, existingAppointments, business.timezone])

  // Group slots by date
  const slotsByDate = useMemo(() => {
    return groupSlotsByDate(timeSlots, business.timezone)
  }, [timeSlots, business.timezone])

  // Get available dates
  const availableDates = useMemo(() => {
    return Array.from(slotsByDate.keys()).slice(0, 30) // First 30 available dates
  }, [slotsByDate])

  // Get slots for selected date (deduplicated by time and sorted)
  const slotsForSelectedDate = useMemo(() => {
    if (!selectedDate) return []
    const slots = slotsByDate.get(selectedDate) || []
    
    // Deduplicate slots by time using Map for O(1) lookup
    const seen = new Map<string, typeof slots[0]>()
    for (const slot of slots) {
      if (!seen.has(slot.time)) {
        seen.set(slot.time, slot)
      }
    }
    // Sort by time to ensure chronological order
    return Array.from(seen.values()).sort((a, b) => 
      new Date(a.time).getTime() - new Date(b.time).getTime()
    )
  }, [slotsByDate, selectedDate])

  const handleServiceSelect = (service: Service) => {
    setSelectedService(service)
    setSelectedDate(null)
    setSelectedTime(null)
    setStep('datetime')
  }

  const handleDateSelect = (date: string) => {
    setSelectedDate(date)
    setSelectedTime(null)
  }

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time)
    setStep('details')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedService || !selectedTime) return

    setError(null)
    setLoading(true)

    try {
      const response = await fetch(`/api/book/${business.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: selectedService.id,
          scheduled_at: selectedTime,
          customer_name: formData.customer_name.trim(),
          customer_phone: formData.customer_phone.trim(),
          customer_email: formData.customer_email.trim() || null,
          preferred_language: formData.preferred_language,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to book appointment')
      }

      setBookedAppointment(data.appointment)
      setBookingComplete(true)
      setStep('confirmation')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  // Confirmation screen
  if (bookingComplete && bookedAppointment) {
    return (
      <div className="max-w-md mx-auto text-center py-8">
        <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {formData.preferred_language === 'es' ? '¡Cita Confirmada!' : 'Booking Confirmed!'}
        </h2>
        <p className="text-gray-600 mb-8">
          {formData.preferred_language === 'es' 
            ? 'Le hemos enviado un SMS de confirmación.'
            : "We've sent you a confirmation SMS."}
        </p>

        <div className="bg-gray-50 rounded-xl p-6 text-left">
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-500">
                {formData.preferred_language === 'es' ? 'Servicio' : 'Service'}
              </p>
              <p className="font-medium text-gray-900">{selectedService?.name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">
                {formData.preferred_language === 'es' ? 'Fecha y Hora' : 'Date & Time'}
              </p>
              <p className="font-medium text-gray-900">
                {(() => {
                  const aptDate = parseISO(bookedAppointment.scheduled_at)
                  return `${formatDate(bookedAppointment.scheduled_at, business.timezone, formData.preferred_language)} at ${formatInTimeZone(aptDate, business.timezone, formData.preferred_language === 'es' ? 'HH:mm' : 'h:mm a')}`
                })()}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">
                {formData.preferred_language === 'es' ? 'Duración' : 'Duration'}
              </p>
              <p className="font-medium text-gray-900">
                {selectedService?.duration_minutes} {formData.preferred_language === 'es' ? 'minutos' : 'minutes'}
              </p>
            </div>
          </div>
        </div>

        <p className="text-sm text-gray-500 mt-6">
          {formData.preferred_language === 'es'
            ? 'Recibirá recordatorios antes de su cita.'
            : "You'll receive reminders before your appointment."}
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto">
      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8">
        {STEP_ORDER.map((s, i) => {
          const currentStepIndex = STEP_ORDER.indexOf(step)
          return (
            <div key={s} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step === s 
                  ? 'bg-indigo-600 text-white'
                  : i < currentStepIndex
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-200 text-gray-600'
              }`}>
                {i < currentStepIndex ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  i + 1
                )}
              </div>
              {i < 2 && (
                <div className={`w-16 h-0.5 mx-2 ${
                  i < currentStepIndex
                    ? 'bg-green-500'
                    : 'bg-gray-200'
                }`} />
              )}
            </div>
          )
        })}
      </div>

      {/* Step 1: Service Selection */}
      {step === 'service' && (
        <div className="animate-in">
          <h2 className="text-xl font-bold text-gray-900 mb-2">Select a Service</h2>
          <p className="text-gray-600 mb-6">Choose the service you'd like to book</p>

          <div className="space-y-3">
            {services.map((service) => (
              <button
                key={service.id}
                onClick={() => handleServiceSelect(service)}
                className="w-full p-4 rounded-xl border-2 border-gray-200 hover:border-indigo-500 hover:bg-indigo-50 transition-all text-left group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 group-hover:text-indigo-700">
                      {service.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {service.duration_minutes} minutes
                    </p>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: Date/Time Selection */}
      {step === 'datetime' && selectedService && (
        <div className="animate-in">
          <button
            onClick={() => setStep('service')}
            className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 mb-4"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <h2 className="text-xl font-bold text-gray-900 mb-2">Select Date & Time</h2>
          <p className="text-gray-600 mb-6">
            {selectedService.name} • {selectedService.duration_minutes} min
          </p>

          {/* Date Selection */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Available Dates</h3>
            <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto">
              {availableDates.map((date) => {
                const dateObj = parseISO(date)
                return (
                  <button
                    key={date}
                    onClick={() => handleDateSelect(date)}
                    className={`p-3 rounded-lg text-center transition-all ${
                      selectedDate === date
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                    }`}
                  >
                    <p className="text-xs opacity-70">
                      {format(dateObj, 'EEE')}
                    </p>
                    <p className="text-lg font-medium">
                      {format(dateObj, 'd')}
                    </p>
                    <p className="text-xs opacity-70">
                      {format(dateObj, 'MMM')}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Time Selection */}
          {selectedDate && (
            <div className="animate-in">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Available Times</h3>
              <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                {slotsForSelectedDate.map((slot) => (
                  <button
                    key={slot.time}
                    onClick={() => handleTimeSelect(slot.time)}
                    className={`p-3 rounded-lg text-sm font-medium transition-all ${
                      selectedTime === slot.time
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
                    }`}
                  >
                    {slot.display}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 3: Contact Details */}
      {step === 'details' && selectedService && selectedTime && (
        <div className="animate-in">
          <button
            onClick={() => setStep('datetime')}
            className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 mb-4"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <h2 className="text-xl font-bold text-gray-900 mb-2">Your Details</h2>
          <p className="text-gray-600 mb-6">
            {selectedService.name} • {(() => {
              const timeDate = parseISO(selectedTime)
              return `${formatDate(selectedTime, business.timezone)} at ${formatInTimeZone(timeDate, business.timezone, 'h:mm a')}`
            })()}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Name *
              </label>
              <input
                id="name"
                type="text"
                value={formData.customer_name}
                onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                placeholder="Your full name"
                required
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                Phone *
              </label>
              <input
                id="phone"
                type="tel"
                value={formData.customer_phone}
                onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                placeholder="+1 (555) 123-4567"
                required
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">We'll send confirmation and reminders here</p>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email (optional)
              </label>
              <input
                id="email"
                type="email"
                value={formData.customer_email}
                onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label htmlFor="language" className="block text-sm font-medium text-gray-700 mb-1">
                Preferred Language
              </label>
              <select
                id="language"
                value={formData.preferred_language}
                onChange={(e) => setFormData({ ...formData, preferred_language: e.target.value as Language })}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                {LANGUAGES.filter(l => business.enabled_languages.includes(l.value)).map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Booking...
                </>
              ) : (
                'Confirm Booking'
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

