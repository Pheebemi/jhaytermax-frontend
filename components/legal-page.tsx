import Link from "next/link"

import { POLICY_UPDATED, site } from "@/lib/site"

export function LegalPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string
  title: string
  intro: string
  children: React.ReactNode
}) {
  return (
    <main className="mx-auto max-w-3xl px-5 pt-8 sm:px-6 sm:pt-12">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">{eyebrow}</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-brand-950 sm:text-5xl">{title}</h1>
      <p className="mt-3 text-lg text-foreground/70">{intro}</p>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: {POLICY_UPDATED}</p>
      <div className="legal mt-10 space-y-8 text-[15px] leading-relaxed text-foreground/85 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-brand-950 [&_li]:ml-5 [&_li]:list-disc [&_p+p]:mt-3 [&_section>*+*]:mt-3 [&_a]:font-medium [&_a]:text-brand-700 [&_a:hover]:underline">
        {children}
      </div>
      <p className="mt-12 rounded-2xl bg-muted/60 p-5 text-sm text-muted-foreground">
        Questions about this page? <Link href="/contact" className="font-medium text-brand-700 hover:underline">Contact us</Link>
        {site.email ? <> or email <a href={`mailto:${site.email}`} className="font-medium text-brand-700 hover:underline">{site.email}</a></> : null}.
      </p>
    </main>
  )
}
