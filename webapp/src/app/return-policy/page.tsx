import { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/ui/motion-primitives";

export const metadata: Metadata = {
  title: "Return & Replacement Policy | The Quantum Veda",
  description:
    "Guidelines and terms for hardware kit replacements, physical developer kit fulfillment, and digital item non-returnability on The Quantum Veda.",
};

export default function ReturnPolicyPage() {
  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 space-y-12 max-w-4xl mx-auto w-full">
      {/* Header Banner */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-xs font-mono font-bold text-orange-400 uppercase tracking-widest">
          <span className="w-1.5 h-1.5 bg-orange-500 animate-pulse" />
          HARDWARE REPLACEMENT &amp; LOGISTICS
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight uppercase leading-none border-l-4 border-white pl-4">
          Return &amp; Replacement Policy
        </h1>
        <p className="text-gray-400 font-mono text-sm leading-relaxed">
          Protocols governing physical Quantum Veda IoT/Aerospace hardware kits, courier shipping across India, and replacement criteria for verified defects.
        </p>
      </div>

      {/* Meta Information Bar */}
      <div className="border border-white/10 bg-black/80 p-5 md:p-6 font-mono text-xs text-gray-400 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <span className="text-zinc-500 uppercase block tracking-wider text-[10px]">Replacement Window</span>
          <span className="text-white font-bold">7 Calendar Days</span>
        </div>
        <div>
          <span className="text-zinc-500 uppercase block tracking-wider text-[10px]">Dispatch Timeline</span>
          <span className="text-white font-bold">7-14 Business Days</span>
        </div>
        <div>
          <span className="text-zinc-500 uppercase block tracking-wider text-[10px]">Coverage Territory</span>
          <span className="text-white font-bold">Domestic (India)</span>
        </div>
      </div>

      {/* Policy Details */}
      <div className="border border-white/10 bg-black/60 p-6 md:p-8 space-y-8 font-mono text-sm">
        {/* Section 1 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            1. Digital Products &amp; Services Non-Returnability
          </h2>
          <p className="text-gray-300 leading-relaxed">
            All digital items provided by The Quantum Veda are intangible digital services delivered instantly upon payment. Consequently, they are <strong className="text-white">strictly exempt from physical return, exchange, or return-based refund</strong>:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-gray-300 pl-2">
            <li>Mission Vikram digital memberships (Learners Program, Innovators Track, and Builder Track Digital).</li>
            <li>Standalone Masterclass tickets (&#8377;39) and Webinar registrations (&#8377;0).</li>
            <li>Recorded lecture libraries, downloadable flight software codebases, and simulation datasets.</li>
          </ul>
        </section>

        {/* Section 2 */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            2. Mission Vikram Hardware Developer Kits
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Cadets enrolled in the <strong className="text-white">Builder Track (With Hardware Kit)</strong> tier (&#8377;1,499 early-bird / regular &#8377;2,299) receive a physical Quantum Veda IoT/Aerospace hardware developer kit containing embedded microcontrollers, avionics sensors, telemetry modules, and jumper harnesses.
          </p>
          <div className="space-y-3 pt-1">
            <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1">
              <h3 className="font-bold text-white text-xs uppercase">Shipping &amp; Delivery Across India</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Physical kits are carefully packaged and dispatched within <strong className="text-white">7 to 14 business days</strong> following enrollment and verification of the recipient shipping address. Shipments are handled via established Indian domestic express couriers with end-to-end tracking.
              </p>
            </div>

            <div className="border border-orange-500/30 p-4 bg-orange-500/[0.02] space-y-1">
              <h3 className="font-bold text-white text-xs uppercase text-orange-400">7-Day Transit Damage &amp; Defect Replacement</h3>
              <p className="text-xs text-gray-300 leading-relaxed">
                Physical hardware kits are eligible for <strong className="text-white">free replacement within 7 calendar days of delivery</strong> in case of verified transit damage or manufacturing defects discovered upon arrival.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            3. Filing a Hardware Replacement Claim
          </h2>
          <p className="text-gray-300 leading-relaxed">
            To initiate a replacement claim for a damaged or defective hardware kit, cadets must complete the following steps within 7 calendar days of courier delivery:
          </p>
          <ol className="list-decimal list-inside space-y-2 text-gray-300 pl-2">
            <li>
              Send an email to <strong className="text-white">support@quantumveda.in</strong> with the subject line: <code className="text-orange-400">Hardware Replacement - [Your Order/Payment ID]</code>.
            </li>
            <li>
              Attach clear photographs or an unboxing video demonstrating the damaged external packaging, broken components, or defective module.
            </li>
            <li>
              Include a brief technical description of the hardware malfunction (e.g., failed board power-up, fractured sensor breakout, severed ribbon cable).
            </li>
          </ol>
          <p className="text-gray-300 leading-relaxed pt-1">
            Upon verification by our hardware engineering team, we will coordinate reverse pickup or provide a prepaid return dispatch label. Once the defective unit is received and inspected, a brand-new replacement kit will be dispatched within 3-5 business days.
          </p>
        </section>

        {/* Section 4 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            4. Ineligible Returns &amp; Disqualification
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Hardware replacements will be denied under any of the following conditions:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-gray-300 pl-2">
            <li>Claims submitted more than 7 calendar days after verified courier delivery.</li>
            <li>Damage resulting from user electrical short-circuits, incorrect power supply voltage (e.g., reverse polarity, over-voltage input), or soldering modifications.</li>
            <li>Liquid spills, physical drops, or unauthorized alteration of onboard microcontroller chips.</li>
            <li>Missing original components, accessories, or documentation supplied in the kit.</li>
          </ul>
        </section>

        {/* Section 5 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            5. Return Shipping Logistics &amp; Inquiries
          </h2>
          <p className="text-gray-300 leading-relaxed">
            All authorized hardware returns and replacement inspections are processed at our primary engineering dispatch center:
          </p>
          <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1 text-xs text-gray-300">
            <p><strong className="text-white">Facility:</strong> Quantum Veda Hardware Operations</p>
            <p><strong className="text-white">Support Email:</strong> support@quantumveda.in</p>
            <p><strong className="text-white">Legal &amp; Operations:</strong> legal@quantumveda.in</p>
            <p><strong className="text-white">Jurisdiction:</strong> Uttar Pradesh, India</p>
          </div>
          <p className="text-xs text-gray-400 pt-2">
            For additional questions regarding payment refunds, refer to our <Link href="/refund-policy" className="text-orange-400 hover:text-white underline">Refund Policy</Link>.
          </p>
        </section>
      </div>
    </PageTransition>
  );
}
