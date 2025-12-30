import { createLazyFileRoute } from '@tanstack/react-router'
import ChatInterface from '@/features/Chat/ChatInterface'

export const Route = createLazyFileRoute('/')({
  component: Index,
})

function Index() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <ChatInterface />
    </div>
  )
}
