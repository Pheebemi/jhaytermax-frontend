"use client"

import Link from "next/link"
import { useEffect } from "react"

import { Button } from "@/components/ui/button"

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="mx-auto max-w-lg px-5 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">Something went wrong</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-brand-950">Sorry, that didn’t load</h1>
      <p className="mt-3 text-muted-foreground">
        Please try again. If it keeps happening, <Link href="/contact" className="font-medium text-brand-700 hover:underline">let us know</Link>.
      </p>
      {error.digest ? <p className="mt-2 font-mono text-xs text-muted-foreground">Reference: {error.digest}</p> : null}
      <div className="mt-8 flex justify-center gap-3">
        <Button className="rounded-full" onClick={reset}>Try again</Button>
        <Button asChild variant="outline" className="rounded-full"><Link href="/">Go home</Link></Button>
      </div>
    </main>
  )
}
