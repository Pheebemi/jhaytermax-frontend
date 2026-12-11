"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"
import { CheckCircle2, Loader2 } from "lucide-react"

import { AuthShell, Field } from "@/components/auth-shell"
import { Button } from "@/components/ui/button"
import { confirmPasswordReset } from "@/lib/auth"

function ResetForm() {
  const params = useSearchParams()
  const uid = params.get("uid") || ""
  const token = params.get("token") || ""
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const password = String(form.get("password") || "")
    const confirm = String(form.get("confirm") || "")
    if (password.length < 8) return setError("Use at least 8 characters.")
    if (password !== confirm) return setError("The two passwords don’t match.")
    setLoading(true)
    setError(null)
    try {
      await confirmPasswordReset(uid, token, password)
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.")
    } finally {
      setLoading(false)
    }
  }

  if (!uid || !token) {
    return (
      <AuthShell title="Link incomplete" subtitle="Open the link from your email again, or request a new one.">
        <Button asChild className="h-12 w-full rounded-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Pick something you haven’t used here before.">
      {done ? (
        <div className="space-y-5">
          <div className="rounded-2xl bg-brand-50 p-5 text-brand-900">
            <CheckCircle2 className="size-6 text-brand-600" />
            <p className="mt-3 font-semibold">Password changed</p>
            <p className="mt-1 text-sm">You can now sign in with your new password.</p>
          </div>
          <Button asChild className="h-12 w-full rounded-full text-base">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <Field label="New password" name="password" type="password" required minLength={8} autoComplete="new-password" autoFocus placeholder="At least 8 characters" />
          <Field label="Confirm new password" name="confirm" type="password" required autoComplete="new-password" placeholder="Type it again" />
          {error ? (
            <p role="alert" className="text-sm text-red-700">
              {error}{" "}
              {/expired|invalid/i.test(error) ? <Link href="/forgot-password" className="font-semibold underline">Request a new link</Link> : null}
            </p>
          ) : null}
          <Button type="submit" className="h-12 w-full rounded-full text-base" disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : null}
            {loading ? "Saving…" : "Save new password"}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetForm />
    </Suspense>
  )
}
