import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import SiteChrome from "@/components/site-chrome";
import { site } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],
});

const description =
  "Shop rice, grains, tubers and fresh produce directly from trusted farms. Fair prices, careful handling and reliable dispatch to towns across Nigeria.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Jhaytermax Limited | Fresh from the farm, straight to your door",
    template: "%s | Jhaytermax",
  },
  description,
  applicationName: "Jhaytermax",
  openGraph: {
    type: "website",
    siteName: "Jhaytermax Limited",
    locale: "en_NG",
    title: "Jhaytermax Limited | Fresh from the farm, straight to your door",
    description,
    images: [{ url: "/brand/logo-stacked.png", width: 1000, height: 661, alt: "Jhaytermax Limited" }],
  },
  twitter: { card: "summary_large_image", images: ["/brand/logo-stacked.png"] },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} font-sans antialiased`}
      >
        <Providers>
          <SiteChrome>{children}</SiteChrome>
        </Providers>
      </body>
    </html>
  );
}
