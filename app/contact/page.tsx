import type { Metadata } from "next"
import Link from "next/link"
import { Clock, Mail, MapPin, MessageCircle, PackageSearch, Phone } from "lucide-react"

import { OpenChatButton } from "@/components/chat/open-chat-button"
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/components/social-icons"

import { site } from "@/lib/site"

export const metadata: Metadata = {
  title: "Contact us",
  description: "Get in touch with Jhaytermax Limited about an order, pickup or bulk purchase.",
}

export default function ContactPage() {
  const sameNumber = site.phone.replace(/\D/g, "") === site.whatsapp
  const methods = [
    site.whatsapp && {
      icon: WhatsAppIcon,
      label: "WhatsApp",
      value: sameNumber ? site.phone : `+${site.whatsapp}`,
      href: `https://wa.me/${site.whatsapp}`,
      hint: "Quickest for order questions",
    },
    site.phone && { icon: Phone, label: "Call us", value: site.phone, href: `tel:${site.phone.replace(/\s/g, "")}`, hint: site.hours },
    site.email && { icon: Mail, label: "Email", value: site.email, href: `mailto:${site.email}`, hint: "We reply within one working day" },
    site.social.facebook && { icon: FacebookIcon, label: "Facebook", value: "Jhaytermax Limited", href: site.social.facebook, hint: "Follow for new stock and offers" },
    site.social.instagram && { icon: InstagramIcon, label: "Instagram", value: "@jhaytermax", href: site.social.instagram, hint: "Photos of fresh arrivals" },
    site.address && { icon: MapPin, label: "Address", value: site.address, href: null, hint: null },
  ].filter(Boolean) as Array<{
    icon: React.ComponentType<{ className?: string }>
    label: string
    value: string
    href: string | null
    hint: string | null
  }>

  return (
    <main className="mx-auto max-w-4xl px-5 pt-8 sm:px-6 sm:pt-12">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-harvest-700">Contact</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-brand-950 sm:text-5xl">We’re here to help</h1>
      <p className="mt-3 max-w-xl text-lg text-foreground/70">
        Questions about an order, pickup, or buying in bulk for your shop or business? Reach us any of these ways.
      </p>

      <div className="mt-10 flex flex-col gap-4 rounded-2xl border-2 border-brand-200 bg-brand-50 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-800 text-cream">
            <MessageCircle className="size-5" />
          </span>
          <div>
            <p className="font-display text-xl font-semibold text-brand-950">Live chat</p>
            <p className="text-sm text-foreground/70">
              Chat with our team right here. Got a damaged or wrong item? Send us a photo in the chat.
            </p>
          </div>
        </div>
        <OpenChatButton className="shrink-0 rounded-full bg-brand-800 px-5 py-2.5 text-sm font-semibold text-cream hover:bg-brand-900" />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {methods.map(({ icon: Icon, label, value, href, hint }) => {
          const body = (
            <>
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="size-5" />
              </span>
              <span>
                <span className="block text-sm text-muted-foreground">{label}</span>
                <span className="block font-semibold text-foreground">{value}</span>
                {hint ? <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span> : null}
              </span>
            </>
          )
          return href ? (
            <a key={label} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="flex gap-4 rounded-2xl border border-border/70 bg-white p-5 transition hover:border-brand-300">
              {body}
            </a>
          ) : (
            <div key={label} className="flex gap-4 rounded-2xl border border-border/70 bg-white p-5">{body}</div>
          )
        })}
        {methods.length === 0 ? (
          <p className="rounded-2xl bg-muted/60 p-5 text-muted-foreground sm:col-span-2">Contact details will appear here soon.</p>
        ) : null}
        <div className="flex gap-4 rounded-2xl border border-border/70 bg-white p-5">
          <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Clock className="size-5" />
          </span>
          <span>
            <span className="block text-sm text-muted-foreground">Opening hours</span>
            <span className="block font-semibold text-foreground">{site.hours}</span>
          </span>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-4 rounded-2xl bg-brand-950 p-6 text-cream sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-xl font-semibold">Already ordered?</p>
          <p className="text-sm text-cream/70">Check your order and payment status any time, no account needed.</p>
        </div>
        <Link href="/track" className="inline-flex items-center justify-center gap-2 rounded-full bg-harvest-300 px-5 py-2.5 text-sm font-semibold text-brand-950 hover:bg-harvest-500">
          <PackageSearch className="size-4" /> Track an order
        </Link>
      </div>
    </main>
  )
}
