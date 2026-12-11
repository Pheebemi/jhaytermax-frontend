"use client"

import Link from "next/link"
import { ArrowRight, Lock, Minus, Plus, ShoppingBasket, Trash2 } from "lucide-react"

import { useCart } from "@/components/cart-context"
import { ProductImage } from "@/components/product-card"
import { Button } from "@/components/ui/button"
import { formatNaira } from "@/lib/currency"

export default function CartPage() {
  const { state, setQuantity, removeItem, subtotal, clear, count } = useCart()
  const hasItems = state.items.length > 0

  if (!hasItems) {
    return (
      <main className="mx-auto max-w-xl px-5 py-24 text-center sm:px-6">
        <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <ShoppingBasket className="size-9" />
        </span>
        <h1 className="mt-6 font-display text-4xl font-semibold text-brand-950">Your basket is empty</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Fresh grains, tubers and produce are waiting. Let’s fill it up.
        </p>
        <Button asChild size="lg" className="mt-8 rounded-full px-8">
          <Link href="/products">
            Start shopping
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-6xl px-5 pt-8 sm:px-6 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold text-brand-950 sm:text-5xl">Your basket</h1>
          <p className="mt-2 text-muted-foreground">
            {count} item{count === 1 ? "" : "s"} ready for checkout
          </p>
        </div>
        <Link href="/products" className="text-sm font-semibold text-brand-700 hover:text-brand-900">
          ← Continue shopping
        </Link>
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <section aria-label="Cart items">
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border/70 bg-white">
            {state.items.map((item) => (
              <li key={item.id} className="flex gap-4 p-4 sm:gap-5 sm:p-5">
                <Link href={`/product/?id=${item.id}`} className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-brand-50 sm:size-28">
                  <ProductImage src={item.image} alt={item.name} sizes="112px" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/product/?id=${item.id}`} className="font-display text-lg font-semibold capitalize text-foreground hover:text-brand-700">
                        {item.name}
                      </Link>
                      {item.metric ? <p className="text-sm capitalize text-muted-foreground">{item.metric}</p> : null}
                    </div>
                    <p className="shrink-0 font-semibold tabular-nums text-brand-900">
                      {formatNaira(item.price * item.quantity)}
                    </p>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                    <div className="flex h-10 items-center rounded-full border border-border" role="group" aria-label={`Quantity of ${item.name}`}>
                      <button
                        type="button"
                        className="flex size-10 items-center justify-center rounded-full text-foreground/70 hover:text-brand-900"
                        onClick={() => setQuantity(item.id, Math.max(0, item.quantity - 1))}
                        aria-label="Decrease quantity"
                      >
                        <Minus className="size-4" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        className="flex size-10 items-center justify-center rounded-full text-foreground/70 hover:text-brand-900"
                        onClick={() => setQuantity(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="hidden text-xs text-muted-foreground sm:inline">{formatNaira(item.price)} each</span>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm text-muted-foreground transition hover:text-destructive"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="size-4" />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Remove everything from your basket?")) clear()
            }}
            className="mt-4 text-sm text-muted-foreground underline-offset-4 hover:text-destructive hover:underline"
          >
            Empty basket
          </button>
        </section>

        <aside className="rounded-2xl border border-border/70 bg-white p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-semibold text-foreground">Order summary</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal ({count} item{count === 1 ? "" : "s"})</dt>
              <dd className="font-medium tabular-nums">{formatNaira(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery to pickup point</dt>
              <dd className="text-muted-foreground">Calculated at checkout</dd>
            </div>
          </dl>
          <div className="mt-5 flex items-baseline justify-between border-t border-border pt-5">
            <span className="font-semibold">Estimated total</span>
            <span className="text-2xl font-bold tracking-tight tabular-nums text-brand-900">{formatNaira(subtotal)}</span>
          </div>
          <Button asChild size="lg" className="mt-6 h-12 w-full rounded-full text-base">
            <Link href="/checkout">
              Checkout
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5" /> Secure payment with Paystack
          </p>
        </aside>
      </div>
    </main>
  )
}
