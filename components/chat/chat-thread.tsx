"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ImagePlus, Loader2, SendHorizontal, X } from "lucide-react"
import { toast } from "sonner"

import { formatBytes, prepareProductImage } from "@/lib/image-prep"
import {
  CHAT_READ_EVENT,
  chatTime,
  fetchMessages,
  requestPerson,
  sendMessage,
  sendTyping,
  startConversation,
  useChatImage,
  type ChatMessage,
  type ChatMode,
  type Conversation,
} from "@/lib/chat"
import { cn } from "@/lib/utils"

const POLL_MS = 3000
const TYPING_PING_MS = 3000

function TypingBubble({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-start gap-1" aria-live="polite">
      <span className="px-1 text-[11px] font-medium text-muted-foreground">{label}</span>
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-border/70 bg-white px-4 py-3 shadow-sm" aria-label={label}>
        {[0, 150, 300].map((delay) => (
          <span key={delay} className="size-2 animate-bounce rounded-full bg-brand-500" style={{ animationDelay: `${delay}ms` }} />
        ))}
      </div>
    </div>
  )
}

function ChatPhoto({ messageId }: { messageId: number }) {
  const { src, failed } = useChatImage(messageId)
  if (failed) return <p className="text-xs opacity-70">Photo couldn’t load</p>
  if (!src) return <div className="h-40 w-48 animate-pulse rounded-xl bg-black/10" />
  return (
    <a href={src} target="_blank" rel="noreferrer" className="block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Photo sent in chat" className="max-h-64 w-auto max-w-full rounded-xl object-cover" />
    </a>
  )
}

function Bubble({ m, mine }: { m: ChatMessage; mine: boolean }) {
  return (
    <div className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start")}>
      {!mine || m.from_bot ? (
        <span className="flex items-center gap-1.5 px-1 text-[11px] font-medium text-muted-foreground">
          {m.sender_name}
          {m.from_bot ? (
            <span className="rounded bg-harvest-100 px-1 py-px text-[9px] font-bold uppercase tracking-wide text-harvest-700">BOT</span>
          ) : null}
        </span>
      ) : null}
      <div
        className={cn(
          "max-w-[85%] space-y-2 rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm",
          mine && m.from_bot
            ? "rounded-br-md bg-brand-100 text-brand-950"
            : mine
              ? "rounded-br-md bg-brand-800 text-cream"
              : m.from_bot
                ? "rounded-bl-md border border-brand-100 bg-brand-50 text-foreground"
                : "rounded-bl-md border border-border/70 bg-white text-foreground"
        )}
      >
        {m.has_image ? <ChatPhoto messageId={m.id} /> : null}
        {m.body ? <p className="whitespace-pre-wrap break-words">{m.body}</p> : null}
      </div>
      <span className="px-1 text-[10px] text-muted-foreground">{chatTime(m.created_at)}</span>
    </div>
  )
}

/**
 * One conversation: history, live updates (polling) and the message box.
 * With `conversationId={null}` (customer only) it shows a new-chat box; the first
 * message creates the conversation and calls `onStarted`.
 */
