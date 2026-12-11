"use client"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000"

export type Tokens = { access: string; refresh: string }
export type SubCategory = { id: number; name: string; slug: string; product_count?: number }
/** A main category (parent_id null) or a sub-category (e.g. Rice › Ofada). */
export type Category = {
  id: number
  name: string
  slug: string
  product_count?: number
  parent_id?: number | null
  parent_name?: string | null
  children?: SubCategory[]
}
export type ProductCategory = {
  id: number
  name: string
  slug: string
  parent?: { id: number; name: string; slug: string } | null
}
export type ProductPhoto = { id: number; image: string; position: number }
export type Product = {
  id: number
  name: string
  description: string
  price: number
  quantity: number
  /** Main photo (cards, and first slide). */
  image: string
  /** Extra slideshow photos after the main one. */
  images?: ProductPhoto[]
  category: ProductCategory | null
}

/** Main photo first, then the extras: what the product slideshow shows. */
export function productPhotos(p: Pick<Product, "image" | "images">): string[] {
  return [p.image, ...(p.images ?? []).map((i) => i.image)].filter(Boolean)
}

export async function apiPost<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    let detail = "Request failed"
    try {
      const data = await res.json()
      detail = data.detail || JSON.stringify(data)
    } catch (e) {
      /* ignore */
    }
    throw new Error(detail)
  }
  return res.json()
}

export async function loginApi(identifier: string, password: string) {
  // backend expects "username"; we accept username or email from the caller
  return apiPost<Tokens>("/api/auth/login/", { username: identifier, password })
}

export async function registerApi({
  username,
  email,
  password,
  role,
  name,
}: {
  username: string
  email: string
  password: string
  role: "buyer" | "admin"
  name?: string
}) {
  return apiPost("/api/auth/register/", { username, email, password, role, name: name ?? "" })
}

export type UserProfile = {
  id: number
  username: string
  email: string
  role: "buyer" | "admin"
  first_name?: string
  last_name?: string
  is_staff?: boolean
  is_superuser?: boolean
  /** False until the customer enters the 6-digit code we emailed at sign-up. */
  email_verified?: boolean
}

export async function meApi(access: string) {
  const res = await fetch(`${API_BASE}/api/auth/me/`, {
    headers: { Authorization: `Bearer ${access}` },
    cache: "no-store",
  })
  if (!res.ok) {
    throw new Error("Failed to load profile")
  }
  return res.json() as Promise<UserProfile>
}

export function storeTokens(tokens: Tokens) {
  if (typeof window === "undefined") return
  localStorage.setItem("access", tokens.access)
  localStorage.setItem("refresh", tokens.refresh)
}

export function getTokens(): Tokens | null {
  if (typeof window === "undefined") return null
  const access = localStorage.getItem("access")
  const refresh = localStorage.getItem("refresh")
  if (!access || !refresh) return null
  return { access, refresh }
}

export function clearTokens() {
  if (typeof window === "undefined") return
  localStorage.removeItem("access")
  localStorage.removeItem("refresh")
}

export function logoutAndRedirect(router: { replace: (path: string) => void }, path: string = "/login") {
  clearTokens()
  router.replace(path)
}

export async function requestPasswordReset(email: string): Promise<string> {
  const res = await fetch(`${API_BASE}/api/auth/password-reset/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  })
  if (res.status === 429) throw new Error("Too many requests. Please wait a while and try again.")
  if (!res.ok) throw new Error(await readError(res, "Couldn't send the reset email"))
  return (await res.json()).detail
}

export async function confirmPasswordReset(uid: string, token: string, password: string): Promise<string> {
  const res = await fetch(`${API_BASE}/api/auth/password-reset/confirm/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ uid, token, password }),
  })
  if (res.status === 429) throw new Error("Too many attempts. Please wait a while and try again.")
  if (!res.ok) throw new Error(await readError(res, "Couldn't change the password"))
  return (await res.json()).detail
}

export async function refreshTokens(refresh: string) {
  return apiPost<Tokens>("/api/auth/refresh/", { refresh })
}

