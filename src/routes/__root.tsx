import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { Navigation } from '@/components/common/Navigation/Navigation'

export const Route = createRootRoute({
  component: () => (
    <>
      <div className="min-h-screen bg-gray-950 text-white font-sans">
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <Outlet />
        </div>
      </div>
      <TanStackRouterDevtools />
    </>
  ),
})