export function ChatThread({
  conversationId,
  viewer,
  orderId,
  orderRef,
  intro,
  onStarted,
  onActivity,
  onModeChange,
  className,
}: {
  conversationId: number | null
  viewer: "customer" | "staff"
  orderId?: number | null
  orderRef?: string | null
  intro?: React.ReactNode
  onStarted?: (c: Conversation) => void
  onActivity?: () => void
  onModeChange?: (mode: ChatMode) => void
  className?: string
}) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(conversationId ? null : [])
  const [status, setStatus] = useState<"open" | "closed">("open")
  const [otherTyping, setOtherTyping] = useState(false)
  const [botTyping, setBotTyping] = useState(false)
  const [mode, setModeState] = useState<ChatMode>(viewer === "customer" && !conversationId ? "bot" : "human")
  const [askingPerson, setAskingPerson] = useState(false)
  const setMode = useCallback(
    (m: ChatMode) => {
      setModeState(m)
      onModeChange?.(m)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  const lastPing = useRef(0)
  const [text, setText] = useState("")
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null)
  const [sending, setSending] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const lastId = useRef(0)

  const append = useCallback((incoming: ChatMessage[]) => {
    if (!incoming.length) return
    setMessages((prev) => {
      const seen = new Set((prev ?? []).map((m) => m.id))
      const merged = [...(prev ?? []), ...incoming.filter((m) => !seen.has(m.id))]
      lastId.current = merged.length ? merged[merged.length - 1].id : 0
      return merged
    })
  }, [])

  // Load history, then poll for new messages while the tab is visible.
  useEffect(() => {
    if (!conversationId) return
    let live = true
    lastId.current = 0
    fetchMessages(conversationId)
      .then((data) => {
        if (!live) return
        setStatus(data.status)
        setMode(data.mode)
        setOtherTyping(data.typing)
        setBotTyping(Boolean(data.bot_typing))
        setMessages([])
        append(data.messages)
        window.dispatchEvent(new Event(CHAT_READ_EVENT))
      })
      .catch((err) => live && toast.error(err.message))
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible" || !lastId.current) return
      fetchMessages(conversationId, lastId.current)
        .then((data) => {
          if (!live) return
          setStatus(data.status)
          setMode(data.mode)
          setOtherTyping(data.typing && !data.messages.length)
          setBotTyping(Boolean(data.bot_typing) && !data.messages.length)
          if (data.messages.length) {
            append(data.messages)
            onActivity?.()
          }
        })
        .catch(() => {})
    }, POLL_MS)
    return () => {
      live = false
      clearInterval(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, append, setMode])

  // Keep the newest message (and the typing bubble) in view.
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages?.length, otherTyping, botTyping])

  // Tell the other side we're typing, at most every few seconds.
  const typed = (value: string) => {
    setText(value)
    if (!conversationId || !value.trim()) return
    const now = Date.now()
    if (now - lastPing.current > TYPING_PING_MS) {
      lastPing.current = now
      sendTyping(conversationId)
    }
  }

  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.preview)
  }, [photo])

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    setPreparing(true)
    try {
      const prepared = await prepareProductImage(file)
      setPhoto({ file: prepared.file, preview: URL.createObjectURL(prepared.file) })
    } catch (err) {
      toast.error((err as Error).message || "That photo couldn’t be used.")
    } finally {
      setPreparing(false)
      if (fileInput.current) fileInput.current.value = ""
    }
  }

  const send = async () => {
    const body = text.trim()
    if ((!body && !photo) || sending) return
    setSending(true)
    try {
      if (conversationId) {
        append([await sendMessage(conversationId, body, photo?.file)])
        setStatus("open")
        if (viewer === "staff") setMode("human") // replying takes the chat over from the assistant
        else if (mode === "bot") setOtherTyping(true) // the assistant starts writing straight away
      } else {
        const res = await startConversation(body, photo?.file, orderId)
        append([res.message])
        setMode(res.conversation.mode)
        if (res.conversation.mode === "bot") setOtherTyping(true)
        onStarted?.(res.conversation)
      }
      setText("")
      setPhoto(null)
      lastPing.current = 0
      onActivity?.()
    } catch (err) {
      toast.error("Message not sent", { description: (err as Error).message })
    } finally {
      setSending(false)
    }
  }

  const mine = (m: ChatMessage) => (viewer === "staff" ? m.from_staff : !m.from_staff)

  const askForPerson = async () => {
    if (!conversationId) return
    setAskingPerson(true)
    try {
      await requestPerson(conversationId)
      setMode("human")
      const data = await fetchMessages(conversationId, lastId.current)
      append(data.messages)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setAskingPerson(false)
    }
  }

  const typingLabel =
    viewer === "staff" ? "Customer is typing…" : mode === "bot" ? "Jhaytermax Assistant is typing…" : "Jhaytermax Support is typing…"

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto bg-cream/60 px-4 py-4">
        {intro}
        {messages === null ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-5 animate-spin text-brand-600" />
          </div>
        ) : (
          messages.map((m) => <Bubble key={m.id} m={m} mine={mine(m)} />)
        )}
        {otherTyping ? <TypingBubble label={typingLabel} /> : null}
        {viewer === "staff" && botTyping ? <TypingBubble label="Assistant is writing a reply…" /> : null}
        {status === "closed" ? (
          <p className="mx-auto w-fit rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
            {viewer === "staff" ? "Chat closed. The customer can reopen it by writing again." : "This chat was closed. Write again to reopen it."}
          </p>
        ) : null}
      </div>

      <div className="border-t border-border bg-white p-3">
        {viewer === "customer" && conversationId && mode === "bot" && status === "open" ? (
          <p className="mb-2 text-xs text-muted-foreground">
            You’re chatting with our automatic assistant.{" "}
            <button
              type="button"
              onClick={askForPerson}
              disabled={askingPerson}
              className="font-semibold text-brand-700 underline-offset-2 hover:underline disabled:opacity-60"
            >
              {askingPerson ? "Connecting…" : "Talk to a person"}
            </button>
          </p>
        ) : null}
        {orderRef && !conversationId ? (
          <p className="mb-2 text-xs text-muted-foreground">
            About order <span className="font-semibold text-foreground">{orderRef}</span>
          </p>
        ) : null}
        {photo ? (
          <div className="mb-2 flex items-center gap-3 rounded-xl bg-muted/60 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.preview} alt="" className="size-12 rounded-lg object-cover" />
            <span className="flex-1 text-xs text-muted-foreground">Photo ready · {formatBytes(photo.file.size)}</span>
            <button type="button" onClick={() => setPhoto(null)} className="rounded-full p-1 text-muted-foreground hover:bg-muted" aria-label="Remove photo">
              <X className="size-4" />
            </button>
          </div>
        ) : null}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
          className="flex items-end gap-2"
        >
          <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => pickPhoto(e.target.files?.[0])} />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={preparing}
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-brand-700 transition hover:bg-brand-50 disabled:opacity-50"
            aria-label="Attach a photo"
            title="Attach a photo"
          >
            {preparing ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
          </button>
          <textarea
            value={text}
            onChange={(e) => typed(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
            rows={1}
            maxLength={2000}
            placeholder={viewer === "staff" ? "Write a reply…" : "Type your message…"}
            aria-label="Message"
            className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl border border-input bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
          />
          <button
            type="submit"
            disabled={sending || (!text.trim() && !photo)}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-800 text-cream transition hover:bg-brand-900 disabled:opacity-40"
            aria-label="Send"
          >
            {sending ? <Loader2 className="size-4 animate-spin" /> : <SendHorizontal className="size-4" />}
          </button>
        </form>
      </div>
    </div>
  )
}
