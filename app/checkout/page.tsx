"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, CreditCard, Landmark, Loader2, Lock, MailCheck, MapPin, UserRound } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { useCart } from "@/components/cart-context"
import { formatNaira } from "@/lib/currency"
import {
  createOrder,
  ensureProfileWithRefresh,
  fetchFeeQuote,
  fetchPaymentOptions,
  fetchStates,
  fetchLocations,
  getTokens,
  needsEmailCheck,
  type FeeQuote,
  type PaymentOptions,
  type State,
  type Location,
} from "@/lib/auth"
import { manualPayHref, saveOrder } from "@/lib/orders"
import { cn } from "@/lib/utils"

const CONTACT_KEY = "jhaytermax-contact"

/** "₦2,500", or "Free" when the admin set the fee to 0. */
function deliveryLabel(fee: string | number, free = "Free") {
  return Number(fee) > 0 ? formatNaira(Number(fee)) : free
}

export default function CheckoutPage() {
  const router = useRouter()
  const { state, subtotal, clear } = useCart()
  const [loading, setLoading] = useState(false)
  const [states, setStates] = useState<State[]>([])
  const [statesLoaded, setStatesLoaded] = useState(false)
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedStateId, setSelectedStateId] = useState<number | null>(null)
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(null)
  const [notes, setNotes] = useState("")
  // Before any pickup towns are set up, customers type their town and the shop calls to arrange pickup.
  const [townText, setTownText] = useState("")
  // Orders need an account: "checking" until we know, then "in" or "out".
  const [auth, setAuth] = useState<"checking" | "in" | "out" | "unverified">("checking")
  const [contact, setContact] = useState({ name: "", email: "", phone: "" })

  // Pre-fill contact details: from the account if signed in, else from this device's last order.
  useEffect(() => {
    let saved: Partial<typeof contact> = {}
    try {
      saved = JSON.parse(localStorage.getItem(CONTACT_KEY) || "{}")
    } catch {
      /* ignore */
    }
    if (!getTokens()) {
      Promise.resolve().then(() => setAuth("out"))
      return
    }
    ensureProfileWithRefresh()
      .then((me) => {
        setAuth(needsEmailCheck(me) ? "unverified" : "in")
        const accountName = [me.first_name, me.last_name].filter(Boolean).join(" ")
        setContact((c) => ({
          name: c.name || saved.name || accountName,
          email: c.email || me.email || saved.email || "",
          phone: c.phone || saved.phone || "",
        }))
      })
      .catch(() => setAuth("out"))
  }, [])

  useEffect(() => {
    const load = async () => {
      try {
        const s = await fetchStates()
        setStates(s)
      } catch (err) {
        toast.error("Failed to load states", { description: (err as Error)?.message })
      } finally {
        setStatesLoaded(true)
      }
    }
    load()
  }, [])

  useEffect(() => {
    if (selectedStateId) {
      const load = async () => {
        try {
          const l = await fetchLocations(selectedStateId)
          setLocations(l)
          setSelectedLocationId(null) // Reset location when state changes
        } catch (err) {
          toast.error("Failed to load pickup towns", { description: (err as Error)?.message })
        }
      }
      load()
    } else {
      setLocations([])
      setSelectedLocationId(null)
    }
  }, [selectedStateId])

  const noTowns = statesLoaded && states.length === 0
  const selectedLocation = useMemo(
    () => locations.find((l) => l.id === selectedLocationId) || null,
    [locations, selectedLocationId]
  )

  const totalAmount = useMemo(() => {
    return subtotal + Number(selectedLocation?.delivery_fee || 0)
  }, [subtotal, selectedLocation])

  // The payment fee (Paystack's charge, paid by the customer) is worked out by the
  // backend so it always matches what the customer is actually charged.
  const [options, setOptions] = useState<PaymentOptions | null>(null)
  const [method, setMethod] = useState<"manual" | "paystack" | null>(null)
  useEffect(() => {
    fetchPaymentOptions()
      .then((o) => {
        setOptions(o)
        // Default to whichever method is available, bank transfer first.
        setMethod((m) => m ?? (o.manual.enabled ? "manual" : o.paystack.enabled ? "paystack" : null))
      })
      .catch(() => setOptions(null))
  }, [])

  const [quote, setQuote] = useState<FeeQuote | null>(null)
  useEffect(() => {
    if (totalAmount <= 0 || method !== "paystack") return
    let live = true
    const t = setTimeout(() => {
      fetchFeeQuote(totalAmount)
        .then((q) => live && setQuote(q))
        .catch(() => live && setQuote(null))
    }, 200)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [totalAmount, method])
  const currentQuote = quote && Math.abs(quote.amount - totalAmount) < 0.01 ? quote : null
  const paymentFee = method === "paystack" && currentQuote?.passes_fee_to_customer ? currentQuote.fee : 0
  const amountToPay = totalAmount + paymentFee

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (state.items.length === 0) {
      toast.error("Your cart is empty")
      return
    }

    if (!contact.name.trim() || !contact.phone.trim() || !contact.email.trim()) {
      toast.error("Please add your name, phone number and email")
      return
    }

    if (noTowns ? !townText.trim() : !selectedStateId || !selectedLocationId) {
      toast.error(noTowns ? "Please tell us your town and state" : "Please choose the state and town where you'll pick up your order")
      return
    }

    if (!method) {
      toast.error("Please choose how you'd like to pay")
      return
    }

    setLoading(true)
    try {
      const order = await createOrder({
        items: state.items.map((item) => ({
          product_id: Number(item.id),
          quantity: item.quantity,
        })),
        location_id: noTowns ? null : selectedLocationId,
        detailed_address: noTowns ? townText.trim() : "",
        notes: notes,
        customer_name: contact.name.trim(),
        customer_email: contact.email.trim(),
        customer_phone: contact.phone.trim(),
        payment_method: method,
      })

      try {
        localStorage.setItem(CONTACT_KEY, JSON.stringify(contact))
      } catch {
        /* ignore */
      }
      saveOrder({
        id: order.id,
        orderId: order.order_id,
        token: order.access_token,
        total: order.total_amount,
        createdAt: order.created_at,
      })
      clear()
      if (method === "manual") {
        toast.success(`Order ${order.order_id} placed`, { description: "Now transfer the total and upload your receipt." })
        router.push(manualPayHref(order.id, order.access_token, order.order_id))
      } else {
        toast.success(`Order ${order.order_id} placed`, { description: "Taking you to secure payment…" })
        router.push(`/payment?order_id=${order.id}&token=${encodeURIComponent(order.access_token)}`)
      }
    } catch (err) {
      toast.error("We couldn't place your order", { description: (err as Error)?.message })
    } finally {
      setLoading(false)
    }
  }

  if (state.items.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-5 py-24 text-center sm:px-6">
        <h1 className="font-display text-4xl font-semibold text-brand-950">Nothing to check out yet</h1>
        <p className="mt-3 text-lg text-muted-foreground">Add a few things to your basket first.</p>
        <Button asChild size="lg" className="mt-8 rounded-full px-8">
          <Link href="/products">Browse products</Link>
        </Button>
      </main>
    )
  }

  if (auth !== "in") {
    return (
      <main className="mx-auto max-w-xl px-5 py-20 text-center sm:px-6">
        {auth === "checking" ? (
          <Loader2 className="mx-auto size-6 animate-spin text-brand-600" />
        ) : auth === "unverified" ? (
          <div className="rounded-3xl border border-border/70 bg-white p-8 sm:p-10">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <MailCheck className="size-7" />
            </span>
            <h1 className="mt-5 font-display text-3xl font-semibold text-brand-950">Confirm your email first</h1>
            <p className="mt-3 text-muted-foreground">
              Enter the 6-digit code we emailed you so your order updates reach you. It only takes a moment, and
              your basket is saved.
            </p>
            <Button asChild size="lg" className="mt-8 rounded-full px-8">
              <Link href="/verify-email?next=/checkout">Confirm my email</Link>
            </Button>
          </div>
        ) : (
          <div className="rounded-3xl border border-border/70 bg-white p-8 sm:p-10">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <UserRound className="size-7" />
            </span>
            <h1 className="mt-5 font-display text-3xl font-semibold text-brand-950">Sign in to check out</h1>
            <p className="mt-3 text-muted-foreground">
              You need a Jhaytermax account to place an order. It keeps all your orders and receipts in one place,
              and your basket is saved while you sign in.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button asChild size="lg" className="rounded-full px-8">
                <Link href="/login?next=/checkout">Sign in</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-8">
                <Link href="/signup?next=/checkout">Create an account</Link>
              </Button>
            </div>
          </div>
        )}
      </main>
    )
  }

  const fieldClass =
    "mt-2 flex h-12 w-full rounded-xl border border-input bg-white px-4 text-sm transition focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand-100 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60"

  return (
    <main className="mx-auto max-w-6xl px-5 pt-8 sm:px-6 sm:pt-12">
      <Link href="/cart" className="inline-flex items-center gap-2 text-sm font-medium text-brand-700 hover:text-brand-900">
        <ArrowLeft className="size-4" />
        Back to basket
      </Link>
      <h1 className="mt-4 font-display text-4xl font-semibold text-brand-950 sm:text-5xl">Checkout</h1>
      <ol className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground" aria-label="Checkout steps">
        <li className="text-brand-700">1. Basket ✓</li>
        <li aria-hidden>→</li>
        <li className="font-semibold text-foreground">2. Details &amp; pickup</li>
        <li aria-hidden>→</li>
        <li>3. Payment</li>
      </ol>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_380px]">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-2xl border border-border/70 bg-white p-6 sm:p-8">
              <div>
                <h2 className="font-display text-2xl font-semibold text-foreground">Your details</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  We’ll use these to confirm your order and call you when it reaches your pickup point.
                </p>
              </div>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="customer_name">Full name</Label>
                  <input
                    id="customer_name"
                    value={contact.name}
                    onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))}
                    autoComplete="name"
                    required
                    placeholder="Adaeze Okafor"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <Label htmlFor="customer_phone">Phone number</Label>
                  <input
                    id="customer_phone"
                    type="tel"
                    value={contact.phone}
                    onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))}
                    autoComplete="tel"
                    inputMode="tel"
                    required
                    placeholder="0803 123 4567"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <Label htmlFor="customer_email">Email</Label>
                  <input
                    id="customer_email"
                    type="email"
                    value={contact.email}
                    onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
                    autoComplete="email"
                    required
                    placeholder="you@example.com"
                    className={fieldClass}
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">For your receipt. You can track your order with it too.</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border/70 bg-white p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-foreground">Where will you pick it up?</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                We don’t deliver to doorsteps yet. We send your order to the pickup point in your town (usually where
                the vehicles stop) and call you when it arrives.
              </p>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {noTowns ? (
                  <>
                    <div className="sm:col-span-2">
                      <Label htmlFor="town">Your town and state</Label>
                      <input
                        id="town"
                        value={townText}
                        onChange={(e) => setTownText(e.target.value)}
                        required
                        maxLength={200}
                        placeholder="e.g. Ogbomosho, Oyo State"
                        className={fieldClass}
                      />
                    </div>
                    <div className="flex items-start gap-3 rounded-xl bg-brand-50 px-4 py-3.5 text-sm text-brand-900 sm:col-span-2">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" />
                      <p>
                        After you order, we’ll call you to agree the pickup point in your town and the transport fee, which you
                        pay with your order.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                <div>
                  <Label htmlFor="state">State</Label>
                  <select
                    id="state"
                    value={selectedStateId || ""}
                    onChange={(e) => setSelectedStateId(e.target.value ? Number(e.target.value) : null)}
                    className={fieldClass}
                    required
                  >
                    <option value="">Select a state</option>
                    {states.map((state) => (
                      <option key={state.id} value={state.id}>
                        {state.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="location">Town</Label>
                  <select
                    id="location"
                    value={selectedLocationId || ""}
                    onChange={(e) => setSelectedLocationId(e.target.value ? Number(e.target.value) : null)}
                    className={fieldClass}
                    required
                    disabled={!selectedStateId || locations.length === 0}
                  >
                    <option value="">{selectedStateId ? "Select your town" : "Choose a state first"}</option>
                    {locations.map((location) => (
                      <option key={location.id} value={location.id}>
                        {location.name} · {deliveryLabel(location.delivery_fee)}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedLocation ? (
                  <div className="flex items-start gap-3 rounded-xl bg-brand-50 px-4 py-3.5 text-sm text-brand-900 sm:col-span-2">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" />
                    <div>
                      <p>
                        Pickup in <span className="font-semibold capitalize">{selectedLocation.name}</span>,{" "}
                        {selectedLocation.state.name} ·{" "}
                        <span className="font-semibold">{deliveryLabel(selectedLocation.delivery_fee)}</span>
                      </p>
                      {selectedLocation.pickup_point ? (
                        <p className="mt-1 text-brand-800/80">Collect at: {selectedLocation.pickup_point}</p>
                      ) : null}
                    </div>
                  </div>
                ) : null}
                  </>
                )}

                <div className="sm:col-span-2">
                  <Label htmlFor="notes">
                    Anything we should know? <span className="font-normal text-muted-foreground">(optional)</span>
                  </Label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    className={`${fieldClass} h-auto py-3`}
                    placeholder="e.g. Call this other number when it arrives: 0803 000 0000"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border/70 bg-white p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-foreground">How would you like to pay?</h2>
              <div className="mt-5 grid gap-3" role="radiogroup" aria-label="Payment method">
                {options === null ? (
                  <div className="h-24 animate-pulse rounded-xl bg-muted" />
                ) : (
                  (
                    [
                      { key: "manual", icon: Landmark, ...options.manual },
                      { key: "paystack", icon: CreditCard, ...options.paystack },
                    ] as const
                  ).map((opt) => {
                    const selected = method === opt.key
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={!opt.enabled}
                        onClick={() => setMethod(opt.key)}
                        className={cn(
                          "flex items-start gap-4 rounded-xl border-2 p-4 text-left transition",
                          selected ? "border-brand-600 bg-brand-50" : "border-border hover:border-brand-300",
                          !opt.enabled && "cursor-not-allowed opacity-60 hover:border-border"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2",
                            selected ? "border-brand-600" : "border-input"
                          )}
                        >
                          {selected ? <span className="size-2.5 rounded-full bg-brand-600" /> : null}
                        </span>
                        <opt.icon className="mt-0.5 size-5 shrink-0 text-brand-700" />
                        <span className="flex-1">
                          <span className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
                            {opt.label}
                            {!opt.enabled ? (
                              <span className="rounded-full bg-harvest-100 px-2 py-0.5 text-[11px] font-semibold text-harvest-700">
                                {opt.key === "paystack" ? "Coming soon" : "Unavailable"}
                              </span>
                            ) : opt.key === "manual" ? (
                              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-800">No fee</span>
                            ) : null}
                          </span>
                          <span className="mt-0.5 block text-sm text-muted-foreground">{opt.description}</span>
                        </span>
                      </button>
                    )
                  })
                )}
                {options && !options.manual.enabled && !options.paystack.enabled ? (
                  <p className="rounded-xl bg-harvest-100 px-4 py-3 text-sm text-harvest-700">
                    We’re not taking payments online just yet. Please check back soon.
                  </p>
                ) : null}
              </div>
            </div>

            <Button type="submit" className="h-12 w-full rounded-full text-base" size="lg" disabled={loading || !method}>
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Placing your order…
                </>
              ) : (
                <>
                  <Lock className="size-4" />
                  {method === "manual"
                    ? `Place order · ${formatNaira(amountToPay)}`
                    : `Place order & pay · ${formatNaira(amountToPay)}`}
                </>
              )}
            </Button>
          </form>

          <aside className="rounded-2xl border border-border/70 bg-white p-6 lg:sticky lg:top-24">
            <h2 className="font-display text-xl font-semibold text-foreground">Your order</h2>
            <ul className="mt-5 space-y-3">
              {state.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate capitalize">
                    <span className="font-semibold tabular-nums text-brand-700">{item.quantity}×</span> {item.name}
                  </span>
                  <span className="shrink-0 tabular-nums">{formatNaira(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-5 space-y-3 border-t border-border pt-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="tabular-nums">{formatNaira(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Delivery to pickup point</dt>
                <dd className="tabular-nums">
                  {selectedLocation ? (
                    deliveryLabel(selectedLocation.delivery_fee)
                  ) : noTowns ? (
                    <span className="text-muted-foreground">Agreed by phone</span>
                  ) : (
                    <span className="text-muted-foreground">Choose a town</span>
                  )}
                </dd>
              </div>
              {method === "paystack" && (currentQuote?.passes_fee_to_customer || !currentQuote) ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">
                    Payment fee
                    <span className="block text-xs">Charged by Paystack, our payment provider</span>
                  </dt>
                  <dd className="tabular-nums">
                    {currentQuote ? formatNaira(paymentFee) : <span className="text-muted-foreground">Calculating…</span>}
                  </dd>
                </div>
              ) : null}
            </dl>
            <div className="mt-5 flex items-baseline justify-between border-t border-border pt-5">
              <span className="font-semibold">Total to pay</span>
              <span className="text-2xl font-bold tracking-tight tabular-nums text-brand-900">{formatNaira(amountToPay)}</span>
            </div>
            {method === "paystack" ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Card payments from outside Nigeria may cost slightly more; Paystack shows the exact amount before you pay.
              </p>
            ) : method === "manual" ? (
              <p className="mt-3 text-xs text-muted-foreground">
                After placing your order you’ll see our account details. Transfer this exact amount, then upload your receipt.
              </p>
            ) : null}
          </aside>
        </div>
    </main>
  )
}

