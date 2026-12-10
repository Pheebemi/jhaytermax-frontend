"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useRef, useState } from "react"
import { CheckCircle2, Clock, Loader2, RefreshCw, XCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { verifyPayment } from "@/lib/auth"
import { formatNaira } from "@/lib/currency"
import { findSavedOrder, trackHref } from "@/lib/orders"

type View = "loading" | "success" | "processing" | "failed"

function PaymentCallbackContent() {
  const searchParams = useSearchParams()
  const [view, setView] = useState<View>("loading")
  const [message, setMessage] = useState("")
  const [orderRef, setOrderRef] = useState<string | null>(null)
  const [amount, setAmount] = useState<number | null>(null)
  const [fee, setFee] = useState(0)
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const retried = useRef(false)

  const saved = orderRef ? findSavedOrder({ orderId: orderRef }) : undefined
  const trackLink = orderRef ? trackHref(orderRef, saved?.token) : "/track"

  const verify = async (isRetry = false) => {
    // Paystack sends ?reference= (and ?trxref=); Flutterwave sent ?tx_ref=.
    const txRef = searchParams.get("reference") || searchParams.get("trxref") || searchParams.get("tx_ref")
    if (!txRef) {
      setView("failed")
      setMessage("We couldn't find the payment reference. If you were charged, your order will update automatically.")
      return
    }
    if (searchParams.get("status") === "cancelled") {
      setView("failed")
      setMessage("You cancelled the payment. Your order is saved, so you can pay whenever you're ready.")
      return
    }

    setView("loading")
    try {
      const payment = await verifyPayment(txRef)
      setOrderRef(payment.order_id)
      setAmount(Number(payment.amount))
      setFee(Number(payment.fee || 0))
      if (payment.status === "successful") {
        setView("success")
      } else if (payment.status === "processing" || payment.status === "pending") {
        setView("processing")
        setMessage("Your bank is still confirming the payment. This usually takes a minute.")
      } else {
        setView("failed")
        setMessage(payment.failure_reason || "The payment didn't go through. No money was taken.")
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to verify payment"
      const stillProcessing = /not yet available|being processed|transaction not found/i.test(msg)
      if (stillProcessing && !retried.current && !isRetry) {
        retried.current = true
        retryRef.current = setTimeout(() => verify(true), 3000)
        return
      }
      setView(stillProcessing ? "processing" : "failed")
      setMessage(
        stillProcessing
          ? "Your payment is still being processed. Check again in a moment. Your order will update automatically."
          : msg
      )
    }
  }

  useEffect(() => {
    const t = setTimeout(() => verify(false), 1500)
    return () => {
      clearTimeout(t)
      if (retryRef.current) clearTimeout(retryRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-5 py-16 text-center">
      {view === "loading" ? (
        <>
          <Loader2 className="size-10 animate-spin text-brand-600" />
          <h1 className="mt-6 font-display text-3xl font-semibold text-brand-950">Confirming your payment…</h1>
          <p className="mt-3 text-muted-foreground">This only takes a moment. Please don’t close this page.</p>
        </>
      ) : null}

      {view === "success" ? (
        <>
          <span className="flex size-16 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <CheckCircle2 className="size-9" />
          </span>
          <h1 className="mt-6 font-display text-4xl font-semibold text-brand-950">Thank you! You’re all set.</h1>
          <p className="mt-3 text-lg text-foreground/75">
            {amount ? <>We received {formatNaira(amount)}{fee ? <> (including the {formatNaira(fee)} payment fee)</> : null}. </> : null}
            Your order is confirmed and we’re getting it ready.
          </p>
          {orderRef ? (
            <p className="mt-6 rounded-2xl border border-border bg-white px-5 py-4 text-sm text-muted-foreground">
              Your order number is <span className="font-mono text-base font-semibold text-foreground">{orderRef}</span>.
              <br />
              Keep it handy to track your delivery.
            </p>
          ) : null}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="rounded-full px-7">
              <Link href={trackLink}>Track my order</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full px-7">
              <Link href="/products">Keep shopping</Link>
            </Button>
          </div>
        </>
      ) : null}

      {view === "processing" || view === "failed" ? (
        <>
          <span
            className={`flex size-16 items-center justify-center rounded-full ${
              view === "processing" ? "bg-harvest-100 text-harvest-700" : "bg-red-50 text-red-600"
            }`}
          >
            {view === "processing" ? <Clock className="size-8" /> : <XCircle className="size-8" />}
          </span>
          <h1 className="mt-6 font-display text-3xl font-semibold text-brand-950">
            {view === "processing" ? "Payment still processing" : "Payment not completed"}
          </h1>
          <p className="mt-3 text-muted-foreground">{message}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button className="gap-2 rounded-full" onClick={() => verify(true)}>
              <RefreshCw className="size-4" />
              Check again
            </Button>
            {saved && view === "failed" ? (
              <Button asChild variant="outline" className="rounded-full">
                <Link href={`/payment?order_id=${saved.id}&token=${encodeURIComponent(saved.token)}`}>Try paying again</Link>
              </Button>
            ) : null}
            <Button asChild variant="outline" className="rounded-full">
              <Link href={trackLink}>View my order</Link>
            </Button>
          </div>
        </>
      ) : null}
    </main>
  )
}

export default function PaymentCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="size-8 animate-spin text-brand-600" />
        </div>
      }
    >
      <PaymentCallbackContent />
    </Suspense>
  )
}
