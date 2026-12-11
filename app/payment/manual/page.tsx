"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { AlertCircle, Check, CheckCircle2, Clock, Copy, FileText, Landmark, Loader2, Upload } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  fetchPaymentOptions,
  submitManualPayment,
  trackOrder,
  type BankAccount,
  type TrackedOrder,
} from "@/lib/auth"
import { formatNaira } from "@/lib/currency"
import { formatBytes, prepareProductImage } from "@/lib/image-prep"
import { findSavedOrder, trackHref } from "@/lib/orders"
import { cn } from "@/lib/utils"

const MAX_BYTES = 10 * 1024 * 1024

function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        } catch {
          toast.error("Couldn't copy. Please copy it manually.")
        }
      }}
      className="inline-flex items-center gap-1 rounded-full border border-border bg-white px-2.5 py-1 text-xs font-medium hover:border-brand-500"
      aria-label={`Copy ${label}`}
    >
      {done ? <Check className="size-3.5 text-brand-600" /> : <Copy className="size-3.5" />}
      {done ? "Copied" : "Copy"}
    </button>
  )
}

function ManualPayment() {
  const params = useSearchParams()
  const orderId = Number(params.get("order_id"))
  const saved = Number.isFinite(orderId) ? findSavedOrder({ id: orderId }) : undefined
  const token = params.get("token") || saved?.token || ""
  const orderRef = params.get("order") || saved?.orderId || ""

  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [accounts, setAccounts] = useState<BankAccount[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [payerName, setPayerName] = useState("")
  const [note, setNote] = useState("")
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!orderRef || !token) {
      setTimeout(() => setLoadError("This payment link is incomplete. Open your order from the tracking page."), 0)
      return
    }
    Promise.all([trackOrder({ orderId: orderRef, token }), fetchPaymentOptions()])
      .then(([o, opts]) => {
        setOrder(o)
        setAccounts(opts.manual.accounts)
      })
      .catch((err) => setLoadError(err?.message || "We couldn't load this order."))
  }, [orderRef, token])

  useEffect(() => {
    if (!file || file.type === "application/pdf") {
      setTimeout(() => setPreview(null), 0)
      return
    }
    const url = URL.createObjectURL(file)
    setTimeout(() => setPreview(url), 0)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const pick = async (f?: File | null) => {
    if (!f) return
    if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
      if (f.size > MAX_BYTES) return toast.error("That PDF is over 10 MB.")
      setFile(f)
      return
    }
    setPreparing(true)
    try {
      const prepared = await prepareProductImage(f)
      if (prepared.file.size > MAX_BYTES) throw new Error("That image is over 10 MB.")
      setFile(prepared.file)
    } catch (err) {
      toast.error("Can't use that file", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setPreparing(false)
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!order || !file) return toast.error("Please attach your transfer receipt first.")
    setSending(true)
    try {
      await submitManualPayment({ orderId: order.id, accessToken: token, proof: file, payerName, note })
      toast.success("Receipt received", { description: "We'll confirm your payment shortly." })
      setOrder(await trackOrder({ orderId: order.order_id, token }))
      setFile(null)
    } catch (err) {
      toast.error("Upload failed", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSending(false)
    }
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-lg px-5 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-brand-950">We couldn’t open this payment</h1>
        <p className="mt-3 text-muted-foreground">{loadError}</p>
        <Button asChild className="mt-6 rounded-full">
          <Link href="/track">Track an order</Link>
        </Button>
      </main>
    )
  }
  if (!order || accounts === null) {
    return (
      <main className="mx-auto max-w-3xl px-5 pt-12">
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      </main>
    )
  }

  const amount = Number(order.total_amount)
  const review = order.bank_transfer
  const paid = order.payment_status === "paid"
  const waiting = order.payment_status === "review"
  const canUpload = !paid && !waiting && order.status !== "cancelled"

  return (
    <main className="mx-auto max-w-3xl px-5 pt-8 sm:px-6 sm:pt-12">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">Bank transfer</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-brand-950">
        {paid ? "Payment confirmed" : waiting ? "We’re checking your payment" : "Pay by bank transfer"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        Order <span className="font-mono font-semibold text-foreground">{order.order_id}</span>
      </p>

      {paid ? (
        <div className="mt-8 flex items-start gap-3 rounded-2xl bg-brand-50 p-5 text-brand-900">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand-600" />
          <p>Thank you! Your payment is confirmed and your order is being prepared.</p>
        </div>
      ) : waiting ? (
        <div className="mt-8 flex items-start gap-3 rounded-2xl bg-[oklch(0.96_0.03_258)] p-5 text-foreground">
          <Clock className="mt-0.5 size-5 shrink-0 text-globe" />
          <div>
            <p className="font-semibold">Receipt received. Thank you!</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Our team will confirm your transfer shortly, then start packing your order. You can check progress any time on
              the tracking page.
            </p>
          </div>
        </div>
      ) : review?.status === "rejected" ? (
        <div className="mt-8 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
          <AlertCircle className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-semibold">We couldn’t confirm your last transfer</p>
            <p className="mt-1 text-sm">{review.rejection_reason}</p>
            <p className="mt-1 text-sm">Please check and upload a new receipt below.</p>
          </div>
        </div>
      ) : null}

      {canUpload ? (
        <>
          <section className="mt-8 rounded-2xl border border-border/70 bg-white p-6">
            <h2 className="flex items-center gap-2 font-semibold">
              <span className="flex size-6 items-center justify-center rounded-full bg-brand-700 text-xs text-cream">1</span>
              Transfer exactly this amount
            </h2>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-50 px-5 py-4">
              <span className="text-3xl font-bold tracking-tight tabular-nums text-brand-900">{formatNaira(amount)}</span>
              <CopyButton value={String(amount)} label="amount" />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Tip: use <span className="font-mono">{order.order_id}</span> as the transfer narration so we can match it quickly.
            </p>

            <h3 className="mt-6 text-sm font-semibold text-muted-foreground">To {accounts.length > 1 ? "any of these accounts" : "this account"}</h3>
            <ul className="mt-2 space-y-3">
              {accounts.map((a) => (
                <li key={a.id} className="rounded-xl border border-border p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Landmark className="size-4 text-brand-600" /> {a.bank_name}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <span className="font-mono text-2xl font-semibold tracking-wider">{a.account_number}</span>
                    <CopyButton value={a.account_number} label="account number" />
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">Account name: <span className="font-medium text-foreground">{a.account_name}</span></p>
                </li>
              ))}
              {accounts.length === 0 ? (
                <li className="rounded-xl bg-harvest-100 p-4 text-sm text-harvest-700">
                  Bank details aren’t available right now. Please contact the store.
                </li>
              ) : null}
            </ul>
          </section>

          <form onSubmit={submit} className="mt-6 rounded-2xl border border-border/70 bg-white p-6">
            <h2 className="flex items-center gap-2 font-semibold">
              <span className="flex size-6 items-center justify-center rounded-full bg-brand-700 text-xs text-cream">2</span>
              Upload your receipt
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">A screenshot of the successful transfer from your bank app, or a PDF receipt.</p>

            <label
              className={cn(
                "mt-4 flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed border-border bg-muted/40 p-4 text-center transition hover:border-brand-500",
                preparing && "pointer-events-none opacity-70"
              )}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                pick(e.dataTransfer.files?.[0])
              }}
            >
              {preparing ? (
                <Loader2 className="size-6 animate-spin text-brand-600" />
              ) : file ? (
                preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="Your receipt" className="max-h-72 rounded-lg object-contain shadow" />
                ) : (
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <FileText className="size-5 text-brand-600" /> {file.name}
                  </span>
                )
              ) : (
                <>
                  <Upload className="size-7 text-muted-foreground" />
                  <span className="text-sm font-medium">Tap to choose a screenshot or PDF</span>
                  <span className="text-xs text-muted-foreground">JPG, PNG or PDF, up to 10 MB</span>
                </>
              )}
              {file && !preparing ? (
                <span className="text-xs text-muted-foreground">{formatBytes(file.size)} · tap to change</span>
              ) : null}
              <input
                type="file"
                accept="image/*,application/pdf"
                className="sr-only"
                onChange={(e) => {
                  pick(e.target.files?.[0])
                  e.target.value = ""
                }}
              />
            </label>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">
                Name on the account you paid from <span className="font-normal text-muted-foreground">(optional)</span>
                <input
                  value={payerName}
                  onChange={(e) => setPayerName(e.target.value)}
                  placeholder="Helps us match your transfer"
                  className="mt-1.5 h-11 w-full rounded-xl border border-input bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
                />
              </label>
              <label className="block text-sm font-medium">
                Note <span className="font-normal text-muted-foreground">(optional)</span>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Paid in two transfers"
                  className="mt-1.5 h-11 w-full rounded-xl border border-input bg-white px-3 text-sm outline-none focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
                />
              </label>
            </div>

            <Button type="submit" className="mt-6 h-12 w-full rounded-full text-base" disabled={!file || sending || preparing}>
              {sending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              {sending ? "Uploading…" : "Send receipt for confirmation"}
            </Button>
          </form>
        </>
      ) : null}

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild variant="outline" className="rounded-full">
          <Link href={trackHref(order.order_id, token)}>Track this order</Link>
        </Button>
        <Button asChild variant="ghost" className="rounded-full">
          <Link href="/products">Keep shopping</Link>
        </Button>
      </div>
    </main>
  )
}

export default function ManualPaymentPage() {
  return (
    <Suspense fallback={<main className="mx-auto mt-12 h-64 max-w-3xl animate-pulse rounded-2xl bg-muted" />}>
      <ManualPayment />
    </Suspense>
  )
}
