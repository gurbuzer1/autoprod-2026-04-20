import { ShieldCheck, BookOpen, TrendingUp, Github } from 'lucide-react'
import { GitHubLoginButton } from '@/components/github-login-button'

const features = [
  {
    icon: BookOpen,
    title: "Owner's Manual",
    description:
      'Get a plain-English walkthrough of every route, database table, integration, and deployment step — no engineering degree required.',
    gradient: 'from-violet-500/20 to-violet-600/5',
    iconColor: 'text-violet-400',
    borderColor: 'border-violet-500/20',
  },
  {
    icon: ShieldCheck,
    title: 'Security Scorecard',
    description:
      'Instantly surface hardcoded secrets, exposed credentials, insecure configs, and unpatched CVEs with actionable remediation steps.',
    gradient: 'from-red-500/20 to-red-600/5',
    iconColor: 'text-red-400',
    borderColor: 'border-red-500/20',
  },
  {
    icon: TrendingUp,
    title: 'Pitch Summary',
    description:
      'Auto-generate a crisp technical overview you can paste straight into your investor deck or hand to a new dev on day one.',
    gradient: 'from-emerald-500/20 to-emerald-600/5',
    iconColor: 'text-emerald-400',
    borderColor: 'border-emerald-500/20',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-surface-border bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand shadow-lg shadow-brand/30">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <span className="text-base font-bold tracking-tight text-[hsl(var(--foreground))]">
              VibeAudit
            </span>
          </div>
          <GitHubLoginButton variant="default" />
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="relative mx-auto max-w-6xl px-6 pb-24 pt-24 text-center">
          {/* Background glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute left-1/2 top-0 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-brand/8 blur-3xl" />
          </div>

          {/* Badge */}
          <div className="relative mb-6 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-1.5 text-sm font-medium text-violet-300">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-pulse" />
            Built for vibe-coded founders
          </div>

          {/* Headline */}
          <h1 className="relative mb-6 text-5xl font-extrabold leading-tight tracking-tight text-[hsl(var(--foreground))] sm:text-6xl lg:text-7xl">
            Your AI-built app,
            <br />
            <span className="bg-gradient-to-r from-violet-400 to-violet-600 bg-clip-text text-transparent">
              finally explained.
            </span>
          </h1>

          {/* Subheadline */}
          <p className="relative mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-[hsl(var(--muted-foreground))] sm:text-xl">
            You shipped it with AI. Now understand what you actually built.
            VibeAudit scans your GitHub repo and delivers a plain-English
            owner&apos;s manual, security scorecard, and pitch summary — in
            minutes.
          </p>

          {/* CTA */}
          <div className="relative flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <GitHubLoginButton variant="hero" />
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              Free to try &middot; No credit card required
            </p>
          </div>

          {/* Social proof */}
          <div className="relative mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-[hsl(var(--muted-foreground))]">
            <div className="flex items-center gap-1.5">
              <Github className="h-4 w-4" />
              <span>Connects via GitHub OAuth</span>
            </div>
            <div className="h-1 w-1 rounded-full bg-surface-border" />
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>Read-only repo access</span>
            </div>
            <div className="h-1 w-1 rounded-full bg-surface-border" />
            <div className="flex items-center gap-1.5">
              <span>Results in under 2 minutes</span>
            </div>
          </div>
        </section>

        {/* Feature cards */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="mb-12 text-center">
            <h2 className="mb-3 text-3xl font-bold text-[hsl(var(--foreground))]">
              Everything a founder needs to know
            </h2>
            <p className="text-[hsl(var(--muted-foreground))]">
              Three reports, zero engineering knowledge required.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {features.map(
              ({
                icon: Icon,
                title,
                description,
                gradient,
                iconColor,
                borderColor,
              }) => (
                <div
                  key={title}
                  className={`relative overflow-hidden rounded-2xl border ${borderColor} bg-gradient-to-br ${gradient} p-6 transition-transform duration-200 hover:-translate-y-1`}
                >
                  <div
                    className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-surface-card`}
                  >
                    <Icon className={`h-6 w-6 ${iconColor}`} />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold text-[hsl(var(--foreground))]">
                    {title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[hsl(var(--muted-foreground))]">
                    {description}
                  </p>
                </div>
              ),
            )}
          </div>
        </section>

        {/* CTA strip */}
        <section className="border-t border-surface-border bg-surface-card">
          <div className="mx-auto max-w-6xl px-6 py-16 text-center">
            <h2 className="mb-4 text-3xl font-bold text-[hsl(var(--foreground))]">
              Ready to understand your app?
            </h2>
            <p className="mb-8 text-[hsl(var(--muted-foreground))]">
              Connect your GitHub account and get your first audit in minutes.
            </p>
            <GitHubLoginButton variant="hero" />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-surface-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-sm text-[hsl(var(--muted-foreground))] sm:flex-row">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand" />
            <span className="font-semibold text-[hsl(var(--foreground))]">
              VibeAudit
            </span>
            <span>&mdash; AI-powered repo analysis</span>
          </div>
          <p>&copy; {new Date().getFullYear()} VibeAudit. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
