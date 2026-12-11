"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { MessageCircle, MessageSquarePlus, X } from "lucide-react"

import { ChatThread } from "@/components/chat/chat-thread"
import { WhatsAppIcon } from "@/components/social-icons"
import { ensureProfileWithRefresh, getTokens, type UserProfile } from "@/lib/auth"
import { fetchConversations, fetchUnread, OPEN_CHAT_EVENT, type ChatMode, type Conversation } from "@/lib/chat"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

type Target = { id: number | null; orderId?: number | null; orderRef?: string | null }

/** Floating "Chat with us" button and panel, on every shop page. */
export function ChatWidget() {
  const pathname = usePathname() ?? "/"
  const [open, setOpen] = useState(false)
  const [me, setMe] = useState<UserProfile | null | "guest">(null)
  const [target, setTarget] = useState<Target | null>(null)
  const [current, setCurrent] = useState<Conversation | null>(null)
  const [unread, setUnread] = useState(0)
  const [chatMode, setChatMode] = useState<ChatMode | null>(null)

  // Who is this? Staff use the dashboard instead, so the bubble hides for them.
  useEffect(() => {
    if (!getTokens()) {
      Promise.resolve().then(() => setMe("guest"))
      return
    }
    ensureProfileWithRefresh()
      .then(setMe)
      .catch(() => setMe("guest"))
  }, [pathname])

  const profile = me !== null && me !== "guest" ? me : null
  const signedIn = profile !== null
  const isStaff = Boolean(profile && (profile.role === "admin" || profile.is_staff || profile.is_superuser))

  // Pick the chat to show: the latest open one, unless asked about a specific order.
  const choose = useCallback(async (orderId?: number | null, orderRef?: string | null) => {
    try {
      const chats = await fetchConversations()
      const match = orderId
        ? chats.find((c) => c.order === orderId && c.status === "open")
        : chats.find((c) => c.status === "open") ?? chats[0]
      setCurrent(match ?? null)
      setTarget(match ? { id: match.id } : { id: null, orderId: orderId ?? null, orderRef: orderRef ?? null })
    } catch {
      setTarget({ id: null, orderId: orderId ?? null, orderRef: orderRef ?? null })
    }
  }, [])

  const show = useCallback(
    (orderId?: number | null, orderRef?: string | null) => {
      setOpen(true)
      if (signedIn) choose(orderId, orderRef)
    },
    [signedIn, choose]
  )

  // Opened from elsewhere ("Report a problem" on an order) or from an email link (?chat=open).
  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent<{ orderId?: number; orderRef?: string }>).detail ?? {}
      show(d.orderId, d.orderRef)
    }
    window.addEventListener(OPEN_CHAT_EVENT, handler)
    return () => window.removeEventListener(OPEN_CHAT_EVENT, handler)
  }, [show])

  useEffect(() => {
    if (me === null) return
    if (new URLSearchParams(window.location.search).get("chat") === "open") {
      Promise.resolve().then(() => show())
    }
  }, [me, show])

  // Unread badge while the panel is closed.
  useEffect(() => {
    if (!signedIn || isStaff || open) return
    let live = true
    const load = () =>
      document.visibilityState === "visible" &&
      fetchUnread()
        .then((r) => live && setUnread(r.unread))
        .catch(() => {})
    load()
    const timer = setInterval(load, 30000)
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [signedIn, isStaff, open])

  if (me === null || isStaff) return null

  const nextHere = encodeURIComponent(`${pathname}?chat=open`)

  return (
    <>
      {open ? (
        <section
          aria-label="Live chat"
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-white shadow-2xl sm:inset-auto sm:bottom-24 sm:right-5 sm:h-[600px] sm:max-h-[calc(100vh-8rem)] sm:w-[380px] sm:rounded-3xl sm:border sm:border-border/70"
        >
          <header className="flex items-center gap-3 bg-brand-950 px-4 py-3.5 text-cream">
            <span className="relative flex size-10 items-center justify-center rounded-full bg-harvest-300 font-display text-lg font-bold text-brand-950">
              J
              <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-brand-950 bg-emerald-400" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-semibold leading-tight">
                {chatMode === "bot" ? "Jhaytermax Assistant" : "Jhaytermax Support"}
                {chatMode === "bot" ? (
                  <span className="rounded bg-harvest-300 px-1 py-px text-[9px] font-bold uppercase tracking-wide text-brand-950">BOT</span>
                ) : null}
              </p>
              <p className="truncate text-xs text-cream/65">
                {current?.order_ref
                  ? `About order ${current.order_ref}`
                  : chatMode === "bot"
                    ? "Instant answers · a person can take over anytime"
                    : "We usually reply within a few minutes"}
              </p>
            </div>
            {signedIn && target?.id ? (
              <button
                type="button"
                onClick={() => {
                  setCurrent(null)
                  setTarget({ id: null })
                }}
                className="rounded-full p-2 text-cream/80 hover:bg-white/10 hover:text-cream"
                aria-label="Start a new chat"
                title="Start a new chat"
              >
                <MessageSquarePlus className="size-5" />
              </button>
            ) : null}
            <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 text-cream/80 hover:bg-white/10 hover:text-cream" aria-label="Close chat">
              <X className="size-5" />
            </button>
          </header>

          {!signedIn ? (
            <div className="flex flex-1 flex-col justify-center gap-4 bg-cream/60 p-6 text-center">
              <MessageCircle className="mx-auto size-10 text-brand-600" />
              <div>
                <p className="font-display text-xl font-semibold text-brand-950">Chat with our team</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Sign in so we can see your orders and reply to you here. You can send photos too.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Link href={`/login?next=${nextHere}`} className="rounded-full bg-brand-800 px-5 py-2.5 text-sm font-semibold text-cream hover:bg-brand-900">
                  Sign in to chat
                </Link>
                <Link href={`/signup?next=${nextHere}`} className="rounded-full border border-border bg-white px-5 py-2.5 text-sm font-semibold text-brand-800 hover:border-brand-300">
                  Create an account
                </Link>
              </div>
              {site.whatsapp ? (
                <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 text-sm font-medium text-brand-700 hover:text-brand-900">
                  <WhatsAppIcon className="size-4" /> Or message us on WhatsApp
                </a>
              ) : null}
            </div>
          ) : target === null ? (
            <div className="flex-1 animate-pulse bg-cream/60" />
          ) : (
            <ChatThread
              key={target.id ?? `new-${target.orderId ?? ""}`}
              className="flex-1"
              conversationId={target.id}
              viewer="customer"
              orderId={target.orderId}
              orderRef={target.orderRef}
              onModeChange={setChatMode}
              onStarted={(c) => {
                setCurrent(c)
                setTarget({ id: c.id })
              }}
              intro={
                target.id ? null : (
                  <div className="rounded-2xl border border-border/70 bg-white p-4 text-sm text-foreground/80">
                    <p className="font-semibold text-brand-950">Hi{profile?.first_name ? ` ${profile.first_name}` : ""}! How can we help?</p>
                    <p className="mt-1">
                      Ask about an order, pickup or a product. If something arrived damaged, tap the photo button to send us a picture.
                    </p>
                  </div>
                )
              }
            />
          )}
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => (open ? setOpen(false) : show())}
        className={cn(
          "fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-brand-800 py-3.5 pl-4 pr-5 font-semibold text-cream shadow-[0_12px_30px_-10px_rgba(6,54,18,0.6)] transition hover:bg-brand-900",
          open && "max-sm:hidden"
        )}
        aria-label={open ? "Close chat" : "Chat with us"}
      >
        {open ? <X className="size-5" /> : <MessageCircle className="size-5" />}
        <span className="hidden sm:inline">{open ? "Close" : "Chat with us"}</span>
        {!open && unread > 0 ? (
          <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-harvest-500 text-xs font-bold text-brand-950 ring-2 ring-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>
    </>
  )
}
