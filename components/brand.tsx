import Image from "next/image"
import Link from "next/link"

import { cn } from "@/lib/utils"

/*
 * Jhaytermax Limited brand assets (public/brand):
 *   logo-stacked(-light).png     OFFICIAL logo: JT mark with JHAYTERMAX LIMITED underneath
 *   logo-mark(-light).png        JT monogram only (icons, placeholders)
 *   pattern(-light).png          leaf-circuit texture
 * The "-light" versions are for dark backgrounds (green turned cream, gold lifted).
 */

/** The official (stacked) logo linking home. Used in the header, footer and admin sidebar. */
const LOCKUP_SIZE = {
  md: "h-12 w-auto sm:h-14",
  lg: "h-24 w-auto sm:h-28",
} as const

export function BrandMark({
  className,
  inverted = false,
  priority = true,
  size = "md",
}: {
  className?: string
  inverted?: boolean
  priority?: boolean
  size?: keyof typeof LOCKUP_SIZE
}) {
  return (
    <Link href="/" className={cn("inline-flex shrink-0 items-center", className)} aria-label="Jhaytermax Limited, home">
      <Image
        src={inverted ? "/brand/logo-stacked-light.png" : "/brand/logo-stacked.png"}
        alt="Jhaytermax Limited"
        width={1000}
        height={661}
        priority={priority}
        className={LOCKUP_SIZE[size]}
      />
    </Link>
  )
}

/** Stacked logo (mark above name) for hero moments: sign-in, closing sections. */
export function FullLogo({
  className,
  priority,
  onDark = false,
}: {
  className?: string
  priority?: boolean
  onDark?: boolean
}) {
  return (
    <Image
      src={onDark ? "/brand/logo-stacked-light.png" : "/brand/logo-stacked.png"}
      alt="Jhaytermax Limited"
      width={1000}
      height={661}
      priority={priority}
      className={cn("h-auto", className)}
    />
  )
}

/** The JT monogram on its own. */
export function LogoMark({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <Image
      src={onDark ? "/brand/logo-mark-light.png" : "/brand/logo-mark.png"}
      alt=""
      width={800}
      height={819}
      className={cn("h-auto", className)}
    />
  )
}

/** Leaf-circuit texture for backgrounds. Decorative; sits behind content. */
export function BrandPattern({
  onDark = false,
  className,
  size = 520,
}: {
  onDark?: boolean
  className?: string
  size?: number
}) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0", className)}
      style={{
        backgroundImage: `url(${onDark ? "/brand/pattern-light.png" : "/brand/pattern.png"})`,
        backgroundSize: `${size}px ${size}px`,
        backgroundRepeat: "repeat",
      }}
    />
  )
}
