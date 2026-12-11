import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Shop fresh produce",
  description: "Rice, grains, tubers and fresh produce in stock now, with live quantities and clear prices.",
  alternates: { canonical: "/products" },
}

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return children
}
