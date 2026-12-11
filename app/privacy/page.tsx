import type { Metadata } from "next"

import { LegalPage } from "@/components/legal-page"
import { site } from "@/lib/site"

export const metadata: Metadata = { title: "Privacy policy", description: "How Jhaytermax Limited uses and protects your personal data." }

export default function PrivacyPage() {
  return (
    <LegalPage eyebrow="Legal" title="Privacy policy" intro="What we collect when you shop with us, why, and how we keep it safe.">
      <section>
        <h2>What we collect</h2>
        <ul>
          <li><strong>Order details:</strong> your name, phone number, email, delivery address and what you ordered.</li>
          <li><strong>Payment details:</strong> for bank transfers, the receipt you upload and the name on the paying account. Card payments are handled by Paystack; we never see or store your card number.</li>
          <li><strong>Account details</strong> (if you create one): your email and an encrypted password.</li>
        </ul>
      </section>
      <section>
        <h2>Why we use it</h2>
        <ul>
          <li>To process, dispatch and support your order, and to confirm your payment.</li>
          <li>To send you emails about your order (confirmation, payment, delivery).</li>
          <li>To keep records required for accounting and tax.</li>
        </ul>
        <p>We don’t sell your data or send you marketing without your permission.</p>
      </section>
      <section>
        <h2>Who we share it with</h2>
        <ul>
          <li>The transport partners who carry your order to your pickup point, who may need your name and phone number.</li>
          <li>Paystack, for online payments.</li>
          <li>Our hosting and email providers, who store data on our behalf.</li>
        </ul>
      </section>
      <section>
        <h2>How we protect it</h2>
        <p>Data is sent over encrypted connections. Payment receipts are stored privately and can only be viewed by our staff. Access to customer data is limited to staff who need it.</p>
      </section>
      <section>
        <h2>How long we keep it</h2>
        <p>Order and payment records are kept for as long as needed for accounting and legal purposes (typically six years), then deleted.</p>
      </section>
      <section>
        <h2>Your rights</h2>
        <p>Under the Nigeria Data Protection Act 2023 you can ask to see, correct or delete your personal data, or object to how we use it. Contact us{site.email ? <> at <a href={`mailto:${site.email}`}>{site.email}</a></> : null} and we’ll respond within 30 days.</p>
      </section>
      <section>
        <h2>Cookies and local storage</h2>
        <p>We store your basket and, if you sign in, your login session in your browser so the site works. We don’t use advertising trackers.</p>
      </section>
    </LegalPage>
  )
}
