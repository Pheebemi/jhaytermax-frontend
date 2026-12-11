"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useState } from "react"
import { ImagePlus, Images, Loader2, Plus, Search, Star, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { adminCard, adminField, AdminPageHeader, useEscape } from "@/components/admin/admin-shell"
import { ProductImage } from "@/components/product-card"
import { Button } from "@/components/ui/button"
import {
  addProductPhoto,
  categoryLabel,
  createCategory,
  createProduct,
  makeMainPhoto,
  removeProductPhoto,
  deleteProduct,
  fetchCategories,
  fetchProducts,
  updateProduct,
  type Category,
  type Product,
} from "@/lib/auth"
import { formatNaira } from "@/lib/currency"
import { formatBytes, prepareProductImage } from "@/lib/image-prep"
import { cn } from "@/lib/utils"

const LOW = 10
const MAX_EXTRA_PHOTOS = 8

/** Category <option>s grouped as "Rice", "  Rice › Ofada", "  Rice › Basmati"… */
function CategoryOptions({ categories }: { categories: Category[] }) {
  const mains = categories.filter((c) => !c.parent_id).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <>
      {mains.map((m) => [
        <option key={m.id} value={m.id}>
          {m.name}
        </option>,
        ...[...(m.children ?? [])]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((c) => (
            <option key={c.id} value={c.id}>
              {`\u00a0\u00a0${m.name} › ${c.name}`}
            </option>
          )),
      ])}
    </>
  )
}

