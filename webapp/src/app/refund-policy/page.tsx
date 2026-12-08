import { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/ui/motion-primitives";

export const metadata: Metadata = {
  title: "Refund Policy | The Quantum Veda",
  description:
    "Refund terms for Mission Vikram memberships, standalone masterclasses, webinars, and hardware developer kits on The Quantum Veda.",
};

export default function RefundPolicyPage() {
  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 space-y-12 max-w-4xl mx-auto w-full">
      {/* Header Banner */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-xs font-mono font-bold text-orange-400 uppercase tracking-widest">
          <span className="w-1.5 h-1.5 bg-orange-500 animate-pulse" />
          FINANCIAL COMPLIANCE &amp; CANCELLATIONS
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight uppercase leading-none border-l-4 border-white pl-4">
          Refund Policy
        </h1>
        <p className="text-gray-400 font-mono text-sm leading-relaxed">
          Clear financial terms governing Mission Vikram cohorts, masterclasses, webinars, and physical aerospace developer kits for Quantum Veda (quantumveda.in).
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
          <span className="text-zinc-500 uppercase block tracking-wider text-[10px]">Payment Rail</span>
          <span className="text-white font-bold">Razorpay / INR (&#8377;)</span>
        </div>
      </div>

      {/* Policy Content */}
      <div className="border border-white/10 bg-black/60 p-6 md:p-8 space-y-8 font-mono text-sm">
        {/* Section 1 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            1. Digital Services &amp; Mission Vikram Tiers
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Because digital access to proprietary curriculum, source repositories, orbital simulators, and mentorship archives is provisioned immediately upon transaction confirmation, <strong className="text-white">all digital services and course fees are strictly non-refundable once content has been accessed or account credentials generated</strong>.
          </p>
          <div className="space-y-3 pt-2">
            <div className="border border-white/10 p-4 bg-white/[0.02]">
              <div className="flex justify-between items-center mb-1">
                <span className="text-white font-bold uppercase text-xs">Learners Program (&#8377;50 Early-Bird / Regular &#8377;99)</span>
                <span className="text-[10px] text-zinc-400 border border-white/20 px-1.5 py-0.5">3 Months</span>
              </div>
              <p className="text-xs text-gray-400">Strictly non-refundable once foundational curriculum or weekly mentor Q&amp;A links are accessed.</p>
            </div>

            <div className="border border-white/10 p-4 bg-white/[0.02]">
              <div className="flex justify-between items-center mb-1">
                <span className="text-white font-bold uppercase text-xs">Innovators Track (&#8377;399 Early-Bird / Regular &#8377;599)</span>
                <span className="text-[10px] text-zinc-400 border border-white/20 px-1.5 py-0.5">6 Months</span>
              </div>
              <p className="text-xs text-gray-400">Strictly non-refundable once aerospace simulation modules, code repositories, or community channels are accessed.</p>
            </div>

            <div className="border border-white/10 p-4 bg-white/[0.02]">
              <div className="flex justify-between items-center mb-1">
                <span className="text-white font-bold uppercase text-xs">Builder Track Digital (&#8377;999 Early-Bird / Regular &#8377;1,999)</span>
                <span className="text-[10px] text-zinc-400 border border-white/20 px-1.5 py-0.5">12 Months</span>
              </div>
              <p className="text-xs text-gray-400">Strictly non-refundable once hardware simulation labs or capstone mentorship sessions are provisioned.</p>
            </div>

            <div className="border border-orange-500/30 p-4 bg-orange-500/[0.02]">
              <div className="flex justify-between items-center mb-1">
                <span className="text-white font-bold uppercase text-xs">Builder Track With Hardware Kit (&#8377;1,499 Early-Bird / Regular &#8377;2,299)</span>
                <span className="text-[10px] text-orange-400 border border-orange-500/30 px-1.5 py-0.5">12 Months</span>
              </div>
              <p className="text-xs text-gray-400">
                The digital membership portion is non-refundable upon access. The physical hardware kit portion is subject to replacement in case of transit damage or defect within 7 calendar days of delivery, per our <Link href="/return-policy" className="text-orange-400 underline">Return Policy</Link>.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            2. Masterclasses, Webinars &amp; Event Registrations
          </h2>
          <ul className="list-disc list-inside space-y-2 text-gray-300 pl-2">
            <li>
              <strong className="text-white">Standalone Paid Masterclasses (&#8377;39 per event):</strong> Fees are non-refundable once the event begins or once meeting access links/recordings have been transmitted to the attendee.
            </li>
            <li>
              <strong className="text-white">Standalone Free Webinars (&#8377;0):</strong> Complimentary attendance requires seat registration; no monetary refund terms apply.
            </li>
            <li>
              <strong className="text-white">Plan-Unlocked Member Eligibility:</strong> Active Mission Vikram cadets receive complimentary eligibility for events, <strong className="text-white uppercase">provided they explicitly click &quot;Register&quot; while logged in</strong>. Registration is mandatory to receive official Google Meet credentials and cohort invites. Unregistered plan holders cannot claim retroactive refunds or makeup sessions for unattended events.
            </li>
          </ul>
        </section>

        {/* Section 3 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            3. Organizer Cancellations &amp; Technical Rescheduling
          </h2>
          <p className="text-gray-300 leading-relaxed">
            If a masterclass, observation sprint, or lecture series is cancelled completely by Quantum Veda without a rescheduled date, enrolled cadets will receive an automatic 100% refund processed via Razorpay.
          </p>
          <p className="text-gray-300 leading-relaxed">
            If a session is postponed due to technical network anomalies, satellite pass shifts, or instructor exigencies, confirmed registrations automatically transfer to the rescheduled date or equivalent workshop credit.
          </p>
        </section>

        {/* Section 4 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            4. Razorpay Processing Timelines &amp; Chargebacks
          </h2>
          <p className="text-gray-300 leading-relaxed">
            When a refund is approved by Quantum Veda support:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-gray-300 pl-2">
            <li>The refund is executed through the Razorpay gateway back to the original payment source (credit/debit card, UPI, or net banking).</li>
            <li>Funds reflect in the cadet&apos;s bank account within <strong className="text-white">5 to 10 business days</strong> depending on the issuing bank.</li>
            <li>Initiating unauthorized chargebacks or payment disputes without contacting support first will result in immediate suspension of all platform access and certificate validation.</li>
          </ul>
        </section>

        {/* Section 5 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            5. Contacting Billing Support
          </h2>
          <p className="text-gray-300 leading-relaxed">
            For billing inquiries or payment status questions, contact our support desk with your Razorpay payment ID:
          </p>
          <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1 text-xs text-gray-300">
            <p><strong className="text-white">Billing &amp; Support:</strong> support@quantumveda.in</p>
            <p><strong className="text-white">Legal &amp; Compliance:</strong> legal@quantumveda.in</p>
            <p><strong className="text-white">Headquarters:</strong> Uttar Pradesh, India</p>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
