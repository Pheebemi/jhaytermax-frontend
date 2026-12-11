"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, Bot, CheckCircle2, Hand, MessageCircle, RotateCcw, Search, UserRound } from "lucide-react"
import { toast } from "sonner"

import { adminCard, adminField, AdminPageHeader } from "@/components/admin/admin-shell"
import { ChatThread } from "@/components/chat/chat-thread"
import { Button } from "@/components/ui/button"
import {
  chatTime,
  fetchConversations,
  handBackToAssistant,
  requestPerson,
  setConversationOpen,
  type Conversation,
} from "@/lib/chat"
import { cn } from "@/lib/utils"

const TABS = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
  { value: "", label: "All" },
] as const

export default function AdminChatsPage() {
  const [tab, setTab] = useState<"open" | "closed" | "">("open")
  const [query, setQuery] = useState("")
  const [chats, setChats] = useState<Conversation[] | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  // "human": chats a person needs to handle; "bot": chats the AI assistant is answering.
  const [who, setWho] = useState<"" | "human" | "bot">("")

  const load = useCallback(() => {
    return fetchConversations({ status: tab, q: query.trim(), mode: who })
      .then(setChats)
      .catch((err) => toast.error(err.message))
  }, [tab, query, who])

  // Open a chat straight from an email link (?open=12).
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("open"))
    if (id) Promise.resolve().then(() => {
      setSelectedId(id)
      setTab("")
    })
  }, [])

  useEffect(() => {
    const t = setTimeout(load, query ? 300 : 0)
    const timer = setInterval(() => document.visibilityState === "visible" && load(), 8000)
    return () => {
      clearTimeout(t)
      clearInterval(timer)
    }
  }, [load, query])

  const selected = chats?.find((c) => c.id === selectedId) ?? null

  const toggle = async (c: Conversation) => {
    try {
      const updated = await setConversationOpen(c.id, c.status === "closed")
      setChats((prev) => (prev ?? []).map((x) => (x.id === c.id ? updated : x)))
      toast.success(updated.status === "closed" ? "Chat closed" : "Chat reopened")
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const switchMode = async (c: Conversation) => {
    try {
      const updated = c.mode === "bot" ? await requestPerson(c.id) : await handBackToAssistant(c.id)
      setChats((prev) => (prev ?? []).map((x) => (x.id === c.id ? updated : x)))
      toast.success(updated.mode === "human" ? "You've taken over this chat" : "The assistant will answer this chat again")
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Live chat"
        description="The AI assistant answers customers first and passes a chat to you when it can't help (you get an email). Reply any time to take over; your replies appear in their chat straight away."
      />

      <div className={cn(adminCard, "grid h-[calc(100vh-13rem)] min-h-[520px] overflow-hidden lg:grid-cols-[340px_1fr]")}>
        {/* Conversation list */}
        <aside className={cn("flex min-h-0 flex-col border-border lg:border-r", selectedId && "max-lg:hidden")}>
          <div className="space-y-2 border-b border-border p-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, order" className={cn(adminField, "pl-9")} />
            </label>
            <div className="flex gap-1">
              {TABS.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => setTab(t.value)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-sm font-medium transition",
                    tab === t.value ? "bg-brand-800 text-cream" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {t.label}
                </button>
              ))}
              <select
                value={who}
                onChange={(e) => setWho(e.target.value as "" | "human" | "bot")}
                aria-label="Who is answering"
                className="ml-auto rounded-full border border-border bg-white px-2 py-1 text-xs font-medium"
              >
                <option value="">Everyone</option>
                <option value="human">Needs a person</option>
                <option value="bot">Assistant</option>
              </select>
            </div>
          </div>
          <ul className="flex-1 divide-y divide-border overflow-y-auto">
            {chats === null
              ? Array.from({ length: 4 }).map((_, i) => <li key={i} className="m-3 h-14 animate-pulse rounded-xl bg-muted" />)
              : chats.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(c.id)}
                      className={cn("flex w-full gap-3 px-4 py-3 text-left transition hover:bg-muted/50", c.id === selectedId && "bg-brand-50")}
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold uppercase text-brand-800">
                        {(c.customer_name || "?").slice(0, 1)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className={cn("truncate text-sm", c.unread ? "font-bold" : "font-medium")}>{c.customer_name}</span>
                          <span className="shrink-0 text-[11px] text-muted-foreground">{chatTime(c.last_message_at)}</span>
                        </span>
                        <span className="flex items-center justify-between gap-2">
                          <span className={cn("truncate text-xs", c.unread ? "text-foreground" : "text-muted-foreground")}>{c.last_message_preview}</span>
                          {c.unread ? (
                            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-harvest-500 text-[11px] font-bold text-brand-950">{c.unread}</span>
                          ) : null}
                        </span>
                        <span className="mt-1 flex flex-wrap gap-1">
                          {c.mode === "bot" ? (
                            <span className="inline-flex items-center gap-1 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-800">
                              <Bot className="size-3" /> Assistant
                            </span>
                          ) : c.status === "open" ? (
                            <span className="inline-flex items-center gap-1 rounded bg-harvest-100 px-1.5 py-0.5 text-[10px] font-medium text-harvest-700">
                              <UserRound className="size-3" /> Needs a person
                            </span>
                          ) : null}
                          {c.order_ref ? <span className="inline-block rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">{c.order_ref}</span> : null}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
            {chats && chats.length === 0 ? (
              <li className="p-8 text-center text-sm text-muted-foreground">{tab === "open" ? "No open chats. All caught up!" : "No chats here."}</li>
            ) : null}
          </ul>
        </aside>

        {/* Thread */}
        <section className={cn("flex min-h-0 flex-col", !selectedId && "max-lg:hidden")}>
          {selectedId ? (
            <>
              <header className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
                <button type="button" onClick={() => setSelectedId(null)} className="rounded-full p-1.5 hover:bg-muted lg:hidden" aria-label="Back to chats">
                  <ArrowLeft className="size-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{selected?.customer_name ?? "Chat"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {selected?.customer_email}
                    {selected?.order_ref ? (
                      <>
                        {" · about "}
                        <Link href={`/blue/orders?open=${selected.order}`} className="font-mono font-medium text-brand-700 hover:underline">
                          {selected.order_ref}
                        </Link>
                      </>
                    ) : null}
                  </p>
                  {selected?.mode === "human" && selected.handoff_reason ? (
                    <p className="mt-0.5 truncate text-xs text-harvest-700">Handed over: {selected.handoff_reason}</p>
                  ) : selected?.mode === "bot" ? (
                    <p className="mt-0.5 truncate text-xs text-brand-700">The AI assistant is answering. Reply to take over.</p>
                  ) : null}
                </div>
                {selected ? (
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => switchMode(selected)}>
                    {selected.mode === "bot" ? <Hand className="size-4" /> : <Bot className="size-4" />}
                    {selected.mode === "bot" ? "Take over" : "Hand back to assistant"}
                  </Button>
                ) : null}
                {selected ? (
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toggle(selected)}>
                    {selected.status === "open" ? <CheckCircle2 className="size-4" /> : <RotateCcw className="size-4" />}
                    {selected.status === "open" ? "Mark resolved" : "Reopen"}
                  </Button>
                ) : null}
              </header>
              <ChatThread
                key={selectedId}
                className="flex-1"
                conversationId={selectedId}
                viewer="staff"
                onActivity={load}
                onModeChange={(mode) =>
                  setChats((prev) => (prev ?? []).map((x) => (x.id === selectedId && x.mode !== mode ? { ...x, mode } : x)))
                }
              />
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-muted-foreground">
              <MessageCircle className="size-10 text-brand-300" />
              <p>Pick a chat to read and reply.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
