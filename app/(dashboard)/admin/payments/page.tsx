"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { CreditCard, Landmark, Loader2, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { adminCard, adminField, AdminPageHeader } from "@/components/admin/admin-shell"
import { Button } from "@/components/ui/button"
import {
  createBankAccount,
  deleteBankAccount,
  fetchAllBankAccounts,
  fetchPaymentOptions,
  updateBankAccount,
  type BankAccount,
  type PaymentOptions,
} from "@/lib/auth"
import { cn } from "@/lib/utils"

const errMsg = (err: unknown) => (err instanceof Error ? err.message : undefined)
const emptyForm = { bank_name: "", account_name: "", account_number: "" }

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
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

export default function AdminPaymentsPage() {
  const [accounts, setAccounts] = useState<BankAccount[] | null>(null)
  const [options, setOptions] = useState<PaymentOptions | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const reloadOptions = () => fetchPaymentOptions().then(setOptions).catch(() => setOptions(null))

  useEffect(() => {
    fetchAllBankAccounts()
      .then(setAccounts)
      .catch((err) => toast.error("Couldn't load bank accounts", { description: errMsg(err) }))
    reloadOptions()
  }, [])

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    const digits = form.account_number.replace(/\D/g, "")
    if (!form.bank_name.trim() || !form.account_name.trim()) return toast.error("Fill in the bank and account name")
    if (digits.length !== 10) return toast.error("Account numbers are 10 digits")
    setSaving(true)
    try {
      const a = await createBankAccount({ ...form, account_number: digits })
      setAccounts((prev) => [...(prev ?? []), a])
      setForm(emptyForm)
      reloadOptions()
      toast.success("Bank account added. Customers can now pay by transfer.")
    } catch (err) {
      toast.error("Couldn't add account", { description: errMsg(err) })
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (a: BankAccount, is_active: boolean) => {
    try {
      const updated = await updateBankAccount(a.id, { is_active })
      setAccounts((prev) => (prev ?? []).map((x) => (x.id === a.id ? updated : x)))
      reloadOptions()
    } catch (err) {
      toast.error("Couldn't update", { description: errMsg(err) })
    }
  }

  const remove = async (a: BankAccount) => {
    if (!window.confirm(`Remove ${a.bank_name} ${a.account_number}? Customers will no longer see it.`)) return
    try {
      await deleteBankAccount(a.id)
      setAccounts((prev) => (prev ?? []).filter((x) => x.id !== a.id))
      reloadOptions()
    } catch (err) {
      toast.error("Couldn't remove", { description: errMsg(err) })
    }
  }

  const activeCount = (accounts ?? []).filter((a) => a.is_active).length

  return (
    <div className="max-w-3xl">
      <AdminPageHeader title="Payment settings" description="How customers can pay you at checkout." />

      {/* Bank transfer */}
      <section className={cn(adminCard, "overflow-hidden")}>
        <header className="flex items-start gap-3 border-b border-border p-5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Landmark className="size-5" />
          </span>
          <div className="flex-1">
            <h2 className="font-semibold">Bank transfer (manual)</h2>
            <p className="text-sm text-muted-foreground">
              Customers transfer to these accounts and upload a receipt. You approve it in{" "}
              <Link href="/admin/orders?payment=review" className="font-medium text-brand-700 hover:underline">Orders</Link>.
            </p>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold",
              activeCount ? "bg-brand-50 text-brand-800" : "bg-harvest-100 text-harvest-700"
            )}
          >
            {activeCount ? "On at checkout" : "Add an account to turn on"}
          </span>
        </header>

        <ul className="divide-y divide-border">
          {accounts === null ? (
            <li className="p-5"><div className="h-10 animate-pulse rounded bg-muted" /></li>
          ) : (
            accounts.map((a) => (
              <li key={a.id} className={cn("flex items-center gap-4 px-5 py-4", !a.is_active && "opacity-60")}>
                <div className="flex-1">
                  <p className="font-mono text-lg font-semibold tracking-wider">{a.account_number}</p>
                  <p className="text-sm text-muted-foreground">
                    {a.bank_name} · {a.account_name}
                  </p>
                </div>
                <Switch on={a.is_active} onChange={(v) => toggle(a, v)} label={`Show ${a.bank_name} at checkout`} />
                <Button size="icon-sm" variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => remove(a)} aria-label={`Remove ${a.bank_name}`}>
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))
          )}
        </ul>

        <form onSubmit={add} className="grid gap-3 border-t border-border bg-muted/30 p-5 sm:grid-cols-[1fr_1fr_160px_auto] sm:items-end">
          <label className="block text-sm font-medium">
            Bank
            <input value={form.bank_name} onChange={(e) => setForm((f) => ({ ...f, bank_name: e.target.value }))} placeholder="e.g. GTBank" className={cn(adminField, "mt-1.5")} />
          </label>
          <label className="block text-sm font-medium">
            Account name
            <input value={form.account_name} onChange={(e) => setForm((f) => ({ ...f, account_name: e.target.value }))} placeholder="Jhaytermax Limited" className={cn(adminField, "mt-1.5")} />
          </label>
          <label className="block text-sm font-medium">
            Account number
            <input
              value={form.account_number}
              onChange={(e) => setForm((f) => ({ ...f, account_number: e.target.value }))}
              inputMode="numeric"
              placeholder="10 digits"
              className={cn(adminField, "mt-1.5 font-mono")}
            />
          </label>
          <Button type="submit" className="h-10 gap-1.5" disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add
          </Button>
        </form>
      </section>

      {/* Paystack */}
      <section className={cn(adminCard, "mt-5 flex items-start gap-3 p-5")}>
        <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <CreditCard className="size-5" />
        </span>
        <div className="flex-1">
          <h2 className="font-semibold">Card, bank or USSD (Paystack, automatic)</h2>
          <p className="text-sm text-muted-foreground">
            {options?.paystack.enabled
              ? "Customers pay instantly online and orders confirm automatically. The Paystack fee is added to the customer’s total."
              : "Shown to customers as “Coming soon”. It turns on automatically once your Paystack keys are added to the server settings (PAYSTACK_SECRET_KEY)."}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold",
            options?.paystack.enabled ? "bg-brand-50 text-brand-800" : "bg-harvest-100 text-harvest-700"
          )}
        >
          {options === null ? "…" : options.paystack.enabled ? "On" : "Pending"}
        </span>
      </section>
    </div>
  )
}
