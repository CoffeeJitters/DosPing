import { parseISO, addHours, addMinutes, addDays, startOfDay, endOfDay, isWithinInterval, setHours, setMinutes, isBefore, isAfter } from 'date-fns'
import { formatInTimeZone, utcToZonedTime, zonedTimeToUtc } from 'date-fns-tz'
import { Language } from '../types'

// =============================================================================
// Date Formatting
// =============================================================================

/**
 * Format a date for display in a specific timezone
 */
export function formatDate(date: string | Date, timezone: string, language: Language = 'en'): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date
  const formatStr = language === 'es' ? 'd MMM yyyy' : 'MMM d, yyyy'
  return formatInTimeZone(dateObj, timezone, formatStr)
}

/**
 * Format time for display in a specific timezone
 */
export function formatTime(date: string | Date, timezone: string, language: Language = 'en'): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date
  const formatStr = language === 'es' ? 'HH:mm' : 'h:mm a'
  return formatInTimeZone(dateObj, timezone, formatStr)
}

/**
 * Format date and time together
 */
export function formatDateTime(date: string | Date, timezone: string, language: Language = 'en'): string {
  return `${formatDate(date, timezone, language)} at ${formatTime(date, timezone, language)}`
}

/**
 * Get display-friendly timezone offset
 */
export function getTimezoneDisplay(timezone: string): string {
  const now = new Date()
  return formatInTimeZone(now, timezone, 'zzz')
}

// =============================================================================
// Time Slot Generation
// =============================================================================

type AvailabilitySlot = {
  day_of_week: number
  start_time: string
  end_time: string
}

/**
 * Generate available time slots for a given date range
 */
export function generateTimeSlots(
  startDate: Date,
  endDate: Date,
  durationMinutes: number,
  availability: AvailabilitySlot[],
  existingAppointments: { scheduled_at: string; duration_minutes: number }[],
  timezone: string,
  minAdvanceHours: number = 1
): { date: Date; time: string; display: string }[] {
  const slots: { date: Date; time: string; display: string }[] = []
  const now = new Date()
  const minBookingTime = addHours(now, minAdvanceHours)
  
  // Iterate days using the business timezone (not server/browser local timezone).
  // utcToZonedTime returns a Date whose calendar fields represent the target timezone.
  // Using date-fns day math on that value keeps day boundaries aligned to the business timezone.
  let zonedCurrentDay = startOfDay(utcToZonedTime(startDate, timezone))
  const zonedEnd = endOfDay(utcToZonedTime(endDate, timezone))
  
  let daysProcessed = 0
  const maxDays = 30 // Reduced from 60 to prevent performance issues
  const maxTotalSlots = 5000 // Safety limit to prevent freezing
  
  // Pre-index availability by day of week for O(1) lookup instead of O(n) filter
  const availabilityByDay = new Map<number, AvailabilitySlot[]>()
  for (const slot of availability) {
    const existing = availabilityByDay.get(slot.day_of_week) || []
    existing.push(slot)
    availabilityByDay.set(slot.day_of_week, existing)
  }
  
  while (isBefore(zonedCurrentDay, zonedEnd) && daysProcessed < maxDays && slots.length < maxTotalSlots) {
    daysProcessed++
    const dayOfWeek = zonedCurrentDay.getDay()
    const dayAvailability = availabilityByDay.get(dayOfWeek) || []
    
    // Early exit if we've hit the slot limit
    if (slots.length >= maxTotalSlots) break
    
    for (const slot of dayAvailability) {
      // Early exit if we've hit the slot limit
      if (slots.length >= maxTotalSlots) break
      try {
        const [startHour, startMin] = slot.start_time.split(':').map(Number)
        const [endHour, endMin] = slot.end_time.split(':').map(Number)

        // Midnight for this calendar day in the business timezone
        const zonedMidnight = zonedCurrentDay
        
        // Set the hours/minutes for start and end times in the business timezone
        const zonedStart = setMinutes(setHours(zonedMidnight, startHour), startMin)
        const zonedEnd = setMinutes(setHours(zonedMidnight, endHour), endMin)
        
        // Convert back to UTC for storage/comparison
        const utcStart = zonedTimeToUtc(zonedStart, timezone)
        const utcEnd = zonedTimeToUtc(zonedEnd, timezone)
        
        let slotTime = utcStart
        let iterations = 0
        const maxIterations = 1000 // Safety limit
        const slotIntervalMinutes = 30 // 30 minutes
        
        while (isBefore(slotTime, utcEnd) && iterations < maxIterations) {
          iterations++
          const slotEndTime = addMinutes(slotTime, durationMinutes)
          
          // Skip if slot would extend past availability window
          if (isAfter(slotEndTime, utcEnd)) {
            break // No more slots can fit in this availability window
          }
          
          // Check if slot is in the past or too soon - if so, skip to next slot
          if (isBefore(slotTime, minBookingTime)) {
            slotTime = addMinutes(slotTime, slotIntervalMinutes)
            continue
          }
          
          // Check for conflicts with existing appointments
          const hasConflict = existingAppointments.some(apt => {
            const aptStart = parseISO(apt.scheduled_at)
            const aptEnd = addMinutes(aptStart, apt.duration_minutes)
            
            // Check if intervals overlap: slot overlaps if it starts before apt ends AND ends after apt starts
            return !(isAfter(slotTime, aptEnd) || isBefore(slotEndTime, aptStart))
          })
          
          if (!hasConflict) {
            const displayTime = formatInTimeZone(slotTime, timezone, 'h:mm a')
            slots.push({
              date: slotTime,
              time: slotTime.toISOString(),
              display: displayTime,
            })
          }
          
          // Move to next slot (30 min intervals) - always increment regardless of conflict
          slotTime = addMinutes(slotTime, slotIntervalMinutes)
        }
      } catch (err) {
        console.error('Error processing availability slot:', err)
        continue
      }
    }
    
    zonedCurrentDay = addDays(zonedCurrentDay, 1)
  }
  
  // Sort slots by time to ensure chronological order
  return slots.sort((a, b) => a.date.getTime() - b.date.getTime())
}

/**
 * Group time slots by date for calendar display
 */
export function groupSlotsByDate(
  slots: { date: Date; time: string; display: string }[],
  timezone: string
): Map<string, { date: Date; time: string; display: string }[]> {
  const grouped = new Map<string, { date: Date; time: string; display: string }[]>()
  
  for (const slot of slots) {
    const dateKey = formatInTimeZone(slot.date, timezone, 'yyyy-MM-dd')
    const existing = grouped.get(dateKey) || []
    existing.push(slot)
    grouped.set(dateKey, existing)
  }
  
  return grouped
}

/**
 * Get dates with available slots for calendar highlighting
 */
export function getAvailableDates(
  slots: { date: Date; time: string; display: string }[],
  timezone: string
): Set<string> {
  const dates = new Set<string>()
  
  for (const slot of slots) {
    dates.add(formatInTimeZone(slot.date, timezone, 'yyyy-MM-dd'))
  }
  
  return dates
}

