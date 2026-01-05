interface FeatureCardProps {
  title: string
  description: string
  icon: React.ReactNode
}

export function FeatureCard({ title, description, icon }: FeatureCardProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="w-10 h-10 rounded-md bg-gray-100 flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-semibold text-base mb-2 text-gray-900">{title}</h3>
      <p className="text-sm text-gray-600 leading-relaxed">{description}</p>
    </div>
  )
}

