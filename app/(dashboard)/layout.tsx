"use client"

import { usePathname } from "next/navigation"

import { AdminShell } from "@/components/admin/admin-shell"

/**
 * /admin pages get the guarded admin shell (except the staff sign-in page).
 * Customer account pages (/buyer, /orders) use the normal shop header and footer
 * from SiteChrome, so they render as-is here.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? ""
  if (pathname === "/admin/login") return <>{children}</>
  if (pathname.startsWith("/admin")) return <AdminShell>{children}</AdminShell>
  return <>{children}</>
}
