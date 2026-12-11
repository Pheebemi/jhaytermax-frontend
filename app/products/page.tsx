"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useState } from "react"
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react"

import { ProductCard, ProductCardSkeleton } from "@/components/product-card"
import { Button } from "@/components/ui/button"
import { fetchCategories, fetchProducts, type Category, type Product } from "@/lib/auth"
import { cn } from "@/lib/utils"

const sorts = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
] as const

type SortValue = (typeof sorts)[number]["value"]

function ProductsView() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const q = params.get("q") ?? ""
  const categoryParam = params.get("category") ?? ""
  const subParam = params.get("sub") ?? ""
  const sort = (params.get("sort") as SortValue) || "newest"

  const [items, setItems] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState(q)

  useEffect(() => setDraft(q), [q])

  const load = () => {
    setLoading(true)
    setError(null)
    fetchProducts()
      .then((data) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => setError(err?.message || "We couldn't load products."))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    fetchCategories()
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setCategories([]))
  }, [])

  const updateParams = (next: Record<string, string | null>) => {
    const sp = new URLSearchParams(params.toString())
    Object.entries(next).forEach(([k, v]) => (v ? sp.set(k, v) : sp.delete(k)))
    const qs = sp.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  // Search as you type, with a short pause so the URL isn't rewritten on every key.
  useEffect(() => {
    if (draft === q) return
    const t = setTimeout(() => updateParams({ q: draft.trim() || null }), 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft])

  // Main categories are the first row of chips; picking one shows its sub-categories (varieties).
  const mains = useMemo(() => categories.filter((c) => !c.parent_id), [categories])
  const linked = categories.find((c) => c.slug === categoryParam)
  // An old-style link straight to a sub-category (?category=rice-ofada) still works.
  const activeMain = linked?.parent_id ? categories.find((c) => c.id === linked.parent_id) : linked
  const category = activeMain?.slug ?? categoryParam
  const sub = linked?.parent_id ? linked.slug : subParam
  const subs = activeMain?.children ?? []
  const activeSub = subs.find((c) => c.slug === sub)

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = items.filter((p) => {
      if (sub && p.category?.slug !== sub) return false
      if (category && p.category?.slug !== category && p.category?.parent?.slug !== category) return false
      if (!needle) return true
      return [p.name, p.description, p.category?.name, p.category?.parent?.name].some((f) => f?.toLowerCase().includes(needle))
    })
    const sorted = [...list]
    if (sort === "price-asc") sorted.sort((a, b) => Number(a.price) - Number(b.price))
    if (sort === "price-desc") sorted.sort((a, b) => Number(b.price) - Number(a.price))
    if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name))
    return sorted
  }, [items, q, category, sub, sort])

  const activeCategory = activeMain
  const filtersOn = Boolean(q || category || sub)

  return (
    <main className="mx-auto max-w-6xl px-5 pb-10 pt-8 sm:px-6 sm:pt-12">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">The market</p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-brand-950 sm:text-5xl">
          {activeCategory ? (
            <span className="capitalize">
              {activeCategory.name}
              {activeSub ? <span className="text-brand-700"> · {activeSub.name}</span> : null}
            </span>
          ) : (
            "Everything in stock"
          )}
        </h1>
        <p className="mt-3 text-lg text-foreground/70">
          Live quantities, honest prices. Add what you need and we’ll handle the rest.
        </p>
      </header>

      {/* Toolbar */}
      <div className="sticky top-16 z-30 -mx-5 mt-8 border-b border-border/60 bg-cream/90 px-5 py-4 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <label className="flex h-11 flex-1 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm transition focus-within:border-brand-500 focus-within:ring-3 focus-within:ring-brand-100">
            <Search className="size-4 text-muted-foreground" />
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Search by name or description"
              aria-label="Search products"
              className="w-full bg-transparent outline-none placeholder:text-muted-foreground/70"
            />
            {draft ? (
              <button type="button" onClick={() => setDraft("")} aria-label="Clear search" className="rounded-full p-1 text-muted-foreground hover:bg-muted">
                <X className="size-4" />
              </button>
            ) : null}
          </label>
          <label className="flex h-11 items-center gap-2 rounded-full border border-border bg-white pl-4 pr-2 text-sm">
            <SlidersHorizontal className="size-4 text-muted-foreground" />
            <span className="sr-only">Sort by</span>
            <select
              value={sort}
              onChange={(e) => updateParams({ sort: e.target.value === "newest" ? null : e.target.value })}
              className="h-full cursor-pointer bg-transparent pr-2 font-medium outline-none"
            >
              {sorts.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-3 flex items-center gap-2 overflow-x-auto scrollbar-none">
          {[{ id: 0, name: "All", slug: "" }, ...mains].map((c) => {
            const active = c.slug === category
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => updateParams({ category: c.slug || null, sub: null })}
                aria-pressed={active}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium capitalize transition",
                  active
                    ? "border-brand-700 bg-brand-700 text-cream"
                    : "border-border bg-white text-foreground/75 hover:border-brand-500 hover:text-brand-900"
                )}
              >
                {c.name}
              </button>
            )
          })}
        </div>

        {subs.length > 0 ? (
          <div className="mt-2 flex items-center gap-2 overflow-x-auto scrollbar-none" aria-label={`${activeMain?.name} varieties`}>
            <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Variety</span>
            {[{ id: 0, name: `All ${activeMain?.name ?? ""}`, slug: "" }, ...subs].map((c) => {
              const active = c.slug === (activeSub?.slug ?? "")
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => updateParams({ category: category || null, sub: c.slug || null })}
                  aria-pressed={active}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1 text-[13px] font-medium capitalize transition",
                    active ? "bg-harvest-300 text-brand-950" : "bg-white/70 text-foreground/70 ring-1 ring-border hover:text-brand-900 hover:ring-brand-500"
                  )}
                >
                  {c.name}
                </button>
              )
            })}
          </div>
        ) : null}
      </div>

      {/* Results */}
      <div className="mt-6 flex items-center justify-between text-sm text-muted-foreground">
        <p aria-live="polite">
          {loading ? "Loading products…" : `${visible.length} product${visible.length === 1 ? "" : "s"}`}
          {q && !loading ? <> matching <span className="font-semibold text-foreground">“{q}”</span></> : null}
        </p>
        {filtersOn ? (
          <button
            type="button"
            onClick={() => {
              setDraft("")
              updateParams({ q: null, category: null, sub: null })
            }}
            className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:text-brand-900"
          >
            <RotateCcw className="size-3.5" />
            Clear filters
          </button>
        ) : null}
      </div>

      {error ? (
        <div className="mt-6 flex flex-col items-start gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-foreground">We couldn’t load the market right now.</p>
            <p className="text-sm text-muted-foreground">Check your connection and try again.</p>
          </div>
          <Button variant="outline" className="rounded-full" onClick={load}>
            Try again
          </Button>
        </div>
      ) : null}

      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : visible.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 2} />)}
      </div>

      {!loading && !error && visible.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-brand-200 bg-white/60 px-6 py-14 text-center">
          <p className="font-display text-2xl font-semibold text-brand-900">
            {filtersOn ? "Nothing matches that yet" : "Fresh stock is on its way"}
          </p>
          <p className="mx-auto mt-2 max-w-sm text-muted-foreground">
            {filtersOn
              ? "Try a different word, or browse all categories to see what's in season."
              : "We're restocking right now. Check back shortly."}
          </p>
          {filtersOn ? (
            <Button
              className="mt-6 rounded-full"
              onClick={() => {
                setDraft("")
                updateParams({ q: null, category: null })
              }}
            >
              Show all products
            </Button>
          ) : null}
        </div>
      ) : null}
    </main>
  )
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto grid max-w-6xl gap-5 px-5 pt-40 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </main>
      }
    >
      <ProductsView />
    </Suspense>
  )
}
