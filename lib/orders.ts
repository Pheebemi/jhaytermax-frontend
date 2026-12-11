"use client"

import type { OrderStatus, PaymentState } from "@/lib/auth"

export const ORDER_STEPS: Array<{ status: OrderStatus; label: string; hint: string }> = [
  { status: "pending", label: "Order placed", hint: "We've received your order." },
  { status: "confirmed", label: "Confirmed", hint: "Payment received and order confirmed." },
  { status: "processing", label: "Being packed", hint: "We're preparing your items." },
  { status: "shipped", label: "On the way", hint: "Heading to your pickup point. We'll call you when it arrives." },
  { status: "delivered", label: "Picked up", hint: "Enjoy! Thanks for shopping with us." },
]

export const STATUS_LABEL: Record<string, string> = {
  pending: "Awaiting payment",
  confirmed: "Confirmed",
  processing: "Being packed",
  shipped: "On the way",
  delivered: "Picked up",
  cancelled: "Cancelled",
}

export const STATUS_STYLE: Record<string, string> = {
  pending: "bg-harvest-100 text-harvest-700 ring-harvest-300/60",
  confirmed: "bg-[oklch(0.96_0.03_258)] text-globe ring-globe/30",
  processing: "bg-violet-50 text-violet-800 ring-violet-200",
  shipped: "bg-brand-50 text-brand-800 ring-brand-200",
  delivered: "bg-brand-700 text-cream ring-brand-700",
  cancelled: "bg-muted text-muted-foreground ring-border line-through",
}

export const PAYMENT_LABEL: Record<PaymentState, string> = {
  paid: "Paid",
  review: "Checking payment",
  pending: "Payment started",
  failed: "Payment failed",
  unpaid: "Not paid",
}

export const PAYMENT_STYLE: Record<PaymentState, string> = {
  paid: "bg-brand-50 text-brand-800 ring-brand-200",
  review: "bg-[oklch(0.96_0.03_258)] text-globe ring-globe/30",
  pending: "bg-harvest-100 text-harvest-700 ring-harvest-300/60",
  failed: "bg-red-50 text-red-700 ring-red-200",
  unpaid: "bg-muted text-muted-foreground ring-border",
}

// ---- Orders placed on this device ---------------------------------------
// Guests have no account, so we remember their orders (and the access token
// that proves they placed them) in this browser to make tracking one tap.

export type SavedOrder = {
  id: number
  orderId: string
  token: string
  total: string
  createdAt: string
}

const KEY = "jhaytermax-orders"

export function getSavedOrders(): SavedOrder[] {
  if (typeof window === "undefined") return []
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]")
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function saveOrder(order: SavedOrder) {
  const rest = getSavedOrders().filter((o) => o.orderId !== order.orderId)
  try {
    localStorage.setItem(KEY, JSON.stringify([order, ...rest].slice(0, 20)))
  } catch {
    /* storage unavailable */
  }
}

export function findSavedOrder(match: { id?: number; orderId?: string }) {
  return getSavedOrders().find((o) => (match.id && o.id === match.id) || (match.orderId && o.orderId === match.orderId))
}

/** The bank-transfer page for an order (account details + receipt upload). */
export function manualPayHref(orderId: number, token?: string, orderRef?: string) {
  const qs = new URLSearchParams({ order_id: String(orderId) })
  if (orderRef) qs.set("order", orderRef)
  if (token) qs.set("token", token)
  return `/payment/manual?${qs}`
}

export function trackHref(orderId: string, token?: string) {
  const qs = new URLSearchParams({ order: orderId })
  if (token) qs.set("token", token)
  return `/track?${qs}`
}
