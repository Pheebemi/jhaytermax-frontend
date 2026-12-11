"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import {
  ArrowRight,
  BadgeCheck,
  HandCoins,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  Truck,
} from "lucide-react"

import { BrandPattern, FullLogo } from "@/components/brand"
import { ProductCard, ProductCardSkeleton, ProductImage } from "@/components/product-card"
import { Button } from "@/components/ui/button"
import { fetchCategories, fetchProducts, type Category, type Product } from "@/lib/auth"
import { formatNaira } from "@/lib/currency"

const promises = [
  {
    title: "Straight from the source",
    description: "We buy directly from farmers and co-operatives, so produce reaches you fresher and without the middlemen mark-up.",
    icon: Sprout,
  },
  {
    title: "Checked before it ships",
    description: "Every batch is inspected, cleaned and packed with care. If it isn't good enough for our table, it isn't sent to yours.",
    icon: ShieldCheck,
  },
  {
    title: "Fair, upfront pricing",
    description: "The price you see is the price you pay for the goods. The fee to your pickup town is shown clearly at checkout, before you commit.",
    icon: HandCoins,
  },
]

const steps = [
  {
    title: "Pick your produce",
    description: "Browse what's in stock today, with live quantities and clear prices.",
    icon: ShoppingBasket,
  },
  {
    title: "Choose your pickup town",
    description: "We send your order to the pickup point in your town, where the vehicles stop. You'll see the fee before you pay.",
    icon: Truck,
  },
  {
    title: "Pay safely, relax",
    description: "Pay securely with Paystack by card, bank transfer or USSD, then track your order.",
    icon: PackageCheck,
  },
]