// Helper that tries the request, and on 401 attempts refresh once.
export async function fetchWithAuth(input: string, init: RequestInit = {}) {
  const tokens = getTokens()
  const headers = new Headers(init.headers)
  if (tokens?.access) headers.set("Authorization", `Bearer ${tokens.access}`)

  const doFetch = async (access?: string) => {
    const h = new Headers(init.headers)
    if (access) h.set("Authorization", `Bearer ${access}`)
    return fetch(input, { ...init, headers: h })
  }

  let res = await doFetch(tokens?.access)
  if (res.status === 401 && tokens?.refresh) {
    try {
      const refreshed = await refreshTokens(tokens.refresh)
      storeTokens(refreshed)
      res = await doFetch(refreshed.access)
    } catch {
      clearTokens()
    }
  }
  return res
}

export async function fetchProducts(): Promise<Product[]> {
  const res = await fetch(`${API_BASE}/api/products/`, { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load products")
  const data = await res.json()
  if (!Array.isArray(data)) {
    console.error("Expected array from products API, got:", data)
    return []
  }
  return data
}

export async function fetchProduct(id: string | number): Promise<Product> {
  const res = await fetch(`${API_BASE}/api/products/${id}/`, { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load product")
  return res.json()
}

export async function ensureProfileWithRefresh(): Promise<UserProfile> {
  const tokens = getTokens()
  if (!tokens) throw new Error("Not authenticated")
  try {
    return await meApi(tokens.access)
  } catch (err) {
    if (!tokens.refresh) throw err
    const refreshed = await refreshTokens(tokens.refresh)
    storeTokens(refreshed)
    return meApi(refreshed.access)
  }
}

export async function fetchCategories(useAuth = false): Promise<Category[]> {
  const url = `${API_BASE}/api/products/categories/`
  const res = useAuth
    ? await fetchWithAuth(url, { cache: "no-store" })
    : await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    const errorText = await res.text()
    console.error("Failed to fetch categories:", res.status, errorText)
    throw new Error("Failed to load categories")
  }
  const data = await res.json()
  if (!Array.isArray(data)) {
    console.error("Expected array from categories API, got:", data)
    return []
  }
  return data
}

export async function createCategory(data: { name: string; parent_id?: number | null }): Promise<Category> {
  const tokens = getTokens()
  if (!tokens?.access) throw new Error("Not authenticated")
  const res = await fetchWithAuth(`${API_BASE}/api/products/categories/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    throw new Error(await readError(res, "Failed to create category"))
  }
  return res.json()
}

export async function updateCategory(id: number, data: { name?: string; parent_id?: number | null }): Promise<Category> {
  const tokens = getTokens()
  if (!tokens?.access) throw new Error("Not authenticated")
  const res = await fetchWithAuth(`${API_BASE}/api/products/categories/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    throw new Error(await readError(res, "Failed to update category"))
  }
  return res.json()
}

export async function deleteCategory(id: number): Promise<void> {
  const tokens = getTokens()
  if (!tokens?.access) throw new Error("Not authenticated")
  const res = await fetchWithAuth(`${API_BASE}/api/products/categories/${id}/`, {
    method: "DELETE",
  })
  if (!res.ok) {
    throw new Error(await readError(res, "Failed to delete category"))
  }
}

export async function createProduct(data: {
  name: string
  description?: string
  price: number
  quantity: number
  categoryId?: number | null
  imageFile?: File | null
}) {
  const tokens = getTokens()
  if (!tokens?.access) throw new Error("Not authenticated")
  const form = new FormData()
  form.append("name", data.name)
  form.append("price", String(data.price))
  form.append("quantity", String(data.quantity))
  if (data.description) form.append("description", data.description)
  if (data.categoryId) form.append("category_id", String(data.categoryId))
  if (data.imageFile) form.append("image", data.imageFile)

  const res = await fetch(`${API_BASE}/api/products/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tokens.access}`,
    },
    body: form,
  })
  if (!res.ok) {
    throw new Error(await readError(res, "Failed to create product"))
  }
  return res.json() as Promise<Product>
}

export async function updateProduct(
  id: number,
  data: {
    name?: string
    description?: string
    price?: number
    quantity?: number
    categoryId?: number | null
    imageFile?: File | null
  },
) {
  const tokens = getTokens()
  if (!tokens?.access) throw new Error("Not authenticated")
  const form = new FormData()
  if (data.name !== undefined) form.append("name", data.name)
  if (data.price !== undefined) form.append("price", String(data.price))
  if (data.quantity !== undefined) form.append("quantity", String(data.quantity))
  if (data.description !== undefined) form.append("description", data.description)
  if (data.categoryId !== undefined)
    form.append("category_id", data.categoryId === null ? "" : String(data.categoryId))
  if (data.imageFile) form.append("image", data.imageFile)

  const res = await fetch(`${API_BASE}/api/products/${id}/`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${tokens.access}`,
    },
    body: form,
  })
  if (!res.ok) {
    throw new Error(await readError(res, "Failed to update product"))
  }
  return res.json() as Promise<Product>
}

export async function deleteProduct(id: number) {
  const tokens = getTokens()
  if (!tokens?.access) throw new Error("Not authenticated")
  const res = await fetch(`${API_BASE}/api/products/${id}/`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${tokens.access}` },
  })
  if (!res.ok) {
    throw new Error(await readError(res, "Failed to delete product"))
  }
  return true
}

