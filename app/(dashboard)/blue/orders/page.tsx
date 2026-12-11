"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useMemo, useState } from "react"
import { CheckCircle2, ChevronDown, FileText, Loader2, Mail, MapPin, MessageCircle, Phone, RefreshCw, Search, StickyNote, UserRound, X, XCircle } from "lucide-react"
import { toast } from "sonner"

import { adminCard, adminField, AdminPageHeader, useEscape } from "@/components/admin/admin-shell"
import { ProductImage } from "@/components/product-card"
import { Button } from "@/components/ui/button"
import { fetchAdminOrders, fetchWithAuth, reviewPayment, updateOrderStatus, type Order } from "@/lib/auth"
import { formatNaira } from "@/lib/currency"
import { ORDER_STEPS, PAYMENT_LABEL, PAYMENT_STYLE, STATUS_LABEL, STATUS_STYLE } from "@/lib/orders"
import { cn } from "@/lib/utils"

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Awaiting payment" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Packing" },
  { value: "shipped", label: "On the way" },
  { value: "delivered", label: "Picked up" },
  { value: "cancelled", label: "Cancelled" },
]

const ALL_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]

/** Ask before risky changes. Returns false if the admin backs out. */
function confirmStatusChange(order: Order, status: string) {
  if (status === order.status) return false
  if (status === "cancelled") {
    return window.confirm(`Cancel ${order.order_id}? Its items go back into stock.`)
  }
  const fulfilling = ["confirmed", "processing", "shipped", "delivered"].includes(status)
  if (fulfilling && order.payment_status !== "paid") {
    const why =
      order.payment_status === "review"
        ? "Its bank transfer receipt hasn't been approved yet."
        : "It hasn't been paid."
    return window.confirm(
      `${order.order_id}: ${why}

Mark it “${STATUS_LABEL[status]}” anyway? Only do this if you've received the money another way.`
    )
  }
  return true
}

/** Status dropdown for the orders list (no need to open each order). */
function StatusSelect({ order, onUpdated }: { order: Order; onUpdated: (o: Order) => void }) {
  const [saving, setSaving] = useState(false)
  return (
    <span className="relative inline-flex items-center" onClick={(e) => e.stopPropagation()}>
      <select
        value={order.status}
        disabled={saving}
        aria-label={`Status of ${order.order_id}`}
        onChange={async (e) => {
          const status = e.target.value
          if (!confirmStatusChange(order, status)) return
          setSaving(true)
          try {
            onUpdated(await updateOrderStatus(order.id, status))
            toast.success(`${order.order_id}: ${STATUS_LABEL[status]}`)
          } catch (err) {
            toast.error("Couldn't update the order", { description: err instanceof Error ? err.message : undefined })
          } finally {
            setSaving(false)
          }
        }}
        className={cn(
          "cursor-pointer appearance-none rounded-full py-1 pl-3 pr-7 text-xs font-medium ring-1 outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60",
          STATUS_STYLE[order.status]?.replace("line-through", "")
        )}
      >
        {ALL_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
      {saving ? (
        <Loader2 className="pointer-events-none absolute right-2 size-3 animate-spin" />
      ) : (
        <ChevronDown className="pointer-events-none absolute right-2 size-3 opacity-70" />
      )}
    </span>
  )
}

const NEXT_STEP: Record<string, { status: string; label: string } | undefined> = {
  confirmed: { status: "processing", label: "Start packing" },
  processing: { status: "shipped", label: "Send to pickup point" },
  shipped: { status: "delivered", label: "Mark as picked up" },
}

function whatsappLink(phone: string) {
  let digits = phone.replace(/\D/g, "")
  if (digits.startsWith("0")) digits = `234${digits.slice(1)}`
  return `https://wa.me/${digits}`
}

const when = (iso: string) => new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })

