import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const PROTECTED_PATTERNS = [
  /^\/dashboard(\/.*)?$/,
  /^\/audit(\/.*)?$/,
  /^\/history(\/.*)?$/,
]

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isProtected = PROTECTED_PATTERNS.some((pattern) =>
    pattern.test(pathname),
  )

  if (!isProtected) {
    return NextResponse.next()
  }

  const sessionId = request.cookies.get('session_id')

  if (!sessionId) {
    const redirectUrl = new URL('/', request.url)
    redirectUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(redirectUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - api/ (API routes)
     */
    '/((?!_next/static|_next/image|favicon.ico|api/).*)',
  ],
}
