"use client"

import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState, useSyncExternalStore } from "react"
import { Check, ChevronRight, Clock, Loader2, MapPin, PackageSearch, RefreshCw, XCircle } from "lucide-react"

import { ProductImage } from "@/components/product-card"
import { Button } from "@/components/ui/button"
import { trackOrder, type TrackedOrder } from "@/lib/auth"
import { formatNaira } from "@/lib/currency"
import {
  getSavedOrders,
  manualPayHref,
  ORDER_STEPS,
  PAYMENT_LABEL,
  PAYMENT_STYLE,
  STATUS_LABEL,
  trackHref,
  type SavedOrder,
} from "@/lib/orders"
import { cn } from "@/lib/utils"

const noSubscribe = () => () => {}
const NO_ORDERS: SavedOrder[] = []
let savedCache: { raw: string; list: SavedOrder[] } = { raw: "", list: [] }
function readSaved() {
  const raw = typeof window === "undefined" ? "" : localStorage.getItem("jhaytermax-orders") || ""
  if (raw !== savedCache.raw) savedCache = { raw, list: getSavedOrders() }
  return savedCache.list
}

function Timeline({ order }: { order: TrackedOrder }) {
  if (order.status === "cancelled") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-muted/60 p-5">
        <XCircle className="mt-0.5 size-5 text-muted-foreground" />
        <div>
          <p className="font-semibold">This order was cancelled</p>
          <p className="text-sm text-muted-foreground">If you paid, a refund is handled by our team. Reach out if you have questions.</p>
        </div>
      </div>
    )
  }
  const current = ORDER_STEPS.findIndex((s) => s.status === order.status)
  return (
    <ol className="relative space-y-6">
      {ORDER_STEPS.map((step, i) => {
        const done = i < current || order.status === "delivered"
        const active = i === current && order.status !== "delivered"
        return (
          <li key={step.status} className="relative flex gap-4">
            {i < ORDER_STEPS.length - 1 ? (
              <span
                aria-hidden
                className={cn("absolute left-[15px] top-8 h-[calc(100%-8px)] w-0.5", i < current ? "bg-brand-500" : "bg-border")}
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                done && "border-brand-600 bg-brand-600 text-cream",
                active && "border-brand-600 bg-white text-brand-700 ring-4 ring-brand-100",
                !done && !active && "border-border bg-white text-muted-foreground"
              )}
            >
              {done ? <Check className="size-4" /> : i + 1}
            </span>
            <div className="pt-1">
              <p className={cn("font-semibold", !done && !active && "text-muted-foreground")}>
                {step.status === "pending" && order.payment_status !== "paid" && active
                  ? order.payment_status === "review"
                    ? "Checking your payment"
                    : "Waiting for payment"
                  : step.label}
              </p>
              {active || (done && i === current) ? <p className="text-sm text-muted-foreground">{step.hint}</p> : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function TrackView() {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const saved = useSyncExternalStore(noSubscribe, readSaved, () => NO_ORDERS)

  const urlOrder = params.get("order") ?? ""
  const urlToken = params.get("token") ?? ""

  const [orderId, setOrderId] = useState(urlOrder)
  const [contact, setContact] = useState("")
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(Boolean(urlOrder && urlToken))

  const lookup = async (args: { orderId: string; token?: string; contact?: string }) => {
    setLoading(true)
    setError(null)
    try {
      setOrder(await trackOrder(args))
    } catch (err) {
      setOrder(null)
      setError(err instanceof Error ? err.message : "We couldn't find that order.")
    } finally {
      setLoading(false)
    }
  }

  // Opened from a link that carries the order's token (checkout, payment, this device's list).
  useEffect(() => {
    if (urlOrder && urlToken) lookup({ orderId: urlOrder, token: urlToken })
  }, [urlOrder, urlToken])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!orderId.trim() || !contact.trim()) {
      setError("Enter your order number and the email or phone number you used.")
      return
    }
    router.replace(`${pathname}?order=${encodeURIComponent(orderId.trim().toUpperCase())}`, { scroll: false })
    lookup({ orderId, contact })
  }

  const refresh = () => {
    if (!order) return
    const token = urlToken || saved.find((s) => s.orderId === order.order_id)?.token
    lookup(token ? { orderId: order.order_id, token } : { orderId: order.order_id, contact })
  }

  const savedEntry = order ? saved.find((s) => s.orderId === order.order_id) : undefined
  const orderToken = (order && urlToken) || savedEntry?.token || ""
  const needsPayment = Boolean(order && order.status === "pending" && ["unpaid", "failed", "pending"].includes(order.payment_status))
  const byTransfer = order?.payment_method !== "paystack"
  const rejected = order?.bank_transfer?.status === "rejected" && order.payment_status !== "review"

  return (
    <main className="mx-auto max-w-5xl px-5 pt-8 sm:px-6 sm:pt-12">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">Order tracking</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-brand-950 sm:text-5xl">Where’s my order?</h1>
      <p className="mt-3 max-w-xl text-lg text-foreground/70">
        No account needed. Enter your order number and the email or phone number you ordered with.
      </p>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_340px]">
        <section className="space-y-6">
          <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-border/70 bg-white p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="block text-sm font-medium">
              Order number
              <input
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="ORD-1A2B3C4D"
                autoCapitalize="characters"
                className="mt-2 h-12 w-full rounded-xl border border-input px-4 font-mono uppercase outline-none transition placeholder:font-sans placeholder:normal-case focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
              />
            </label>
            <label className="block text-sm font-medium">
              Email or phone
              <input
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="you@example.com or 0803…"
                className="mt-2 h-12 w-full rounded-xl border border-input px-4 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
              />
            </label>
            <Button type="submit" className="h-12 rounded-xl px-6" disabled={loading}>
              {loading ? <Loader2 className="size-4 animate-spin" /> : <PackageSearch className="size-4" />}
              Track
            </Button>
          </form>

          {error ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-5 text-sm">
              <p className="font-semibold text-foreground">{error}</p>
              <p className="mt-1 text-muted-foreground">Your order number is in your confirmation and starts with “ORD-”.</p>
            </div>
          ) : null}

          {loading && !order ? (
            <div className="h-72 animate-pulse rounded-2xl bg-muted" />
          ) : null}

          {order ? (
            <article className="overflow-hidden rounded-2xl border border-border/70 bg-white">
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border p-5 sm:p-6">
                <div>
                  <p className="font-mono text-sm text-muted-foreground">{order.order_id}</p>
                  <h2 className="mt-1 font-display text-2xl font-semibold">{STATUS_LABEL[order.status] ?? order.status}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Placed {new Date(order.created_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
                    {order.customer_name ? ` · for ${order.customer_name}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn("rounded-full px-3 py-1 text-xs font-semibold ring-1", PAYMENT_STYLE[order.payment_status])}>
                    {PAYMENT_LABEL[order.payment_status]}
                  </span>
                  <Button variant="ghost" size="icon" className="rounded-full" onClick={refresh} aria-label="Refresh status">
                    <RefreshCw className={cn("size-4", loading && "animate-spin")} />
                  </Button>
                </div>
              </header>

              {order.payment_status === "review" ? (
                <div className="flex items-start gap-3 border-b border-border bg-[oklch(0.96_0.03_258)] p-5 text-sm">
                  <Clock className="mt-0.5 size-4 shrink-0 text-globe" />
                  <p>
                    <span className="font-semibold">We’ve got your receipt.</span> Our team is confirming your transfer. Packing
                    starts as soon as it’s confirmed.
                  </p>
                </div>
              ) : null}

              {needsPayment ? (
                <div
                  className={cn(
                    "flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between",
                    rejected ? "bg-red-50" : "bg-harvest-100/60"
                  )}
                >
                  <p className="text-sm">
                    {rejected ? (
                      <>
                        <span className="font-semibold text-red-800">We couldn’t confirm your transfer.</span>{" "}
                        <span className="text-red-800">{order.bank_transfer?.rejection_reason}</span>
                      </>
                    ) : (
                      <>
                        <span className="font-semibold">Payment needed.</span>{" "}
                        {byTransfer
                          ? "Transfer the total to our account and upload your receipt."
                          : "We’ll start packing as soon as it’s paid."}
                      </>
                    )}
                  </p>
                  {orderToken ? (
                    <Button asChild className="shrink-0 rounded-full">
                      <Link
                        href={
                          byTransfer
                            ? manualPayHref(order.id, orderToken, order.order_id)
                            : `/payment?order_id=${order.id}&token=${encodeURIComponent(orderToken)}`
                        }
                      >
                        {byTransfer ? (rejected ? "Upload a new receipt" : "See account details") : `Pay ${formatNaira(Number(order.total_amount))}`}
                      </Link>
                    </Button>
                  ) : (
                    <p className="text-xs text-muted-foreground">Open the link from your order confirmation to pay.</p>
                  )}
                </div>
              ) : null}

              <div className="grid gap-8 p-5 sm:p-6 md:grid-cols-2">
                <Timeline order={order} />
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Items</h3>
                  <ul className="mt-3 space-y-3">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex items-center gap-3">
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-brand-50">
                          <ProductImage src={item.product_image} alt="" sizes="48px" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm capitalize">
                          <span className="font-semibold text-brand-700">{item.quantity}×</span> {item.product_name}
                        </span>
                        <span className="text-sm tabular-nums">{formatNaira(Number(item.subtotal))}</span>
                      </li>
                    ))}
                  </ul>
                  <dl className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
                    {order.delivery_location_name ? (
                      <div className="flex justify-between gap-3">
                        <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                          <MapPin className="size-3.5" /> {order.delivery_location_name}, {order.delivery_location_state}
                        </dt>
                        <dd className="tabular-nums">{formatNaira(Number(order.delivery_fee))}</dd>
                      </div>
                    ) : null}
                    <div className="flex justify-between font-semibold">
                      <dt>Total</dt>
                      <dd className="tabular-nums">{formatNaira(Number(order.total_amount))}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </article>
          ) : null}
        </section>

        <aside className="rounded-2xl border border-border/70 bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Orders on this device</h2>
          {saved.length ? (
            <ul className="mt-3 divide-y divide-border">
              {saved.map((s) => (
                <li key={s.orderId}>
                  <Link
                    href={trackHref(s.orderId, s.token)}
                    className={cn(
                      "flex items-center justify-between gap-3 py-3 text-sm hover:text-brand-700",
                      order?.order_id === s.orderId && "font-semibold text-brand-700"
                    )}
                  >
                    <span>
                      <span className="block font-mono">{s.orderId}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(s.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium" })} · {formatNaira(Number(s.total))}
                      </span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Orders you place in this browser show up here, so you can check on them in one tap.
            </p>
          )}
        </aside>
      </div>
    </main>
  )
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-24 h-72 max-w-5xl animate-pulse rounded-2xl bg-muted" />}>
      <TrackView />
    </Suspense>
  )
}
