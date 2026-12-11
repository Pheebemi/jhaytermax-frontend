"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { ArrowRight, Loader2, MessageCircle } from "lucide-react"

import { ProductImage } from "@/components/product-card"
import { Button } from "@/components/ui/button"
import { ensureProfileWithRefresh, fetchOrders, getTokens, type Order, type UserProfile } from "@/lib/auth"
import { formatNaira } from "@/lib/currency"
import { manualPayHref, PAYMENT_LABEL, PAYMENT_STYLE, STATUS_LABEL, STATUS_STYLE, trackHref } from "@/lib/orders"
import { openChat } from "@/lib/chat"
import { cn } from "@/lib/utils"

/** Signed-in customer + their orders. Sends visitors to sign in; admins to the dashboard. */
export function useAccount() {
  const router = useRouter()
  const pathname = usePathname() ?? "/buyer"
  const [me, setMe] = useState<UserProfile | null>(null)
  const [orders, setOrders] = useState<Order[] | null>(null)

  useEffect(() => {
    if (!getTokens()) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`)
      return
    }
    ensureProfileWithRefresh()
      .then((profile) => {
        if (profile.role === "admin" || profile.is_staff || profile.is_superuser) {
          router.replace("/blue")
          return
        }
        setMe(profile)
        return fetchOrders().then((o) => setOrders(Array.isArray(o) ? o : []))
      })
      .catch(() => router.replace(`/login?next=${encodeURIComponent(pathname)}`))
  }, [pathname, router])

  return { me, orders }
}

export function AccountLoading() {
  return (
    <main className="mx-auto flex max-w-5xl justify-center px-5 py-24">
      <Loader2 className="size-7 animate-spin text-brand-600" />
    </main>
  )
}

/** What the customer should do next for this order, if anything. */
function nextAction(order: Order) {
  const token = order.access_token || undefined
  if (order.status === "pending" && order.payment_status !== "paid" && order.payment_status !== "review") {
    if (order.payment_method === "paystack") {
      return { label: "Pay now", href: `/payment?order_id=${order.id}${token ? `&token=${encodeURIComponent(token)}` : ""}` }
    }
    return {
      label: order.payment_status === "failed" ? "Upload a new receipt" : "Pay by transfer",
      href: manualPayHref(order.id, token, order.order_id),
    }
  }
  return null
}

export function OrderCard({ order }: { order: Order }) {
  const action = nextAction(order)
  const items = order.items ?? []
  return (
    <article className="rounded-2xl border border-border/70 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-sm font-semibold">{order.order_id}</p>
          <p className="text-xs text-muted-foreground">
            {new Date(order.created_at).toLocaleDateString("en-NG", { dateStyle: "medium" })} · {items.length} item
            {items.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium ring-1", STATUS_STYLE[order.status])}>
            {STATUS_LABEL[order.status] ?? order.status}
          </span>
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium ring-1", PAYMENT_STYLE[order.payment_status])}>
            {PAYMENT_LABEL[order.payment_status]}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        {items.slice(0, 4).map((item) => (
          <span key={item.id} className="relative size-12 overflow-hidden rounded-lg bg-brand-50" title={`${item.quantity} × ${item.product_name}`}>
            <ProductImage src={item.product_image} alt={item.product_name} sizes="48px" />
          </span>
        ))}
        <p className="ml-2 min-w-0 flex-1 truncate text-sm capitalize text-muted-foreground">
          {items.map((i) => `${i.quantity}× ${i.product_name}`).join(", ")}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-lg font-bold tabular-nums text-brand-900">{formatNaira(Number(order.total_amount))}</p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full text-brand-700"
            onClick={() => openChat({ orderId: order.id, orderRef: order.order_id })}
          >
            <MessageCircle className="size-3.5" /> Need help?
          </Button>
          {order.access_token ? (
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link href={trackHref(order.order_id, order.access_token)}>Track</Link>
            </Button>
          ) : null}
          {action ? (
            <Button asChild size="sm" className="rounded-full">
              <Link href={action.href}>
                {action.label} <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  )
}
