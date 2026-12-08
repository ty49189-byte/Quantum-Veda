import { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/ui/motion-primitives";

export const metadata: Metadata = {
  title: "Privacy Policy | The Quantum Veda",
  description:
    "Data collection protocols, Firebase and Razorpay integrations, DPDP Act compliance, and user privacy safeguards for The Quantum Veda platform.",
};

export default function PrivacyPolicyPage() {
  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 space-y-12 max-w-4xl mx-auto w-full">
      {/* Header Banner */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-xs font-mono font-bold text-orange-400 uppercase tracking-widest">
          <span className="w-1.5 h-1.5 bg-orange-500 animate-pulse" />
          PRIVACY &amp; DATA PROTECTION DIRECTIVE
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight uppercase leading-none border-l-4 border-white pl-4">
          Privacy Policy
        </h1>
        <p className="text-gray-400 font-mono text-sm leading-relaxed">
          Comprehensive disclosure on how The Quantum Veda (quantumveda.in) collects, safeguards, and processes cadet data in adherence to India&apos;s DPDP Act and international standards.
        </p>
      </div>

      {/* Meta Information Bar */}
      <div className="border border-white/10 bg-black/80 p-5 md:p-6 font-mono text-xs text-gray-400 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <span className="text-zinc-500 uppercase block tracking-wider text-[10px]">Effective Date</span>
          <span className="text-white font-bold">March 1, 2026</span>
        </div>
        <div>
          <span className="text-zinc-500 uppercase block tracking-wider text-[10px]">Last Revision</span>
          <span className="text-white font-bold">October 29, 2026</span>
        </div>
        <div>
          <span className="text-zinc-500 uppercase block tracking-wider text-[10px]">Governing Law</span>
          <span className="text-white font-bold">DPDP Act (India)</span>
        </div>
      </div>

      {/* Privacy Content Body */}
      <div className="border border-white/10 bg-black/60 p-6 md:p-8 space-y-8 font-mono text-sm">
        {/* Section 1 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            1. Information We Collect
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Quantum Veda collects minimal required data to deliver aerospace training, manage event seating, and facilitate transactions:
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-300 pl-2">
            <li>
              <strong className="text-white">Account Authentication Credentials:</strong> When signing in via Google OAuth or Email/Password, we receive and store your email address, display name, and unique Firebase UID.
            </li>
            <li>
              <strong className="text-white">Transaction &amp; Billing Records:</strong> For Mission Vikram tiers or masterclasses, Razorpay processes your payment. We log the order ID, transaction ID, payment status, customer name, and contact details. We never store credit/debit card numbers, CVVs, or UPI PINs.
            </li>
            <li>
              <strong className="text-white">Physical Kit Shipping Details:</strong> For cadets enrolled in the Builder Track (With Hardware Kit), we collect full recipient name, physical shipping address, postal PIN code, and phone number for domestic courier dispatch within India.
            </li>
            <li>
              <strong className="text-white">Event Registration &amp; Seating Logs:</strong> We track explicit registrations for &#8377;39 masterclasses, &#8377;0 webinars, and membership-unlocked sessions to generate Google Meet invites and cohort rosters.
            </li>
            <li>
              <strong className="text-white">Client Storage Keys:</strong> Browsers store operational state including <code className="text-orange-400">qv_auth_token</code>, <code className="text-orange-400">qv_theme</code>, and <code className="text-orange-400">qv_cookie_consent_v2</code>.
            </li>
          </ul>
        </section>

        {/* Section 2 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            2. Purpose of Data Processing
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Your personal information is collected and processed strictly for legitimate operational purposes:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-gray-300 pl-2">
            <li>To grant verified access to Mission Vikram curriculum, simulation portals, and capstone labs.</li>
            <li>To provision Google Meet access links and community cohort groups following explicit event registration.</li>
            <li>To dispatch physical Quantum Veda IoT/Aerospace hardware kits via verified domestic logistics carriers.</li>
            <li>To authenticate dashboard sessions and enforce fine-grained Firestore security rules.</li>
            <li>To transmit critical transactional confirmations, receipts, and flight-readiness curriculum announcements.</li>
          </ul>
        </section>

        {/* Section 3 */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            3. Third-Party Integrations &amp; Infrastructure
          </h2>
          <p className="text-gray-300 leading-relaxed">
            We partner exclusively with enterprise-grade infrastructure providers adhering to stringent confidentiality:
          </p>
          <div className="space-y-3 pt-1">
            <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1">
              <h3 className="font-bold text-white text-xs uppercase">Razorpay Payment Gateway</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                PCI-DSS Level 1 certified gateway handling all INR transactions. Secure payment tokens and webhook validations protect against transaction fraud.
              </p>
            </div>
            <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1">
              <h3 className="font-bold text-white text-xs uppercase">Firebase &amp; Google Cloud Platform</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Manages identity authentication, session encryption tokens, and serverless Cloud Firestore databases with strict server-side security rules.
              </p>
            </div>
            <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1">
              <h3 className="font-bold text-white text-xs uppercase">Cloudflare &amp; Vercel Edge Telemetry</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Edge routing, DNS protection, Web Application Firewall (WAF), and anonymized network telemetry to guard against DDoS and automated attacks.
              </p>
            </div>
            <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1">
              <h3 className="font-bold text-white text-xs uppercase">Domestic Logistics &amp; Courier Partners</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Trusted Indian courier services receive shipping address and contact telephone numbers solely for delivering physical hardware developer kits.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            4. India DPDP Act, Consent &amp; Cadet Rights
          </h2>
          <p className="text-gray-300 leading-relaxed">
            In compliance with the Digital Personal Data Protection (DPDP) Act, 2023 of India, you retain absolute authority over your personal digital data:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-gray-300 pl-2">
            <li><strong className="text-white">Right to Access &amp; Correction:</strong> You can review and rectify your profile details at any time from your user dashboard.</li>
            <li><strong className="text-white">Consent Withdrawal:</strong> You may modify or withdraw non-essential tracking preferences via our on-site <Link href="/cookie-policy" className="text-orange-400 underline">Cookie Settings</Link>.</li>
            <li><strong className="text-white">Right to Erasure:</strong> You may request complete account and data deletion by contacting our privacy compliance officer, subject to statutory tax retention laws.</li>
            <li><strong className="text-white">Zero Data Brokerage:</strong> We never sell, lease, or monetize cadet personal information or learning progress metrics to third parties.</li>
          </ul>
        </section>

        {/* Section 5 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            5. Data Security Protocols
          </h2>
          <p className="text-gray-300 leading-relaxed">
            All data in transit is protected using TLS 1.3 encryption. Backend database access is restricted through least-privilege role policies and immutable audit trails. We continuously monitor and safeguard against unauthorized injection or exfiltration attempts.
          </p>
        </section>

        {/* Section 6 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            6. Privacy Officer Contact
          </h2>
          <p className="text-gray-300 leading-relaxed">
            For questions, data access requests, or grievance redressal concerning this Privacy Policy, direct your communication to:
          </p>
          <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1 text-xs text-gray-300">
            <p><strong className="text-white">Entity:</strong> The Quantum Veda</p>
            <p><strong className="text-white">Data Privacy Officer:</strong> privacy@quantumveda.in</p>
            <p><strong className="text-white">Legal Inquiries:</strong> legal@quantumveda.in</p>
            <p><strong className="text-white">Jurisdiction:</strong> Uttar Pradesh, India</p>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
