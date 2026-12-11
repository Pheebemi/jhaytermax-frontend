"use client"

import { usePathname } from "next/navigation"

import { ChatWidget } from "@/components/chat/chat-widget"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

// These sections bring their own navigation (dashboards) or are focused flows (auth).
const BARE_PREFIXES = ["/blue", "/login", "/signup", "/verify-email", "/forgot-password", "/reset-password"]

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/"
  const bare = BARE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  if (bare) return <>{children}</>

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <div className="flex-1">{children}</div>
      <SiteFooter />
      <ChatWidget />
    </div>
  )
}
