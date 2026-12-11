"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { AlertTriangle, ArrowRight, Plus, RefreshCw } from "lucide-react"
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts"

import { adminCard, AdminPageHeader } from "@/components/admin/admin-shell"
import { Button } from "@/components/ui/button"
import { ChartContainer } from "@/components/ui/chart"
import { fetchAdminOrders, fetchAdminStats, type AdminStats, type Order } from "@/lib/auth"
import { formatNaira } from "@/lib/currency"
import { PAYMENT_LABEL, PAYMENT_STYLE, STATUS_LABEL, STATUS_STYLE } from "@/lib/orders"
import { cn } from "@/lib/utils"

// Brand leaf green; passes the dataviz palette checker (lightness, chroma, contrast on white).
const BAR_COLOR = "#2E7D3E" // brand green

const shortDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short" })

function Kpi({ label, value, hint, href, tone }: { label: string; value: string | number; hint?: string; href?: string; tone?: "warn" }) {
  const body = (
    <div className={cn(adminCard, "h-full p-5 transition", href && "hover:border-brand-200 hover:shadow-sm")}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-2 text-3xl font-bold tracking-tight tabular-nums", tone === "warn" ? "text-harvest-700" : "text-foreground")}>
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
  return href ? <Link href={href}>{body}</Link> : body
}

function RevenueTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: AdminStats["daily"][number] }> }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="rounded-lg border border-border bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-foreground">{shortDate(d.date)}</p>
      <p className="mt-1 text-foreground">{formatNaira(d.revenue)} paid</p>
      <p className="text-muted-foreground">
        {d.orders} order{d.orders === 1 ? "" : "s"} placed
      </p>
    </div>
  )
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [recent, setRecent] = useState<Order[]>([])
  const [error, setError] = useState<string | null>(null)
  const [showTable, setShowTable] = useState(false)

  const fetchAll = () =>
    Promise.all([fetchAdminStats(), fetchAdminOrders()])
      .then(([s, o]) => {
        setStats(s)
        setRecent(o.slice(0, 6))
        setError(null)
      })
      .catch((err) => setError(err?.message || "Couldn't load the dashboard"))

  useEffect(() => {
    fetchAll()
  }, [])

  const load = () => {
    setError(null)
    fetchAll()
  }

  if (error) {
    return (
      <div className={cn(adminCard, "p-8 text-center")}>
        <p className="font-semibold">{error}</p>
        <Button variant="outline" className="mt-4" onClick={load}>
          Try again
        </Button>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="space-y-6">
        <div className="h-9 w-56 animate-pulse rounded bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl bg-muted" />
      </div>
    )
  }

  const statusOrder: Array<keyof AdminStats["by_status"]> = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]
  const maxStatus = Math.max(1, ...statusOrder.map((s) => stats.by_status[s]))

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Overview"
        description="How the store is doing, and what needs your attention."
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={load}>
              <RefreshCw className="size-3.5" /> Refresh
            </Button>
            <Button asChild size="sm" className="gap-1.5">
              <Link href="/admin/products?new=1">
                <Plus className="size-3.5" /> Add product
              </Link>
            </Button>
          </>
        }
      />

      {stats.payments_to_review > 0 ? (
        <Link
          href="/admin/orders?payment=review"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-globe/30 bg-[oklch(0.97_0.02_258)] px-5 py-4 transition hover:border-globe/60"
        >
          <span className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-globe text-sm font-bold text-white tabular-nums">
              {stats.payments_to_review}
            </span>
            <span>
              <span className="block font-semibold text-foreground">
                Bank transfer receipt{stats.payments_to_review === 1 ? "" : "s"} to check
              </span>
              <span className="text-sm text-muted-foreground">Confirm the money arrived, then approve so the order can be packed.</span>
            </span>
          </span>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-globe">
            Review now <ArrowRight className="size-4" />
          </span>
        </Link>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Paid revenue (30 days)" value={formatNaira(stats.revenue_30d)} hint={`${formatNaira(stats.revenue_total)} all time`} />
        <Kpi
          label="Ready to pack & send"
          value={stats.to_fulfil}
          hint={`${stats.out_for_delivery} out for delivery`}
          href="/admin/orders?status=confirmed"
        />
        <Kpi
          label="Awaiting payment"
          value={stats.awaiting_payment}
          hint="Placed but not paid yet"
          href="/admin/orders?status=pending"
          tone={stats.awaiting_payment ? "warn" : undefined}
        />
        <Kpi
          label="Orders today"
          value={stats.orders_today}
          hint={`${stats.orders_total} total · ${stats.guest_orders} by guests`}
          href="/admin/orders"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className={cn(adminCard, "p-5")}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold text-foreground">Paid revenue, last 30 days</h2>
              <p className="text-sm text-muted-foreground">Cancelled orders excluded</p>
            </div>
            <button onClick={() => setShowTable((v) => !v)} className="text-xs font-medium text-brand-700 hover:underline">
              {showTable ? "Show chart" : "Show as table"}
            </button>
          </div>
          {showTable ? (
            <div className="mt-4 max-h-72 overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="py-2 font-medium">Day</th>
                    <th className="py-2 text-right font-medium">Orders</th>
                    <th className="py-2 text-right font-medium">Paid revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {[...stats.daily].reverse().map((d) => (
                    <tr key={d.date}>
                      <td className="py-1.5">{shortDate(d.date)}</td>
                      <td className="py-1.5 text-right">{d.orders}</td>
                      <td className="py-1.5 text-right">{formatNaira(d.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : stats.daily.every((d) => d.revenue === 0) ? (
            <div className="mt-4 flex h-72 flex-col items-center justify-center rounded-xl bg-muted/40 text-center">
              <p className="font-medium">No paid orders in the last 30 days</p>
              <p className="mt-1 text-sm text-muted-foreground">Revenue appears here as soon as payments come in.</p>
            </div>
          ) : (
            <ChartContainer config={{ revenue: { label: "Paid revenue", color: BAR_COLOR } }} className="mt-4 h-72 w-full">
              <BarChart data={stats.daily} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap={2}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={shortDate}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={52}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickFormatter={(v: number) => (v >= 1000 ? `₦${Math.round(v / 1000)}k` : `₦${v}`)}
                />
                <Tooltip cursor={{ fill: "var(--muted)" }} content={<RevenueTooltip />} />
                <Bar dataKey="revenue" fill={BAR_COLOR} radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ChartContainer>
          )}
        </div>

        <div className={cn(adminCard, "p-5")}>
          <h2 className="font-semibold text-foreground">Orders by status</h2>
          <ul className="mt-4 space-y-3">
            {statusOrder.map((s) => (
              <li key={s}>
                <Link href={`/admin/orders?status=${s}`} className="group block">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-foreground group-hover:text-brand-700">{STATUS_LABEL[s]}</span>
                    <span className="font-semibold tabular-nums">{stats.by_status[s]}</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-brand-500"
                      style={{ width: `${(stats.by_status[s] / maxStatus) * 100}%` }}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className={adminCard}>
          <div className="flex items-center justify-between p-5 pb-3">
            <h2 className="font-semibold text-foreground">Latest orders</h2>
            <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-900">
              All orders <ArrowRight className="size-3.5" />
            </Link>
          </div>
          {recent.length ? (
            <ul className="divide-y divide-border">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders?open=${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-muted/50">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{o.customer_name || o.buyer_username || "Customer"}</span>
                      <span className="text-xs text-muted-foreground">
                        <span className="font-mono">{o.order_id}</span> · {new Date(o.created_at).toLocaleDateString("en-NG", { dateStyle: "medium" })}
                        {o.is_guest ? " · Guest" : ""}
                      </span>
                    </span>
                    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium ring-1", PAYMENT_STYLE[o.payment_status])}>
                      {PAYMENT_LABEL[o.payment_status]}
                    </span>
                    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium ring-1", STATUS_STYLE[o.status])}>
                      {STATUS_LABEL[o.status] ?? o.status}
                    </span>
                    <span className="w-24 text-right font-semibold tabular-nums">{formatNaira(Number(o.total_amount))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 pb-6 text-sm text-muted-foreground">No orders yet. They’ll appear here as soon as customers check out.</p>
          )}
        </div>

        <div className={cn(adminCard, "p-5")}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-foreground">Running low</h2>
            <span className="text-xs text-muted-foreground">≤ {stats.low_stock_threshold} left</span>
          </div>
          {stats.low_stock.length ? (
            <ul className="mt-3 divide-y divide-border">
              {stats.low_stock.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/products?edit=${p.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-brand-700">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium capitalize">{p.name}</span>
                      <span className="text-xs capitalize text-muted-foreground">{p.category ?? "No category"}</span>
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        p.quantity === 0 ? "bg-red-50 text-red-700" : "bg-harvest-100 text-harvest-700"
                      )}
                    >
                      <AlertTriangle className="size-3" />
                      {p.quantity === 0 ? "Sold out" : `${p.quantity} left`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Everything is well stocked.</p>
          )}
        </div>
      </section>
    </div>
  )
}
