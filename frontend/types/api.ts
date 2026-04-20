export type User = {
  login: string
  name: string
  avatar_url: string
  email: string | null
}

export type Repo = {
  id: number
  full_name: string
  name: string
  description: string | null
  language: string | null
  stargazers_count: number
  pushed_at: string
  private: boolean
  default_branch: string
}

export type AuditStatus =
  | 'pending'
  | 'ingesting'
  | 'scanning'
  | 'analyzing'
  | 'complete'
  | 'failed'
  | 'cancelled'

export type AuditStatusResponse = {
  audit_id: string
  repo_full_name: string
  status: AuditStatus
  current_step: string
  file_count: number | null
  created_at: string
  completed_at: string | null
}

export type SecurityFinding = {
  id: string
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info'
  category: string
  file_path: string
  line_number: number
  line_snippet: string
  description: string
  remediation: string
}

export type AuditResults = {
  audit_id: string
  repo_full_name: string
  explainer_markdown: string
  security_score: number
  security_findings: SecurityFinding[]
  pitch_summary: string
  infra_cost_estimate: string
  tech_stack: string[]
  routes: string[]
  db_tables: string[]
  integrations: string[]
  created_at: string
}

export type AuditSummary = {
  audit_id: string
  repo_full_name: string
  status: AuditStatus
  security_score: number | null
  created_at: string
  completed_at: string | null
}
