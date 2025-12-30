import { createLazyFileRoute } from '@tanstack/react-router'
import { EmailCampaignManager } from '@/features/EmailCampaign/EmailCampaignManager'

export const Route = createLazyFileRoute('/email-campaign')({
  component: EmailCampaignPage,
})

function EmailCampaignPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-120px)]">
      <EmailCampaignManager />
    </div>
  )
}
