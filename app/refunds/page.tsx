import type { Metadata } from "next"

import Link from "next/link"

import { LegalPage } from "@/components/legal-page"

export const metadata: Metadata = { title: "Delivery & refunds", description: "Delivery, returns and refunds at Jhaytermax Limited." }

export default function RefundsPage() {
  return (
    <LegalPage eyebrow="Help" title="Delivery & refunds" intro="What to expect when your order arrives, and what happens if something isn’t right.">
      <section>
        <h2>Delivery</h2>
        <ul>
          <li>We deliver to the states and areas listed at checkout. The delivery fee for your area is shown before you pay.</li>
          <li>We start preparing your order once payment is confirmed. You can follow its progress on the <Link href="/track">order tracking page</Link>.</li>
          <li>Our rider will call the phone number on your order. Please make sure someone can receive it.</li>
        </ul>
      </section>
      <section>
        <h2>Check your order on arrival</h2>
        <p>Please check your items when they arrive. Fresh produce is perishable, so tell us about any problem within <strong>24 hours of delivery</strong>, with photos if possible.</p>
      </section>
      <section>
        <h2>Refunds</h2>
        <ul>
          <li><strong>Missing, damaged or wrong items:</strong> we’ll replace them or refund their cost.</li>
          <li><strong>Order cancelled before dispatch:</strong> if you’ve paid, we refund the full amount.</li>
          <li><strong>Change of mind:</strong> because most items are perishable, we can’t accept returns once delivered, unless the item is faulty.</li>
        </ul>
        <p>Refunds are made by bank transfer to the account you paid from, usually within 5 working days of being agreed. For card payments, any payment fee charged by Paystack may not be refundable.</p>
      </section>
      <section>
        <h2>Unpaid orders</h2>
        <p>Orders that aren’t paid within 48 hours are cancelled automatically, and the items are returned to stock. You’re welcome to order again.</p>
      </section>
    </LegalPage>
  )
}
