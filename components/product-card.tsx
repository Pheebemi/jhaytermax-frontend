"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Check, Plus } from "lucide-react"

import { LogoMark } from "@/components/brand"
import { toast } from "sonner"

import { useCart } from "@/components/cart-context"
import { formatNaira } from "@/lib/currency"
import type { Product } from "@/lib/auth"
import { cn } from "@/lib/utils"

export const LOW_STOCK = 20

export function toCartItem(product: Product) {
  return {
    id: String(product.id),
    name: product.name,
    price: Number(product.price),
    metric: product.category?.name ?? "General",
    image: product.image,
    note: product.category?.name,
  }
}

export function ProductImage({
  src,
  alt,
  sizes,
  priority,
  className,
  unoptimized,
}: {
  src?: string | null
  alt: string
  sizes: string
  priority?: boolean
  className?: string
  /** For local previews (blob: URLs) that Next's image optimiser can't fetch. */
  unoptimized?: boolean
}) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-brand-50 to-harvest-100 text-brand-700/60">
        <LogoMark className="w-1/4 max-w-20 opacity-35 grayscale-[30%]" />
        <span className="text-xs font-medium">Photo coming soon</span>
      </div>
    )
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={unoptimized || src.startsWith("blob:") || src.startsWith("data:")}
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  )
}

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const { addItem, quantityOf } = useCart()
  const router = useRouter()
  const inCart = quantityOf(String(product.id))
  const soldOut = Number(product.quantity) <= 0
  const lowStock = !soldOut && Number(product.quantity) <= LOW_STOCK
  const href = `/product/?id=${product.id}`

  const handleAdd = () => {
    addItem(toCartItem(product))
    toast.success(`${product.name} added to your cart`, {
      action: { label: "View cart", onClick: () => router.push("/cart") },
    })
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-white transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-[0_18px_40px_-20px_rgba(20,60,40,0.35)]">
      <Link href={href} className="relative block aspect-[4/3] overflow-hidden bg-brand-50" tabIndex={-1}>
        <ProductImage
          src={product.image}
          alt={product.name}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          priority={priority}
          className="transition duration-500 group-hover:scale-[1.04]"
        />
        {product.category ? (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-brand-800 backdrop-blur">
            {product.category.name}
          </span>
        ) : null}
        {soldOut ? (
          <span className="absolute right-3 top-3 rounded-full bg-ribbon px-2.5 py-1 text-[11px] font-semibold text-white">
            Sold out
          </span>
        ) : lowStock ? (
          <span className="absolute right-3 top-3 rounded-full bg-harvest-300 px-2.5 py-1 text-[11px] font-semibold text-brand-950">
            Only {product.quantity} left
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link href={href} className="font-display text-lg font-semibold capitalize leading-snug text-foreground hover:text-brand-700">
          {product.name}
        </Link>
        {product.description ? (
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-lg font-semibold tabular-nums text-brand-900">{formatNaira(Number(product.price))}</p>
            <p className="text-xs text-muted-foreground">
              {soldOut ? "Restocking soon" : `${product.quantity} in stock`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40",
              inCart
                ? "bg-brand-100 text-brand-900 hover:bg-brand-200"
                : "bg-brand-700 text-cream hover:bg-brand-800"
            )}
            aria-label={`Add ${product.name} to cart`}
          >
            {inCart ? <Check className="size-4" /> : <Plus className="size-4" />}
            {inCart ? `In cart · ${inCart}` : "Add"}
          </button>
        </div>
      </div>
    </article>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/70 bg-white">
      <div className="aspect-[4/3] animate-pulse bg-muted" />
      <div className="space-y-3 p-4">
        <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="flex items-end justify-between pt-3">
          <div className="h-6 w-24 animate-pulse rounded bg-muted" />
          <div className="h-10 w-20 animate-pulse rounded-full bg-muted" />
        </div>
      </div>
    </div>
  )
}
