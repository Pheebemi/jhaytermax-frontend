import Image from "next/image"
import Link from "next/link"

import { cn } from "@/lib/utils"

/*
 * Jhaytermax Limited brand assets (public/brand):
 *   logo-horizontal(-light).png  JT mark + JHAYTERMAX LIMITED, side by side
 *   logo-stacked(-light).png     JT mark above the name
 *   logo-mark(-light).png        JT monogram only
 *   pattern(-light).png          leaf-circuit texture
 * The "-light" versions are for dark backgrounds (green turned cream, gold lifted).
 */

/** Horizontal logo linking home. Used in the header, footer and admin sidebar. */
const LOCKUP_SIZE = {
  md: "h-11 w-auto sm:h-12",
  lg: "h-14 w-auto sm:h-16",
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
        src={inverted ? "/brand/logo-horizontal-light.png" : "/brand/logo-horizontal.png"}
        alt="Jhaytermax Limited"
        width={1400}
        height={371}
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
