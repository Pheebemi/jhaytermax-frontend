"use client"

import { useState, useSyncExternalStore } from "react"
import { BadgeCheck, Eye, EyeOff, ShieldCheck, Truck } from "lucide-react"

import { BrandMark, BrandPattern, FullLogo } from "@/components/brand"

/** Where to send someone after they sign in: a safe, same-site ?next= path, else null. */
export function nextPath(): string | null {
  if (typeof window === "undefined") return null
  const next = new URLSearchParams(window.location.search).get("next")
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null
}

/** The current ?next= query (e.g. "?next=/checkout") so it survives switching between sign-in and sign-up. */
export function useNextQuery() {
  return useSyncExternalStore(
    () => () => {},
    () => {
      const next = nextPath()
      return next ? `?next=${encodeURIComponent(next)}` : ""
    },
    () => ""
  )
}

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  return (
    <div className="grid min-h-screen bg-cream lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-brand-950 lg:block">
        <div className="absolute -right-32 -top-32 size-[460px] rounded-full bg-brand-700/50 blur-3xl" aria-hidden />
        <div className="absolute -bottom-40 -left-20 size-[420px] rounded-full bg-harvest-500/20 blur-3xl" aria-hidden />
        <BrandPattern onDark className="opacity-[0.07]" size={460} />
        <div className="relative flex h-full flex-col justify-between p-12 text-cream">
          <FullLogo onDark className="w-56" priority />
          <div className="max-w-md">
            <p className="font-display text-4xl font-semibold leading-tight">
              “Good food, honestly sourced, and handled with care.”
            </p>
            <ul className="mt-10 space-y-4 text-cream/80">
              <li className="flex items-center gap-3"><BadgeCheck className="size-5 text-harvest-300" /> Quality-checked before it leaves us</li>
              <li className="flex items-center gap-3"><Truck className="size-5 text-harvest-300" /> Sent to a pickup point in your town</li>
              <li className="flex items-center gap-3"><ShieldCheck className="size-5 text-harvest-300" /> Pay by bank transfer, card coming soon</li>
            </ul>
          </div>
        </div>
      </aside>

      <main className="flex flex-col px-5 py-8 sm:px-10">
        <div className="lg:hidden">
          <BrandMark />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-4xl font-semibold text-brand-950">{title}</h1>
          <p className="mt-2 text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  )
}

export function Field({
  label,
  hint,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const [show, setShow] = useState(false)
  const isPassword = props.type === "password"
  return (
    <label className="block">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <span className="mt-2 flex h-12 items-center rounded-xl border border-input bg-white px-4 transition focus-within:border-brand-500 focus-within:ring-3 focus-within:ring-brand-100">
        <input
          {...props}
          type={isPassword && show ? "text" : props.type}
          className="h-full w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/60"
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="ml-2 text-muted-foreground hover:text-foreground"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        ) : null}
      </span>
      {hint ? <span className="mt-1.5 block text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  )
}
