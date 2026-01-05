'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Service } from '@/lib/types'

interface ServiceListProps {
  services: Service[]
  businessId: string
}

export function ServiceList({ services: initialServices, businessId }: ServiceListProps) {
  const router = useRouter()
  const [services, setServices] = useState(initialServices)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    duration_minutes: 30,
  })
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const resetForm = () => {
    setFormData({ name: '', duration_minutes: 30 })
    setEditingId(null)
    setShowForm(false)
    setError(null)
  }

  const handleEdit = (service: Service) => {
    setFormData({
      name: service.name,
      duration_minutes: service.duration_minutes,
    })
    setEditingId(service.id)
    setShowForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (formData.name.trim().length < 2) {
      setError('Service name must be at least 2 characters')
      return
    }

    if (formData.duration_minutes < 15 || formData.duration_minutes > 480) {
      setError('Duration must be between 15 and 480 minutes')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()

      if (editingId) {
        // Update existing service
        const { error: updateError } = await supabase
          .from('services')
          .update({
            name: formData.name.trim(),
            duration_minutes: formData.duration_minutes,
          })
          .eq('id', editingId)

        if (updateError) throw updateError

        setServices(services.map(s => 
          s.id === editingId 
            ? { ...s, name: formData.name.trim(), duration_minutes: formData.duration_minutes }
            : s
        ))
      } else {
        // Create new service
        const { data: newService, error: insertError } = await supabase
          .from('services')
          .insert({
            business_id: businessId,
            name: formData.name.trim(),
            duration_minutes: formData.duration_minutes,
            active: true,
          })
          .select()
          .single()

        if (insertError) throw insertError

        setServices([newService, ...services])
      }

      resetForm()
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleActive = async (service: Service) => {
    try {
      const supabase = createClient()
      
      const { error: updateError } = await supabase
        .from('services')
        .update({ active: !service.active })
        .eq('id', service.id)

      if (updateError) throw updateError

      setServices(services.map(s => 
        s.id === service.id ? { ...s, active: !s.active } : s
      ))
      router.refresh()
    } catch (err) {
      console.error('Failed to toggle service:', err)
    }
  }

  const handleDelete = async (service: Service) => {
    if (!confirm(`Are you sure you want to delete "${service.name}"?`)) return

    try {
      const supabase = createClient()
      
      const { error: deleteError } = await supabase
        .from('services')
        .delete()
        .eq('id', service.id)

      if (deleteError) throw deleteError

      setServices(services.filter(s => s.id !== service.id))
      router.refresh()
    } catch (err) {
      console.error('Failed to delete service:', err)
    }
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
          Add Service
        </button>
      )}

      {/* Add/Edit Form */}
      {showForm && (
        <div className="card mb-6">
          <h3 className="font-semibold text-lg mb-4">
            {editingId ? 'Edit Service' : 'New Service'}
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="name">Service Name</label>
              <input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Haircut, Consultation, Massage"
                required
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="duration">Duration (minutes)</label>
              <select
                id="duration"
                value={formData.duration_minutes}
                onChange={(e) => setFormData({ ...formData, duration_minutes: Number(e.target.value) })}
                required
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>1 hour</option>
                <option value={90}>1.5 hours</option>
                <option value={120}>2 hours</option>
                <option value={180}>3 hours</option>
                <option value={240}>4 hours</option>
              </select>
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
                  'Update Service'
                ) : (
                  'Create Service'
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

      {/* Services List */}
      {services.length > 0 ? (
        <div className="space-y-3">
          {services.map((service) => (
            <div
              key={service.id}
              className={`bg-white border border-gray-200 rounded-lg p-4 flex items-center justify-between ${
                !service.active ? 'opacity-60' : ''
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-3 h-3 rounded-full ${
                  service.active ? 'bg-green-500' : 'bg-gray-400'
                }`} />
                <div>
                  <p className="font-medium text-gray-900">{service.name}</p>
                  <p className="text-sm text-gray-600">
                    {service.duration_minutes} minutes
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleToggleActive(service)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    service.active
                      ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
                      : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {service.active ? 'Active' : 'Inactive'}
                </button>
                <button
                  onClick={() => handleEdit(service)}
                  className="p-2 rounded-md hover:bg-gray-50 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button
                  onClick={() => handleDelete(service)}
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
      ) : !showForm ? (
        <div className="bg-white border border-gray-200 rounded-lg text-center py-12">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <p className="text-gray-600 mb-2">No services yet</p>
          <p className="text-sm text-gray-500">
            Create your first service to start accepting bookings
          </p>
        </div>
      ) : null}
    </div>
  )
}

