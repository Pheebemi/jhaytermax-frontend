"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, useSyncExternalStore } from "react"
import { Menu, Search, ShoppingBasket, UserRound, X } from "lucide-react"

import { BrandMark } from "@/components/brand"
import { useCart } from "@/components/cart-context"
import { Button } from "@/components/ui/button"
import { getTokens } from "@/lib/auth"
import { cn } from "@/lib/utils"

const links = [
  { href: "/products", label: "Shop" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/track", label: "Track orders" },
]

function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange)
  return () => window.removeEventListener("storage", onChange)
}

export function SiteHeader() {
  const { count } = useCart()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [query, setQuery] = useState("")
  const signedIn = useSyncExternalStore(subscribeToStorage, () => Boolean(getTokens()), () => false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products")
    setOpen(false)
  }

  const accountHref = signedIn ? "/buyer" : "/login"
  const accountLabel = signedIn ? "My account" : "Sign in"

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-colors duration-300",
        scrolled ? "border-border/80 bg-cream/85 backdrop-blur-md" : "border-transparent bg-cream"
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-6">
        <BrandMark className="shrink-0" />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((link) => {
            const active = link.href === "/products" ? pathname?.startsWith("/products") : false
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  active ? "bg-brand-100 text-brand-900" : "text-foreground/70 hover:text-brand-900"
                )}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <form onSubmit={submitSearch} className="ml-auto hidden lg:block" role="search">
          <label className="flex h-10 w-64 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm transition focus-within:border-brand-500 focus-within:ring-3 focus-within:ring-brand-100">
            <Search className="size-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search rice, beans, yam…"
              aria-label="Search products"
              className="w-full bg-transparent outline-none placeholder:text-muted-foreground/70"
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <Link
            href={accountHref}
            className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:text-brand-900 sm:inline-flex"
          >
            <UserRound className="size-4" />
            {accountLabel}
          </Link>

          <Link
            href="/cart"
            className="relative inline-flex h-10 items-center gap-2 rounded-full bg-brand-800 px-4 text-sm font-medium text-cream transition hover:bg-brand-900"
            aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
          >
            <ShoppingBasket className="size-4" />
            <span className="hidden sm:inline">Cart</span>
            <span
              className={cn(
                "flex min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums transition-all",
                count > 0 ? "bg-harvest-300 text-brand-950" : "bg-white/15 text-cream/80"
              )}
            >
              {count > 99 ? "99+" : count}
            </span>
          </Link>

          <Button
            variant="ghost"
            size="icon"
            className="rounded-full md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-border bg-cream px-5 pb-6 pt-4 md:hidden">
          <form onSubmit={submitSearch} role="search">
            <label className="flex h-11 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm focus-within:border-brand-500">
              <Search className="size-4 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search rice, beans, yam…"
                aria-label="Search products"
                className="w-full bg-transparent outline-none"
              />
            </label>
          </form>
          <nav className="mt-4 grid gap-1" aria-label="Mobile">
            {[...links, { href: accountHref, label: accountLabel }].map((link) => (
              <Link
                key={link.href + link.label}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-base font-medium text-foreground/85 hover:bg-brand-50"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  )
}
