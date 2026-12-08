import { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/ui/motion-primitives";
import { TermsPlanTiers } from "./components/terms-plan-tiers";

export const metadata: Metadata = {
  title: "Terms and Conditions | The Quantum Veda",
  description:
    "Operational framework, Mission Vikram tiers, event registration terms, hardware kit fulfillment, and user covenants for The Quantum Veda platform.",
};

export default function TermsAndConditionsPage() {
  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 space-y-12 max-w-4xl mx-auto w-full">
      {/* Header Banner */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-xs font-mono font-bold text-orange-400 uppercase tracking-widest">
          <span className="w-1.5 h-1.5 bg-orange-500 animate-pulse" />
          LEGAL &amp; COMPLIANCE SPECIFICATION
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight uppercase leading-none border-l-4 border-white pl-4">
          Terms &amp; Conditions
        </h1>
        <p className="text-gray-400 font-mono text-sm leading-relaxed">
          Operational framework, Mission Vikram membership tiers, masterclass registration rules, hardware kit terms, and digital service covenants for The Quantum Veda (quantumveda.in).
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
          <span className="text-zinc-500 uppercase block tracking-wider text-[10px]">Jurisdiction</span>
          <span className="text-white font-bold">Uttar Pradesh, India</span>
        </div>
      </div>

      {/* Terms Body */}
      <div className="border border-white/10 bg-black/60 p-6 md:p-8 space-y-10 font-mono text-sm">
        {/* Section 1 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            1. Acceptance of Terms &amp; Eligibility
          </h2>
          <p className="text-gray-300 leading-relaxed">
            By accessing, browsing, registering an account on, or transacting through <strong className="text-white">quantumveda.in</strong> (&quot;Platform&quot;, &quot;Quantum Veda&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;), you enter into a legally binding agreement governed by these Terms and Conditions. If you do not agree to all terms set forth herein, you are strictly prohibited from using the Platform and its affiliated educational programs.
          </p>
          <p className="text-gray-300 leading-relaxed">
            You must be at least 18 years of age or the legal age of majority in your jurisdiction to register independently. Minors between the ages of 13 and 17 may enroll in Mission Vikram and live webinars solely under the supervision and with the verifiable consent of a parent or legal guardian.
          </p>
        </section>

        {/* Section 2 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            2. User Authentication &amp; Security Protocol
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Cadet accounts use Firebase Authentication (Google OAuth and Email/Password credentials). When registering, you agree to:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-gray-300 pl-2">
            <li>Provide authentic, accurate, and current identity details and contact information.</li>
            <li>Maintain the confidentiality of login tokens, credentials, and associated communication channels.</li>
            <li>Promptly alert Quantum Veda security operations of any suspected account compromise.</li>
            <li>Bear sole responsibility for all actions and transactions initiated through your verified credentials.</li>
          </ul>
          <p className="text-gray-300 leading-relaxed pt-1">
            Accounts are strictly individual and non-transferable. Credential sharing, unauthorized bot-scraping, proxy workshop attendance, or redistribution of cohort materials will result in immediate account revocation without refund.
          </p>
        </section>

        {/* Section 3 */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            3. Mission Vikram Membership Tiers &amp; Curriculum Access
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Mission Vikram is Quantum Veda&apos;s flagship aerospace training and satellite development initiative structured across four distinct tiers:
          </p>
          <TermsPlanTiers />
        </section>

        {/* Section 4 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            4. Events, Masterclasses &amp; Seat Registration Framework
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Quantum Veda regularly hosts live masterclasses, expert guest lectures, and orbital workshops:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-gray-300 pl-2">
            <li><strong className="text-white">Standalone Paid Masterclasses:</strong> Priced at &#8377;39 per event for non-plan holders.</li>
            <li><strong className="text-white">Standalone Webinars:</strong> Complimentarily accessible at &#8377;0 with mandatory pre-registration.</li>
            <li>
              <strong className="text-white">Plan-Unlocked Event Eligibility:</strong> Active Mission Vikram membership holders (Learners, Innovators, Builder Digital, Builder with Kit) receive complimentary eligibility for masterclasses during their active tenure.
            </li>
          </ul>
          <div className="border border-orange-500/30 bg-orange-950/20 p-4 space-y-2 text-xs text-orange-300">
            <p className="font-bold uppercase tracking-wide flex items-center gap-1.5">
              <span>&#9888;</span> Mandatory Explicit Seat Registration Requirement:
            </p>
            <p className="leading-relaxed text-gray-300">
              Possessing an active Mission Vikram membership does <strong className="text-white underline">NOT</strong> automatically reserve seats or mark events as registered. Active members <strong className="text-white uppercase">must explicitly click &quot;Register&quot; while logged in</strong> on the event detail page to secure an event seat. Official session access (Google Meet links, WhatsApp cohort communication, and recording archives) is strictly provisioned upon explicit seat registration.
            </p>
          </div>
        </section>

        {/* Section 5 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            5. Hardware Kit Shipping &amp; Replacement Terms
          </h2>
          <p className="text-gray-300 leading-relaxed">
            For cadets enrolled in the <strong className="text-white">Builder Track (With Hardware Kit)</strong>:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-gray-300 pl-2">
            <li><strong className="text-white">Domestic Shipping:</strong> Hardware developer kits are dispatched via reputable domestic couriers within 7 to 14 business days across India following verified enrollment and address confirmation.</li>
            <li><strong className="text-white">7-Day Replacement Policy:</strong> Physical kits are eligible for replacement within 7 calendar days of courier delivery in the event of verified transit damage or manufacturing defects.</li>
            <li><strong className="text-white">Non-Returnable Once Used:</strong> Electronic microcontrollers, sensors, and development boards showing user electrical burn, modification, or liquid ingress are ineligible for replacement.</li>
          </ul>
          <p className="text-xs text-gray-400 pt-1">
            For exhaustive replacement instructions, inspect our dedicated <Link href="/return-policy" className="text-orange-400 hover:text-white underline">Return Policy</Link>.
          </p>
        </section>

        {/* Section 6 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            6. Pricing, Payments &amp; Gateway Processing
          </h2>
          <p className="text-gray-300 leading-relaxed">
            All prices on the Platform are quoted in Indian Rupees (INR &#8377;) and include applicable statutory Goods and Services Tax (GST) unless indicated otherwise.
          </p>
          <p className="text-gray-300 leading-relaxed">
            Payments are securely routed via Razorpay payment gateway infrastructure. Quantum Veda never receives or stores confidential card numbers, CVVs, or UPI MPINs. By executing a transaction, you warrant that you are authorized to utilize the selected payment instrument.
          </p>
        </section>

        {/* Section 7 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            7. Cancellations &amp; Refund Policy
          </h2>
          <p className="text-gray-300 leading-relaxed">
            <strong className="text-white">Digital Offerings &amp; Courses:</strong> Access to digital courses, curriculum repositories, simulation software, and membership portals is granted immediately upon successful payment. All digital services and course fees are <strong className="text-white">strictly non-refundable once content has been accessed or account provisioned</strong>.
          </p>
          <div className="flex flex-wrap gap-4 pt-1">
            <Link href="/refund-policy" className="text-xs uppercase tracking-wider text-orange-400 hover:text-white underline underline-offset-4">
              Refund Policy &rarr;
            </Link>
            <Link href="/return-policy" className="text-xs uppercase tracking-wider text-orange-400 hover:text-white underline underline-offset-4">
              Return &amp; Replacement Policy &rarr;
            </Link>
          </div>
        </section>

        {/* Section 8 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            8. Intellectual Property &amp; Research Materials
          </h2>
          <p className="text-gray-300 leading-relaxed">
            All course videos, proprietary telemetry code, satellite CAD models, workshop presentations, and branding are the exclusive intellectual property of The Quantum Veda. Commercial reproduction or unauthorized redistribution is strictly prohibited.
          </p>
          <p className="text-gray-300 leading-relaxed">
            Students retain ownership of their individual capstone projects and research work, granting Quantum Veda a non-exclusive license to archive and display project summaries for academic accreditation.
          </p>
        </section>

        {/* Section 9 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            9. Privacy, Cookies &amp; Data Security
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Your personal information and credentials are treated under strict confidentiality per our <Link href="/privacy-policy" className="text-orange-400 underline">Privacy Policy</Link> and <Link href="/cookie-policy" className="text-orange-400 underline">Cookie Policy</Link>. We adhere to India&apos;s DPDP Act and enforce Google Analytics 4 Consent Mode v2, guaranteeing zero non-essential tracking without affirmative consent.
          </p>
        </section>

        {/* Section 10 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            10. Educational Safe Harbor &amp; Limitation of Liability
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Educational content, orbital equations, and experimental hardware designs are provided &quot;AS IS&quot; without warranties of flight readiness. Please consult our full <Link href="/disclaimer" className="text-orange-400 underline">Disclaimer</Link>.
          </p>
          <p className="text-gray-300 leading-relaxed">
            To the maximum extent permitted by applicable law, Quantum Veda&apos;s aggregate liability for all claims arising out of the Platform or services is limited strictly to the fees actually paid by you for the specific enrollment in dispute during the preceding six (6) months.
          </p>
        </section>

        {/* Section 11 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            11. Governing Law, Dispute Resolution &amp; Jurisdiction
          </h2>
          <p className="text-gray-300 leading-relaxed">
            These Terms are governed by and construed in accordance with the laws of India. Any controversy or dispute shall first be subjected to a 30-day mutual good-faith consultation period. If unresolved, disputes are subject to the exclusive jurisdiction of the competent courts of Uttar Pradesh, India.
          </p>
        </section>

        {/* Section 12 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            12. Contact &amp; Legal Inquiries
          </h2>
          <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1.5 text-xs text-gray-300">
            <p><strong className="text-white">Platform Entity:</strong> The Quantum Veda</p>
            <p><strong className="text-white">Official Website:</strong> https://quantumveda.in</p>
            <p><strong className="text-white">Legal &amp; Compliance:</strong> legal@quantumveda.in</p>
            <p><strong className="text-white">Cadet Support:</strong> support@quantumveda.in</p>
            <p><strong className="text-white">Postal Jurisdiction:</strong> Uttar Pradesh, India</p>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
