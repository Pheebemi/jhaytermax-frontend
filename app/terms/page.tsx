import type { Metadata } from "next"
import Link from "next/link"

import { LegalPage } from "@/components/legal-page"
import { site } from "@/lib/site"

export const metadata: Metadata = { title: "Terms of service", description: "The terms for buying from Jhaytermax Limited." }

export default function TermsPage() {
  return (
    <LegalPage eyebrow="Legal" title="Terms of service" intro={`These terms apply when you shop with ${site.name}. By placing an order you agree to them.`}>
      <section>
        <h2>Who we are</h2>
        <p>{site.name} sells farm produce, grains and related goods online, for collection at pickup points in towns across Nigeria. In these terms “we” means {site.name} and “you” means the customer.</p>
      </section>
      <section>
        <h2>Orders and prices</h2>
        <ul>
          <li>Prices are in Nigerian Naira (₦) and are shown on each product. The fee to your pickup town is shown at checkout before you pay.</li>
          <li>Your order is accepted once payment is confirmed. We may decline or cancel an order, for example if an item becomes unavailable or a price was shown in error; if you have paid, we refund you in full.</li>
          <li>Stock levels shown on the site are updated as orders are placed, but occasionally an item may sell out before we confirm your order.</li>
        </ul>
      </section>
      <section>
        <h2>Payment</h2>
        <ul>
          <li><strong>Bank transfer:</strong> transfer the exact order total to the account shown, then upload your receipt. We confirm the payment once the money reaches our account.</li>
          <li><strong>Card / online payment (when available):</strong> processed securely by Paystack. A payment fee charged by Paystack is added to your total and shown before you pay.</li>
          <li>Orders not paid within 48 hours are cancelled automatically and the items returned to stock.</li>
        </ul>
      </section>
      <section>
        <h2>Pickup</h2>
        <p>We send orders to the pickup points listed at checkout; we don’t deliver to doorsteps yet. Please give a phone number we can reach you on, and collect your order promptly when we call. Arrival times are estimates and may be affected by weather, traffic or other events outside our control.</p>
      </section>
      <section>
        <h2>Returns and refunds</h2>
        <p>See our <Link href="/refunds">pickup and refund policy</Link>.</p>
      </section>
      <section>
        <h2>Your account</h2>
        <p>You need a free account to place an order. Keep your password private; you are responsible for orders placed with it. We may suspend accounts used fraudulently.</p>
      </section>
      <section>
        <h2>Liability</h2>
        <p>We take care to describe products accurately. Nothing in these terms limits rights you have under Nigerian consumer protection law, including the Federal Competition and Consumer Protection Act. Our total liability for any order is limited to the amount you paid for it, except where the law does not allow this.</p>
      </section>
      <section>
        <h2>Changes</h2>
        <p>We may update these terms. The version shown when you place an order applies to that order.</p>
      </section>
    </LegalPage>
  )
}
