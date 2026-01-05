'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { MessageTemplate, Language, MessageType } from '@/lib/types'
import { getTemplatePreview } from '@/lib/utils/message'
import { LANGUAGES } from '@/lib/constants'

interface TemplateEditorProps {
  templates: MessageTemplate[]
  businessId: string
}

export function TemplateEditor({ templates: initialTemplates, businessId }: TemplateEditorProps) {
  const router = useRouter()
  const [templates, setTemplates] = useState(initialTemplates)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const getTemplateByTypeAndLang = (type: MessageType, lang: Language) => {
    return templates.find(t => t.message_type === type && t.language === lang)
  }

  const handleEdit = (template: MessageTemplate) => {
    setEditingId(template.id)
    setEditValue(template.template)
    setError(null)
  }

  const handleCancel = () => {
    setEditingId(null)
    setEditValue('')
    setError(null)
  }

  const handleSave = async (template: MessageTemplate) => {
    if (editValue.trim().length < 10) {
      setError('Template must be at least 10 characters')
      return
    }

    // Check for required variables
    const requiredVars = ['{customer_name}', '{business_name}', '{date}', '{time}']
    const missingVars = requiredVars.filter(v => !editValue.includes(v))
    
    if (missingVars.length > 0) {
      setError(`Template is missing required variables: ${missingVars.join(', ')}`)
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()
      
      const { error: updateError } = await supabase
        .from('message_templates')
        .update({ template: editValue.trim() })
        .eq('id', template.id)

      if (updateError) throw updateError

      setTemplates(templates.map(t => 
        t.id === template.id ? { ...t, template: editValue.trim() } : t
      ))
      
      setEditingId(null)
      setEditValue('')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save template')
    } finally {
      setLoading(false)
    }
  }

  const TemplateCard = ({ type, lang }: { type: MessageType; lang: Language }) => {
    const template = getTemplateByTypeAndLang(type, lang)
    if (!template) return null

    const isEditing = editingId === template.id
    const langInfo = LANGUAGES.find(l => l.value === lang)

    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-gray-100 flex items-center justify-center">
              {type === 'confirmation' ? (
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
            </div>
            <div>
              <p className="font-medium text-gray-900 capitalize">{type}</p>
              <p className="text-sm text-gray-600">{langInfo?.nativeLabel}</p>
            </div>
          </div>
          
          {!isEditing && (
            <button
              onClick={() => handleEdit(template)}
              className="btn-ghost text-sm"
            >
              Edit
            </button>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-4">
            {error && (
              <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}
            
            <div>
              <textarea
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                rows={4}
                className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900"
              />
              <p className="mt-2 text-xs text-gray-500">
                Available variables: {'{customer_name}'}, {'{business_name}'}, {'{date}'}, {'{time}'}
              </p>
            </div>

            <div className="p-4 rounded-md bg-gray-50 border border-gray-200">
              <p className="text-xs text-gray-500 mb-2">Preview:</p>
              <p className="text-sm text-gray-900">{getTemplatePreview(editValue, lang)}</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => handleSave(template)}
                disabled={loading}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
              <button
                onClick={handleCancel}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="p-4 rounded-md bg-gray-50 border border-gray-200 mb-4">
              <p className="text-sm whitespace-pre-wrap text-gray-900">{template.template}</p>
            </div>
            <div className="p-4 rounded-md bg-gray-50 border border-gray-200">
              <p className="text-xs text-gray-500 mb-2">Example message:</p>
              <p className="text-sm text-gray-700">
                {getTemplatePreview(template.template, lang)}
              </p>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Confirmation Templates */}
      <div>
        <h2 className="font-display text-xl font-semibold mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Confirmation Messages
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mb-4">
          Sent immediately when a customer books an appointment
        </p>
        <div className="grid md:grid-cols-2 gap-4">
          <TemplateCard type="confirmation" lang="en" />
          <TemplateCard type="confirmation" lang="es" />
        </div>
      </div>

      {/* Reminder Templates */}
      <div>
        <h2 className="font-display text-xl font-semibold mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Reminder Messages
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mb-4">
          Sent 24 hours and 2 hours before appointments
        </p>
        <div className="grid md:grid-cols-2 gap-4">
          <TemplateCard type="reminder" lang="en" />
          <TemplateCard type="reminder" lang="es" />
        </div>
      </div>
    </div>
  )
}

