"use client"

import { useEffect, useMemo, useState } from "react"
import { Loader2, MapPinned, Plus, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { adminCard, adminField, AdminPageHeader } from "@/components/admin/admin-shell"
import { Button } from "@/components/ui/button"
import {
  addNigerianStates,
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
      toast.success(`${location.name}: fee now ${formatNaira(Number(value))}`)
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

/** Where customers collect their order in this town; saved when the field loses focus. */
function PickupInput({ location, onSaved }: { location: Location; onSaved: (l: Location) => void }) {
  const [value, setValue] = useState(location.pickup_point ?? "")
  const [saving, setSaving] = useState(false)
  const dirty = value.trim() !== (location.pickup_point ?? "")

  const save = async () => {
    if (!dirty) return
    setSaving(true)
    try {
      onSaved(await updateLocation(location.id, { pickup_point: value.trim() }))
      toast.success(`${location.name}: pickup point saved`)
    } catch (err) {
      toast.error("Couldn't save pickup point", { description: errMsg(err) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <label className="relative block">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
        placeholder="Pickup point, e.g. Main motor park, by the gate"
        aria-label={`Pickup point in ${location.name}`}
        className={cn(adminField, "h-9 text-sm", dirty && "border-harvest-500", !value && "border-dashed")}
      />
      {saving ? <Loader2 className="absolute right-2 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" /> : null}
    </label>
  )
}

export default function AdminDeliveryPage() {
  const [states, setStates] = useState<State[] | null>(null)
  const [locations, setLocations] = useState<Location[]>([])
  const [newState, setNewState] = useState("")
  const [newArea, setNewArea] = useState<Record<number, { name: string; pickup: string; fee: string }>>({})
  const [query, setQuery] = useState("")
  const [show, setShow] = useState<"all" | "live" | "setup">("all")
  const [addingAll, setAddingAll] = useState(false)

  useEffect(() => {
    Promise.all([fetchAllStates(), fetchAllLocations()])
      .then(([s, l]) => {
        setStates(s)
        setLocations(l)
      })
      .catch((err) => toast.error("Couldn't load pickup towns", { description: err?.message }))
  }, [])

  const byState = useMemo(() => {
    const map = new Map<number, Location[]>()
    for (const l of locations) map.set(l.state.id, [...(map.get(l.state.id) ?? []), l])
    return map
  }, [locations])

  const replaceLocation = (l: Location) => setLocations((prev) => prev.map((x) => (x.id === l.id ? l : x)))

  /** A state is offered at checkout when it's switched on and has at least one switched-on town. */
  const isLive = (s: State) => s.is_active && (byState.get(s.id) ?? []).some((l) => l.is_active)

  const visibleStates = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return [...(states ?? [])]
      .filter((s) => !needle || s.name.toLowerCase().includes(needle) || (byState.get(s.id) ?? []).some((l) => l.name.toLowerCase().includes(needle)))
      .filter((s) => (show === "live" ? isLive(s) : show === "setup" ? !isLive(s) : true))
      .sort((a, b) => Number(isLive(b)) - Number(isLive(a)) || a.name.localeCompare(b.name))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [states, byState, query, show])

  const liveCount = (states ?? []).filter(isLive).length
  const areaCount = locations.filter((l) => l.is_active && l.state.is_active).length

  const addAllNigeria = async () => {
    setAddingAll(true)
    try {
      const res = await addNigerianStates()
      setStates(res.states)
      toast.success(
        res.added
          ? `Added ${res.added} state${res.added === 1 ? "" : "s"}. Add towns, pickup points and fees to the ones you send to.`
          : "All 36 states and FCT are already in your list."
      )
    } catch (err) {
      toast.error("Couldn't add states", { description: errMsg(err) })
    } finally {
      setAddingAll(false)
    }
  }

  const addState = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newState.trim()) return
    try {
      const s = await createState({ name: newState.trim() })
      setStates((prev) => [...(prev ?? []), s].sort((a, b) => a.name.localeCompare(b.name)))
      setNewState("")
      toast.success(`${s.name} added. Now add the towns you send orders to.`)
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
    if (!window.confirm(`Delete ${s.name} and all its towns?`)) return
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
      const l = await createLocation({
        state_id: stateId,
        name: draft.name.trim(),
        pickup_point: draft.pickup.trim(),
        delivery_fee: String(fee),
      })
      setLocations((prev) => [...prev, l])
      setNewArea((prev) => ({ ...prev, [stateId]: { name: "", pickup: "", fee: "" } }))
    } catch (err) {
      toast.error("Couldn't add town", { description: errMsg(err) })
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
        title="Pickup towns"
        description="There's no doorstep delivery yet: orders go to a pickup point in each town, usually where the vehicles stop. Add the towns you send to, where customers collect, and the fee. Customers pick from these at checkout."
        actions={
          <Button variant="outline" className="gap-1.5" onClick={addAllNigeria} disabled={addingAll || states === null}>
            {addingAll ? <Loader2 className="size-4 animate-spin" /> : <MapPinned className="size-4" />}
            Add all Nigerian states
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className={cn(adminCard, "p-4")}>
          <p className="text-sm text-muted-foreground">States at checkout</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{liveCount}</p>
        </div>
        <div className={cn(adminCard, "p-4")}>
          <p className="text-sm text-muted-foreground">Towns customers can pick</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{areaCount}</p>
        </div>
        <div className={cn(adminCard, "p-4")}>
          <p className="text-sm text-muted-foreground">Still to set up</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{(states?.length ?? 0) - liveCount}</p>
        </div>
      </div>

      <div className={cn(adminCard, "space-y-3 p-4")}>
        <form onSubmit={addState} className="flex gap-2">
          <input value={newState} onChange={(e) => setNewState(e.target.value)} placeholder="Add a state, e.g. Oyo" className={adminField} />
          <Button type="submit" className="h-10 shrink-0 gap-1.5" disabled={!newState.trim()}>
            <Plus className="size-4" /> Add state
          </Button>
        </form>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a state or town" className={cn(adminField, "pl-9")} />
          </label>
          <div className="flex gap-1">
            {(
              [
                ["all", "All"],
                ["live", "At checkout"],
                ["setup", "Not set up"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setShow(value)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-medium transition",
                  show === value ? "bg-brand-800 text-cream" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {states === null
          ? Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />)
          : visibleStates.map((s) => {
              const areas = byState.get(s.id) ?? []
              const draft = newArea[s.id] ?? { name: "", pickup: "", fee: "" }
              const live = isLive(s)
              return (
                <section key={s.id} className={cn(adminCard, !s.is_active && "opacity-70")}>
                  <header className="flex items-center gap-3 border-b border-border px-4 py-3">
                    <h2 className="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
                      {s.name}
                      <span className="text-xs font-normal text-muted-foreground">
                        {areas.length} town{areas.length === 1 ? "" : "s"}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          live
                            ? "bg-brand-50 text-brand-800"
                            : s.is_active
                              ? "bg-harvest-100 text-harvest-700"
                              : "bg-muted text-muted-foreground"
                        )}
                      >
                        {live ? "Shown at checkout" : s.is_active ? "Add a town to show at checkout" : "Switched off"}
                      </span>
                    </h2>
                    <Toggle on={s.is_active} onChange={(v) => toggleState(s, v)} label={`Send orders to ${s.name}`} />
                    <Button size="icon-sm" variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => removeState(s)} aria-label={`Delete ${s.name}`}>
                      <Trash2 className="size-4" />
                    </Button>
                  </header>
                  <ul className="divide-y divide-border">
                    {areas.map((l) => (
                      <li key={l.id} className={cn("flex flex-wrap items-center gap-3 px-4 py-3", !l.is_active && "text-muted-foreground")}>
                        <div className="min-w-48 flex-1 space-y-1.5">
                          <span className="block text-sm font-medium">{l.name}</span>
                          <PickupInput location={l} onSaved={replaceLocation} />
                        </div>
                        <FeeInput location={l} onSaved={replaceLocation} />
                        <Toggle on={l.is_active} onChange={(v) => toggleArea(l, v)} label={`Send orders to ${l.name}`} />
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
                      placeholder="New town, e.g. Ogbomosho"
                      className={cn(adminField, "min-w-36 flex-1")}
                    />
                    <input
                      value={draft.pickup}
                      onChange={(e) => setNewArea((p) => ({ ...p, [s.id]: { ...draft, pickup: e.target.value } }))}
                      placeholder="Pickup point, e.g. Main motor park"
                      className={cn(adminField, "min-w-48 flex-[2]")}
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
                      <Plus className="size-4" /> Add town
                    </Button>
                  </form>
                </section>
              )
            })}
        {states && states.length === 0 ? (
          <div className={cn(adminCard, "p-8 text-center")}>
            <p className="font-semibold">No pickup towns yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Customers can’t check out until you add at least one state with a town and fee.
            </p>
            <Button className="mt-4 gap-1.5" onClick={addAllNigeria} disabled={addingAll}>
              <MapPinned className="size-4" /> Add all Nigerian states
            </Button>
          </div>
        ) : states && visibleStates.length === 0 ? (
          <p className={cn(adminCard, "p-8 text-center text-muted-foreground")}>No states match.</p>
        ) : null}
      </div>
    </div>
  )
}
