"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { ChevronRight, Minus, PackageCheck, Plus, ShieldCheck, ShoppingBasket, Truck } from "lucide-react"
import { toast } from "sonner"

import { useCart } from "@/components/cart-context"
import { ProductGallery } from "@/components/product-gallery"
import { LOW_STOCK, ProductCard, toCartItem } from "@/components/product-card"
import { Button } from "@/components/ui/button"
import { formatNaira } from "@/lib/currency"
import { categoryLabel, fetchProduct, fetchProducts, productPhotos, type Product } from "@/lib/auth"
import { cn } from "@/lib/utils"

/** The main category a product belongs to (its own, or its sub-category's parent). */
const familyId = (p: Product) => p.category?.parent?.id ?? p.category?.id ?? null

const assurances = [
  { icon: ShieldCheck, title: "Quality-checked", text: "Inspected and packed before it leaves us." },
  { icon: Truck, title: "Sent to your town", text: "Pick up where the vehicles stop. Fee shown at checkout." },
  { icon: PackageCheck, title: "Simple payment", text: "Pay by bank transfer and upload your receipt." },
]

// Product pages live at /product/?id=123 so the shop can be hosted as plain files.
export default function ProductDetailPage() {
  return (
    <Suspense fallback={<main className="mx-auto min-h-[60vh] max-w-6xl px-5 pt-10 sm:px-6" />}>
      <ProductFromQuery />
    </Suspense>
  )
}

function ProductFromQuery() {
  const id = useSearchParams().get("id") ?? ""
  // Keyed by id so moving to a related product starts fresh (loading state, quantity).
  return <ProductDetail key={id} id={id} />
}