// Orders
export type OrderItem = {
  id: number
  product: number
  product_name: string
  product_image: string
  quantity: number
  price: string
  subtotal: string
}

export type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled"
export type PaymentState = "paid" | "review" | "pending" | "failed" | "unpaid"
export type PaymentMethod = "manual" | "paystack" | ""

export type Order = {
  id: number
  order_id: string
  buyer: number | null
  buyer_username: string | null
  buyer_email: string | null
  is_guest: boolean
  customer_name: string
  customer_email: string
  customer_phone: string
  status: string
  payment_method: PaymentMethod
  payment_status: PaymentState
  /** Present only for the signed-in buyer who placed the order. */
  access_token?: string | null
  /** Latest bank-transfer proof (admins check it). */
  manual_payment?: ManualPaymentInfo | null
  /** The successful payment: what the customer paid, including the payment fee. */
  payment?: {
    provider: string
    amount: string
    fee: string
    reference: string
    method: string
    paid_at: string | null
  } | null
  total_amount: string
  shipping_address: string
  delivery_location: number | null
  delivery_location_name: string | null
  delivery_location_state: string | null
  delivery_fee: string
  notes: string
  items: OrderItem[]
  created_at: string
  updated_at: string
}

export async function fetchOrders(): Promise<Order[]> {
  const res = await fetchWithAuth(`${API_BASE}/api/orders/orders/`, { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load orders")
  const data = await res.json()
  if (!Array.isArray(data)) {
    console.error("Expected array from orders API, got:", data)
    return []
  }
  return data
}export async function fetchOrder(id: number): Promise<Order> {
  const res = await fetchWithAuth(`${API_BASE}/api/orders/orders/${id}/`, { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load order")
  return res.json()
}

/** Turn a DRF error body ({"field": ["msg"]}, {"detail": ".."}, {"error": ".."}) into one readable line. */
export async function readError(res: Response, fallback: string): Promise<string> {
  const data = await res.json().catch(() => null)
  if (!data) return fallback
  if (typeof data === "string") return data
  const parts: string[] = []
  const walk = (value: unknown) => {
    if (typeof value === "string") parts.push(value)
    else if (Array.isArray(value)) value.forEach(walk)
    else if (value && typeof value === "object") Object.values(value).forEach(walk)
  }
  walk(data)
  return parts.join(" ") || fallback
}

export type CreatedOrder = Order & { access_token: string }

export async function createOrder(data: {
  payment_method?: "manual" | "paystack"
  items: Array<{ product_id: number; quantity: number }>
  location_id?: number | null
  detailed_address?: string
  notes?: string
  customer_name?: string
  customer_email?: string
  customer_phone?: string
}): Promise<CreatedOrder> {
  // Works signed in or as a guest: fetchWithAuth only adds a token if there is one.
  const res = await fetchWithAuth(`${API_BASE}/api/orders/orders/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(await readError(res, "We couldn't place your order."))
  return res.json()
}

export async function updateOrderStatus(orderId: number, status: string): Promise<Order> {
  const res = await fetchWithAuth(`${API_BASE}/api/orders/orders/${orderId}/update_status/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  })
  if (!res.ok) throw new Error(await readError(res, "Failed to update order status"))
  return res.json()
}

export type ManualPaymentInfo = {
  id: number
  status: string
  awaiting_review: boolean
  amount: string
  proof_url: string | null
  proof_is_pdf: boolean
  payer_name: string
  customer_note: string
  submitted_at: string
  reviewed_at: string | null
  reviewed_by: string | null
  review_note: string
  uploads: number
}

export type BankTransferStatus = {
  status: "review" | "approved" | "rejected" | string
  submitted_at: string
  rejection_reason: string
}

export type TrackedOrder = Pick<
  Order,
  | "id"
  | "order_id"
  | "customer_name"
  | "status"
  | "payment_method"
  | "payment_status"
  | "total_amount"
  | "delivery_fee"
  | "delivery_location_name"
  | "delivery_location_state"
  | "items"
  | "created_at"
  | "updated_at"
> & { bank_transfer: BankTransferStatus | null }

export async function trackOrder(params: { orderId: string; token?: string; contact?: string }): Promise<TrackedOrder> {
  const qs = new URLSearchParams({ order_id: params.orderId.trim() })
  if (params.token) qs.set("token", params.token)
  if (params.contact) qs.set("contact", params.contact.trim())
  const res = await fetch(`${API_BASE}/api/orders/orders/track/?${qs}`, { cache: "no-store" })
  if (res.status === 429) throw new Error("Too many attempts. Please wait a minute and try again.")
  if (!res.ok) throw new Error(await readError(res, "We couldn't find that order."))
  return res.json()
}

// ---- Admin -------------------------------------------------------------

export type AdminOrderFilters = { status?: string; payment?: string; customer?: string; q?: string }

export async function fetchAdminOrders(filters: AdminOrderFilters = {}): Promise<Order[]> {
  const qs = new URLSearchParams()
  Object.entries(filters).forEach(([k, v]) => v && v !== "all" && qs.set(k, v))
  const res = await fetchWithAuth(`${API_BASE}/api/orders/orders/?${qs}`, { cache: "no-store" })
  if (!res.ok) throw new Error(await readError(res, "Failed to load orders"))
  return res.json()
}

export type AdminStats = {
  payments_to_review: number
  revenue_total: number
  revenue_30d: number
  orders_total: number
  orders_today: number
  awaiting_payment: number
  to_fulfil: number
  out_for_delivery: number
  by_status: Record<OrderStatus, number>
  guest_orders: number
  account_orders: number
  products_total: number
  low_stock_threshold: number
  low_stock: Array<{ id: number; name: string; quantity: number; category: string | null }>
  daily: Array<{ date: string; orders: number; revenue: number }>
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const res = await fetchWithAuth(`${API_BASE}/api/orders/orders/stats/`, { cache: "no-store" })
  if (!res.ok) throw new Error(await readError(res, "Failed to load dashboard"))
  return res.json()
}

async function adminWrite<T>(path: string, method: string, body?: unknown): Promise<T> {
  const res = await fetchWithAuth(`${API_BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) throw new Error(await readError(res, "Something went wrong"))
  return (res.status === 204 ? undefined : await res.json()) as T
}

export async function fetchAllStates(): Promise<State[]> {
  const res = await fetchWithAuth(`${API_BASE}/api/orders/states/?all=1`, { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load states")
  return res.json()
}
export const createState = (data: { name: string; code?: string; is_active?: boolean }) =>
  adminWrite<State>("/api/orders/states/", "POST", data)
export const updateState = (id: number, data: Partial<{ name: string; code: string; is_active: boolean }>) =>
  adminWrite<State>(`/api/orders/states/${id}/`, "PATCH", data)
export const deleteState = (id: number) => adminWrite<void>(`/api/orders/states/${id}/`, "DELETE")
/** Adds any of Nigeria's 36 states + FCT that are missing. */
export const addNigerianStates = () =>
  adminWrite<{ added: number; states: State[] }>("/api/orders/states/add_nigeria/", "POST")

export async function fetchAllLocations(): Promise<Location[]> {
  const res = await fetchWithAuth(`${API_BASE}/api/orders/locations/?all=1`, { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load delivery areas")
  return res.json()
}
export const createLocation = (data: { state_id: number; name: string; pickup_point?: string; delivery_fee: string; is_active?: boolean }) =>
  adminWrite<Location>("/api/orders/locations/", "POST", data)
export const updateLocation = (
  id: number,
  data: Partial<{ state_id: number; name: string; pickup_point: string; delivery_fee: string; is_active: boolean }>
) => adminWrite<Location>(`/api/orders/locations/${id}/`, "PATCH", data)
export const deleteLocation = (id: number) => adminWrite<void>(`/api/orders/locations/${id}/`, "DELETE")

// States and Locations
export type State = {
  id: number
  name: string
  code: string
  is_active: boolean
  /** Number of switched-on delivery areas. */
  area_count?: number
}

export type Location = {
  id: number
  state: State
  state_id: number
  name: string
  /** Where customers collect orders in this town, e.g. "Ojota motor park". */
  pickup_point: string
  delivery_fee: string
  is_active: boolean
}

export async function fetchStates(): Promise<State[]> {
  const res = await fetch(`${API_BASE}/api/orders/states/`, { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load states")
  const data = await res.json()
  if (!Array.isArray(data)) {
    console.error("Expected array from states API, got:", data)
    return []
  }
  return data
}

export async function fetchLocations(stateId?: number): Promise<Location[]> {
  const url = stateId
    ? `${API_BASE}/api/orders/locations/?state_id=${stateId}`
    : `${API_BASE}/api/orders/locations/`
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load locations")
  const data = await res.json()
  if (!Array.isArray(data)) {
    console.error("Expected array from locations API, got:", data)
    return []
  }
  return data
}

// Payments
export type Payment = {
  id: number
  provider?: "paystack" | "flutterwave"
  fee?: string
  order: number
  order_id: string
  user: number
  user_username: string
  amount: string
  currency: string
  status: string
  payment_method: string | null
  tx_ref: string | null
  flw_ref: string | null
  transaction_id: string | null
  customer_email: string
  customer_name: string
  customer_phone: string
  metadata: Record<string, unknown>
  failure_reason: string | null
  created_at: string
  updated_at: string
  paid_at: string | null
}

// ---- Payment methods ----------------------------------------------------------

export type BankAccount = {
  id: number
  bank_name: string
  account_name: string
  account_number: string
  is_active: boolean
}

export type PaymentOptions = {
  manual: { enabled: boolean; label: string; description: string; accounts: BankAccount[] }
  paystack: { enabled: boolean; label: string; description: string; passes_fee_to_customer: boolean }
}

export async function fetchPaymentOptions(): Promise<PaymentOptions> {
  const res = await fetch(`${API_BASE}/api/payments/payments/options/`, { cache: "no-store" })
  if (!res.ok) throw new Error(await readError(res, "Couldn't load payment options"))
  return res.json()
}

/** Upload proof of a bank transfer (screenshot or PDF). Guests pass the order's access token. */
export async function submitManualPayment(data: {
  orderId: number
  accessToken?: string
  proof: File
  payerName?: string
  note?: string
}): Promise<Payment> {
  const form = new FormData()
  form.append("order_id", String(data.orderId))
  if (data.accessToken) form.append("access_token", data.accessToken)
  form.append("proof", data.proof)
  if (data.payerName) form.append("payer_name", data.payerName)
  if (data.note) form.append("note", data.note)
  const res = await fetchWithAuth(`${API_BASE}/api/payments/payments/manual/`, { method: "POST", body: form })
  if (res.status === 429) throw new Error("Too many uploads. Please wait a little and try again.")
  if (!res.ok) throw new Error(await readError(res, "We couldn't upload your receipt."))
  return res.json()
}

export async function reviewPayment(paymentId: number, decision: "approve" | "reject", note = ""): Promise<Order> {
  const res = await fetchWithAuth(`${API_BASE}/api/payments/payments/${paymentId}/review/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision, note }),
  })
  if (!res.ok) throw new Error(await readError(res, "Couldn't save the review"))
  return res.json()
}

