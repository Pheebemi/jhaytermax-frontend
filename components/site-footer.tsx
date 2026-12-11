import Link from "next/link"

import { Mail, Phone } from "lucide-react"

import { BrandMark } from "@/components/brand"
import { SocialLinks } from "@/components/social-icons"
import { site } from "@/lib/site"

const columns = [
  {
    title: "Shop",
    links: [
      { href: "/products", label: "All products" },
      { href: "/cart", label: "Your cart" },
      { href: "/checkout", label: "Checkout" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Sign in" },
      { href: "/signup", label: "Create an account" },
      { href: "/track", label: "Track an order" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/contact", label: "Contact us" },
      { href: "/refunds", label: "Delivery & refunds" },
      { href: "/terms", label: "Terms of service" },
      { href: "/privacy", label: "Privacy policy" },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-brand-950 text-cream/80">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs space-y-4">
          <BrandMark inverted size="lg" priority={false} />
          <p className="text-sm leading-relaxed text-cream/65">
            Good food, honestly sourced. We bring the harvest from trusted farms to your kitchen, shop or
            business, with fair prices and careful handling.
          </p>
          <ul className="space-y-1.5 text-sm">
            <li>
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 hover:text-cream">
                <Phone className="size-4 text-harvest-300" /> {site.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${site.email}`} className="inline-flex items-center gap-2 hover:text-cream">
                <Mail className="size-4 text-harvest-300" /> {site.email}
              </a>
            </li>
          </ul>
          <SocialLinks tone="dark" whatsapp={site.whatsapp} facebook={site.social.facebook} instagram={site.social.instagram} />
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-harvest-300">{col.title}</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-cream">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-xs text-cream/50 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Jhaytermax Limited. All rights reserved.</p>
          <p>Payments secured by Paystack · Prices in Nigerian Naira (₦)</p>
        </div>
      </div>
    </footer>
  )
}
