import type { MetadataRoute } from "next"

import { site } from "@/lib/site"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000"

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = ["", "/products", "/contact", "/refunds", "/terms", "/privacy", "/track"].map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: path === "" || path === "/products" ? "daily" : "monthly",
    priority: path === "" ? 1 : path === "/products" ? 0.9 : 0.4,
  }))
  try {
    const res = await fetch(`${API_BASE}/api/products/`, { next: { revalidate: 3600 } })
    const products: Array<{ id: number; updated_at?: string }> = res.ok ? await res.json() : []
    for (const p of Array.isArray(products) ? products : []) {
      pages.push({
        url: `${site.url}/products/${p.id}`,
        lastModified: p.updated_at ? new Date(p.updated_at) : undefined,
        changeFrequency: "weekly",
        priority: 0.8,
      })
    }
  } catch {
    // API unreachable at build time: the static pages are still listed.
  }
  return pages
}
