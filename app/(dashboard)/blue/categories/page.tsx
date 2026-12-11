"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { adminCard, adminField, AdminPageHeader } from "@/components/admin/admin-shell"
import { Button } from "@/components/ui/button"
import { createCategory, deleteCategory, fetchCategories, updateCategory, type Category } from "@/lib/auth"
import { cn } from "@/lib/utils"

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [name, setName] = useState("")
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null)

  useEffect(() => {
    fetchCategories(true)
      .then(setCategories)
      .catch((err) => toast.error("Couldn't load categories", { description: err?.message }))
  }, [])

  const sorted = (list: Category[]) => [...list].sort((a, b) => a.name.localeCompare(b.name))

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setAdding(true)
    try {
      const c = await createCategory({ name: name.trim() })
      setCategories((prev) => sorted([...(prev ?? []), { ...c, product_count: 0 }]))
      setName("")
      toast.success(`“${c.name}” added`)
    } catch (err) {
      toast.error("Couldn't add category", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setAdding(false)
    }
  }

  const rename = async () => {
    if (!editing?.name.trim()) return
    try {
      const c = await updateCategory(editing.id, { name: editing.name.trim() })
      setCategories((prev) => sorted((prev ?? []).map((x) => (x.id === c.id ? { ...x, ...c } : x))))
      setEditing(null)
      toast.success("Category renamed")
    } catch (err) {
      toast.error("Couldn't rename", { description: err instanceof Error ? err.message : undefined })
    }
  }

  const remove = async (c: Category) => {
    const n = c.product_count ?? 0
    const warning = n ? `\n\n${n} product${n === 1 ? "" : "s"} will be left without a category (they stay on sale).` : ""
    if (!window.confirm(`Delete the “${c.name}” category?${warning}`)) return
    try {
      await deleteCategory(c.id)
      setCategories((prev) => (prev ?? []).filter((x) => x.id !== c.id))
      toast.success("Category deleted")
    } catch (err) {
      toast.error("Couldn't delete", { description: err instanceof Error ? err.message : undefined })
    }
  }

  return (
    <div className="max-w-3xl">
      <AdminPageHeader title="Categories" description="Group products so shoppers can find them quickly." />

      <form onSubmit={add} className={cn(adminCard, "flex gap-2 p-4")}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category, e.g. Tubers" className={adminField} />
        <Button type="submit" className="h-10 shrink-0 gap-1.5" disabled={adding || !name.trim()}>
          {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Add
        </Button>
      </form>

      <div className={cn(adminCard, "mt-4 overflow-hidden")}>
        {categories === null ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">No categories yet. Add your first one above.</p>
        ) : (
          <ul className="divide-y divide-border">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                {editing?.id === c.id ? (
                  <>
                    <input
                      autoFocus
                      value={editing.name}
                      onChange={(e) => setEditing({ id: c.id, name: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") rename()
                        if (e.key === "Escape") setEditing(null)
                      }}
                      className={adminField}
                    />
                    <Button size="icon-sm" onClick={rename} aria-label="Save name"><Check className="size-4" /></Button>
                    <Button size="icon-sm" variant="ghost" onClick={() => setEditing(null)} aria-label="Cancel"><X className="size-4" /></Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1">
                      <span className="block font-medium capitalize">{c.name}</span>
                      <Link href={`/products?category=${c.slug}`} target="_blank" className="text-xs text-muted-foreground hover:text-brand-700">
                        {c.product_count ?? 0} product{c.product_count === 1 ? "" : "s"} · view in store ↗
                      </Link>
                    </span>
                    <Button size="icon-sm" variant="ghost" onClick={() => setEditing({ id: c.id, name: c.name })} aria-label={`Rename ${c.name}`}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button size="icon-sm" variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => remove(c)} aria-label={`Delete ${c.name}`}>
                      <Trash2 className="size-4" />
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
