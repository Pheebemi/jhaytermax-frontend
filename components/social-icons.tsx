import { cn } from "@/lib/utils"

type IconProps = { className?: string }

export function FacebookIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-5", className)} fill="currentColor">
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3Z" />
    </svg>
  )
}

export function InstagramIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-5", className)} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function WhatsAppIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-5", className)} fill="currentColor">
      <path d="M12 2.5a9.4 9.4 0 0 0-8.1 14.2L2.6 21.5l4.9-1.3A9.4 9.4 0 1 0 12 2.5Zm0 17.2a7.8 7.8 0 0 1-4-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A7.8 7.8 0 1 1 12 19.7Zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.4 6.4 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1c0 1.2.9 2.4 1 2.6.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.2Z" />
    </svg>
  )
}

/** Facebook / Instagram / WhatsApp buttons. */
export function SocialLinks({
  facebook,
  instagram,
  whatsapp,
  className,
  tone = "light",
}: {
  facebook?: string
  instagram?: string
  whatsapp?: string
  className?: string
  tone?: "light" | "dark"
}) {
  const links = [
    whatsapp && { href: `https://wa.me/${whatsapp}`, label: "Chat with us on WhatsApp", Icon: WhatsAppIcon },
    facebook && { href: facebook, label: "Jhaytermax Limited on Facebook", Icon: FacebookIcon },
    instagram && { href: instagram, label: "Jhaytermax Limited on Instagram", Icon: InstagramIcon },
  ].filter(Boolean) as Array<{ href: string; label: string; Icon: (p: IconProps) => React.ReactElement }>

  return (
    <div className={cn("flex gap-2", className)}>
      {links.map(({ href, label, Icon }) => (
        <a
          key={href}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          title={label}
          className={cn(
            "flex size-10 items-center justify-center rounded-full transition",
            tone === "dark"
              ? "bg-white/10 text-cream hover:bg-harvest-300 hover:text-brand-950"
              : "bg-brand-50 text-brand-800 hover:bg-brand-700 hover:text-cream"
          )}
        >
          <Icon />
        </a>
      ))}
    </div>
  )
}