export default function Home() {
  const router = useRouter()
  const [featured, setFeatured] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState("")

  useEffect(() => {
    fetchProducts()
      .then((data) => setFeatured(Array.isArray(data) ? data.slice(0, 8) : []))
      .catch(() => setFeatured([]))
      .finally(() => setLoading(false))
    fetchCategories()
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setCategories([]))
  }, [])

  const search = (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products")
  }

  return (
    <main>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-harvest-100 blur-3xl" />
        <div className="pointer-events-none absolute -left-32 top-40 size-[380px] rounded-full bg-brand-100/70 blur-3xl" />
        <BrandPattern className="opacity-[0.045] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" size={480} />

        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-16">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <p className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
              <span className="size-1.5 rounded-full bg-brand-500" />
              Farm-fresh · Pickup in towns across Nigeria
            </p>

            <h1 className="mt-6 font-display text-[2.75rem] font-semibold leading-[1.05] text-brand-950 sm:text-6xl lg:text-[4.25rem]">
              Fresh from the farm.{" "}
              <span className="relative italic text-brand-700 sm:whitespace-nowrap">
                Ready in your town.
                <svg aria-hidden viewBox="0 0 300 12" className="absolute -bottom-2 left-0 h-3 w-full text-harvest-500" preserveAspectRatio="none">
                  <path d="M2 9c60-6 140-8 296-4" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-relaxed text-foreground/70">
              Rice, grains, tubers and fresh produce from farmers we know by name. Better quality, fairer prices, and
              no running around the market.
            </p>

            <form onSubmit={search} className="mt-8 flex max-w-lg items-center gap-2 rounded-full border border-border bg-white p-1.5 pl-5 shadow-[0_10px_30px_-15px_rgba(20,60,40,0.35)] focus-within:border-brand-500" role="search">
              <Search className="size-5 shrink-0 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="What are you shopping for today?"
                aria-label="Search products"
                className="h-11 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground/70"
              />
              <Button type="submit" className="h-11 shrink-0 rounded-full px-5 sm:px-6">
                Search
              </Button>
            </form>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-foreground/70">
              <span className="inline-flex items-center gap-2"><BadgeCheck className="size-4 text-brand-600" /> Quality-checked</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-brand-600" /> Secure payments</span>
              <span className="inline-flex items-center gap-2"><Truck className="size-4 text-brand-600" /> Pickup in your town</span>
            </div>
          </div>

          {/* Today's market board, built from live stock */}
          <div className="relative hidden lg:block animate-in fade-in slide-in-from-bottom-6 duration-1000">
            <div className="absolute -inset-4 rotate-2 rounded-[2.25rem] bg-brand-800" aria-hidden />
            <div className="relative rounded-[2rem] bg-white p-6 shadow-2xl ring-1 ring-black/5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-harvest-700">Today’s market</p>
                  <p className="mt-1 font-display text-2xl font-semibold text-brand-950">Fresh in stock</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-spark opacity-60" />
                    <span className="relative inline-flex size-2 rounded-full bg-spark" />
                  </span>
                  Live
                </span>
              </div>

              <ul className="mt-5 divide-y divide-border">
                {loading
                  ? Array.from({ length: 4 }).map((_, i) => (
                      <li key={i} className="flex items-center gap-4 py-3.5">
                        <div className="size-12 animate-pulse rounded-xl bg-muted" />
                        <div className="h-4 flex-1 animate-pulse rounded bg-muted" />
                      </li>
                    ))
                  : featured.slice(0, 4).map((p) => (
                      <li key={p.id}>
                        <Link href={`/product/?id=${p.id}`} className="group flex items-center gap-4 py-3.5">
                          <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-brand-50">
                            <ProductImage src={p.image} alt="" sizes="48px" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold capitalize text-foreground group-hover:text-brand-700">{p.name}</span>
                            <span className="block text-xs capitalize text-muted-foreground">
                              {p.category?.name ?? "General"} · {p.quantity} available
                            </span>
                          </span>
                          <span className="font-semibold tabular-nums text-brand-900">{formatNaira(Number(p.price))}</span>
                        </Link>
                      </li>
                    ))}
                {!loading && featured.length === 0 ? (
                  <li className="py-8 text-center text-sm text-muted-foreground">Fresh stock is being added. Check back soon.</li>
                ) : null}
              </ul>

              <Link
                href="/products"
                className="mt-4 flex items-center justify-between rounded-2xl bg-brand-900 px-5 py-4 text-cream transition hover:bg-brand-950"
              >
                <span>
                  <span className="block text-sm font-semibold">See the full market</span>
                  <span className="block text-xs text-cream/65">Prices update as stock changes</span>
                </span>
                <ArrowRight className="size-5 text-harvest-300" />
              </Link>
            </div>
            <div className="absolute -bottom-6 -left-8 flex items-center gap-3 rounded-2xl bg-harvest-300 px-4 py-3 text-brand-950 shadow-xl">
              <Sprout className="size-5" />
              <p className="text-sm font-semibold">Sourced straight from farmers</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Categories ---------- */}
      {categories.length > 0 ? (
        <section className="mx-auto max-w-6xl px-5 sm:px-6">
          <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
            <span className="shrink-0 text-sm font-medium text-muted-foreground">Shop by category</span>
            {categories.filter((c) => !c.parent_id).map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${encodeURIComponent(c.slug)}`}
                className="shrink-0 rounded-full border border-border bg-white px-4 py-2 text-sm font-medium capitalize text-foreground/80 transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-900"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* ---------- Featured ---------- */}
      <section className="mx-auto mt-16 max-w-6xl px-5 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">In season now</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-brand-950 sm:text-4xl">Fresh picks for your basket</h2>
          </div>
          <Link href="/products" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-900">
            See everything in stock
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : featured.map((p, i) => <ProductCard key={p.id} product={p} priority={i === 0} />)}
        </div>

        {!loading && featured.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-brand-200 bg-white/60 p-10 text-center">
            <p className="font-display text-xl font-semibold text-brand-900">Fresh stock is on its way</p>
            <p className="mt-2 text-sm text-muted-foreground">We’re restocking right now. Check back shortly.</p>
          </div>
        ) : null}
      </section>

      {/* ---------- Why us ---------- */}
      <section id="why-jhaytermax" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">Why Jhaytermax</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-brand-950 sm:text-4xl">
            Good food shouldn’t be a gamble.
          </h2>
          <p className="mt-4 text-lg text-foreground/70">
            We do the sourcing, checking and logistics, so every order arrives the way it should.
          </p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {promises.map(({ title, description, icon: Icon }) => (
            <div key={title} className="rounded-2xl border border-border/70 bg-white p-7 transition hover:border-brand-200">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <Icon className="size-6" />
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold text-foreground">{title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how-it-works" className="mx-auto mt-28 max-w-6xl scroll-mt-24 px-5 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-brand-950 px-6 py-14 text-cream sm:px-12">
          <BrandPattern onDark className="opacity-[0.06]" size={420} />
          <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-brand-700/60 blur-3xl" />
          <div className="relative grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-300">How it works</p>
              <h2 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl">
                Three steps from our farms to your kitchen.
              </h2>
              <p className="mt-4 text-cream/70">No haggling, no guesswork. Just good produce, waiting for you in your town.</p>
              <Button asChild size="lg" className="mt-8 rounded-full bg-harvest-300 px-7 text-brand-950 hover:bg-harvest-500">
                <Link href="/products">
                  Start shopping
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
            <ol className="grid gap-4">
              {steps.map(({ title, description, icon: Icon }, i) => (
                <li key={title} className="flex gap-5 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                  <span className="font-display text-4xl font-semibold leading-none text-harvest-300/90">0{i + 1}</span>
                  <div>
                    <h3 className="flex items-center gap-2 text-lg font-semibold">
                      <Icon className="size-4 text-harvest-300" />
                      {title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-cream/70">{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ---------- Closing CTA ---------- */}
      <section className="mx-auto mt-28 max-w-3xl px-5 text-center sm:px-6">
        <FullLogo className="mx-auto mb-8 w-44 sm:w-52" />
        <h2 className="font-display text-3xl font-semibold text-brand-950 sm:text-4xl">
          Stock up the easy way.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-foreground/70">
          Create a free account to order and follow every order from payment to pickup.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="rounded-full px-7">
            <Link href="/signup">Create free account</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full px-7">
            <Link href="/products">Browse first</Link>
          </Button>
        </div>
      </section>
    </main>
  )
}
