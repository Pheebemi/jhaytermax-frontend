"use client"

import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from "react"

export type CartItem = {
  id: string
  name: string
  price: number
  quantity: number
  metric?: string
  image?: string
  note?: string
}

type CartState = {
  items: CartItem[]
}

type CartAction =
  | { type: "ADD"; item: Omit<CartItem, "quantity">; quantity: number }
  | { type: "REMOVE"; id: string }
  | { type: "SET_QTY"; id: string; quantity: number }
  | { type: "CLEAR" }
  | { type: "HYDRATE"; items: CartItem[] }

const STORAGE_KEY = "jhaytermax-cart"

const CartContext = createContext<{
  state: CartState
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void
  removeItem: (id: string) => void
  setQuantity: (id: string, quantity: number) => void
  clear: () => void
  subtotal: number
  /** Total number of units across all lines. */
  count: number
  quantityOf: (id: string) => number
}>({
  state: { items: [] },
  addItem: () => {},
  removeItem: () => {},
  setQuantity: () => {},
  clear: () => {},
  subtotal: 0,
  count: 0,
  quantityOf: () => 0,
})

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD": {
      const qty = Math.max(1, action.quantity)
      const existing = state.items.find((i) => i.id === action.item.id)
      if (existing) {
        return {
          ...state,
          items: state.items.map((i) =>
            i.id === action.item.id ? { ...i, quantity: i.quantity + qty } : i
          ),
        }
      }
      return {
        ...state,
        items: [...state.items, { ...action.item, quantity: qty }],
      }
    }
    case "REMOVE": {
      return { ...state, items: state.items.filter((i) => i.id !== action.id) }
    }
    case "SET_QTY": {
      return {
        ...state,
        items: state.items
          .map((i) => (i.id === action.id ? { ...i, quantity: action.quantity } : i))
          .filter((i) => i.quantity > 0),
      }
    }
    case "CLEAR": {
      return { items: [] }
    }
    case "HYDRATE": {
      return { items: action.items }
    }
    default:
      return state
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { items: [] })
  const hydrated = useRef(false)

  // Restore the cart saved in this browser, so a reload doesn't empty it.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      const items = raw ? JSON.parse(raw) : []
      if (Array.isArray(items) && items.length) dispatch({ type: "HYDRATE", items })
    } catch {
      /* ignore corrupt storage */
    }
    hydrated.current = true
  }, [])

  useEffect(() => {
    if (!hydrated.current) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items))
    } catch {
      /* storage full or unavailable */
    }
  }, [state.items])

  const subtotal = useMemo(
    () => state.items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [state.items]
  )
  const count = useMemo(
    () => state.items.reduce((sum, item) => sum + item.quantity, 0),
    [state.items]
  )

  const value = useMemo(
    () => ({
      state,
      addItem: (item: Omit<CartItem, "quantity">, quantity = 1) =>
        dispatch({ type: "ADD", item, quantity }),
      removeItem: (id: string) => dispatch({ type: "REMOVE", id }),
      setQuantity: (id: string, quantity: number) =>
        dispatch({ type: "SET_QTY", id, quantity }),
      clear: () => dispatch({ type: "CLEAR" }),
      subtotal,
      count,
      quantityOf: (id: string) => state.items.find((i) => i.id === id)?.quantity ?? 0,
    }),
    [state, subtotal, count]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider")
  }
  return ctx
}
