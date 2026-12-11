"use client"

import Link from "next/link"
import { useState } from "react"
import { Loader2, MailCheck } from "lucide-react"

import { AuthShell, Field } from "@/components/auth-shell"
import { Button } from "@/components/ui/button"
import { requestPasswordReset } from "@/lib/auth"

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get("email") || "").trim()
    if (!email) return setError("Enter the email you signed up with.")
    setLoading(true)
    setError(null)
    try {
      setSent(await requestPasswordReset(email))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we’ll send you a link to choose a new one.">
      {sent ? (
        <div className="rounded-2xl bg-brand-50 p-5 text-brand-900">
          <MailCheck className="size-6 text-brand-600" />
          <p className="mt-3 font-semibold">Check your email</p>
          <p className="mt-1 text-sm">{sent} The link expires in 3 days. Check your spam folder if it doesn’t arrive.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <Field label="Email" name="email" type="email" required autoComplete="email" autoFocus placeholder="you@example.com" />
          {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit" className="h-12 w-full rounded-full text-base" disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : null}
            {loading ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      )}
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-brand-700 hover:text-brand-900">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  )
}
