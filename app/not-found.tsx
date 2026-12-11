import Link from "next/link"

import { LogoMark } from "@/components/brand"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-lg flex-col items-center px-5 py-24 text-center">
      <LogoMark className="w-20 opacity-80" />
      <p className="mt-6 text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">Page not found</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-brand-950">This page has gone to market</h1>
      <p className="mt-3 text-muted-foreground">The link may be old, or the product may no longer be available.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild className="rounded-full"><Link href="/products">Browse products</Link></Button>
        <Button asChild variant="outline" className="rounded-full"><Link href="/">Go home</Link></Button>
      </div>
    </main>
  )
}
