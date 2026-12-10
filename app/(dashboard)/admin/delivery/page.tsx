"use client"

import { useEffect, useMemo, useState } from "react"
import { Loader2, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { adminCard, adminField, AdminPageHeader } from "@/components/admin/admin-shell"
import { Button } from "@/components/ui/button"
import {
  createLocation,
  createState,
  deleteLocation,
  deleteState,
  fetchAllLocations,
  fetchAllStates,
  updateLocation,
  updateState,
  type Location,
  type State,
} from "@/lib/auth"
import { formatNaira } from "@/lib/currency"
import { cn } from "@/lib/utils"

const errMsg = (err: unknown) => (err instanceof Error ? err.message : undefined)

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition", on ? "bg-brand-600" : "bg-border")}
    >
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
    </button>
  )
}

function FeeInput({ location, onSaved }: { location: Location; onSaved: (l: Location) => void }) {
  const [value, setValue] = useState(String(Number(location.delivery_fee)))
  const [saving, setSaving] = useState(false)
  const dirty = Number(value) !== Number(location.delivery_fee)

  const save = async () => {
    if (!dirty) return
    if (!(Number(value) >= 0)) {
      toast.error("Delivery fee must be 0 or more")
      return setValue(String(Number(location.delivery_fee)))
    }
    setSaving(true)
    try {
      onSaved(await updateLocation(location.id, { delivery_fee: String(Number(value)) }))
      toast.success(`${location.name}: delivery now ${formatNaira(Number(value))}`)
    } catch (err) {
      toast.error("Couldn't update fee", { description: errMsg(err) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <label className="relative block w-32">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₦</span>
      <input
        type="number"
        min="0"
        step="any"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
        aria-label={`Delivery fee for ${location.name}`}
        className={cn(adminField, "pl-7 tabular-nums", dirty && "border-harvest-500")}
      />
      {saving ? <Loader2 className="absolute right-2 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" /> : null}
    </label>
  )
}

export default function AdminDeliveryPage() {
  const [states, setStates] = useState<State[] | null>(null)
  const [locations, setLocations] = useState<Location[]>([])
  const [newState, setNewState] = useState("")
  const [newArea, setNewArea] = useState<Record<number, { name: string; fee: string }>>({})

  useEffect(() => {
    Promise.all([fetchAllStates(), fetchAllLocations()])
      .then(([s, l]) => {
        setStates(s)
        setLocations(l)
      })
      .catch((err) => toast.error("Couldn't load delivery areas", { description: err?.message }))
  }, [])

  const byState = useMemo(() => {
    const map = new Map<number, Location[]>()
    for (const l of locations) map.set(l.state.id, [...(map.get(l.state.id) ?? []), l])
    return map
  }, [locations])

  const replaceLocation = (l: Location) => setLocations((prev) => prev.map((x) => (x.id === l.id ? l : x)))

  const addState = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newState.trim()) return
    try {
      const s = await createState({ name: newState.trim() })
      setStates((prev) => [...(prev ?? []), s].sort((a, b) => a.name.localeCompare(b.name)))
      setNewState("")
      toast.success(`${s.name} added. Now add the areas you deliver to.`)
    } catch (err) {
      toast.error("Couldn't add state", { description: errMsg(err) })
    }
  }

  const toggleState = async (s: State, is_active: boolean) => {
    try {
      const updated = await updateState(s.id, { is_active })
      setStates((prev) => (prev ?? []).map((x) => (x.id === s.id ? updated : x)))
    } catch (err) {
      toast.error("Couldn't update", { description: errMsg(err) })
    }
  }

  const removeState = async (s: State) => {
    if (!window.confirm(`Delete ${s.name} and all its areas?`)) return
    try {
      await deleteState(s.id)
      setStates((prev) => (prev ?? []).filter((x) => x.id !== s.id))
      setLocations((prev) => prev.filter((l) => l.state.id !== s.id))
    } catch (err) {
      toast.error("Couldn't delete", { description: errMsg(err) })
    }
  }

  const addArea = async (stateId: number) => {
    const draft = newArea[stateId]
    if (!draft?.name.trim()) return
    const fee = Number(draft.fee || 0)
    if (!(fee >= 0)) return toast.error("Delivery fee must be 0 or more")
    try {
      const l = await createLocation({ state_id: stateId, name: draft.name.trim(), delivery_fee: String(fee) })
      setLocations((prev) => [...prev, l])
      setNewArea((prev) => ({ ...prev, [stateId]: { name: "", fee: "" } }))
    } catch (err) {
      toast.error("Couldn't add area", { description: errMsg(err) })
    }
  }

  const toggleArea = async (l: Location, is_active: boolean) => {
    try {
      replaceLocation(await updateLocation(l.id, { is_active }))
    } catch (err) {
      toast.error("Couldn't update", { description: errMsg(err) })
    }
  }

  const removeArea = async (l: Location) => {
    if (!window.confirm(`Delete ${l.name}?`)) return
    try {
      await deleteLocation(l.id)
      setLocations((prev) => prev.filter((x) => x.id !== l.id))
    } catch (err) {
      toast.error("Couldn't delete", { description: errMsg(err) })
    }
  }

  return (
    <div className="max-w-4xl">
      <AdminPageHeader
        title="Delivery areas"
        description="Where you deliver and what it costs. Customers pick from these at checkout. Switched-off areas are hidden."
      />

      <form onSubmit={addState} className={cn(adminCard, "flex gap-2 p-4")}>
        <input value={newState} onChange={(e) => setNewState(e.target.value)} placeholder="Add a state, e.g. Oyo" className={adminField} />
        <Button type="submit" className="h-10 shrink-0 gap-1.5" disabled={!newState.trim()}>
          <Plus className="size-4" /> Add state
        </Button>
      </form>

      <div className="mt-4 space-y-4">
        {states === null
          ? Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />)
          : states.map((s) => {
              const areas = byState.get(s.id) ?? []
              const draft = newArea[s.id] ?? { name: "", fee: "" }
              return (
                <section key={s.id} className={cn(adminCard, !s.is_active && "opacity-70")}>
                  <header className="flex items-center gap-3 border-b border-border px-4 py-3">
                    <h2 className="flex-1 font-semibold">
                      {s.name}
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        {areas.length} area{areas.length === 1 ? "" : "s"}
                        {!s.is_active ? " · hidden from checkout" : ""}
                      </span>
                    </h2>
                    <Toggle on={s.is_active} onChange={(v) => toggleState(s, v)} label={`Deliver to ${s.name}`} />
                    <Button size="icon-sm" variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => removeState(s)} aria-label={`Delete ${s.name}`}>
                      <Trash2 className="size-4" />
                    </Button>
                  </header>
                  <ul className="divide-y divide-border">
                    {areas.map((l) => (
                      <li key={l.id} className={cn("flex items-center gap-3 px-4 py-2.5", !l.is_active && "text-muted-foreground")}>
                        <span className="flex-1 text-sm">{l.name}</span>
                        <FeeInput location={l} onSaved={replaceLocation} />
                        <Toggle on={l.is_active} onChange={(v) => toggleArea(l, v)} label={`Deliver to ${l.name}`} />
                        <Button size="icon-sm" variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => removeArea(l)} aria-label={`Delete ${l.name}`}>
                          <Trash2 className="size-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      addArea(s.id)
                    }}
                    className="flex flex-wrap gap-2 border-t border-border bg-muted/30 px-4 py-3"
                  >
                    <input
                      value={draft.name}
                      onChange={(e) => setNewArea((p) => ({ ...p, [s.id]: { ...draft, name: e.target.value } }))}
                      placeholder="New area, e.g. Ikeja"
                      className={cn(adminField, "min-w-40 flex-1")}
                    />
                    <label className="relative w-32">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₦</span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={draft.fee}
                        onChange={(e) => setNewArea((p) => ({ ...p, [s.id]: { ...draft, fee: e.target.value } }))}
                        placeholder="Fee"
                        aria-label="Delivery fee"
                        className={cn(adminField, "pl-7")}
                      />
                    </label>
                    <Button type="submit" variant="outline" className="h-10 gap-1.5" disabled={!draft.name.trim()}>
                      <Plus className="size-4" /> Add area
                    </Button>
                  </form>
                </section>
              )
            })}
        {states && states.length === 0 ? (
          <p className={cn(adminCard, "p-8 text-center text-muted-foreground")}>
            No delivery areas yet. Customers can’t check out until you add at least one state and area.
          </p>
        ) : null}
      </div>
    </div>
  )
}
