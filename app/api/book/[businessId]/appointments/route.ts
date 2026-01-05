import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { addDays } from 'date-fns'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await params
    const { searchParams } = new URL(request.url)
    const serviceId = searchParams.get('serviceId')

    const supabase = createAdminClient()

    // Fetch existing appointments for the next 60 days
    const startDate = new Date()
    const endDate = addDays(startDate, 60)
    const startISO = startDate.toISOString()
    const endISO = endDate.toISOString()

    let query = supabase
      .from('appointments')
      .select('scheduled_at, duration_minutes')
      .eq('business_id', businessId)
      .eq('status', 'confirmed')
      .gte('scheduled_at', startISO)
      .lte('scheduled_at', endISO)

    if (serviceId) {
      query = query.eq('service_id', serviceId)
    }

    const { data: appointments, error } = await query

    if (error) {
      console.error('Failed to fetch appointments:', error)
      return NextResponse.json({ appointments: [] })
    }

    return NextResponse.json({ appointments: appointments || [] })
  } catch (error) {
    console.error('Error fetching appointments:', error)
    return NextResponse.json({ appointments: [] })
  }
}

