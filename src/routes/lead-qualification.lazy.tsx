import { createLazyFileRoute } from '@tanstack/react-router'
import { LeadQualificationBot } from '@/features/LeadQualification/LeadQualificationBot'

export const Route = createLazyFileRoute('/lead-qualification')({
  component: LeadQualificationPage,
})

function LeadQualificationPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-120px)]">
      <LeadQualificationBot />
    </div>
  )
}
