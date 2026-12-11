"use client"

import Link from "next/link"
import { useState } from "react"

import { AccountLoading, OrderCard, useAccount } from "@/components/account/account"
import { cn } from "@/lib/utils"

const TABS = [
  { key: "all", label: "All", match: () => true },
  { key: "pay", label: "To pay", match: (s: string, p: string) => s === "pending" && !["paid", "review"].includes(p) },
  { key: "active", label: "In progress", match: (s: string, p: string) => ["confirmed", "processing", "shipped"].includes(s) || p === "review" },
  { key: "delivered", label: "Delivered", match: (s: string) => s === "delivered" },
  { key: "cancelled", label: "Cancelled", match: (s: string) => s === "cancelled" },
] as const

export default function MyOrdersPage() {
  const { me, orders } = useAccount()
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("all")
  if (!me) return <AccountLoading />

  const matcher = TABS.find((t) => t.key === tab)!.match
  const visible = (orders ?? []).filter((o) => matcher(o.status, o.payment_status))

  return (
    <main className="mx-auto max-w-5xl px-5 pt-8 sm:px-6 sm:pt-12">
      <Link href="/buyer" className="text-sm font-medium text-brand-700 hover:text-brand-900">← My account</Link>
      <h1 className="mt-3 font-display text-4xl font-semibold text-brand-950">My orders</h1>

      <div className="mt-6 flex gap-1.5 overflow-x-auto scrollbar-none">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition",
              tab === t.key ? "bg-brand-800 text-cream" : "bg-white text-muted-foreground ring-1 ring-border hover:text-foreground"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-4">
        {orders === null ? (
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        ) : visible.length ? (
          visible.map((o) => <OrderCard key={o.id} order={o} />)
        ) : (
          <p className="rounded-2xl bg-white/60 p-10 text-center text-muted-foreground ring-1 ring-border">
            {orders.length ? "No orders here." : "You haven’t ordered anything yet."}{" "}
            <Link href="/products" className="font-semibold text-brand-700 hover:underline">Start shopping</Link>
          </p>
        )}
      </div>
    </main>
  )
}
