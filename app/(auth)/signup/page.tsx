"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import { AuthShell, Field, nextPath, useNextQuery } from "@/components/auth-shell"
import { Button } from "@/components/ui/button"
import { loginApi, meApi, registerApi, storeTokens } from "@/lib/auth"

export default function SignupPage() {
  const [loading, setLoading] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const router = useRouter()
  const nextQuery = useNextQuery()

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const email = ((formData.get("email") as string) || "").trim()
    const password = (formData.get("password") as string) || ""
    const role: "buyer" | "admin" = "buyer"

    if (password.length < 8) {
      toast.error("Please choose a longer password", { description: "Use at least 8 characters." })
      return
    }

    setLoading(true)
    try {
      // Use email as username to match backend auth expectations
      const name = ((formData.get("name") as string) || "").trim()
      await registerApi({ username: email, email, password, role, name })
      const tokens = await loginApi(email, password)
      storeTokens(tokens)
      await meApi(tokens.access)
      toast.success("Account created", { description: `We've emailed a 6-digit code to ${email}.` })
      router.push(`/verify-email?sent=1&next=${encodeURIComponent(nextPath() ?? "/buyer")}`)
    } catch (err) {
      const message = (err as Error)?.message ?? ""
      toast.error("We couldn't create your account", {
        description: message.toLowerCase().includes("exist")
          ? "An account with this email already exists. Try signing in instead."
          : message || "Please check your details and try again.",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Create your account" subtitle="It's free, and takes less than a minute.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Full name" name="name" required autoComplete="name" autoFocus placeholder="Adaeze Okafor" />
        <Field
          label="Business name (optional)"
          name="business"
          autoComplete="organization"
          placeholder="If you're buying for a shop or restaurant"
        />
        <Field label="Email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
        <Field
          label="Password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="At least 8 characters"
        />

        <label className="flex items-start gap-3 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="terms"
            required
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 size-4 rounded accent-brand-700"
          />
          <span>
            I agree to Jhaytermax’s{" "}
            <Link href="/terms" target="_blank" className="font-medium text-brand-700 underline-offset-2 hover:underline">terms of service</Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank" className="font-medium text-brand-700 underline-offset-2 hover:underline">privacy policy</Link>.
          </span>
        </label>

        <Button
          type="submit"
          className="h-12 w-full rounded-full text-base transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
          disabled={loading || !agreed}
          title={agreed ? undefined : "Tick the box above to continue"}
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Creating your account…
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={`/login${nextQuery}`}
          className="font-semibold text-brand-700 hover:text-brand-900"
        >
          Sign in
        </Link>
      </p>
      <p className="mt-3 text-center text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Back to the shop
        </Link>
      </p>
    </AuthShell>
  )
}
