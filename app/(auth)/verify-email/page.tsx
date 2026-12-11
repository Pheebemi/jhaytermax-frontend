"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Loader2, MailCheck } from "lucide-react"
import { toast } from "sonner"

import { AuthShell, nextPath } from "@/components/auth-shell"
import { Button } from "@/components/ui/button"
import {
  confirmVerificationCode,
  ensureProfileWithRefresh,
  getTokens,
  needsEmailCheck,
  sendVerificationCode,
  type UserProfile,
} from "@/lib/auth"
import { cn } from "@/lib/utils"

const LENGTH = 6

export default function VerifyEmailPage() {
  const router = useRouter()
  const [me, setMe] = useState<UserProfile | null>(null)
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""))
  const [checking, setChecking] = useState(false)
  const [sending, setSending] = useState(false)
  const [wait, setWait] = useState(0) // seconds until "resend" is allowed
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const boxes = useRef<Array<HTMLInputElement | null>>([])

  const goNext = () => router.replace(nextPath() ?? "/buyer")

  useEffect(() => {
    if (!getTokens()) {
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`)
      return
    }
    ensureProfileWithRefresh()
      .then((profile) => {
        if (!needsEmailCheck(profile)) return goNext()
        setMe(profile)
        const params = new URLSearchParams(window.location.search)
        // Arrived from the "Confirm my email" button in the email: the code is in the link.
        const linkCode = (params.get("code") ?? "").replace(/\D/g, "")
        if (linkCode.length === LENGTH) {
          setDigits(linkCode.split(""))
          submit(linkCode)
          return
        }
        // Coming straight from sign-up: a code was just emailed.
        if (params.get("sent") === "1") {
          setSent(true)
          setWait(60)
        }
      })
      .catch(() => router.replace("/login?next=/verify-email"))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const submit = async (code: string) => {
    setChecking(true)
    setError(null)
    try {
      await confirmVerificationCode(code)
      toast.success("Email confirmed", { description: "You're all set to order." })
      goNext()
    } catch (err) {
      setError((err as Error).message)
      setDigits(Array(LENGTH).fill(""))
      boxes.current[0]?.focus()
    } finally {
      setChecking(false)
    }
  }

  const fill = (start: number, text: string) => {
    const incoming = text.replace(/\D/g, "").slice(0, LENGTH - start).split("")
    if (incoming.length === 0) return
    const next = [...digits]
    incoming.forEach((d, i) => (next[start + i] = d))
    setDigits(next)
    setError(null)
    const filled = next.join("")
    if (filled.length === LENGTH) submit(filled)
    else boxes.current[Math.min(start + incoming.length, LENGTH - 1)]?.focus()
  }

  const onKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      const next = [...digits]
      next[i - 1] = ""
      setDigits(next)
      boxes.current[i - 1]?.focus()
    } else if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus()
    else if (e.key === "ArrowRight" && i < LENGTH - 1) boxes.current[i + 1]?.focus()
  }

  const resend = async () => {
    setSending(true)
    setError(null)
    try {
      const res = await sendVerificationCode()
      toast.success("Code sent", { description: res.detail })
      setSent(true)
      setWait(res.retryAfter)
      setDigits(Array(LENGTH).fill(""))
      boxes.current[0]?.focus()
    } catch (err) {
      const e = err as Error & { retryAfter?: number }
      if (e.retryAfter) setWait(e.retryAfter)
      toast.error(e.message)
    } finally {
      setSending(false)
    }
  }

  if (!me) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <Loader2 className="size-6 animate-spin text-brand-600" />
      </div>
    )
  }

  return (
    <AuthShell
      title="Check your email"
      subtitle={sent ? `We sent a 6-digit code to ${me.email}. Enter it below.` : `Confirm ${me.email} to start ordering.`}
    >
      <div className="flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-900">
        <MailCheck className="size-5 shrink-0 text-brand-600" />
        <span>Can’t see it? Check your spam or promotions folder. The code lasts 15 minutes.</span>
      </div>

      <form
        className="mt-8"
        onSubmit={(e) => {
          e.preventDefault()
          const code = digits.join("")
          if (code.length === LENGTH) submit(code)
        }}
      >
        <fieldset disabled={checking} className="flex justify-between gap-2" aria-label="6-digit code">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                boxes.current[i] = el
              }}
              value={d}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              autoFocus={i === 0}
              aria-label={`Digit ${i + 1}`}
              maxLength={LENGTH}
              onChange={(e) => fill(i, e.target.value)}
              onPaste={(e) => {
                e.preventDefault()
                fill(0, e.clipboardData.getData("text"))
              }}
              onKeyDown={(e) => onKeyDown(i, e)}
              onFocus={(e) => e.target.select()}
              className={cn(
                "h-14 w-full min-w-0 rounded-xl border bg-white text-center font-mono text-2xl font-bold text-brand-950 outline-none transition",
                "focus:border-brand-500 focus:ring-3 focus:ring-brand-100",
                error ? "border-red-400" : "border-input"
              )}
            />
          ))}
        </fieldset>
        {error ? <p role="alert" className="mt-3 text-sm text-red-700">{error}</p> : null}

        <Button type="submit" className="mt-6 h-12 w-full rounded-full text-base" disabled={checking || digits.join("").length < LENGTH}>
          {checking ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Checking…
            </>
          ) : (
            "Confirm email"
          )}
        </Button>
      </form>

      <div className="mt-6 text-center text-sm text-muted-foreground">
        {wait > 0 ? (
          <span>You can ask for a new code in {wait}s</span>
        ) : (
          <button type="button" onClick={resend} disabled={sending} className="font-semibold text-brand-700 hover:text-brand-900 disabled:opacity-60">
            {sending ? "Sending…" : sent ? "Send me a new code" : "Email me a code"}
          </button>
        )}
      </div>
      <p className="mt-8 text-center text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          ← Back to the shop
        </Link>
      </p>
    </AuthShell>
  )
}
