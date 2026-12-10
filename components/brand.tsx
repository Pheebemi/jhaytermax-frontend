import Image from "next/image"
import Link from "next/link"

import { cn } from "@/lib/utils"

/**
 * The Jhaytermax lockup: logo emblem + name.
 *
 * `inverted` is for dark backgrounds. The emblem's dark olive gear would vanish
 * there, so it sits on a light tile instead.
 */
export function BrandMark({
  className,
  inverted = false,
  showTagline = true,
}: {
  className?: string
  inverted?: boolean
  showTagline?: boolean
}) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)} aria-label="Jhaytermax Integrated Enterprise, home">
      <span
        className={cn(
          "relative flex shrink-0 items-center justify-center transition-transform duration-300 group-hover:-rotate-3",
          inverted ? "size-12 rounded-xl bg-cream p-1" : "w-[3.75rem]"
        )}
      >
        <Image src="/brand/logo-mark.png" alt="" width={448} height={309} priority className="h-auto w-full" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[1.15rem] font-bold uppercase tracking-[0.04em]",
            inverted ? "text-cream" : "text-brand-900"
          )}
        >
          Jhaytermax
        </span>
        {showTagline ? (
          <span
            className={cn(
              "mt-1 text-[0.58rem] font-semibold uppercase tracking-[0.2em]",
              inverted ? "text-harvest-300/90" : "text-harvest-700"
            )}
          >
            Integrated Enterprise
          </span>
        ) : null}
      </span>
    </Link>
  )
}

/** The full logo (globe, leaf, gear, swoosh, ribbon). Needs a light background. */
export function FullLogo({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/brand/logo-full.png"
      alt="Jhaytermax Integrated Enterprise"
      width={578}
      height={514}
      priority={priority}
      className={cn("h-auto", className)}
    />
  )
}
