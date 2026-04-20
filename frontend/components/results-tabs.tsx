'use client'

import { useState } from 'react'
import * as Tabs from '@radix-ui/react-tabs'
import {
  BookOpen,
  ShieldCheck,
  TrendingUp,
  Copy,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Info,
  Globe,
  Database,
  Puzzle,
} from 'lucide-react'
import { toast } from 'sonner'
import { ScoreGauge } from '@/components/score-gauge'
import type { AuditResults, SecurityFinding } from '@/types/api'
import { cn } from '@/lib/utils'

// ─── Minimal markdown renderer ─────────────────────────────────────────────

function renderMarkdown(md: string): string {
  let html = md
    // Escape HTML entities first
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  // Code blocks (``` fenced)
  html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre><code class="language-${lang}">${code.trim()}</code></pre>`
  })

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')

  // Headers
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>')
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>')
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>')

  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')

  // Italic
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>')

  // Blockquote
  html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>')

  // Unordered lists
  html = html.replace(/^[\-\*] (.+)$/gm, '<li>$1</li>')
  html = html.replace(/(<li>[\s\S]*?<\/li>)(?=\s*<li>|$)/g, (match) => {
    // Wrap consecutive <li> in <ul>
    return match
  })
  // Wrap li groups
  html = html.replace(/((?:<li>.*<\/li>\s*)+)/g, '<ul>$1</ul>')

  // Paragraphs (lines not already in a block element)
  html = html.replace(/^(?!<[hupb]|<\/[hupb]|<pre|<code|<blockquote)(.+)$/gm, '<p>$1</p>')

  // Double newlines become breaks between elements
  html = html.replace(/\n{2,}/g, '\n')

  return html
}

// ─── Severity helpers ───────────────────────────────────────────────────────

const SEVERITY_CONFIG = {
  critical: {
    label: 'Critical',
    className: 'bg-risk-critical/15 text-risk-critical border-risk-critical/30',
    icon: AlertTriangle,
    order: 0,
  },
  high: {
    label: 'High',
    className: 'bg-risk-high/15 text-risk-high border-risk-high/30',
    icon: AlertTriangle,
    order: 1,
  },
  medium: {
    label: 'Medium',
    className: 'bg-risk-medium/15 text-risk-medium border-risk-medium/30',
    icon: AlertTriangle,
    order: 2,
  },
  low: {
    label: 'Low',
    className: 'bg-risk-low/15 text-risk-low border-risk-low/30',
    icon: Info,
    order: 3,
  },
  info: {
    label: 'Info',
    className: 'bg-risk-info/15 text-risk-info border-risk-info/30',
    icon: Info,
    order: 4,
  },
} as const

type Severity = SecurityFinding['severity']

function SeverityBadge({ severity }: { severity: Severity }) {
  const config = SEVERITY_CONFIG[severity]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold',
        config.className,
      )}
    >
      {config.label}
    </span>
  )
}

// ─── Finding card ────────────────────────────────────────────────────────────

function FindingCard({ finding }: { finding: SecurityFinding }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="overflow-hidden rounded-xl border border-surface-border bg-surface transition-colors hover:border-brand/20">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-start gap-3 px-4 py-4 text-left focus:outline-none focus:ring-2 focus:ring-brand focus:ring-inset"
      >
        <SeverityBadge severity={finding.severity} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-[hsl(var(--foreground))] truncate">
            {finding.category}
          </p>
          <p className="mt-0.5 truncate text-xs font-mono text-[hsl(var(--muted-foreground))]">
            {finding.file_path}
            {finding.line_number ? ` : ${finding.line_number}` : ''}
          </p>
        </div>
        {expanded ? (
          <ChevronUp className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--muted-foreground))]" />
        ) : (
          <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--muted-foreground))]" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-surface-border px-4 pb-4 pt-3 space-y-3">
          {finding.line_snippet && (
            <pre className="overflow-x-auto rounded-lg border border-surface-border bg-surface-card p-3 text-xs font-mono text-[hsl(var(--foreground))]">
              <code>{finding.line_snippet}</code>
            </pre>
          )}
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              Description
            </p>
            <p className="text-sm leading-relaxed text-[hsl(var(--muted-foreground))]">
              {finding.description}
            </p>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              Remediation
            </p>
            <p className="text-sm leading-relaxed text-[hsl(var(--muted-foreground))]">
              {finding.remediation}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Pill badge ──────────────────────────────────────────────────────────────

function Pill({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-surface-border bg-surface-card px-3 py-1 text-xs font-medium text-[hsl(var(--muted-foreground))]">
      {label}
    </span>
  )
}

// ─── ResultsTabs ─────────────────────────────────────────────────────────────

interface ResultsTabsProps {
  results: AuditResults
}

export function ResultsTabs({ results }: ResultsTabsProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    const text = `${results.pitch_summary}\n\nInfra Cost: ${results.infra_cost_estimate}`
    await navigator.clipboard.writeText(text)
    setCopied(true)
    toast.success('Copied to clipboard!')
    setTimeout(() => setCopied(false), 2000)
  }

  // Group findings by severity
  const findingsBySeverity = results.security_findings.reduce<
    Record<Severity, SecurityFinding[]>
  >(
    (acc, f) => {
      acc[f.severity] = [...(acc[f.severity] ?? []), f]
      return acc
    },
    { critical: [], high: [], medium: [], low: [], info: [] },
  )

  const orderedSeverities = (
    Object.keys(SEVERITY_CONFIG) as Severity[]
  ).filter((s) => findingsBySeverity[s].length > 0)

  return (
    <Tabs.Root defaultValue="manual" className="w-full">
      {/* Tab list */}
      <Tabs.List className="mb-6 flex gap-1 rounded-xl border border-surface-border bg-surface-card p-1">
        {[
          { value: 'manual', label: "Owner's Manual", icon: BookOpen },
          { value: 'security', label: 'Security Scorecard', icon: ShieldCheck },
          { value: 'pitch', label: 'Pitch Summary', icon: TrendingUp },
        ].map(({ value, label, icon: Icon }) => (
          <Tabs.Trigger
            key={value}
            value={value}
            className={cn(
              'flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-150',
              'focus:outline-none focus:ring-2 focus:ring-brand focus:ring-inset',
              'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]',
              'data-[state=active]:bg-brand data-[state=active]:text-white data-[state=active]:shadow-sm',
            )}
          >
            <Icon className="h-4 w-4" />
            <span className="hidden sm:inline">{label}</span>
          </Tabs.Trigger>
        ))}
      </Tabs.List>

      {/* Owner's Manual */}
      <Tabs.Content value="manual" className="focus:outline-none">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main markdown */}
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-surface-border bg-surface-card p-6">
              <div
                className="markdown-content"
                dangerouslySetInnerHTML={{
                  __html: renderMarkdown(results.explainer_markdown),
                }}
              />
            </div>
          </div>

          {/* Metadata sidebar */}
          <div className="space-y-4">
            {results.tech_stack.length > 0 && (
              <div className="rounded-xl border border-surface-border bg-surface-card p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[hsl(var(--foreground))]">
                  <Puzzle className="h-4 w-4 text-brand" />
                  Tech Stack
                </h3>
                <div className="flex flex-wrap gap-2">
                  {results.tech_stack.map((t) => (
                    <Pill key={t} label={t} />
                  ))}
                </div>
              </div>
            )}

            {results.routes.length > 0 && (
              <div className="rounded-xl border border-surface-border bg-surface-card p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[hsl(var(--foreground))]">
                  <Globe className="h-4 w-4 text-brand" />
                  Routes
                </h3>
                <ul className="space-y-1.5">
                  {results.routes.map((route) => (
                    <li
                      key={route}
                      className="font-mono text-xs text-[hsl(var(--muted-foreground))]"
                    >
                      {route}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {results.db_tables.length > 0 && (
              <div className="rounded-xl border border-surface-border bg-surface-card p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[hsl(var(--foreground))]">
                  <Database className="h-4 w-4 text-brand" />
                  Database Tables
                </h3>
                <ul className="space-y-1.5">
                  {results.db_tables.map((table) => (
                    <li
                      key={table}
                      className="font-mono text-xs text-[hsl(var(--muted-foreground))]"
                    >
                      {table}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {results.integrations.length > 0 && (
              <div className="rounded-xl border border-surface-border bg-surface-card p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[hsl(var(--foreground))]">
                  <Puzzle className="h-4 w-4 text-brand" />
                  Integrations
                </h3>
                <div className="flex flex-wrap gap-2">
                  {results.integrations.map((i) => (
                    <Pill key={i} label={i} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </Tabs.Content>

      {/* Security Scorecard */}
      <Tabs.Content value="security" className="focus:outline-none">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Gauge + summary */}
          <div className="flex flex-col items-center gap-4 rounded-xl border border-surface-border bg-surface-card p-6">
            <ScoreGauge score={results.security_score} size={220} />

            {/* Severity summary */}
            <div className="w-full space-y-2 pt-2">
              {(
                ['critical', 'high', 'medium', 'low', 'info'] as Severity[]
              ).map((sev) => {
                const count = findingsBySeverity[sev].length
                const config = SEVERITY_CONFIG[sev]
                return (
                  <div
                    key={sev}
                    className="flex items-center justify-between text-sm"
                  >
                    <span
                      className={cn(
                        'font-medium',
                        count === 0
                          ? 'text-[hsl(var(--muted-foreground))]'
                          : config.className.split(' ')[1],
                      )}
                    >
                      {config.label}
                    </span>
                    <span
                      className={cn(
                        'tabular-nums font-semibold',
                        count === 0
                          ? 'text-[hsl(var(--muted-foreground))]'
                          : config.className.split(' ')[1],
                      )}
                    >
                      {count}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Findings list */}
          <div className="lg:col-span-2 space-y-6">
            {results.security_findings.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-surface-border bg-surface-card py-16 text-center">
                <ShieldCheck className="mb-3 h-12 w-12 text-risk-low" />
                <p className="text-lg font-semibold text-[hsl(var(--foreground))]">
                  No findings detected
                </p>
                <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
                  Great work — no security issues were found.
                </p>
              </div>
            ) : (
              orderedSeverities.map((sev) => (
                <div key={sev}>
                  <h3
                    className={cn(
                      'mb-3 flex items-center gap-2 text-sm font-semibold',
                      SEVERITY_CONFIG[sev].className.split(' ')[1],
                    )}
                  >
                    <SeverityBadge severity={sev} />
                    <span>{findingsBySeverity[sev].length} finding{findingsBySeverity[sev].length !== 1 ? 's' : ''}</span>
                  </h3>
                  <div className="space-y-2">
                    {findingsBySeverity[sev].map((finding) => (
                      <FindingCard key={finding.id} finding={finding} />
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </Tabs.Content>

      {/* Pitch Summary */}
      <Tabs.Content value="pitch" className="focus:outline-none">
        <div className="mx-auto max-w-2xl space-y-4">
          {/* Copy button */}
          <div className="flex justify-end">
            <button
              onClick={handleCopy}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-all duration-200',
                'focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-surface',
                copied
                  ? 'border-risk-low/50 bg-risk-low/10 text-risk-low'
                  : 'border-surface-border bg-surface-card text-[hsl(var(--muted-foreground))] hover:border-brand/40 hover:text-brand',
              )}
            >
              {copied ? (
                <>
                  <CheckCheck className="h-4 w-4" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy to clipboard
                </>
              )}
            </button>
          </div>

          {/* Pitch summary */}
          <div className="rounded-xl border border-surface-border bg-surface-card p-6">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              Pitch Summary
            </h3>
            <p className="whitespace-pre-wrap text-base leading-relaxed text-[hsl(var(--foreground))]">
              {results.pitch_summary}
            </p>
          </div>

          {/* Infra cost */}
          <div className="rounded-xl border border-brand/20 bg-brand/5 p-6">
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-brand">
              Infrastructure Cost Estimate
            </h3>
            <p className="text-base leading-relaxed text-[hsl(var(--foreground))]">
              {results.infra_cost_estimate}
            </p>
          </div>

          {/* Tech stack pills */}
          {results.tech_stack.length > 0 && (
            <div className="rounded-xl border border-surface-border bg-surface-card p-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
                Tech Stack
              </h3>
              <div className="flex flex-wrap gap-2">
                {results.tech_stack.map((t) => (
                  <Pill key={t} label={t} />
                ))}
              </div>
            </div>
          )}
        </div>
      </Tabs.Content>
    </Tabs.Root>
  )
}
