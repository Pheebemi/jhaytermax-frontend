"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, KeyRound, Landmark, LogOut, MailCheck, MapPin, MessageCircle, Package, ShoppingBasket } from "lucide-react"

import { AccountLoading, OrderCard, useAccount } from "@/components/account/account"
import { Button } from "@/components/ui/button"
import { logoutAndRedirect } from "@/lib/auth"
import { openChat } from "@/lib/chat"
import { cn } from "@/lib/utils"

export default function AccountPage() {
  const router = useRouter()
  const { me, orders } = useAccount()
  if (!me) return <AccountLoading />

  const list = orders ?? []
  const toPay = list.filter((o) => o.status === "pending" && !["paid", "review"].includes(o.payment_status)).length
  const active = list.filter((o) => ["confirmed", "processing", "shipped"].includes(o.status)).length
  const delivered = list.filter((o) => o.status === "delivered").length
  const firstName = (me.first_name ?? "").trim()
  // Someone who hasn't ordered yet gets a first-time welcome; "welcome back" is for returning customers.
  const firstTimer = orders !== null && list.length === 0
  const heading =
    orders === null
      ? `Hello${firstName ? `, ${firstName}` : ""}`
      : firstTimer
        ? `Welcome to Jhaytermax${firstName ? `, ${firstName}` : ""}!`
        : `Welcome back${firstName ? `, ${firstName}` : ""}`

  const gettingStarted = [
    {
      icon: MailCheck,
      title: "Confirm your email",
      text: "Enter the 6-digit code we emailed you, so order updates reach you.",
      done: me.email_verified !== false,
      action: me.email_verified === false ? { label: "Enter code", href: "/verify-email?next=/buyer" } : null,
    },
    {
      icon: ShoppingBasket,
      title: "Fill your basket",
      text: "Browse rice, grains, tubers and fresh produce with clear prices.",
      done: false,
      action: { label: "Start shopping", href: "/products" },
    },
    {
      icon: MapPin,
      title: "Choose your pickup town",
      text: "We send your order to the pickup point in your town and call you when it arrives.",
      done: false,
      action: null,
    },
    {
      icon: Landmark,
      title: "Pay by bank transfer",
      text: "Transfer the total and upload your receipt. We pack as soon as we confirm it.",
      done: false,
      action: null,
    },
  ]

  return (
    <main className="mx-auto max-w-5xl px-5 pt-8 sm:px-6 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">My account</p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-brand-950">{heading}</h1>
          <p className="mt-1 text-muted-foreground">
            {firstTimer ? "We’re glad you’re here. Here’s how to get your first order." : me.email || me.username}
          </p>
        </div>
        <Button asChild className="rounded-full">
          <Link href="/products">
            <ShoppingBasket className="size-4" /> Shop now
          </Link>
        </Button>
      </div>

      {firstTimer ? (
        <section className="mt-8 overflow-hidden rounded-3xl border border-brand-100 bg-white">
          <div className="bg-brand-950 px-6 py-5 text-cream">
            <p className="font-display text-xl font-semibold">Your first order in 4 easy steps</p>
            <p className="mt-1 text-sm text-cream/70">Fresh from the farm, ready in your town.</p>
          </div>
          <ol className="divide-y divide-border">
            {gettingStarted.map((step, i) => (
              <li key={step.title} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                    step.done ? "bg-brand-700 text-cream" : "bg-brand-50 text-brand-800",
                  )}
                >
                  {step.done ? <Check className="size-5" /> : i + 1}
                </span>
                <div className="min-w-48 flex-1">
                  <p className={cn("flex items-center gap-2 font-semibold", step.done && "text-muted-foreground line-through")}>
                    <step.icon className="size-4 text-brand-600" /> {step.title}
                  </p>
                  <p className="text-sm text-muted-foreground">{step.text}</p>
                </div>
                {step.action && !step.done ? (
                  <Button asChild size="sm" className="rounded-full">
                    <Link href={step.action.href}>{step.action.label}</Link>
                  </Button>
                ) : null}
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-cream/60 px-6 py-4 text-sm">
            <span className="text-muted-foreground">Questions before you order? We’re a message away.</span>
            <Button variant="outline" size="sm" className="rounded-full" onClick={() => openChat()}>
              <MessageCircle className="size-4" /> Chat with us
            </Button>
          </div>
        </section>
      ) : (
        <>
          {me.email_verified === false ? (
            <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-harvest-300 bg-harvest-100/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-3 text-sm text-harvest-700">
                <MailCheck className="mt-0.5 size-5 shrink-0" />
                <span>
                  <span className="font-semibold">Confirm your email to start ordering.</span> Enter the 6-digit code we sent to{" "}
                  {me.email}.
                </span>
              </p>
              <Button asChild size="sm" className="shrink-0 rounded-full">
                <Link href="/verify-email?next=/buyer">Enter code</Link>
              </Button>
            </div>
          ) : null}

          <section className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              {
                label: "Waiting for your payment",
                value: toPay,
                tone: toPay ? "text-harvest-700" : "",
              },
              { label: "In progress", value: active, tone: "" },
              { label: "Picked up", value: delivered, tone: "" },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-border/70 bg-white p-5">
                <p className="text-sm text-muted-foreground">{s.label}</p>
                <p className={`mt-1 text-3xl font-bold tabular-nums ${s.tone}`}>{orders === null ? "…" : s.value}</p>
              </div>
            ))}
          </section>
        </>
      )}

      {firstTimer ? null : (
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
      )}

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
