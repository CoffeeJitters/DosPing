import { getAuthenticatedUser } from '@/lib/utils/auth'
import { getMessageTemplatesByBusinessId } from '@/lib/utils/db'
import { TemplateEditor } from '@/components/dashboard/template-editor'
import { PageContainer } from '@/components/dashboard/page-container'

export default async function TemplatesPage() {
  const { business, supabase } = await getAuthenticatedUser({
    businessFields: 'id'
  })

  if (!business) {
    return null // Should not happen due to redirect in getAuthenticatedUser
  }

  // Get templates - fetch all templates including custom message types
  const templates = await getMessageTemplatesByBusinessId(supabase, business.id, {
    fields: 'id, message_type, language, template'
  })

  return (
    <PageContainer>
      <div className="mb-6 lg:mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-lg lg:text-xl font-normal text-gray-900 mb-2">Message Templates</h1>
          <p className="text-sm text-gray-600">
            Customize the confirmation and reminder messages sent to customers
          </p>
        </div>
      </div>

      <TemplateEditor 
        templates={templates || []} 
        businessId={business.id}
      />
    </PageContainer>
  )
}