/** Extra slideshow photos: saved ones (existing product) and ones queued for a new product. */
function MorePhotos({
  product,
  onChanged,
  queued,
  setQueued,
}: {
  product: Product | null
  onChanged: (p: Product) => void
  queued: File[]
  setQueued: (f: File[]) => void
}) {
  const [busy, setBusy] = useState<string | null>(null)
  const saved = product?.images ?? []
  const count = saved.length + queued.length
  const [queuedUrls, setQueuedUrls] = useState<string[]>([])

  useEffect(() => {
    const urls = queued.map((f) => URL.createObjectURL(f))
    setQueuedUrls(urls)
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [queued])

  const pick = async (files: FileList | null) => {
    if (!files?.length) return
    const room = MAX_EXTRA_PHOTOS - count
    const chosen = Array.from(files).slice(0, Math.max(0, room))
    if (files.length > room) toast.message(`Up to ${MAX_EXTRA_PHOTOS} extra photos per product.`)
    setBusy("adding")
    try {
      const prepared: File[] = []
      for (const f of chosen) prepared.push((await prepareProductImage(f)).file)
      if (product) {
        let latest = product
        for (const f of prepared) latest = await addProductPhoto(product.id, f)
        onChanged(latest)
        toast.success(`${prepared.length} photo${prepared.length === 1 ? "" : "s"} added`)
      } else {
        setQueued([...queued, ...prepared])
      }
    } catch (err) {
      toast.error("Couldn't add photo", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setBusy(null)
    }
  }

  const act = async (key: string, fn: () => Promise<Product>, done: string) => {
    setBusy(key)
    try {
      onChanged(await fn())
      toast.success(done)
    } catch (err) {
      toast.error("Couldn't update photos", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-sm font-medium">
          <Images className="size-4 text-muted-foreground" /> More photos <span className="font-normal text-muted-foreground">({count}/{MAX_EXTRA_PHOTOS})</span>
        </span>
      </div>
      <p className="mt-0.5 text-xs text-muted-foreground">Shown as a slideshow on the product page after the main photo. Show different angles, the packaging or close-ups.</p>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {saved.map((ph) => (
          <div key={ph.id} className="group relative aspect-square overflow-hidden rounded-lg bg-muted">
            <ProductImage src={ph.image} alt="" sizes="120px" />
            <div className="absolute inset-0 flex items-end justify-between gap-1 bg-gradient-to-t from-black/60 to-transparent p-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
              <button
                type="button"
                title="Make this the main photo"
                aria-label="Make this the main photo"
                disabled={Boolean(busy)}
                onClick={() => act(`main-${ph.id}`, () => makeMainPhoto(product!.id, ph.id), "Main photo changed")}
                className="rounded-md bg-white/90 p-1 text-brand-800 hover:bg-white"
              >
                {busy === `main-${ph.id}` ? <Loader2 className="size-3.5 animate-spin" /> : <Star className="size-3.5" />}
              </button>
              <button
                type="button"
                title="Remove photo"
                aria-label="Remove photo"
                disabled={Boolean(busy)}
                onClick={() =>
                  window.confirm("Remove this photo?") &&
                  act(`del-${ph.id}`, () => removeProductPhoto(product!.id, ph.id), "Photo removed")
                }
                className="rounded-md bg-white/90 p-1 text-red-700 hover:bg-white"
              >
                {busy === `del-${ph.id}` ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
              </button>
            </div>
          </div>
        ))}
        {queuedUrls.map((u, i) => (
          <div key={u} className="relative aspect-square overflow-hidden rounded-lg bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="size-full object-cover" />
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() => setQueued(queued.filter((_, j) => j !== i))}
              className="absolute right-1 top-1 rounded-md bg-white/90 p-1 text-red-700"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
        {count < MAX_EXTRA_PHOTOS ? (
          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border text-muted-foreground transition hover:border-brand-500 hover:text-brand-700">
            {busy === "adding" ? <Loader2 className="size-5 animate-spin" /> : <Plus className="size-5" />}
            <span className="mt-1 text-[11px] font-medium">Add photos</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.heic,.heif"
              className="sr-only"
              disabled={Boolean(busy)}
              onChange={(e) => {
                pick(e.target.files)
                e.target.value = ""
              }}
            />
          </label>
        ) : null}
      </div>
    </div>
  )
}

type FormState = {
  name: string
  description: string
  price: string
  quantity: string
  categoryId: string
  imageFile: File | null
}

const emptyForm: FormState = { name: "", description: "", price: "", quantity: "", categoryId: "", imageFile: null }

function ProductForm({
  product,
  categories,
  onClose,
  onSaved,
  onDeleted,
  onCategoryCreated,
  onPhotosChanged,
}: {
  product: Product | null
  categories: Category[]
  onClose: () => void
  onSaved: (p: Product, isNew: boolean) => void
  onDeleted: (id: number) => void
  onCategoryCreated: (c: Category) => void
  onPhotosChanged: (p: Product) => void
}) {
  // Photo changes on an existing product save straight away, so track the latest copy here.
  const [current, setCurrent] = useState<Product | null>(product)
  const [queuedPhotos, setQueuedPhotos] = useState<File[]>([])
  const [form, setForm] = useState<FormState>(
    product
      ? {
          name: product.name,
          description: product.description || "",
          price: String(Number(product.price)),
          quantity: String(product.quantity),
          categoryId: product.category ? String(product.category.id) : "",
          imageFile: null,
        }
      : emptyForm
  )
  const [preview, setPreview] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const [photoInfo, setPhotoInfo] = useState<string | null>(null)
  const [newCategory, setNewCategory] = useState<string | null>(null)
  useEscape(onClose)

  useEffect(() => {
    if (!form.imageFile) return
    const url = URL.createObjectURL(form.imageFile)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [form.imageFile])

  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }))

  const pickFile = async (file: File | undefined | null) => {
    if (!file) return
    setPreparing(true)
    try {
      const prepared = await prepareProductImage(file)
      set({ imageFile: prepared.file })
      setPhotoInfo(
        prepared.shrunk
          ? `Optimised from ${formatBytes(file.size)} to ${formatBytes(prepared.file.size)}`
          : prepared.width
            ? `${prepared.width}×${prepared.height} · ${formatBytes(prepared.file.size)}`
            : formatBytes(prepared.file.size)
      )
    } catch (err) {
      toast.error("Can't use that photo", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setPreparing(false)
    }
  }

  const addCategory = async () => {
    const name = (newCategory || "").trim()
    if (!name) return
    try {
      const c = await createCategory({ name })
      onCategoryCreated(c)
      set({ categoryId: String(c.id) })
      setNewCategory(null)
      toast.success(`Category “${c.name}” added`)
    } catch (err) {
      toast.error("Couldn't add category", { description: err instanceof Error ? err.message : undefined })
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const price = Number(form.price)
    const quantity = Number(form.quantity)
    if (!form.name.trim()) return toast.error("Give the product a name")
    if (!(price > 0)) return toast.error("Enter a price above ₦0")
    if (!Number.isInteger(quantity) || quantity < 0) return toast.error("Stock must be a whole number (0 or more)")

    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price,
        quantity,
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        imageFile: form.imageFile,
      }
      let saved = product ? await updateProduct(product.id, payload) : await createProduct(payload)
      // New product: upload the extra photos chosen before it existed.
      for (const f of queuedPhotos) saved = await addProductPhoto(saved.id, f)
      onSaved(saved, !product)
      toast.success(product ? "Product updated" : "Product added to the store")
    } catch (err) {
      toast.error("Couldn't save the product", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!product || !window.confirm(`Delete “${product.name}”? This can't be undone.`)) return
    try {
      await deleteProduct(product.id)
      onDeleted(product.id)
      toast.success("Product deleted")
    } catch (err) {
      toast.error("Couldn't delete", { description: err instanceof Error ? err.message : undefined })
    }
  }

  const imageSrc = preview || current?.image || null

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose} role="dialog" aria-modal="true">
      <form onSubmit={submit} className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-border p-5">
          <h2 className="font-display text-2xl font-semibold">{product ? "Edit product" : "Add a product"}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-muted" aria-label="Close">
            <X className="size-5" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <label
            className="group relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-border bg-muted/40 text-center transition hover:border-brand-500"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              pickFile(e.dataTransfer.files?.[0])
            }}
          >
            {preparing ? (
              <span className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-6 animate-spin text-brand-600" />
                Preparing photo…
              </span>
            ) : imageSrc ? (
              <>
                <ProductImage src={imageSrc} alt="" sizes="480px" unoptimized={Boolean(preview)} />
                <span className="absolute inset-x-0 bottom-0 bg-black/55 py-2 text-xs font-medium text-white opacity-0 transition group-hover:opacity-100">
                  Click or drop to replace photo
                </span>
              </>
            ) : (
              <>
                <ImagePlus className="size-8 text-muted-foreground" />
                <span className="mt-2 text-sm font-medium">Add a photo</span>
                <span className="px-6 text-xs text-muted-foreground">
                  Click or drag an image here. JPG, PNG, WebP or GIF, any size up to 15 MB.
                </span>
              </>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.heic,.heif"
              className="sr-only"
              disabled={preparing}
              onChange={(e) => {
                pickFile(e.target.files?.[0])
                e.target.value = "" // allow picking the same file again
              }}
            />
          </label>
          <p className="-mt-3 text-xs text-muted-foreground">
            {photoInfo ? `${photoInfo}. ` : ""}
            Shown as above on product cards. Photos are straightened and resized automatically; a square or landscape shot
            with the product centred looks best.
          </p>

          <MorePhotos
            product={current}
            queued={queuedPhotos}
            setQueued={setQueuedPhotos}
            onChanged={(p) => {
              setCurrent(p)
              onPhotosChanged(p)
            }}
          />

          <label className="block text-sm font-medium">
            Name
            <input value={form.name} onChange={(e) => set({ name: e.target.value })} className={cn(adminField, "mt-1.5")} placeholder="e.g. Ofada rice (50kg bag)" required />
          </label>

          <div>
            <span className="text-sm font-medium">Category</span>
            {newCategory === null ? (
              <div className="mt-1.5 flex gap-2">
                <select value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })} className={cn(adminField, "capitalize")}>
                  <option value="">No category</option>
                  <CategoryOptions categories={categories} />
                </select>
                <Button type="button" variant="outline" className="h-10 shrink-0" onClick={() => setNewCategory("")}>
                  <Plus className="size-4" /> New
                </Button>
              </div>
            ) : (
              <div className="mt-1.5 flex gap-2">
                <input
                  autoFocus
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      addCategory()
                    }
                  }}
                  placeholder="New category name"
                  className={adminField}
                />
                <Button type="button" className="h-10" onClick={addCategory}>Add</Button>
                <Button type="button" variant="ghost" className="h-10" onClick={() => setNewCategory(null)}>Cancel</Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-sm font-medium">
              Price (₦)
              <input type="number" min="0" step="any" inputMode="decimal" value={form.price} onChange={(e) => set({ price: e.target.value })} className={cn(adminField, "mt-1.5")} placeholder="0" required />
            </label>
            <label className="block text-sm font-medium">
              In stock
              <input type="number" min="0" step="1" inputMode="numeric" value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} className={cn(adminField, "mt-1.5")} placeholder="0" required />
            </label>
          </div>

          <label className="block text-sm font-medium">
            Description
            <textarea
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              rows={4}
              className={cn(adminField, "mt-1.5 h-auto py-2")}
              placeholder="Size, origin, quality. What a shopper should know."
            />
          </label>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-border p-5">
          {product ? (
            <Button type="button" variant="ghost" className="gap-1.5 text-red-700 hover:bg-red-50 hover:text-red-800" onClick={remove}>
              <Trash2 className="size-4" /> Delete
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving || preparing} className="min-w-28">
              {saving ? <Loader2 className="size-4 animate-spin" /> : null}
              {product ? "Save changes" : "Add product"}
            </Button>
          </div>
        </footer>
      </form>
    </div>
  )
}

