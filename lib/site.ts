/**
 * Public site details. Set these in the frontend environment (.env.local locally,
 * Vercel / server environment in production). See .env.example.
 */
export const site = {
  name: "Jhaytermax Limited",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "",
  /** International format, digits only, e.g. 2348031234567 */
  whatsapp: (process.env.NEXT_PUBLIC_CONTACT_WHATSAPP || "").replace(/\D/g, ""),
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
  address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS || "",
  hours: process.env.NEXT_PUBLIC_CONTACT_HOURS || "Monday to Saturday, 8am to 6pm",
}

export const POLICY_UPDATED = "11 December 2026"