function ProductDetail({ id }: { id: string }) {
  const router = useRouter()
  const { addItem, quantityOf } = useCart()
  const [product, setProduct] = useState<Product | null>(null)
  const [related, setRelated] = useState<Product[]>([])
  const [varieties, setVarieties] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [qty, setQty] = useState(1)

  useEffect(() => {
    const request = /^\d+$/.test(id) ? fetchProduct(id) : Promise.reject(new Error("We couldn't find that product."))
    request
      .then((data) => {
        setProduct(data)
        return fetchProducts().then((all) => {
          const others = all.filter((p) => p.id !== data.id)
          const family = familyId(data)
          // Other varieties of the same product: same main category, sorted by sub-category.
          setVarieties(
            family === null
              ? []
              : others
                  .filter((p) => familyId(p) === family)
                  .sort((a, b) => categoryLabel(a.category).localeCompare(categoryLabel(b.category)))
                  .slice(0, 8)
          )
          setRelated(
            others
              .sort((a, b) => Number(familyId(b) === family) - Number(familyId(a) === family))
              .slice(0, 4)
          )
        })
      })
      .catch((err) => setError(err?.message || "We couldn't load this product."))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <main className="mx-auto grid max-w-6xl gap-10 px-5 pt-12 sm:px-6 md:grid-cols-2">
        <div className="aspect-square animate-pulse rounded-[2rem] bg-muted" />
        <div className="space-y-4 pt-4">
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-muted" />
          <div className="h-20 w-full animate-pulse rounded bg-muted" />
          <div className="h-12 w-40 animate-pulse rounded-full bg-muted" />
        </div>
      </main>
    )
  }

  if (error || !product) {
    return (
      <main className="mx-auto max-w-xl px-5 py-24 text-center sm:px-6">
        <p className="font-display text-3xl font-semibold text-brand-950">We can’t find that product</p>
        <p className="mt-3 text-muted-foreground">It may have sold out or been removed. There’s plenty more in the market.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button variant="outline" className="rounded-full" onClick={() => router.back()}>
            Go back
          </Button>
          <Button asChild className="rounded-full">
            <Link href="/products">Browse products</Link>
          </Button>
        </div>
      </main>
    )
  }

  const stock = Number(product.quantity)
  const soldOut = stock <= 0
  const inCart = quantityOf(String(product.id))
  const maxQty = Math.max(1, stock - inCart)

  const handleAdd = () => {
    addItem(toCartItem(product), qty)
    toast.success(`${qty} × ${product.name} added to your cart`, {
      action: { label: "View cart", onClick: () => router.push("/cart") },
    })
    setQty(1)
  }

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 sm:px-6 sm:pt-10">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-brand-800">Home</Link>
        <ChevronRight className="size-3.5" />
        <Link href="/products" className="hover:text-brand-800">Shop</Link>
        {product.category?.parent ? (
          <>
            <ChevronRight className="size-3.5" />
            <Link href={`/products?category=${product.category.parent.slug}`} className="capitalize hover:text-brand-800">
              {product.category.parent.name}
            </Link>
          </>
        ) : null}
        {product.category ? (
          <>
            <ChevronRight className="size-3.5" />
            <Link
              href={
                product.category.parent
                  ? `/products?category=${product.category.parent.slug}&sub=${product.category.slug}`
                  : `/products?category=${product.category.slug}`
              }
              className="capitalize hover:text-brand-800"
            >
              {product.category.name}
            </Link>
          </>
        ) : null}
      </nav>

      <div className="mt-6 grid gap-10 md:grid-cols-2 lg:gap-16">
        <ProductGallery photos={productPhotos(product)} name={product.name} />

        <div className="flex flex-col">
          {product.category ? (
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">{categoryLabel(product.category)}</p>
          ) : null}
          <h1 className="mt-2 font-display text-4xl font-semibold capitalize leading-tight text-brand-950 sm:text-5xl">
            {product.name}
          </h1>
          <p className="mt-5 text-3xl font-bold tracking-tight tabular-nums text-brand-800">
            {formatNaira(Number(product.price))}
          </p>

          <p className="mt-2 text-sm">
            {soldOut ? (
              <span className="font-medium text-destructive">Sold out. Restocking soon.</span>
            ) : stock <= LOW_STOCK ? (
              <span className="font-medium text-harvest-700">Only {stock} left. Order soon.</span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-brand-700">
                <span className="size-2 rounded-full bg-brand-500" /> In stock · {stock} available
              </span>
            )}
          </p>

          {product.description ? (
            <p className="mt-6 text-lg leading-relaxed text-foreground/75">{product.description}</p>
          ) : null}

          {varieties.length > 0 ? (
            <div className="mt-6">
              <p className="text-sm font-semibold text-foreground">Other varieties</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {varieties.map((v) => (
                  <Link
                    key={v.id}
                    href={`/product/?id=${v.id}`}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-sm transition hover:border-brand-500 hover:bg-brand-50",
                      Number(v.quantity) <= 0 ? "border-dashed border-border text-muted-foreground" : "border-border bg-white"
                    )}
                  >
                    <span className="font-medium capitalize">{v.category?.parent ? v.category.name : v.name}</span>
                    <span className="ml-1.5 tabular-nums text-muted-foreground">{formatNaira(Number(v.price))}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="flex h-12 items-center rounded-full border border-border bg-white" role="group" aria-label="Quantity">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1 || soldOut}
                className="flex size-12 items-center justify-center rounded-full text-foreground/70 hover:text-brand-900 disabled:opacity-30"
                aria-label="Decrease quantity"
              >
                <Minus className="size-4" />
              </button>
              <span className="w-10 text-center text-base font-semibold tabular-nums" aria-live="polite">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                disabled={qty >= maxQty || soldOut}
                className="flex size-12 items-center justify-center rounded-full text-foreground/70 hover:text-brand-900 disabled:opacity-30"
                aria-label="Increase quantity"
              >
                <Plus className="size-4" />
              </button>
            </div>
            <Button size="lg" className="h-12 flex-1 rounded-full px-8 text-base sm:flex-none" onClick={handleAdd} disabled={soldOut || inCart >= stock}>
              <ShoppingBasket className="size-5" />
              Add to cart · {formatNaira(Number(product.price) * qty)}
            </Button>
          </div>
          {inCart ? (
            <p className="mt-3 text-sm text-muted-foreground">
              You already have {inCart} in your cart.{" "}
              <Link href="/cart" className="font-semibold text-brand-700 hover:underline">Review cart</Link>
            </p>
          ) : null}

          <ul className="mt-10 grid gap-4 border-t border-border pt-8 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
            {assurances.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <Icon className="mt-0.5 size-5 shrink-0 text-brand-600" />
                <div>
                  <p className="text-sm font-semibold text-foreground">{title}</p>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-24">
          <h2 className="font-display text-3xl font-semibold text-brand-950">You might also like</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  )
}
