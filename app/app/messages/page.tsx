import { getAuthenticatedUser } from '@/lib/utils/auth'
import { getMessageLogs, getPendingMessageJobs } from '@/lib/utils/db'
import { formatDate, formatTime } from '@/lib/utils/date'
import { PageContainer } from '@/components/dashboard/page-container'

export default async function MessagesPage() {
  const { business, supabase } = await getAuthenticatedUser({
    businessFields: 'id, timezone'
  })

  if (!business) {
    return null // Should not happen due to redirect in getAuthenticatedUser
  }

  // Get message logs and pending jobs in parallel
  const [logs, pendingJobs] = await Promise.all([
    getMessageLogs(supabase, {
      limit: 100,
      fields: 'id, message_type, phone_number, status, sent_at, error_message, appointment:appointments(customer_name, scheduled_at)'
    }),
    getPendingMessageJobs(supabase, {
      limit: 20,
      fields: 'id, message_type, send_at, appointment:appointments(customer_name, customer_phone, scheduled_at)'
    })
  ])

  return (
    <PageContainer>
      <div className="mb-6 lg:mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-lg lg:text-xl font-normal text-gray-900 mb-2">Messages</h1>
          <p className="text-sm text-gray-600">
            View sent messages and pending reminders
          </p>
        </div>
      </div>

      {/* Pending Messages */}
      {pendingJobs && pendingJobs.length > 0 && (
        <div className="mb-8">
          <h2 className="font-medium text-sm mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-yellow-500" />
            Pending Messages
          </h2>
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="space-y-3">
              {pendingJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between p-3 rounded-md bg-gray-50"
                >
                  <div>
                    <p className="font-medium text-sm text-gray-900">
                      {job.appointment?.customer_name || 'Customer'}
                    </p>
                    <p className="text-xs text-gray-600 capitalize">
                      {job.message_type} reminder
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      {formatDate(job.send_at, business.timezone)}
                    </p>
                    <p className="text-xs text-gray-600">
                      {formatTime(job.send_at, business.timezone)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Message Log */}
      <div>
        <h2 className="font-medium text-sm mb-4">Message History</h2>
        
        {logs && logs.length > 0 ? (
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Phone
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Sent At
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-sm text-gray-900">
                          {log.appointment?.customer_name || 'Unknown'}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="capitalize text-sm text-gray-600">
                          {log.message_type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-gray-600">
                          {log.phone_number}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {log.status === 'sent' ? (
                          <span className="badge-success">Sent</span>
                        ) : (
                          <span className="badge-error" title={log.error_message || undefined}>
                            Failed
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-gray-600">
                          {formatDate(log.sent_at, business.timezone)}{' '}
                          {formatTime(log.sent_at, business.timezone)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-lg text-center py-12">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <p className="text-gray-600">No messages sent yet</p>
            <p className="text-sm text-gray-500 mt-1">
              Messages will appear here after appointments are booked
            </p>
          </div>
        )}
      </div>
    </PageContainer>
  )
}