/** Receipts are private: fetch with the admin's session and show via a local blob URL. */
function useProofBlob(url: string | null | undefined) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!url) return
    let objectUrl: string | null = null
    let live = true
    fetchWithAuth(url)
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(String(res.status)))))
      .then((blob) => {
        if (!live) return
        objectUrl = URL.createObjectURL(blob)
        setBlobUrl(objectUrl)
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url])
  return { blobUrl, failed }
}

function TransferProof({ order, onUpdated }: { order: Order; onUpdated: (o: Order) => void }) {
  const mp = order.manual_payment
  const { blobUrl, failed } = useProofBlob(mp?.proof_url)
  const [mode, setMode] = useState<"idle" | "rejecting">("idle")
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null)
  if (!mp) return null

  const decide = async (decision: "approve" | "reject") => {
    if (decision === "approve" && !window.confirm(`Confirm ${formatNaira(Number(mp.amount))} received for ${order.order_id}?`)) return
    setBusy(decision)
    try {
      const updated = await reviewPayment(mp.id, decision, decision === "reject" ? reason.trim() : "")
      onUpdated(updated)
      toast.success(decision === "approve" ? "Payment confirmed. Order is ready to pack." : "Customer asked to send a new receipt")
      setMode("idle")
      setReason("")
    } catch (err) {
      toast.error("Couldn't save", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setBusy(null)
    }
  }

  const tone = mp.awaiting_review
    ? "border-globe/40 bg-[oklch(0.97_0.02_258)]"
    : mp.status === "successful"
      ? "border-brand-200 bg-brand-50"
      : "border-red-200 bg-red-50"

  return (
    <section className={cn("rounded-xl border p-4", tone)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          Bank transfer {mp.awaiting_review ? "· needs your check" : mp.status === "successful" ? "· confirmed" : "· rejected"}
        </p>
        <span className="text-sm font-semibold tabular-nums">Expected {formatNaira(Number(mp.amount))}</span>
      </div>

      {mp.proof_url ? (
        failed ? (
          <p className="mt-3 rounded-lg bg-white px-3 py-2 text-sm text-red-700">Couldn&apos;t load the receipt. Refresh and try again.</p>
        ) : !blobUrl ? (
          <div className="mt-3 h-40 animate-pulse rounded-lg bg-white/70" />
        ) : mp.proof_is_pdf ? (
          <a href={blobUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-sm font-medium hover:border-brand-500">
            <FileText className="size-4 text-brand-600" /> Open PDF receipt
          </a>
        ) : (
          <a href={blobUrl} target="_blank" rel="noreferrer" className="mt-3 block overflow-hidden rounded-lg border border-border bg-white" title="Open full size">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={blobUrl} alt="Transfer receipt" className="max-h-80 w-full object-contain" />
          </a>
        )
      ) : null}

      <dl className="mt-3 space-y-1 text-sm">
        {mp.payer_name ? (
          <div><dt className="inline text-muted-foreground">Paid from: </dt><dd className="inline font-medium">{mp.payer_name}</dd></div>
        ) : null}
        {mp.customer_note ? (
          <div><dt className="inline text-muted-foreground">Customer note: </dt><dd className="inline">{mp.customer_note}</dd></div>
        ) : null}
        <div className="text-xs text-muted-foreground">
          Sent {when(mp.submitted_at)}
          {mp.uploads > 1 ? ` · upload ${mp.uploads}` : ""}
          {mp.reviewed_at ? ` · reviewed by ${mp.reviewed_by} ${when(mp.reviewed_at)}` : ""}
        </div>
        {mp.status === "failed" && mp.review_note ? (
          <div className="text-red-800"><dt className="inline">Reason given: </dt><dd className="inline">{mp.review_note}</dd></div>
        ) : null}
      </dl>

      {mp.awaiting_review ? (
        mode === "rejecting" ? (
          <div className="mt-3 space-y-2">
            <textarea
              autoFocus
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              placeholder="Tell the customer what's wrong, e.g. “We received ₦5,000, not ₦12,000” or “Receipt is unreadable”."
              className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
            <div className="flex gap-2">
              <Button variant="destructive" size="sm" disabled={!reason.trim() || busy !== null} onClick={() => decide("reject")}>
                {busy === "reject" ? <Loader2 className="size-4 animate-spin" /> : null} Reject receipt
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setMode("idle")}>Cancel</Button>
            </div>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button onClick={() => decide("approve")} disabled={busy !== null}>
              {busy === "approve" ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
              Approve payment
            </Button>
            <Button variant="outline" className="text-red-700" onClick={() => setMode("rejecting")} disabled={busy !== null}>
              <XCircle className="size-4" /> Reject
            </Button>
          </div>
        )
      ) : null}
      {mp.awaiting_review ? (
        <p className="mt-2 text-xs text-muted-foreground">Check your bank app that the money arrived before approving.</p>
      ) : null}
    </section>
  )
}

function OrderDetail({
  order,
  onClose,
  onUpdated,
}: {
  order: Order
  onClose: () => void
  onUpdated: (o: Order) => void
}) {
  const [saving, setSaving] = useState<string | null>(null)
  const next = NEXT_STEP[order.status]
  useEscape(onClose)

  const setStatus = async (status: string) => {
    if (!confirmStatusChange(order, status)) return
    setSaving(status)
    try {
      const updated = await updateOrderStatus(order.id, status)
      onUpdated(updated)
      toast.success(`${order.order_id}: ${STATUS_LABEL[status]}`)
    } catch (err) {
      toast.error("Couldn't update the order", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Order ${order.order_id}`}>
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <header className="flex items-start justify-between gap-4 border-b border-border p-5">
          <div>
            <p className="font-mono text-sm text-muted-foreground">{order.order_id}</p>
            <h2 className="mt-0.5 font-display text-2xl font-semibold">{order.customer_name || order.buyer_username || "Customer"}</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium ring-1", STATUS_STYLE[order.status])}>
                {STATUS_LABEL[order.status] ?? order.status}
              </span>
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium ring-1", PAYMENT_STYLE[order.payment_status])}>
                {PAYMENT_LABEL[order.payment_status]}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {order.is_guest ? "Guest checkout" : `Account: ${order.buyer_username}`}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-muted" aria-label="Close">
            <X className="size-5" />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <TransferProof order={order} onUpdated={onUpdated} />

          {/* Fulfilment */}
          <section className="rounded-xl bg-muted/50 p-4">
            <p className="text-sm font-semibold">Update status</p>
            {order.status === "pending" && order.payment_status === "review" ? (
              <p className="mt-1 text-xs text-muted-foreground">
                Check the bank transfer above first. Approving it confirms the order.
              </p>
            ) : order.status === "pending" && order.payment_status !== "paid" ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {order.payment_method === "manual"
                  ? "Waiting for the customer to transfer and upload a receipt."
                  : "Not paid yet. It confirms automatically when payment succeeds."}
              </p>
            ) : null}
            {next ? (
              <Button className="mt-3 w-full" onClick={() => setStatus(next.status)} disabled={Boolean(saving)}>
                {saving === next.status ? <Loader2 className="size-4 animate-spin" /> : null}
                {next.label}
              </Button>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[...ORDER_STEPS.map((s) => s.status), "cancelled"].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  disabled={Boolean(saving)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition disabled:opacity-50",
                    s === order.status
                      ? "border-brand-700 bg-brand-700 text-cream"
                      : s === "cancelled"
                        ? "border-border bg-white text-red-700 hover:border-red-300"
                        : "border-border bg-white hover:border-brand-500"
                  )}
                >
                  {saving === s ? "…" : STATUS_LABEL[s]}
                </button>
              ))}
            </div>
          </section>

          {/* Customer */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer</h3>
            <div className="mt-2 space-y-2 text-sm">
              <p className="flex items-center gap-2"><UserRound className="size-4 text-muted-foreground" /> {order.customer_name || "-"}</p>
              {order.customer_phone ? (
                <p className="flex flex-wrap items-center gap-2">
                  <Phone className="size-4 text-muted-foreground" />
                  <a href={`tel:${order.customer_phone}`} className="font-medium text-brand-700 hover:underline">{order.customer_phone}</a>
                  <a
                    href={whatsappLink(order.customer_phone)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-800 hover:bg-brand-100"
                  >
                    <MessageCircle className="size-3" /> WhatsApp
                  </a>
                </p>
              ) : null}
              {order.customer_email || order.buyer_email ? (
                <p className="flex items-center gap-2">
                  <Mail className="size-4 text-muted-foreground" />
                  <a href={`mailto:${order.customer_email || order.buyer_email}`} className="text-brand-700 hover:underline">
                    {order.customer_email || order.buyer_email}
                  </a>
                </p>
              ) : null}
            </div>
          </section>

          {/* Pickup */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pickup</h3>
            <div className="mt-2 space-y-2 text-sm">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span>
                  {order.delivery_location_name ? `${order.delivery_location_name}, ${order.delivery_location_state}` : "No pickup town chosen: call to arrange"}
                  {order.shipping_address ? (
                    <span className="block text-muted-foreground">
                      {order.delivery_location_name ? "Collect at" : "Customer's town"}: {order.shipping_address}
                    </span>
                  ) : null}
                </span>
              </p>
              {order.notes ? (
                <p className="flex items-start gap-2 rounded-lg bg-harvest-100/60 p-3">
                  <StickyNote className="mt-0.5 size-4 shrink-0 text-harvest-700" />
                  <span>{order.notes}</span>
                </p>
              ) : null}
            </div>
          </section>

          {/* Items */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Items</h3>
            <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 p-3">
                  <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-brand-50">
                    <ProductImage src={item.product_image} alt="" sizes="44px" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block truncate font-medium capitalize">{item.product_name}</span>
                    <span className="text-xs text-muted-foreground">{item.quantity} × {formatNaira(Number(item.price))}</span>
                  </span>
                  <span className="text-sm font-medium tabular-nums">{formatNaira(Number(item.subtotal))}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <dt>Delivery to pickup point</dt>
                <dd className="tabular-nums">{formatNaira(Number(order.delivery_fee))}</dd>
              </div>
              <div className="flex justify-between text-base font-semibold">
                <dt>Order total</dt>
                <dd className="tabular-nums">{formatNaira(Number(order.total_amount))}</dd>
              </div>
            </dl>
            {order.payment ? (
              <div className="mt-3 rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
                <p>
                  Customer paid <span className="font-semibold">{formatNaira(Number(order.payment.amount))}</span>
                  {Number(order.payment.fee) > 0 ? (
                    <> including a {formatNaira(Number(order.payment.fee))} payment fee</>
                  ) : null}{" "}
                  via <span className="capitalize">{order.payment.provider}</span>
                  {order.payment.method ? <> ({order.payment.method.replace(/_/g, " ")})</> : null}.
                </p>
                <p className="mt-1 text-xs text-brand-800/80">Reference: <span className="font-mono">{order.payment.reference}</span></p>
              </div>
            ) : null}
          </section>

          <p className="text-xs text-muted-foreground">
            Placed {when(order.created_at)} · Last updated {when(order.updated_at)}
          </p>
        </div>
      </div>
    </div>
  )
}

function OrdersView() {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const status = params.get("status") ?? "all"
  const payment = params.get("payment") ?? "all"
  const customer = params.get("customer") ?? "all"
  const q = params.get("q") ?? ""
  const openId = Number(params.get("open")) || null

  const [orders, setOrders] = useState<Order[] | null>(null)
  const [draft, setDraft] = useState(q)
  const [refreshing, setRefreshing] = useState(false)

  const setParams = useCallback(
    (next: Record<string, string | null>) => {
      const sp = new URLSearchParams(params.toString())
      Object.entries(next).forEach(([k, v]) => (v && v !== "all" ? sp.set(k, v) : sp.delete(k)))
      router.replace(sp.size ? `${pathname}?${sp}` : pathname, { scroll: false })
    },
    [params, pathname, router]
  )

  const fetchOrders = useCallback(
    () =>
      fetchAdminOrders({ status, payment, customer, q })
        .then(setOrders)
        .catch((err) => toast.error("Couldn't load orders", { description: err?.message })),
    [status, payment, customer, q]
  )

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const load = () => {
    setRefreshing(true)
    fetchOrders().finally(() => setRefreshing(false))
  }

  useEffect(() => {
    if (draft === q) return
    const t = setTimeout(() => setParams({ q: draft.trim() || null }), 300)
    return () => clearTimeout(t)
  }, [draft, q, setParams])

  const open = useMemo(() => orders?.find((o) => o.id === openId) ?? null, [orders, openId])

  const replaceOrder = (updated: Order) =>
    setOrders((prev) => {
      if (!prev) return prev
      // Drop it from a status-filtered list it no longer belongs to, except while it's open.
      return prev.map((o) => (o.id === updated.id ? updated : o))
    })

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        description="Every order placed in the shop."
        actions={
          <Button variant="outline" size="sm" className="gap-1.5" onClick={load} disabled={refreshing}>
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} /> Refresh
          </Button>
        }
      />

      <div className={cn(adminCard, "p-4")}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Search order number, name, phone or email"
              className={cn(adminField, "pl-9")}
            />
          </label>
          <select value={payment} onChange={(e) => setParams({ payment: e.target.value })} className={cn(adminField, "lg:w-40")} aria-label="Payment">
            <option value="all">Any payment</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Not paid</option>
            <option value="review">Receipt to check</option>
          </select>
          <select value={customer} onChange={(e) => setParams({ customer: e.target.value })} className={cn(adminField, "lg:w-44")} aria-label="Customer type">
            <option value="all">All customers</option>
            <option value="guest">Guest checkouts</option>
            <option value="account">Account holders</option>
          </select>
        </div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto scrollbar-none">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => setParams({ status: t.value })}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition",
                status === t.value ? "bg-brand-800 text-cream" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className={cn(adminCard, "mt-4 overflow-hidden")}>
        {orders === null ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <p className="p-10 text-center text-muted-foreground">No orders match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Pickup town</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => setParams({ open: String(o.id) })}
                    className="cursor-pointer transition hover:bg-brand-50/50"
                  >
                    <td className="px-4 py-3">
                      <span className="block font-mono text-xs font-semibold">{o.order_id}</span>
                      <span className="text-xs text-muted-foreground">{when(o.created_at)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium">{o.customer_name || o.buyer_username || "-"}</span>
                      <span className="text-xs text-muted-foreground">
                        {o.customer_phone || o.customer_email}
                        {o.is_guest ? " · Guest" : ""}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {o.delivery_location_name ? `${o.delivery_location_name}, ${o.delivery_location_state}` : "-"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium ring-1", PAYMENT_STYLE[o.payment_status])}>
                        {PAYMENT_LABEL[o.payment_status]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusSelect order={o} onUpdated={replaceOrder} />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatNaira(Number(o.total_amount))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {orders && orders.length ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {orders.length} order{orders.length === 1 ? "" : "s"} ·{" "}
          {formatNaira(orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + Number(o.total_amount), 0))} in total
        </p>
      ) : null}

      {open ? <OrderDetail order={open} onClose={() => setParams({ open: null })} onUpdated={replaceOrder} /> : null}
    </div>
  )
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
      <OrdersView />
    </Suspense>
  )
}
