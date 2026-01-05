import { addHours, subHours } from 'date-fns'
import { type NextRequest, NextResponse } from 'next/server'
import { BOOKING_RATE_LIMIT, DEFAULT_REMINDER_OFFSETS } from '@/lib/constants'
import { createAdminClient } from '@/lib/supabase/server'
import { sendSMS, isTwilioConfigured } from '@/lib/twilio'
import { buildMessage, formatPhoneE164 } from '@/lib/utils/message'
import { validateBooking } from '@/lib/utils/validation'

// Rate limiting map (in production, use Redis or similar)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const limit = rateLimitMap.get(ip)

  if (!limit || now > limit.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + BOOKING_RATE_LIMIT.windowMs })
    return true
  }

  if (limit.count >= BOOKING_RATE_LIMIT.maxRequests) {
    return false
  }

  limit.count++
  return true
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ businessId: string }> }
) {
  try {
    // Rate limiting
    const ip = request.headers.get('x-forwarded-for') || 'unknown'
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      )
    }

    const body = await request.json()
    const { businessId } = await params

    // Validate input
    const validation = validateBooking(body)
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.errors[0].message },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    // Verify business exists
    const { data: business, error: businessError } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single()

    if (businessError || !business) {
      return NextResponse.json(
        { error: 'Business not found' },
        { status: 404 }
      )
    }

    // Verify service exists and is active
    const { data: service, error: serviceError } = await supabase
      .from('services')
      .select('*')
      .eq('id', body.service_id)
      .eq('business_id', businessId)
      .eq('active', true)
      .single()

    if (serviceError || !service) {
      return NextResponse.json(
        { error: 'Service not found or not available' },
        { status: 400 }
      )
    }

    // Check for scheduling conflicts (optimized: only check if needed)
    const scheduledAt = new Date(body.scheduled_at)
    const scheduledEnd = addHours(scheduledAt, service.duration_minutes / 60)
    const conflictWindowStart = subHours(scheduledAt, 4).toISOString()
    const conflictWindowEnd = addHours(scheduledAt, 4).toISOString()

    const { data: conflicts } = await supabase
      .from('appointments')
      .select('id, scheduled_at, duration_minutes')
      .eq('business_id', businessId)
      .eq('status', 'confirmed')
      .gte('scheduled_at', conflictWindowStart)
      .lte('scheduled_at', conflictWindowEnd)
      .limit(1) // Only need to know if any conflict exists

    if (conflicts && conflicts.length > 0) {
      // More detailed conflict check would go here
      // For MVP, we'll allow it but log a warning
      console.warn(`Potential scheduling conflict detected for business ${businessId}`)
    }

    // Format phone number
    const formattedPhone = formatPhoneE164(body.customer_phone)

    // Create appointment
    const { data: appointment, error: appointmentError } = await supabase
      .from('appointments')
      .insert({
        business_id: businessId,
        service_id: body.service_id,
        customer_name: body.customer_name.trim(),
        customer_phone: formattedPhone,
        customer_email: body.customer_email || null,
        preferred_language: body.preferred_language,
        scheduled_at: body.scheduled_at,
        duration_minutes: service.duration_minutes,
        status: 'confirmed',
      })
      .select()
      .single()

    if (appointmentError) {
      console.error('Failed to create appointment:', appointmentError)
      return NextResponse.json(
        { error: 'Failed to create appointment' },
        { status: 500 }
      )
    }

    // Get confirmation template
    const { data: template } = await supabase
      .from('message_templates')
      .select('*')
      .eq('business_id', businessId)
      .eq('message_type', 'confirmation')
      .eq('language', body.preferred_language)
      .single()

    // Send confirmation SMS
    let confirmationSent = false
    if (template) {
      const messageBody = buildMessage(appointment, business, template)
      
      if (isTwilioConfigured()) {
        const result = await sendSMS(formattedPhone, messageBody)
        confirmationSent = result.success

        // Log the message
        await supabase.from('message_logs').insert({
          appointment_id: appointment.id,
          message_type: 'confirmation',
          phone_number: formattedPhone,
          message_body: messageBody,
          status: result.success ? 'sent' : 'failed',
          twilio_sid: result.sid || null,
          error_message: result.error || null,
        })
      } else {
        console.log('[DEV] Would send SMS:', { to: formattedPhone, body: messageBody })
      }
    }

    // Schedule reminder jobs - batch insert for better performance
    // First, check if reminder jobs already exist for this appointment to prevent duplicates
    const { data: existingReminders } = await supabase
      .from('message_jobs')
      .select('id, send_at')
      .eq('appointment_id', appointment.id)
      .eq('message_type', 'reminder')
      .in('status', ['queued', 'sent'])

    const reminderOffsets = DEFAULT_REMINDER_OFFSETS
    const now = new Date()
    const reminderJobs = reminderOffsets
      .map(hoursBeforeAppointment => {
        const sendAt = subHours(scheduledAt, hoursBeforeAppointment)
        
        // Skip if reminder job already exists for this send_at time
        if (existingReminders && existingReminders.some((r: { id: string; send_at: string }) => r.send_at === sendAt.toISOString())) {
          return null
        }
        
        return sendAt > now ? {
          appointment_id: appointment.id,
          message_type: 'reminder' as const,
          send_at: sendAt.toISOString(),
          status: 'queued' as const,
          attempts: 0,
        } : null
      })
      .filter((job): job is NonNullable<typeof job> => job !== null)
    
    if (reminderJobs.length > 0) {
      await supabase.from('message_jobs').insert(reminderJobs)
    }

    return NextResponse.json({
      success: true,
      appointment: {
        id: appointment.id,
        scheduled_at: appointment.scheduled_at,
        service_name: service.name,
        duration_minutes: service.duration_minutes,
      },
      confirmation_sent: confirmationSent,
    })
  } catch (error) {
    console.error('Booking error:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    )
  }
}

