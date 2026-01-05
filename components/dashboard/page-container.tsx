interface PageContainerProps {
  children: React.ReactNode
}

export function PageContainer({ children }: PageContainerProps) {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-6">
      <div className="max-w-[1200px] mx-auto">
        {children}
      </div>
    </div>
  )
}

