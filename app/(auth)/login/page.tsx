"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import { AuthShell, Field, nextPath, useNextQuery } from "@/components/auth-shell"
import { Button } from "@/components/ui/button"
import { loginApi, meApi, storeTokens } from "@/lib/auth"

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const nextQuery = useNextQuery()

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    const formData = new FormData(event.currentTarget)
    const identifier = ((formData.get("identifier") as string) || "").trim()
    const password = (formData.get("password") as string) || ""

    try {
      const tokens = await loginApi(identifier, password)
      storeTokens(tokens)
      const profile = await meApi(tokens.access)
      const isAdmin = profile.role === "admin" || profile.is_staff || profile.is_superuser
      toast.success(profile.first_name ? `Hi, ${profile.first_name}` : "Signed in")
      router.push(nextPath() ?? (isAdmin ? "/blue" : "/buyer"))
    } catch (err) {
      const message = (err as Error)?.message ?? ""
      toast.error("We couldn't sign you in", {
        description: message.includes("credentials") || message.includes("active account")
          ? "That email/username and password don't match. Please try again."
          : message || "Please check your details and try again.",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to check out, follow your orders and manage your account.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Email or username" name="identifier" required autoComplete="username" autoFocus placeholder="you@example.com" />
        <Field label="Password" name="password" type="password" required autoComplete="current-password" placeholder="Your password" />
        <p className="-mt-2 text-right text-sm">
          <Link href="/forgot-password" className="font-medium text-brand-700 hover:text-brand-900">
            Forgot password?
          </Link>
        </p>

        <Button type="submit" className="h-12 w-full rounded-full text-base" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        New to Jhaytermax?{" "}
        <Link
          href={`/signup${nextQuery}`}
          className="font-semibold text-brand-700 hover:text-brand-900"
        >
          Create a free account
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