export async function fetchAllBankAccounts(): Promise<BankAccount[]> {
  const res = await fetchWithAuth(`${API_BASE}/api/payments/bank-accounts/?all=1`, { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load bank accounts")
  return res.json()
}
export const createBankAccount = (data: Omit<BankAccount, "id" | "is_active"> & { is_active?: boolean }) =>
  adminWrite<BankAccount>("/api/payments/bank-accounts/", "POST", data)
export const updateBankAccount = (id: number, data: Partial<Omit<BankAccount, "id">>) =>
  adminWrite<BankAccount>(`/api/payments/bank-accounts/${id}/`, "PATCH", data)
export const deleteBankAccount = (id: number) => adminWrite<void>(`/api/payments/bank-accounts/${id}/`, "DELETE")

export type FeeQuote = {
  provider: string
  passes_fee_to_customer: boolean
  amount: number
  fee: number
  total: number
}

/** The payment fee the customer would pay on top of `amount` (decided by the backend). */
export async function fetchFeeQuote(amount: number): Promise<FeeQuote> {
  const res = await fetch(`${API_BASE}/api/payments/payments/fee_quote/?amount=${encodeURIComponent(amount.toFixed(2))}`, {
    cache: "no-store",
  })
  if (!res.ok) throw new Error(await readError(res, "Couldn't work out the payment fee"))
  return res.json()
}

export async function initiatePayment(data: {
  order_id: number
  /** From checkout; lets a guest pay without signing in. */
  access_token?: string
  customer_email?: string
  customer_name?: string
  customer_phone?: string
  payment_method?: string
}): Promise<{ payment_id: number; payment_link: string; tx_ref: string }> {
  const res = await fetchWithAuth(`${API_BASE}/api/payments/payments/initiate/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(await readError(res, "We couldn't start the payment."))
  return res.json()
}

export async function verifyPayment(txRef: string): Promise<Payment> {
  const res = await fetchWithAuth(`${API_BASE}/api/payments/payments/verify/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tx_ref: txRef }),
  })
  
  // Handle 202 Accepted - transaction is still being processed
  if (res.status === 202) {
    const data = await res.json().catch(() => ({ error: "Transaction is being processed" }))
    throw new Error(data.error || data.message || "Transaction not yet available. Please wait a moment and try again.")
  }
  
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ error: "Failed to verify payment" }))
    throw new Error(errorData.error || errorData.detail || JSON.stringify(errorData))
  }
  return res.json()
}

