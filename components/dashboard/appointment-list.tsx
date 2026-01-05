'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Appointment, AppointmentStatus } from '@/lib/types'
import { formatDate, formatTime } from '@/lib/utils/date'

interface AppointmentListProps {
  appointments: (Appointment & { service?: { name: string } })[]
  timezone: string
}

type FilterType = 'upcoming' | 'past' | 'cancelled' | 'all'

export function AppointmentList({ appointments: initialAppointments, timezone }: AppointmentListProps) {
  const router = useRouter()
  const [appointments, setAppointments] = useState(initialAppointments)
  const [filter, setFilter] = useState<FilterType>('upcoming')
  const [loading, setLoading] = useState<string | null>(null)

  // Memoize now to avoid creating new Date on every render
  const now = useMemo(() => new Date(), [])

  const filteredAppointments = useMemo(() => {
    return appointments.filter(apt => {
      const aptDate = new Date(apt.scheduled_at)
      
      switch (filter) {
        case 'upcoming':
          return aptDate > now && apt.status === 'confirmed'
        case 'past':
          return aptDate <= now || apt.status === 'completed'
        case 'cancelled':
          return apt.status === 'cancelled'
        case 'all':
        default:
          return true
      }
    })
  }, [appointments, filter, now])

  const handleStatusChange = async (appointment: Appointment, newStatus: AppointmentStatus) => {
    setLoading(appointment.id)
    
    // #region agent log
    fetch('http://127.0.0.1:7247/ingest/06bda5da-8065-4692-9ae6-de42ba674081',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'appointment-list.tsx:43',message:'handleStatusChange called',data:{appointmentId:appointment.id,newStatus,appointmentBusinessId:appointment.business_id},timestamp:Date.now(),sessionId:'debug-session',runId:'delete-debug1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    
    try {
      const supabase = createClient()
      
      // If appointment is being cancelled, delete the appointment row from database
      if (newStatus === 'cancelled') {
        // #region agent log
        fetch('http://127.0.0.1:7247/ingest/06bda5da-8065-4692-9ae6-de42ba674081',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'appointment-list.tsx:50',message:'Cancellation path - deleting reminder jobs first',data:{appointmentId:appointment.id},timestamp:Date.now(),sessionId:'debug-session',runId:'delete-debug1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        
        // First, delete queued reminder jobs explicitly
        const { data: deletedJobs, error: deleteJobsError } = await supabase
          .from('message_jobs')
          .delete()
          .eq('appointment_id', appointment.id)
          .eq('message_type', 'reminder')
          .eq('status', 'queued')
          .select()

        // #region agent log
        fetch('http://127.0.0.1:7247/ingest/06bda5da-8065-4692-9ae6-de42ba674081',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'appointment-list.tsx:62',message:'Reminder jobs deletion result',data:{appointmentId:appointment.id,deletedJobsCount:deletedJobs?.length,deleteJobsError:deleteJobsError?.message,deleteJobsErrorCode:deleteJobsError?.code,deleteJobsErrorDetails:deleteJobsError?.details},timestamp:Date.now(),sessionId:'debug-session',runId:'delete-debug1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion

        if (deleteJobsError) {
          console.error('Failed to delete reminder jobs:', deleteJobsError)
        } else if (deletedJobs && deletedJobs.length > 0) {
          console.log(`Deleted ${deletedJobs.length} reminder job(s) for appointment ${appointment.id}`)
        }

        // #region agent log
        fetch('http://127.0.0.1:7247/ingest/06bda5da-8065-4692-9ae6-de42ba674081',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'appointment-list.tsx:70',message:'About to delete appointment row',data:{appointmentId:appointment.id},timestamp:Date.now(),sessionId:'debug-session',runId:'delete-debug1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion

        // Delete the appointment row from the database
        const { data: deletedAppointment, error: deleteAppointmentError } = await supabase
          .from('appointments')
          .delete()
          .eq('id', appointment.id)
          .select()

        // #region agent log
        fetch('http://127.0.0.1:7247/ingest/06bda5da-8065-4692-9ae6-de42ba674081',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'appointment-list.tsx:78',message:'Appointment deletion result',data:{appointmentId:appointment.id,deletedAppointmentCount:deletedAppointment?.length,deleteAppointmentError:deleteAppointmentError?.message,deleteAppointmentErrorCode:deleteAppointmentError?.code,deleteAppointmentErrorDetails:deleteAppointmentError?.details,deleteAppointmentErrorHint:deleteAppointmentError?.hint},timestamp:Date.now(),sessionId:'debug-session',runId:'delete-debug1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion

        if (deleteAppointmentError) {
          // #region agent log
          fetch('http://127.0.0.1:7247/ingest/06bda5da-8065-4692-9ae6-de42ba674081',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'appointment-list.tsx:84',message:'Appointment deletion error - throwing',data:{appointmentId:appointment.id,error:deleteAppointmentError},timestamp:Date.now(),sessionId:'debug-session',runId:'delete-debug1',hypothesisId:'A'})}).catch(()=>{});
          // #endregion
          throw deleteAppointmentError
        }

        // #region agent log
        fetch('http://127.0.0.1:7247/ingest/06bda5da-8065-4692-9ae6-de42ba674081',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'appointment-list.tsx:88',message:'Appointment deleted successfully - updating local state',data:{appointmentId:appointment.id,deletedAppointmentCount:deletedAppointment?.length},timestamp:Date.now(),sessionId:'debug-session',runId:'delete-debug1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion

        // Remove from local state
        setAppointments(appointments.filter(apt => apt.id !== appointment.id))
      } else {
        // For other status changes (completed), just update the status
        const { error } = await supabase
          .from('appointments')
          .update({ status: newStatus })
          .eq('id', appointment.id)

        if (error) throw error

        setAppointments(appointments.map(apt => 
          apt.id === appointment.id ? { ...apt, status: newStatus } : apt
        ))
      }
      
      router.refresh()
    } catch (err) {
      console.error('Failed to update appointment:', err)
    } finally {
      setLoading(null)
    }
  }

  const getStatusBadge = (status: AppointmentStatus, scheduledAt: string) => {
    const isPast = new Date(scheduledAt) <= now
    
    if (status === 'cancelled') {
      return <span className="badge-error">Cancelled</span>
    }
    if (status === 'completed' || (isPast && status === 'confirmed')) {
      return <span className="badge-info">Completed</span>
    }
    return <span className="badge-success">Confirmed</span>
  }

  return (
    <div>
      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 border-b border-gray-200 pb-4">
        {(['upcoming', 'past', 'cancelled', 'all'] as FilterType[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              filter === f
                ? 'bg-gray-900 text-white'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Appointments */}
      {filteredAppointments.length > 0 ? (
        <div className="space-y-4">
          {filteredAppointments.map((apt) => (
            <div key={apt.id} className="bg-white border border-gray-200 rounded-lg p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-gray-700 font-semibold text-lg">
                      {apt.customer_name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-gray-900">{apt.customer_name}</p>
                      {getStatusBadge(apt.status, apt.scheduled_at)}
                    </div>
                    <p className="text-sm text-gray-600 mb-1">
                      {apt.service?.name || 'Service'} • {apt.duration_minutes} min
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        {apt.customer_phone}
                      </span>
                      {apt.customer_email && (
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                          {apt.customer_email}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                        </svg>
                        {apt.preferred_language.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="text-right">
                    <p className="font-medium text-gray-900">{formatDate(apt.scheduled_at, timezone)}</p>
                    <p className="text-sm text-gray-600">
                      {formatTime(apt.scheduled_at, timezone)}
                    </p>
                  </div>

                  {apt.status === 'confirmed' && new Date(apt.scheduled_at) > now && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleStatusChange(apt, 'completed')}
                        disabled={loading === apt.id}
                        className="px-3 py-1.5 rounded-md text-xs font-medium bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 transition-colors disabled:opacity-50"
                      >
                        Mark Complete
                      </button>
                      <button
                        onClick={() => handleStatusChange(apt, 'cancelled')}
                        disabled={loading === apt.id}
                        className="px-3 py-1.5 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition-colors disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg text-center py-12">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-gray-600">
            {filter === 'upcoming' && 'No upcoming appointments'}
            {filter === 'past' && 'No past appointments'}
            {filter === 'cancelled' && 'No cancelled appointments'}
            {filter === 'all' && 'No appointments yet'}
          </p>
        </div>
      )}
    </div>
  )
}

