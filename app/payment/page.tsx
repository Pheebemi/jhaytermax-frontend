"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useRef, useState } from "react"
import { Loader2, Lock, RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { initiatePayment } from "@/lib/auth"
import { findSavedOrder, trackHref } from "@/lib/orders"

function PaymentContent() {
  const searchParams = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  const orderId = Number(searchParams.get("order_id"))
  const saved = Number.isFinite(orderId) ? findSavedOrder({ id: orderId }) : undefined
  const token = searchParams.get("token") || saved?.token || ""

  // Resolves to an error message, or redirects to the payment page (Paystack).
  const begin = (): Promise<string | null> => {
    if (!Number.isFinite(orderId) || orderId <= 0) {
      return Promise.resolve("This payment link is incomplete. Please open your order and try paying again.")
    }
    return initiatePayment({ order_id: orderId, access_token: token || undefined })
      .then((result) => {
        window.location.href = result.payment_link
        return null
      })
      .catch((err) => (err instanceof Error ? err.message : "We couldn't start the payment."))
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    begin().then(setError)
    // Runs once on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const start = () => {
    setError(null)
    begin().then(setError)
  }

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-5 py-16 text-center">
      {error ? (
        <>
          <h1 className="font-display text-3xl font-semibold text-brand-950">Payment didn’t start</h1>
          <p className="mt-3 text-muted-foreground">{error}</p>
          <p className="mt-2 text-sm text-muted-foreground">Your order is saved. You can try again now or pay later.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button className="gap-2 rounded-full" onClick={start}>
              <RefreshCw className="size-4" />
              Try again
            </Button>
            {saved ? (
              <Button asChild variant="outline" className="rounded-full">
                <Link href={trackHref(saved.orderId, saved.token)}>View my order</Link>
              </Button>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <Loader2 className="size-10 animate-spin text-brand-600" />
          <h1 className="mt-6 font-display text-3xl font-semibold text-brand-950">Taking you to secure payment…</h1>
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Lock className="size-3.5" /> Payments are processed securely by Paystack
          </p>
        </>
      )}
    </main>
  )
}

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="size-8 animate-spin text-brand-600" />
        </div>
      }
    >
      <PaymentContent />
    </Suspense>
  )
}
