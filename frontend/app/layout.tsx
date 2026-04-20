import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/providers'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'VibeAudit — AI-powered repo analysis for founders',
  description:
    'Scans GitHub repos and generates plain-English owner\'s manuals + security scorecards for non-technical founders.',
  openGraph: {
    title: 'VibeAudit',
    description: 'Understand your AI-built app. Finally.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`dark ${inter.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
