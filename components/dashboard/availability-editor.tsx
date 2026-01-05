'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { AvailabilityRule } from '@/lib/types'

interface AvailabilityEditorProps {
  businessId: string
  rules: AvailabilityRule[]
}

const DAYS_OF_WEEK = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
]

export function AvailabilityEditor({ businessId, rules: initialRules }: AvailabilityEditorProps) {
  const router = useRouter()
  const [rules, setRules] = useState(initialRules)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    day_of_week: 1,
    start_time: '09:00',
    end_time: '17:00',
  })
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const resetForm = () => {
    setFormData({
      day_of_week: 1,
      start_time: '09:00',
      end_time: '17:00',
    })
    setEditingId(null)
    setShowForm(false)
    setError(null)
  }

  const handleEdit = (rule: AvailabilityRule) => {
    setFormData({
      day_of_week: rule.day_of_week,
      start_time: rule.start_time,
      end_time: rule.end_time,
    })
    setEditingId(rule.id)
    setShowForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    // Validate times
    if (formData.start_time >= formData.end_time) {
      setError('End time must be after start time')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()

      if (editingId) {
        // Update existing rule
        const { error: updateError } = await supabase
          .from('availability_rules')
          .update({
            day_of_week: formData.day_of_week,
            start_time: formData.start_time,
            end_time: formData.end_time,
          })
          .eq('id', editingId)

        if (updateError) throw updateError

        setRules(rules.map(r => 
          r.id === editingId 
            ? { ...r, day_of_week: formData.day_of_week, start_time: formData.start_time, end_time: formData.end_time }
            : r
        ))
      } else {
        // Create new rule
        const { data: newRule, error: insertError } = await supabase
          .from('availability_rules')
          .insert({
            business_id: businessId,
            day_of_week: formData.day_of_week,
            start_time: formData.start_time,
            end_time: formData.end_time,
          })
          .select()
          .single()

        if (insertError) throw insertError

        setRules([newRule, ...rules])
      }

      resetForm()
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (rule: AvailabilityRule) => {
    const dayName = DAYS_OF_WEEK.find(d => d.value === rule.day_of_week)?.label || 'this day'
    if (!confirm(`Are you sure you want to delete the availability rule for ${dayName}?`)) return

    try {
      const supabase = createClient()
      
      const { error: deleteError } = await supabase
        .from('availability_rules')
        .delete()
        .eq('id', rule.id)

      if (deleteError) throw deleteError

      setRules(rules.filter(r => r.id !== rule.id))
      router.refresh()
    } catch (err) {
      console.error('Failed to delete rule:', err)
    }
  }

  const getRulesForDay = (dayOfWeek: number) => {
    return rules.filter(r => r.day_of_week === dayOfWeek)
  }

  return (
    <div>
      {/* Add Button */}
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary mb-6 flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          Add Availability Rule
        </button>
      )}

      {/* Add/Edit Form */}
      {showForm && (
        <div className="card mb-6">
          <h3 className="font-semibold text-lg mb-4">
            {editingId ? 'Edit Availability Rule' : 'New Availability Rule'}
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="day_of_week">Day of Week</label>
              <select
                id="day_of_week"
                value={formData.day_of_week}
                onChange={(e) => setFormData({ ...formData, day_of_week: Number(e.target.value) })}
                required
              >
                {DAYS_OF_WEEK.map(day => (
                  <option key={day.value} value={day.value}>
                    {day.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="start_time">Start Time</label>
                <input
                  id="start_time"
                  type="time"
                  value={formData.start_time}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  required
                />
              </div>

              <div>
                <label htmlFor="end_time">End Time</label>
                <input
                  id="end_time"
                  type="time"
                  value={formData.end_time}
                  onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Saving...
                  </>
                ) : editingId ? (
                  'Update Rule'
                ) : (
                  'Create Rule'
                )}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rules List by Day */}
      {rules.length > 0 ? (
        <div className="space-y-4">
          {DAYS_OF_WEEK.map(day => {
            const dayRules = getRulesForDay(day.value)
            if (dayRules.length === 0) return null

            return (
              <div key={day.value} className="bg-white border border-gray-200 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3">{day.label}</h3>
                <div className="space-y-2">
                  {dayRules.map(rule => (
                    <div
                      key={rule.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-md"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-gray-400" />
                        <span className="text-sm font-medium text-gray-900">
                          {rule.start_time} - {rule.end_time}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(rule)}
                          className="p-2 rounded-md hover:bg-gray-100 text-gray-600 hover:text-gray-900 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDelete(rule)}
                          className="p-2 rounded-md hover:bg-red-50 text-gray-600 hover:text-red-700 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ) : !showForm ? (
        <div className="bg-white border border-gray-200 rounded-lg text-center py-12">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-gray-600 mb-2">No availability rules yet</p>
          <p className="text-sm text-gray-500">
            Add availability rules to define when customers can book appointments
          </p>
        </div>
      ) : null}
    </div>
  )
}