function ProductsView() {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [products, setProducts] = useState<Product[] | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [q, setQ] = useState("")
  const [category, setCategory] = useState("all")
  const [stockFilter, setStockFilter] = useState("all")

  const editId = Number(params.get("edit")) || null
  const creating = params.get("new") === "1"

  useEffect(() => {
    Promise.all([fetchProducts(), fetchCategories()])
      .then(([p, c]) => {
        setProducts(p)
        setCategories(c)
      })
      .catch((err) => toast.error("Couldn't load products", { description: err?.message }))
  }, [])

  const openForm = (next: { edit?: number; new?: boolean } | null) => {
    const sp = new URLSearchParams()
    if (next?.edit) sp.set("edit", String(next.edit))
    if (next?.new) sp.set("new", "1")
    router.replace(sp.size ? `${pathname}?${sp}` : pathname, { scroll: false })
  }

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (products ?? []).filter((p) => {
      if (category !== "all" && String(p.category?.id ?? "none") !== category && String(p.category?.parent?.id ?? "") !== category) return false
      if (stockFilter === "low" && !(p.quantity > 0 && p.quantity <= LOW)) return false
      if (stockFilter === "out" && p.quantity > 0) return false
      return !needle || p.name.toLowerCase().includes(needle) || p.description?.toLowerCase().includes(needle)
    })
  }, [products, q, category, stockFilter])

  const editing = editId ? (products ?? []).find((p) => p.id === editId) ?? null : null

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description="Add what you sell, set prices and keep stock up to date."
        actions={
          <Button className="gap-1.5" onClick={() => openForm({ new: true })}>
            <Plus className="size-4" /> Add product
          </Button>
        }
      />

      <div className={cn(adminCard, "flex flex-col gap-3 p-4 md:flex-row md:items-center")}>
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className={cn(adminField, "pl-9")} />
        </label>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={cn(adminField, "capitalize md:w-48")} aria-label="Category">
          <option value="all">All categories</option>
          <CategoryOptions categories={categories} />
          <option value="none">No category</option>
        </select>
        <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)} className={cn(adminField, "md:w-40")} aria-label="Stock">
          <option value="all">Any stock</option>
          <option value="low">Running low</option>
          <option value="out">Sold out</option>
        </select>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products === null
          ? Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-64 animate-pulse rounded-2xl bg-muted" />)
          : visible.map((p) => (
              <button
                key={p.id}
                onClick={() => openForm({ edit: p.id })}
                className={cn(adminCard, "group overflow-hidden text-left transition hover:border-brand-200 hover:shadow-sm")}
              >
                <div className="relative aspect-[4/3] bg-brand-50">
                  <ProductImage src={p.image} alt={p.name} sizes="(max-width: 640px) 100vw, 25vw" />
                  {p.quantity === 0 ? (
                    <span className="absolute right-2 top-2 rounded-full bg-ribbon px-2 py-0.5 text-[11px] font-semibold text-white">Sold out</span>
                  ) : p.quantity <= LOW ? (
                    <span className="absolute right-2 top-2 rounded-full bg-harvest-300 px-2 py-0.5 text-[11px] font-semibold text-brand-950">
                      {p.quantity} left
                    </span>
                  ) : null}
                </div>
                <div className="p-4">
                  <p className="truncate font-semibold capitalize group-hover:text-brand-700">{p.name}</p>
                  <p className="text-xs capitalize text-muted-foreground">{categoryLabel(p.category) || "No category"}</p>
                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="font-semibold tabular-nums">{formatNaira(Number(p.price))}</span>
                    <span className="text-xs text-muted-foreground">{p.quantity} in stock</span>
                  </div>
                </div>
              </button>
            ))}
      </div>

      {products && visible.length === 0 ? (
        <div className={cn(adminCard, "mt-4 p-10 text-center")}>
          <p className="font-semibold">{products.length ? "No products match these filters." : "No products yet."}</p>
          {!products.length ? (
            <Button className="mt-4 gap-1.5" onClick={() => openForm({ new: true })}>
              <Plus className="size-4" /> Add your first product
            </Button>
          ) : null}
        </div>
      ) : null}

      {products && (creating || editing) ? (
        <ProductForm
          key={editing?.id ?? "new"}
          product={editing}
          categories={categories}
          onClose={() => openForm(null)}
          onCategoryCreated={(c) => setCategories((prev) => [...prev, c].sort((a, b) => a.name.localeCompare(b.name)))}
          onPhotosChanged={(p) => setProducts((prev) => (prev ?? []).map((x) => (x.id === p.id ? p : x)))}
          onSaved={(saved, isNew) => {
            setProducts((prev) => (isNew ? [saved, ...(prev ?? [])] : (prev ?? []).map((p) => (p.id === saved.id ? saved : p))))
            openForm(null)
          }}
          onDeleted={(id) => {
            setProducts((prev) => (prev ?? []).filter((p) => p.id !== id))
            openForm(null)
          }}
        />
      ) : null}
    </div>
  )
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
      <ProductsView />
    </Suspense>
  )
}
