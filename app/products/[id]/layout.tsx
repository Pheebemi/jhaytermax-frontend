import type { Metadata } from "next"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000"

type ApiProduct = {
  name: string
  description?: string
  price: string | number
  image?: string | null
  category?: { name: string } | null
}

/** Title, description and share image for each product page (search engines, WhatsApp previews). */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  try {
    const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(id)}/`, { next: { revalidate: 300 } })
    if (!res.ok) return { title: "Product" }
    const p: ApiProduct = await res.json()
    const price = `₦${Number(p.price).toLocaleString("en-NG")}`
    const description =
      (p.description?.trim() ? `${p.description.trim().slice(0, 140)} · ` : "") +
      `${price}${p.category ? ` · ${p.category.name}` : ""}. Delivered fresh by Jhaytermax.`
    return {
      title: { absolute: `${p.name} | Jhaytermax` },
      description,
      alternates: { canonical: `/products/${id}` },
      openGraph: {
        title: `${p.name} · ${price}`,
        description,
        images: p.image ? [{ url: p.image, alt: p.name }] : undefined,
      },
    }
  } catch {
    return { title: "Product" }
  }
}

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return children
}
