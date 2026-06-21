import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const isAuthRoute = pathname === '/login' || pathname === '/signup'
  const isApiRoute = pathname.startsWith('/api/')

  if (isApiRoute) return NextResponse.next()

  // 쿠키에서 Supabase 세션 확인
  const hasSession = request.cookies.getAll().some(c => 
    c.name.includes('sb-') && c.name.includes('-auth-token')
  )

  if (!hasSession && !isAuthRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (hasSession && isAuthRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
