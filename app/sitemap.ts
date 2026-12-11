import type { MetadataRoute } from "next"

import { site } from "@/lib/site"

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000"

// Built once with the site (static hosting); rebuild to refresh the product list.
export const dynamic = "force-static"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = ["", "/products", "/contact", "/refunds", "/terms", "/privacy", "/track"].map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: path === "" || path === "/products" ? "daily" : "monthly",
    priority: path === "" ? 1 : path === "/products" ? 0.9 : 0.4,
  }))
  try {
    const res = await fetch(`${API_BASE}/api/products/`, { cache: "force-cache" })
    const products: Array<{ id: number; updated_at?: string }> = res.ok ? await res.json() : []
    for (const p of Array.isArray(products) ? products : []) {
      pages.push({
        url: `${site.url}/product/?id=${p.id}`,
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
