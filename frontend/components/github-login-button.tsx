'use client'

import { Github } from 'lucide-react'
import { cn } from '@/lib/utils'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

type Variant = 'default' | 'hero'

interface GitHubLoginButtonProps {
  variant?: Variant
  className?: string
}

export function GitHubLoginButton({
  variant = 'default',
  className,
}: GitHubLoginButtonProps) {
  function handleLogin() {
    window.location.href = `${API_URL}/auth/github/login`
  }

  if (variant === 'hero') {
    return (
      <button
        onClick={handleLogin}
        className={cn(
          'inline-flex items-center gap-3 rounded-xl bg-brand px-8 py-4 text-lg font-semibold text-white',
          'shadow-lg shadow-brand/30',
          'transition-all duration-200',
          'hover:bg-brand-dark hover:shadow-brand/40 hover:shadow-xl hover:-translate-y-0.5',
          'focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-surface',
          'active:translate-y-0',
          className,
        )}
      >
        <Github className="h-6 w-6" />
        Sign in with GitHub
      </button>
    )
  }

  return (
    <button
      onClick={handleLogin}
      className={cn(
        'inline-flex items-center gap-2 rounded-lg border border-surface-border bg-surface-card px-4 py-2 text-sm font-medium text-[hsl(var(--foreground))]',
        'transition-all duration-200',
        'hover:border-brand/50 hover:bg-brand/10 hover:text-brand',
        'focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-surface',
        className,
      )}
    >
      <Github className="h-4 w-4" />
      Sign in with GitHub
    </button>
  )
}
