'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, History, ShieldCheck, LogOut, Github } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSession } from '@/hooks/use-session'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

const navLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/history', label: 'History', icon: History },
]

export function NavSidebar() {
  const pathname = usePathname()
  const { user } = useSession()

  function handleLogout() {
    window.location.href = `${API_URL}/auth/logout`
  }

  return (
    <aside className="hidden md:flex fixed left-0 top-0 h-full w-60 flex-col border-r border-surface-border bg-surface-card z-30">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-surface-border">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand shadow-lg shadow-brand/30">
          <ShieldCheck className="h-5 w-5 text-white" />
        </div>
        <span className="text-base font-bold tracking-tight text-[hsl(var(--foreground))]">
          VibeAudit
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navLinks.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                isActive
                  ? 'bg-brand/15 text-brand'
                  : 'text-[hsl(var(--muted-foreground))] hover:bg-surface hover:text-[hsl(var(--foreground))]',
              )}
            >
              <Icon className={cn('h-4 w-4', isActive ? 'text-brand' : '')} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* User section */}
      <div className="border-t border-surface-border p-3">
        {user ? (
          <div className="space-y-1">
            <div className="flex items-center gap-3 rounded-lg px-3 py-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={user.avatar_url}
                alt={user.name || user.login}
                className="h-7 w-7 rounded-full ring-1 ring-surface-border"
              />
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium text-[hsl(var(--foreground))]">
                  {user.name || user.login}
                </p>
                <p className="truncate text-xs text-[hsl(var(--muted-foreground))]">
                  @{user.login}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-[hsl(var(--muted-foreground))] transition-colors hover:bg-surface hover:text-[hsl(var(--foreground))] focus:outline-none focus:ring-2 focus:ring-brand focus:ring-inset"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        ) : (
          <button
            onClick={() => { window.location.href = `${API_URL}/auth/github/login` }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-[hsl(var(--muted-foreground))] transition-colors hover:bg-surface hover:text-[hsl(var(--foreground))] focus:outline-none focus:ring-2 focus:ring-brand focus:ring-inset"
          >
            <Github className="h-4 w-4" />
            Sign in with GitHub
          </button>
        )}
      </div>
    </aside>
  )
}
