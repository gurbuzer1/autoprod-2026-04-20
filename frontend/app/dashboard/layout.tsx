import { AuthGuard } from '@/components/auth-guard'
import { NavSidebar } from '@/components/nav-sidebar'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-surface">
        <NavSidebar />
        {/* Content offset for sidebar */}
        <main className="flex-1 md:ml-60 min-w-0">
          {children}
        </main>
      </div>
    </AuthGuard>
  )
}
