import type { NextConfig } from "next"

type RemotePattern = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number]

// Product photos are uploaded through the admin dashboard and served by the
// Django backend from /media/. Allow whichever host the API runs on, so photos
// work locally and in production without editing this file.
const mediaHosts: RemotePattern[] = [
  { protocol: "http", hostname: "localhost", port: "8000", pathname: "/media/**" },
  { protocol: "http", hostname: "127.0.0.1", port: "8000", pathname: "/media/**" },
  { protocol: "https", hostname: "jhay.pythonanywhere.com", pathname: "/media/**" },
]

const apiBase = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000"
// Next 16 refuses to optimise images from private/local addresses. That's right
// for production, but blocks a production build run against a backend on this PC.
const apiIsLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(apiBase)
if (apiBase) {
  try {
    const url = new URL(apiBase)
    mediaHosts.push({
      protocol: url.protocol.replace(":", "") as "http" | "https",
      hostname: url.hostname,
      port: url.port,
      pathname: "/media/**",
    })
  } catch {
    console.warn(`NEXT_PUBLIC_API_BASE is not a valid URL: ${apiBase}`)
  }
}

const nextConfig: NextConfig = {
  // Built as plain HTML/JS files (`out/`) and uploaded to Namecheap shared hosting.
  output: "export",
  trailingSlash: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }, ...mediaHosts],
    // Modern formats are served automatically to browsers that support them.
    formats: ["image/avif", "image/webp"],
    // No image server on static hosting: photos are resized on upload by the backend instead.
    unoptimized: true,
    dangerouslyAllowLocalIP: apiIsLocal,
  },
}

export default nextConfig
