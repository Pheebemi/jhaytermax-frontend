"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { KeyRound, LogOut, MailCheck, Package, ShoppingBasket } from "lucide-react"

import { AccountLoading, OrderCard, useAccount } from "@/components/account/account"
import { Button } from "@/components/ui/button"
import { logoutAndRedirect } from "@/lib/auth"

export default function AccountPage() {
  const router = useRouter()
  const { me, orders } = useAccount()
  if (!me) return <AccountLoading />

  const list = orders ?? []
  const toPay = list.filter((o) => o.status === "pending" && !["paid", "review"].includes(o.payment_status)).length
  const active = list.filter((o) => ["confirmed", "processing", "shipped"].includes(o.status)).length
  const delivered = list.filter((o) => o.status === "delivered").length

  return (
    <main className="mx-auto max-w-5xl px-5 pt-8 sm:px-6 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">My account</p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-brand-950">Welcome back</h1>
          <p className="mt-1 text-muted-foreground">{me.email || me.username}</p>
        </div>
        <Button asChild className="rounded-full">
          <Link href="/products">
            <ShoppingBasket className="size-4" /> Shop now
          </Link>
        </Button>
      </div>

      {me.email_verified === false ? (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-harvest-300 bg-harvest-100/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-3 text-sm text-harvest-700">
            <MailCheck className="mt-0.5 size-5 shrink-0" />
            <span>
              <span className="font-semibold">Confirm your email to start ordering.</span> Enter the 6-digit code we sent to {me.email}.
            </span>
          </p>
          <Button asChild size="sm" className="shrink-0 rounded-full">
            <Link href="/verify-email?next=/buyer">Enter code</Link>
          </Button>
        </div>
      ) : null}

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Waiting for your payment", value: toPay, tone: toPay ? "text-harvest-700" : "" },
          { label: "In progress", value: active, tone: "" },
          { label: "Picked up", value: delivered, tone: "" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-border/70 bg-white p-5">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className={`mt-1 text-3xl font-bold tabular-nums ${s.tone}`}>{orders === null ? "…" : s.value}</p>
          </div>
        ))}
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-brand-950">Recent orders</h2>
          {list.length > 3 ? (
            <Link href="/orders" className="text-sm font-semibold text-brand-700 hover:text-brand-900">
              All orders ({list.length})
            </Link>
          ) : null}
        </div>
        <div className="mt-4 grid gap-4">
          {orders === null ? (
            <div className="h-40 animate-pulse rounded-2xl bg-muted" />
          ) : list.length ? (
            list.slice(0, 3).map((o) => <OrderCard key={o.id} order={o} />)
          ) : (
            <div className="rounded-2xl border border-dashed border-brand-200 bg-white/60 p-10 text-center">
              <Package className="mx-auto size-8 text-brand-600" />
              <p className="mt-3 font-semibold">No orders yet</p>
              <p className="text-sm text-muted-foreground">Orders you place while signed in will appear here.</p>
            </div>
          )}
        </div>
      </section>

      <section className="mt-10 flex flex-wrap gap-3 border-t border-border pt-8">
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/forgot-password">
            <KeyRound className="size-4" /> Change password
          </Link>
        </Button>
        <Button variant="ghost" className="rounded-full text-muted-foreground" onClick={() => logoutAndRedirect(router, "/")}>
          <LogOut className="size-4" /> Sign out
        </Button>
      </section>
    </main>
  )
}
