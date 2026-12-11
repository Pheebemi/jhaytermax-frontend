"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { AlertCircle, Loader2, LockKeyhole, ShieldCheck } from "lucide-react"
import { toast } from "sonner"

import { isAdminProfile } from "@/components/admin/admin-shell"
import { Field, nextPath } from "@/components/auth-shell"
import { BrandPattern, FullLogo } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { clearTokens, ensureProfileWithRefresh, getTokens, loginApi, meApi, storeTokens } from "@/lib/auth"

const NOTICES: Record<string, { tone: "info" | "warn"; text: string }> = {
  "signed-out": { tone: "info", text: "You’ve been signed out." },
  expired: { tone: "info", text: "Your session expired. Please sign in again." },
  "not-admin": { tone: "warn", text: "That account doesn’t have admin access. Sign in with a staff account." },
}

function friendlyError(message: string) {
  if (/throttl/i.test(message)) return "Too many sign-in attempts. Please wait a minute and try again."
  if (/no active account|credentials/i.test(message)) return "That username/email and password don’t match."
  if (/failed to fetch|network/i.test(message)) return "Can’t reach the server. Check your connection and try again."
  return message || "Sign-in failed. Please try again."
}

/** Only send staff back to admin pages after signing in. */
function adminNext() {
  const next = nextPath()
  return next && next.startsWith("/blue") && !next.startsWith("/blue/login") ? next : "/blue"
}

function StaffLogin() {
  const router = useRouter()
  const params = useSearchParams()
  const notice = NOTICES[params.get("reason") ?? ""]
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Already signed in as staff? Go straight to the dashboard.
  useEffect(() => {
    if (!getTokens() || params.get("reason") === "not-admin") {
      setTimeout(() => setChecking(false), 0)
      return
    }
    ensureProfileWithRefresh()
      .then((me) => {
        if (isAdminProfile(me)) router.replace(adminNext())
        else setChecking(false)
      })
      .catch(() => setChecking(false))
  }, [params, router])

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const identifier = String(form.get("identifier") || "").trim()
    const password = String(form.get("password") || "")
    if (!identifier || !password) {
      setError("Enter your username or email and your password.")
      return
    }

    setLoading(true)
    setError(null)
    try {
      const tokens = await loginApi(identifier, password)
      const me = await meApi(tokens.access)
      if (!isAdminProfile(me)) {
        // Don't leave a customer session behind from the staff door.
        clearTokens()
        setError("That account doesn’t have admin access. Customers can sign in from the shop.")
        return
      }
      storeTokens(tokens)
      toast.success(`Welcome back, ${me.username}`)
      router.replace(adminNext())
    } catch (err) {
      setError(friendlyError(err instanceof Error ? err.message : ""))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-950 px-5 py-12">
      <BrandPattern onDark className="opacity-[0.06]" size={460} />
      <div className="pointer-events-none absolute -left-40 -top-40 size-[520px] rounded-full bg-brand-600/40 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-48 -right-32 size-[460px] rounded-full bg-harvest-500/20 blur-3xl" aria-hidden />

      <div className="relative w-full max-w-md">
        <div className="rounded-3xl bg-cream p-8 shadow-2xl sm:p-10">
          <FullLogo className="mx-auto w-48" priority />

          <div className="mt-6 text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
              <ShieldCheck className="size-3.5" /> Staff only
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold text-brand-950">Admin sign in</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">Manage orders, products, categories and pickup towns.</p>
          </div>

          {notice && !error ? (
            <p
              className={`mt-6 flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${
                notice.tone === "warn" ? "bg-harvest-100 text-harvest-700" : "bg-brand-50 text-brand-800"
              }`}
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {notice.text}
            </p>
          ) : null}

          {error ? (
            <p role="alert" className="mt-6 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          ) : null}

          {checking ? (
            <div className="flex justify-center py-12">
              <Loader2 className="size-6 animate-spin text-brand-600" />
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-5" noValidate>
              <Field label="Username or email" name="identifier" autoComplete="username" autoFocus required placeholder="Your username" />
              <Field label="Password" name="password" type="password" autoComplete="current-password" required placeholder="Your password" />
              <Button type="submit" className="h-12 w-full rounded-full text-base" disabled={loading}>
                {loading ? <Loader2 className="size-4 animate-spin" /> : <LockKeyhole className="size-4" />}
                {loading ? "Signing in…" : "Sign in to dashboard"}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Forgot your password?{" "}
            <Link href="/forgot-password" className="font-medium text-brand-700 hover:underline">Reset it by email</Link>
          </p>
        </div>

        <p className="mt-6 text-center text-sm text-cream/70">
          Shopping with us?{" "}
          <Link href="/" className="font-semibold text-harvest-300 hover:text-harvest-100">
            Go to the store
          </Link>
        </p>
      </div>
    </main>
  )
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-brand-900" />}>
      <StaffLogin />
    </Suspense>
  )
}
