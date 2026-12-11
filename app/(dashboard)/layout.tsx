"use client"

import { usePathname } from "next/navigation"

import { AdminShell } from "@/components/admin/admin-shell"

/**
 * /blue pages get the guarded admin shell (except the staff sign-in page).
 * Customer account pages (/buyer, /orders) use the normal shop header and footer
 * from SiteChrome, so they render as-is here.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Static hosting serves pages with a trailing slash (/blue/login/); compare without it.
  const pathname = (usePathname() ?? "").replace(/\/+$/, "")
  if (pathname === "/blue/login") return <>{children}</>
  if (pathname.startsWith("/blue")) return <AdminShell>{children}</AdminShell>
  return <>{children}</>
}
