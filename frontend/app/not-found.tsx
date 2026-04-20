import Link from 'next/link'
import { ShieldCheck, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 text-center">
      {/* Logo */}
      <div className="mb-8 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand shadow-lg shadow-brand/30">
          <ShieldCheck className="h-5 w-5 text-white" />
        </div>
        <span className="text-lg font-bold tracking-tight text-[hsl(var(--foreground))]">
          VibeAudit
        </span>
      </div>

      {/* Error code */}
      <p className="mb-2 text-8xl font-black text-brand/20 select-none">404</p>

      <h1 className="mb-3 text-2xl font-bold text-[hsl(var(--foreground))]">
        Page not found
      </h1>
      <p className="mb-8 max-w-sm text-[hsl(var(--muted-foreground))]">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>

      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-brand-dark hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-surface"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to home
      </Link>
    </div>
  )
}
