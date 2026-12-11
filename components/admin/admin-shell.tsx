"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import {
  ExternalLink,
  Landmark,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  ShoppingBag,
  Tags,
  Truck,
  X,
} from "lucide-react"

import { BrandMark, LogoMark } from "@/components/brand"
import { ensureProfileWithRefresh, getTokens, logoutAndRedirect, type UserProfile } from "@/lib/auth"
import { CHAT_READ_EVENT, fetchUnread } from "@/lib/chat"
import { cn } from "@/lib/utils"

const nav = [
  { href: "/blue", label: "Overview", icon: LayoutDashboard },
  { href: "/blue/orders", label: "Orders", icon: Package },
  { href: "/blue/chats", label: "Live chat", icon: MessageCircle },
  { href: "/blue/products", label: "Products", icon: ShoppingBag },
  { href: "/blue/categories", label: "Categories", icon: Tags },
  { href: "/blue/delivery", label: "Pickup towns", icon: Truck },
  { href: "/blue/payments", label: "Payment settings", icon: Landmark },
]

export function isAdminProfile(me: UserProfile) {
  return me.role === "admin" || Boolean(me.is_staff) || Boolean(me.is_superuser)
}

/** Wraps every /blue page: checks the visitor is an admin once, then shows the sidebar. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = (usePathname() ?? "/blue").replace(/\/+$/, "") || "/blue"
  const router = useRouter()
  const [me, setMe] = useState<UserProfile | null>(null)
  const [open, setOpen] = useState(false)
  const [waiting, setWaiting] = useState(0) // chats with unread customer messages

  useEffect(() => {
    const toLogin = (reason?: string) =>
      router.replace(`/blue/login?next=${encodeURIComponent(pathname)}${reason ? `&reason=${reason}` : ""}`)
    if (!getTokens()) {
      toLogin()
      return
    }
    ensureProfileWithRefresh()
      .then((profile) => {
        if (!isAdminProfile(profile)) toLogin("not-admin")
        else setMe(profile)
      })
      .catch(() => toLogin("expired"))
    // Only on first load; navigation between admin pages keeps the session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!me) return
    let live = true
    const load = () =>
      document.visibilityState === "visible" &&
      fetchUnread()
        .then((r) => live && setWaiting(r.unread))
        .catch(() => {})
    load()
    const timer = setInterval(load, 15000)
    window.addEventListener(CHAT_READ_EVENT, load)
    return () => {
      live = false
      clearInterval(timer)
      window.removeEventListener(CHAT_READ_EVENT, load)
    }
  }, [me, pathname])

  if (!me) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream">
        <LogoMark className="w-16 animate-pulse" />
        <Loader2 className="size-5 animate-spin text-brand-600" />
      </div>
    )
  }

  const isActive = (href: string) => (href === "/blue" ? pathname === "/blue" : pathname.startsWith(href))

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <BrandMark inverted />
        <button className="rounded-lg p-2 text-cream/70 hover:bg-white/10 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
          <X className="size-5" />
        </button>
      </div>
      <p className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-harvest-300/80">Store admin</p>
      <nav className="mt-2 space-y-1" aria-label="Admin">
        {nav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
              isActive(href) ? "bg-white/12 text-cream" : "text-cream/65 hover:bg-white/6 hover:text-cream"
            )}
          >
            <Icon className={cn("size-4", isActive(href) ? "text-harvest-300" : "")} />
            <span className="flex-1">{label}</span>
            {href === "/blue/chats" && waiting > 0 ? (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-harvest-300 px-1.5 text-[11px] font-bold text-brand-950">
                {waiting}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>
      <div className="mt-auto space-y-1 border-t border-white/10 pt-4 text-sm">
        <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-cream/65 hover:bg-white/6 hover:text-cream">
          <ExternalLink className="size-4" />
          View store
        </Link>
        <button
          onClick={() => logoutAndRedirect(router, "/blue/login?reason=signed-out")}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-cream/65 hover:bg-white/6 hover:text-cream"
        >
          <LogOut className="size-4" />
          Sign out
        </button>
        <p className="truncate px-3 pt-2 text-xs text-cream/40">Signed in as {me.username}</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[oklch(0.975_0.008_95)]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-brand-950 p-5 lg:block">{sidebar}</aside>

      {open ? (
        <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="h-full w-72 max-w-[85%] bg-brand-950 p-5" onClick={(e) => e.stopPropagation()}>
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-white/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-muted" aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <span className="font-display text-lg font-semibold">Store admin</span>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  )
}

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold text-brand-950">{title}</h1>
        {description ? <p className="mt-1 text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

/** Close a side panel with the Escape key. */
export function useEscape(onEscape: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onEscape()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onEscape])
}

export const adminCard ="rounded-2xl border border-border/70 bg-white"
export const adminField =
  "h-10 w-full rounded-lg border border-input bg-white px-3 text-sm outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
