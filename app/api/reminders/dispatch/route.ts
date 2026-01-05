import { addMinutes } from 'date-fns'
import { type NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { MAX_RETRY_ATTEMPTS, RETRY_BACKOFF_MINUTES } from '@/lib/constants'
import { sendSMS, isTwilioConfigured, type SendSMSResult } from '@/lib/twilio'
import { buildMessage } from '@/lib/utils/message'

// Verify cron secret to prevent unauthorized access
function verifyCronSecret(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  // In development, allow without secret
  if (process.env.NODE_ENV === 'development' && !cronSecret) {
    return true
  }

  if (!cronSecret) {
    console.warn('CRON_SECRET not configured')
    return false
  }

  return authHeader === `Bearer ${cronSecret}`
}

export async function GET(request: NextRequest) {
  try {
    // Verify authorization
    if (!verifyCronSecret(request)) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const supabase = createAdminClient()
    const now = new Date()

    // Fetch queued message jobs that are ready to send
    const { data: jobs, error: fetchError } = await supabase
      .from('message_jobs')
      .select(`
        *,
        appointment:appointments(
          *,
          service:services(name),
          business:businesses(*)
        )
      `)
      .eq('status', 'queued')
      .lte('send_at', now.toISOString())
      .order('send_at', { ascending: true })
      .limit(50) // Process in batches

    if (fetchError) {
      console.error('Failed to fetch message jobs:', fetchError)
      return NextResponse.json(
        { error: 'Failed to fetch message jobs' },
        { status: 500 }
      )
    }

    if (!jobs || jobs.length === 0) {
      return NextResponse.json({
        success: true,
        processed: 0,
        message: 'No pending messages',
      })
    }

    const results = {
      sent: 0,
      failed: 0,
      skipped: 0,
    }

    // Batch update operations for better performance
    const updatePromises: Promise<any>[] = []
    
    for (const job of jobs) {
      const appointment = job.appointment
      const business = appointment?.business

      // Skip if appointment was cancelled
      if (!appointment || appointment.status === 'cancelled') {
        updatePromises.push(
          supabase
            .from('message_jobs')
            .update({ status: 'failed', last_error: 'Appointment cancelled or not found' })
            .eq('id', job.id)
        )
        results.skipped++
        continue
      }

      // Skip if appointment has already passed
      if (new Date(appointment.scheduled_at) < now) {
        updatePromises.push(
          supabase
            .from('message_jobs')
            .update({ status: 'failed', last_error: 'Appointment already passed' })
            .eq('id', job.id)
        )
        results.skipped++
        continue
      }

      // Get the appropriate template
      const { data: template } = await supabase
        .from('message_templates')
        .select('*')
        .eq('business_id', business.id)
        .eq('message_type', job.message_type)
        .eq('language', appointment.preferred_language)
        .single()

      if (!template) {
        updatePromises.push(
          supabase
            .from('message_jobs')
            .update({ 
              status: 'failed', 
              last_error: `Template not found for ${job.message_type}/${appointment.preferred_language}` 
            })
            .eq('id', job.id)
        )
        results.failed++
        continue
      }

      // Build and send the message
      const messageBody = buildMessage(appointment, business, template)
      
      let sendResult: SendSMSResult = { success: false, sid: undefined, error: undefined }

      if (isTwilioConfigured()) {
        sendResult = await sendSMS(appointment.customer_phone, messageBody)
      } else {
        // In development, simulate success
        console.log('[DEV] Would send reminder SMS:', {
          to: appointment.customer_phone,
          body: messageBody,
          type: job.message_type,
        })
        sendResult = { success: true, sid: 'dev-mock-sid', error: undefined }
      }

      // Log the message attempt
      await supabase.from('message_logs').insert({
        message_job_id: job.id,
        appointment_id: appointment.id,
        message_type: job.message_type,
        phone_number: appointment.customer_phone,
        message_body: messageBody,
        status: sendResult.success ? 'sent' : 'failed',
        twilio_sid: sendResult.sid || null,
        error_message: sendResult.error || null,
      })

      if (sendResult.success) {
        // Mark job as sent
        updatePromises.push(
          supabase
            .from('message_jobs')
            .update({ status: 'sent' })
            .eq('id', job.id)
        )
        results.sent++
      } else {
        // Handle retry logic
        const newAttempts = job.attempts + 1

        if (newAttempts >= MAX_RETRY_ATTEMPTS) {
          // Max retries reached, mark as failed
          updatePromises.push(
            supabase
              .from('message_jobs')
              .update({
                status: 'failed',
                attempts: newAttempts,
                last_error: sendResult.error || 'Max retries exceeded',
              })
              .eq('id', job.id)
          )
          results.failed++
        } else {
          // Schedule retry with backoff
          const backoffMinutes = RETRY_BACKOFF_MINUTES[newAttempts - 1] || 15
          const retryAt = addMinutes(now, backoffMinutes)

          updatePromises.push(
            supabase
              .from('message_jobs')
              .update({
                attempts: newAttempts,
                send_at: retryAt.toISOString(),
                last_error: sendResult.error,
              })
              .eq('id', job.id)
          )

          console.log(`Scheduled retry for job ${job.id} at ${retryAt.toISOString()}`)
        }
      }
    }
    
    // Execute all batched updates in parallel
    if (updatePromises.length > 0) {
      await Promise.all(updatePromises)
    }

    console.log(`Reminder dispatch complete:`, results)

    return NextResponse.json({
      success: true,
      processed: jobs.length,
      ...results,
    })
  } catch (error) {
    console.error('Reminder dispatch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Also support POST for manual triggers
export async function POST(request: NextRequest) {
  return GET(request)
}

