"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { Check, CornerDownRight, Loader2, Pencil, Plus, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { adminCard, adminField, AdminPageHeader } from "@/components/admin/admin-shell"
import { Button } from "@/components/ui/button"
import { createCategory, deleteCategory, fetchCategories, updateCategory, type Category } from "@/lib/auth"
import { cn } from "@/lib/utils"

const errMsg = (err: unknown) => (err instanceof Error ? err.message : undefined)

type Row = { id: number; name: string; slug: string; product_count?: number; parentSlug?: string }

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [name, setName] = useState("")
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null)
  const [subDraft, setSubDraft] = useState<Record<number, string>>({})

  // Always reload after a change so counts and sub-categories stay right.
  const reload = useCallback(
    () =>
      fetchCategories(true)
        .then(setCategories)
        .catch((err) => toast.error("Couldn't load categories", { description: err?.message })),
    []
  )
  useEffect(() => {
    reload()
  }, [reload])

  const mains = (categories ?? []).filter((c) => !c.parent_id).sort((a, b) => a.name.localeCompare(b.name))

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setAdding(true)
    try {
      const c = await createCategory({ name: name.trim() })
      setName("")
      toast.success(`“${c.name}” added`)
      await reload()
    } catch (err) {
      toast.error("Couldn't add category", { description: errMsg(err) })
    } finally {
      setAdding(false)
    }
  }

  const addSub = async (parent: Category) => {
    const draft = (subDraft[parent.id] ?? "").trim()
    if (!draft) return
    try {
      await createCategory({ name: draft, parent_id: parent.id })
      setSubDraft((d) => ({ ...d, [parent.id]: "" }))
      toast.success(`“${draft}” added under ${parent.name}`)
      await reload()
    } catch (err) {
      toast.error("Couldn't add sub-category", { description: errMsg(err) })
    }
  }

  const rename = async () => {
    if (!editing?.name.trim()) return
    try {
      await updateCategory(editing.id, { name: editing.name.trim() })
      setEditing(null)
      toast.success("Renamed")
      await reload()
    } catch (err) {
      toast.error("Couldn't rename", { description: errMsg(err) })
    }
  }

  const remove = async (c: Row, subCount = 0) => {
    const n = c.product_count ?? 0
    const lines = [
      subCount ? `Its ${subCount} sub-categor${subCount === 1 ? "y" : "ies"} will be deleted too.` : "",
      n ? `${n} product${n === 1 ? "" : "s"} will be left without a category (they stay on sale).` : "",
    ].filter(Boolean)
    if (!window.confirm(`Delete “${c.name}”?${lines.length ? `\n\n${lines.join("\n")}` : ""}`)) return
    try {
      await deleteCategory(c.id)
      toast.success("Deleted")
      await reload()
    } catch (err) {
      toast.error("Couldn't delete", { description: errMsg(err) })
    }
  }

  // A plain render function (not a component) so the rename box keeps focus while typing.
  const renderRow = (c: Row, sub = false, subCount = 0) =>
    editing?.id === c.id ? (
      <div className="flex flex-1 items-center gap-2">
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
        <Button size="icon-sm" onClick={rename} aria-label="Save name">
          <Check className="size-4" />
        </Button>
        <Button size="icon-sm" variant="ghost" onClick={() => setEditing(null)} aria-label="Cancel">
          <X className="size-4" />
        </Button>
      </div>
    ) : (
      <>
        <span className="flex flex-1 items-start gap-2">
          {sub ? <CornerDownRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> : null}
          <span>
            <span className={cn("block capitalize", sub ? "text-sm font-medium" : "font-semibold")}>{c.name}</span>
            <Link
              href={c.parentSlug ? `/products?category=${c.parentSlug}&sub=${c.slug}` : `/products?category=${c.slug}`}
              target="_blank"
              className="text-xs text-muted-foreground hover:text-brand-700"
            >
              {c.product_count ?? 0} product{c.product_count === 1 ? "" : "s"} · view in store ↗
            </Link>
          </span>
        </span>
        <Button size="icon-sm" variant="ghost" onClick={() => setEditing({ id: c.id, name: c.name })} aria-label={`Rename ${c.name}`}>
          <Pencil className="size-4" />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-red-700 hover:bg-red-50"
          onClick={() => remove(c, subCount)}
          aria-label={`Delete ${c.name}`}
        >
          <Trash2 className="size-4" />
        </Button>
      </>
    )

  return (
    <div className="max-w-3xl">
      <AdminPageHeader
        title="Categories"
        description="Group products so shoppers can find them quickly. Add sub-categories to tell varieties of the same product apart, e.g. Rice › Ofada, Basmati, Long grain."
      />

      <form onSubmit={add} className={cn(adminCard, "flex gap-2 p-4")}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New main category, e.g. Rice" className={adminField} />
        <Button type="submit" className="h-10 shrink-0 gap-1.5" disabled={adding || !name.trim()}>
          {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Add
        </Button>
      </form>

      <div className="mt-4 space-y-3">
        {categories === null ? (
          Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />)
        ) : mains.length === 0 ? (
          <p className={cn(adminCard, "p-8 text-center text-muted-foreground")}>No categories yet. Add your first one above.</p>
        ) : (
          mains.map((m) => {
            const children = [...(m.children ?? [])].sort((a, b) => a.name.localeCompare(b.name))
            return (
              <section key={m.id} className={cn(adminCard, "overflow-hidden")}>
                <div className="flex items-center gap-3 px-4 py-3">
                  {renderRow(m, false, children.length)}
                </div>
                {children.length ? (
                  <ul className="divide-y divide-border border-t border-border bg-muted/20">
                    {children.map((c) => (
                      <li key={c.id} className="flex items-center gap-3 py-2.5 pl-6 pr-4">
                        {renderRow({ ...c, parentSlug: m.slug }, true)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    addSub(m)
                  }}
                  className="flex gap-2 border-t border-border bg-muted/30 px-4 py-2.5"
                >
                  <input
                    value={subDraft[m.id] ?? ""}
                    onChange={(e) => setSubDraft((d) => ({ ...d, [m.id]: e.target.value }))}
                    placeholder={`Add a sub-category of ${m.name}, e.g. a variety or size`}
                    className={cn(adminField, "h-9 text-sm")}
                  />
                  <Button type="submit" variant="outline" size="sm" className="h-9 shrink-0 gap-1.5" disabled={!(subDraft[m.id] ?? "").trim()}>
                    <Plus className="size-4" /> Add
                  </Button>
                </form>
              </section>
            )
          })
        )}
      </div>
    </div>
  )
}
