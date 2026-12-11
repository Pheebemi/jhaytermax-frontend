import type { MetadataRoute } from "next"

import { site } from "@/lib/site"

export const dynamic = "force-static"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private or per-customer pages
      disallow: ["/admin", "/buyer", "/orders", "/checkout", "/cart", "/payment", "/track", "/reset-password"],
    },
    sitemap: `${site.url}/sitemap.xml`,
  }
}
