import type { Metadata } from "next"

// Staff dashboard: keep it out of search results.
export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
}

export default function BlueLayout({ children }: { children: React.ReactNode }) {
  return children
}
