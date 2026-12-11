"use client"

import { useEffect, useState } from "react"

import { fetchWithAuth, readError } from "@/lib/auth"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000"
const CHATS = `${API_BASE}/api/support/conversations/`

export type ChatMessage = {
  id: number
  body: string
  from_staff: boolean
  /** Written by the AI assistant (from_staff is also true). */
  from_bot?: boolean
  sender_name: string
  has_image: boolean
  created_at: string
}

export type Conversation = {
  id: number
  status: "open" | "closed"
  /** "bot": the AI assistant is answering; "human": a person has the chat. */
  mode: ChatMode
  handoff_reason?: string
  customer_name: string
  customer_email: string
  order: number | null
  order_ref: string | null
  last_message_at: string
  last_message_preview: string
  unread: number
  created_at: string
}

export type ChatMode = "bot" | "human"

async function json<T>(res: Response, fallback: string): Promise<T> {
  if (!res.ok) throw new Error(await readError(res, fallback))
  return res.json()
}

export async function fetchConversations(params: { status?: string; q?: string; mode?: string } = {}): Promise<Conversation[]> {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString()
  return json(await fetchWithAuth(`${CHATS}${qs ? `?${qs}` : ""}`, { cache: "no-store" }), "Couldn't load chats")
}

/** Full history, or only messages after `after` when polling. Also marks the chat as read. */
export async function fetchMessages(
  id: number,
  after?: number
): Promise<{ status: "open" | "closed"; mode: ChatMode; messages: ChatMessage[]; typing: boolean; bot_typing?: boolean }> {
  const url = `${CHATS}${id}/messages/${after ? `?after=${after}` : ""}`
  return json(await fetchWithAuth(url, { cache: "no-store" }), "Couldn't load messages")
}

function form(body: string, image?: File | null, extra: Record<string, string> = {}) {
  const data = new FormData()
  data.append("body", body)
  if (image) data.append("image", image)
  for (const [k, v] of Object.entries(extra)) data.append(k, v)
  return data
}

export async function sendMessage(id: number, body: string, image?: File | null): Promise<ChatMessage> {
  return json(await fetchWithAuth(`${CHATS}${id}/messages/`, { method: "POST", body: form(body, image) }), "Message not sent")
}

export async function startConversation(
  body: string,
  image?: File | null,
  orderId?: number | null
): Promise<{ conversation: Conversation; message: ChatMessage }> {
  const extra: Record<string, string> = orderId ? { order_id: String(orderId) } : {}
  return json(await fetchWithAuth(CHATS, { method: "POST", body: form(body, image, extra) }), "Message not sent")
}

export async function setConversationOpen(id: number, open: boolean): Promise<Conversation> {
  return json(
    await fetchWithAuth(`${CHATS}${id}/close/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ open }),
    }),
    "Couldn't update chat"
  )
}

/** "I'm typing" ping; the other side sees a typing bubble for a few seconds. */
export async function sendTyping(id: number): Promise<void> {
  await fetchWithAuth(`${CHATS}${id}/typing/`, { method: "POST" }).catch(() => undefined)
}

/** Pass the chat to a person: the customer's "Talk to a person", or staff taking over. */
export async function requestPerson(id: number): Promise<Conversation> {
  return json(await fetchWithAuth(`${CHATS}${id}/handoff/`, { method: "POST" }), "Couldn't reach the team")
}

/** Staff: let the AI assistant answer this chat again. */
export async function handBackToAssistant(id: number): Promise<Conversation> {
  return json(await fetchWithAuth(`${CHATS}${id}/assistant/`, { method: "POST" }), "Couldn't hand back")
}

export async function fetchUnread(): Promise<{ unread: number; open?: number; assistant_enabled?: boolean }> {
  return json(await fetchWithAuth(`${CHATS}unread/`, { cache: "no-store" }), "Couldn't load unread count")
}

/** A chat photo, loaded with the signed-in user's token (photos are private). */
export function useChatImage(messageId: number | null) {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!messageId) return
    let objectUrl: string | null = null
    let live = true
    fetchWithAuth(`${API_BASE}/api/support/message-images/${messageId}/`)
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(String(res.status)))))
      .then((blob) => {
        if (!live) return
        objectUrl = URL.createObjectURL(blob)
        setSrc(objectUrl)
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [messageId])
  return { src, failed }
}

/** Open the chat widget from anywhere, e.g. "Report a problem" on an order. */
export const OPEN_CHAT_EVENT = "jhaytermax:open-chat"
/** Fired after a chat is read, so unread badges refresh straight away. */
export const CHAT_READ_EVENT = "jhaytermax:chat-read"
export function openChat(detail: { orderId?: number; orderRef?: string } = {}) {
  window.dispatchEvent(new CustomEvent(OPEN_CHAT_EVENT, { detail }))
}

export function chatTime(iso: string) {
  const d = new Date(iso)
  const today = new Date()
  const sameDay = d.toDateString() === today.toDateString()
  return sameDay
    ? d.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString("en-NG", { day: "numeric", month: "short" }) +
        ", " +
        d.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" })
}
