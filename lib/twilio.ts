import { Twilio } from 'twilio'

// =============================================================================
// Twilio SMS Client
// =============================================================================

let twilioClient: Twilio | null = null

/**
 * Check if Twilio is configured
 */
export function isTwilioConfigured(): boolean {
  return !!(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_PHONE_NUMBER
  )
}

/**
 * Get or create Twilio client
 */
function getClient(): Twilio {
  if (!twilioClient) {
    if (!isTwilioConfigured()) {
      throw new Error('Twilio is not configured. Please set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER environment variables.')
    }
    
    twilioClient = new Twilio(
      process.env.TWILIO_ACCOUNT_SID!,
      process.env.TWILIO_AUTH_TOKEN!
    )
  }
  
  return twilioClient
}

export interface SendSMSResult {
  success: boolean
  sid?: string
  error?: string
}

/**
 * Send an SMS message via Twilio
 */
export async function sendSMS(to: string, body: string): Promise<SendSMSResult> {
  if (!isTwilioConfigured()) {
    console.warn('[Twilio] SMS not sent - Twilio is not configured')
    return {
      success: false,
      error: 'Twilio is not configured',
    }
  }

  try {
    const client = getClient()
    
    const message = await client.messages.create({
      to,
      from: process.env.TWILIO_PHONE_NUMBER!,
      body,
    })

    console.log(`[Twilio] SMS sent successfully: ${message.sid}`)
    
    return {
      success: true,
      sid: message.sid,
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    console.error(`[Twilio] Failed to send SMS: ${errorMessage}`)
    
    return {
      success: false,
      error: errorMessage,
    }
  }
}

/**
 * Validate a phone number with Twilio Lookup API (optional enhancement)
 * TODO: Implement if phone validation is needed
 */
export async function validatePhoneNumber(phone: string): Promise<boolean> {
  // For MVP, we just do basic format validation
  // In production, you could use Twilio Lookup API
  return /^\+[1-9]\d{1,14}$/.test(phone)
}

