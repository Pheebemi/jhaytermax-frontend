/**
 * Public site details. The defaults are Jhaytermax Limited's official contacts;
 * any of them can be overridden in the frontend environment (see .env.example).
 */
export const site = {
  name: "Jhaytermax Limited",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "+234 814 853 0595",
  /** International format, digits only */
  whatsapp: (process.env.NEXT_PUBLIC_CONTACT_WHATSAPP || "2348148530595").replace(/\D/g, ""),
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "support@jhaytermax.com",
  address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS || "",
  hours: process.env.NEXT_PUBLIC_CONTACT_HOURS || "Monday to Saturday, 8am to 6pm",
  social: {
    facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || "https://www.facebook.com/share/19uo8rpMSN/",
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com/jhaytermax",
  },
}

export const POLICY_UPDATED = "11 December 2026"
