import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Privacy Policy",
  description: "Learn how Bodlo collects, uses, and protects your information.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Legal
        </span>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="text-sm text-muted-foreground">
          Last updated: December 2026
        </p>
      </div>

      <div className="space-y-6 rounded-xl border border-border bg-card p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            1. Information We Collect
          </h2>
          <p>
            When you create an account on Bodlo, we collect details you provide
            such as your name, email address, phone number, location, delivery
            address, and optional profile photo. If you sign in with Google, we
            receive basic profile information from your Google account. Sellers
            who apply for verification also submit business details and an
            identity document reference for admin review.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            2. How We Use Your Information
          </h2>
          <p>
            We use your information to authenticate your session, review seller
            applications, display marketplace listings, process and track
            orders, deliver messages and notifications, and enforce community
            moderation. Account passwords are stored as salted cryptographic
            hashes rather than plain text.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            3. Payments &amp; Transaction Data
          </h2>
          <p>
            Online payments are handled in BDT through SSLCommerz and validated
            server-side. Bodlo stores order records, transaction IDs, receipt
            numbers, payment status, and gateway verification metadata for
            receipts, refunds, and dispute handling. We do not collect or store
            raw card numbers or mobile banking PINs on our servers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            4. Third-Party Services &amp; Data Sharing
          </h2>
          <p>
            To operate core features, Bodlo relies on trusted infrastructure
            providers for database hosting, authentication, payment processing
            (SSLCommerz), transactional emails (Resend), real-time updates
            (Pusher), and the AI shopping assistant (Gemini). When you place an
            order, relevant contact and delivery details are shared with the
            seller so the item can be fulfilled.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            5. Your Choices &amp; Contact
          </h2>
          <p>
            You can update your profile details and manage your wishlist from
            your dashboard. For privacy questions, correction requests, or
            account removal inquiries, reach out via our contact page or email{" "}
            <a
              href="mailto:support@bodlo.com"
              className="font-medium text-foreground underline underline-offset-4 hover:text-[#1b7a53]"
            >
              support@bodlo.com
            </a>
            .
          </p>
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/">
          <Button variant="outline">Back to Home</Button>
        </Link>
        <Link href="/terms">
          <Button variant="outline">Terms of Service</Button>
        </Link>
        <Link href="/contact">
          <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
            Contact Support
          </Button>
        </Link>
      </div>
    </div>
  );
}
