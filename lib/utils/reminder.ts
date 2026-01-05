// =============================================================================
// Reminder Utility Functions
// =============================================================================

export type ReminderUnit = 'days' | 'hours' | 'minutes'

export interface ReminderTime {
  value: number
  unit: ReminderUnit
  hours: number
}

/**
 * Convert user input to hours
 */
export function convertToHours(value: number, unit: ReminderUnit): number {
  switch (unit) {
    case 'days':
      return value * 24
    case 'hours':
      return value
    case 'minutes':
      return value / 60
    default:
      return value
  }
}

/**
 * Convert hours to user-friendly format
 * Returns the most appropriate unit (days if >= 24, hours if < 24, minutes if < 1)
 */
export function convertFromHours(hours: number): ReminderTime {
  if (hours >= 24) {
    const days = Math.round((hours / 24) * 10) / 10 // Round to 1 decimal
    return {
      value: days,
      unit: 'days',
      hours: hours,
    }
  } else if (hours >= 1) {
    const hoursValue = Math.round(hours * 10) / 10 // Round to 1 decimal
    return {
      value: hoursValue,
      unit: 'hours',
      hours: hours,
    }
  } else {
    const minutes = Math.round(hours * 60)
    return {
      value: minutes,
      unit: 'minutes',
      hours: hours,
    }
  }
}

/**
 * Format reminder time for display (e.g., "1 day before", "2 hours before")
 */
export function formatReminderTime(hours: number): string {
  const reminder = convertFromHours(hours)
  
  if (reminder.value === 1) {
    switch (reminder.unit) {
      case 'days':
        return '1 day before appointment'
      case 'hours':
        return '1 hour before appointment'
      case 'minutes':
        return '1 minute before appointment'
    }
  } else {
    switch (reminder.unit) {
      case 'days':
        return `${reminder.value} days before appointment`
      case 'hours':
        return `${reminder.value} hours before appointment`
      case 'minutes':
        return `${reminder.value} minutes before appointment`
    }
  }
}

/**
 * Validate reminder offset
 * Returns error message if invalid, null if valid
 */
export function validateReminderOffset(
  hours: number,
  minHours: number = 0.5,
  maxHours: number = 168
): string | null {
  if (hours < minHours) {
    return `Reminder must be at least ${minHours * 60} minutes before appointment`
  }
  
  if (hours > maxHours) {
    return `Reminder cannot be more than ${maxHours / 24} days before appointment`
  }
  
  return null
}

/**
 * Sort reminder offsets (furthest first, then closest)
 */
export function sortReminderOffsets(offsets: number[]): number[] {
  return [...offsets].sort((a, b) => b - a)
}

/**
 * Check for duplicate reminder times (within 1 minute tolerance)
 */
export function hasDuplicateReminder(offsets: number[], newHours: number): boolean {
  const tolerance = 1 / 60 // 1 minute in hours
  return offsets.some(offset => Math.abs(offset - newHours) < tolerance)
}

