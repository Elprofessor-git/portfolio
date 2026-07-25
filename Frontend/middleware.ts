import { auth } from "@/auth"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export default auth(function middleware(req) {
  const isAdminRoute = req.nextUrl.pathname.startsWith("/admin")
  const isLoginPage  = req.nextUrl.pathname === "/admin/login"
  const isLoggedIn   = !!req.auth

  // Route admin + non connecté + pas sur la page login
  if (isAdminRoute && !isLoginPage && !isLoggedIn) {
    const loginUrl = new URL("/admin/login", req.url)
    loginUrl.searchParams.set("callbackUrl", req.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Déjà connecté + sur la page login → redirige vers /admin
  if (isLoginPage && isLoggedIn) {
    return NextResponse.redirect(new URL("/admin", req.url))
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    "/admin/:path*",
    // Exclut les fichiers statiques et API auth
    "/((?!_next/static|_next/image|favicon.ico|api/auth).*)",
  ],
}