export async function fetchPayments(): Promise<Payment[]> {
  const res = await fetchWithAuth(`${API_BASE}/api/payments/payments/`, { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load payments")
  return res.json()
}


// --- Email verification ------------------------------------------------------------------

/** Email a new 6-digit code. Resolves with how many seconds to wait before the next one. */
export async function sendVerificationCode(): Promise<{ detail: string; retryAfter: number }> {
  const res = await fetchWithAuth(`${API_BASE}/api/auth/verify-email/send/`, { method: "POST" })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data?.detail || "We couldn't send a code just now.") as Error & { retryAfter?: number }
    err.retryAfter = Number(data?.retry_after) || 0
    throw err
  }
  return { detail: data.detail, retryAfter: Number(data.retry_after) || 60 }
}

/** Check the code the customer typed. Resolves with the updated profile. */
export async function confirmVerificationCode(code: string): Promise<UserProfile> {
  const res = await fetchWithAuth(`${API_BASE}/api/auth/verify-email/confirm/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  })
  if (!res.ok) throw new Error(await readError(res, "That code didn't work. Please try again."))
  return res.json()
}

/** Customers must confirm their email before ordering; staff don't. */
export function needsEmailCheck(profile: UserProfile) {
  return !profile.email_verified && profile.role !== "admin" && !profile.is_staff && !profile.is_superuser
}


// --- Product slideshow photos (admin) -------------------------------------------------------

/** Add one extra photo to a product. Resolves with the updated product. */
export async function addProductPhoto(productId: number, file: File): Promise<Product> {
  const form = new FormData()
  form.append("image", file)
  const res = await fetchWithAuth(`${API_BASE}/api/products/${productId}/images/`, { method: "POST", body: form })
  if (!res.ok) throw new Error(await readError(res, "Couldn't add the photo"))
  return res.json()
}

export const removeProductPhoto = (productId: number, photoId: number) =>
  adminWrite<Product>(`/api/products/${productId}/images/${photoId}/`, "DELETE")

/** Make an extra photo the main one (they swap places). */
export const makeMainPhoto = (productId: number, photoId: number) =>
  adminWrite<Product>(`/api/products/${productId}/images/${photoId}/cover/`, "POST")

/** "Rice › Ofada" for a product's category, or "Rice". */
export function categoryLabel(c: ProductCategory | null | undefined) {
  if (!c) return ""
  return c.parent ? `${c.parent.name} › ${c.name}` : c.name
}
