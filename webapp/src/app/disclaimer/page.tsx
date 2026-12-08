import { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/ui/motion-primitives";

export const metadata: Metadata = {
  title: "Disclaimer | The Quantum Veda",
  description:
    "Educational safe harbor, aerospace prototype caveats, independent institutional status, and hardware kit liability disclosures for The Quantum Veda.",
};

export default function DisclaimerPage() {
  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 space-y-12 max-w-4xl mx-auto w-full">
      {/* Header Banner */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-xs font-mono font-bold text-orange-400 uppercase tracking-widest">
          <span className="w-1.5 h-1.5 bg-orange-500 animate-pulse" />
          TECHNICAL &amp; LEGAL SAFE HARBOR
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight uppercase leading-none border-l-4 border-white pl-4">
          Disclaimer
        </h1>
        <p className="text-gray-400 font-mono text-sm leading-relaxed">
          Comprehensive disclosures on educational safe harbor, prototype aerospace hardware, institutional independence, and academic scope for The Quantum Veda (quantumveda.in).
        </p>
      </div>

      {/* Meta Information Bar */}
      <div className="border border-white/10 bg-black/80 p-5 md:p-6 font-mono text-xs text-gray-400 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <span className="text-zinc-500 uppercase block tracking-wider text-[10px]">Status</span>
          <span className="text-white font-bold">Independent Entity</span>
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

      {/* Disclaimer Body */}
      <div className="border border-white/10 bg-black/60 p-6 md:p-8 space-y-8 font-mono text-sm">
        {/* Section 1 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            1. Educational &amp; Prototype Safe Harbor
          </h2>
          <p className="text-gray-300 leading-relaxed">
            All educational curricula, software simulation algorithms, orbital mechanics equations, satellite avionics schematics, and prototype documentation (including Vayusat, Pragyaan-01, and Mission Vikram materials) provided by The Quantum Veda are produced strictly for <strong className="text-white">academic, conceptual, and educational simulation purposes</strong>.
          </p>
          <div className="border border-orange-500/30 bg-orange-950/20 p-4 space-y-2 text-xs text-orange-300">
            <p className="font-bold uppercase tracking-wide flex items-center gap-1.5">
              <span>&#9888;</span> Not Certified for Orbital or Atmospheric Flight:
            </p>
            <p className="leading-relaxed text-gray-300">
              Content and code on this platform are not certified for live flight operations, suborbital rocketry, space launch vehicles, or commercial satellite deployment. Do not attempt unmonitored fabrication or ignition of hazardous propulsion fuels or high-voltage circuits without certified aerospace laboratory oversight, formal engineering supervision, and mandatory statutory clearances (such as IN-SPACe, DGCA, or municipal safety permits).
            </p>
          </div>
        </section>

        {/* Section 2 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            2. Institutional Independence &amp; Space Agency Disclaimer
          </h2>
          <p className="text-gray-300 leading-relaxed">
            The Quantum Veda is an independent aerospace education and research technology platform. <strong className="text-white">Quantum Veda is NOT an official agency, division, subsidiary, or formal representative of the Indian Space Research Organisation (ISRO), the National Aeronautics and Space Administration (NASA), the European Space Agency (ESA), IN-SPACe</strong>, or any governmental defense or space department, unless explicitly declared under a formal bilateral agreement.
          </p>
          <p className="text-gray-300 leading-relaxed">
            References to public space missions, orbital parameters, open satellite telemetry, or historic space agency triumphs are made solely under fair use for academic commentary and STEM learning. Such references do not imply endorsement, sponsorship, or affiliation by any government body.
          </p>
        </section>

        {/* Section 3 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            3. Hardware Developer Kit Laboratory Precaution
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Cadets utilizing the physical Quantum Veda IoT/Aerospace hardware developer kit (provided with the Builder Track tier) must exercise standard laboratory safety protocols:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-gray-300 pl-2">
            <li>Kits are engineered as low-voltage (3.3V - 5V DC) educational prototyping electronics. Never connect development boards to high-voltage AC mains.</li>
            <li>Observe electrostatic discharge (ESD) precautions when handling bare PCB microcontrollers and sensors.</li>
            <li>Quantum Veda disclaims all liability for hardware failures, thermal damage, or circuit shorts caused by erroneous wiring, polarity reversal, or non-compliant external power sources.</li>
          </ul>
        </section>

        {/* Section 4 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            4. Academic Credentials &amp; Employment Disclaimer
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Certificates of completion, digital badges, and capstone project validations issued by Quantum Veda attest strictly to completion of specific syllabus milestones. They do not constitute formal university degrees, state diplomas, or statutory engineering licenses.
          </p>
          <p className="text-gray-300 leading-relaxed">
            Participation in Mission Vikram (Learners, Innovators, or Builder tracks) or masterclasses does not guarantee employment, internship appointments, or government defense contracts with third-party space enterprises or research agencies.
          </p>
        </section>

        {/* Section 5 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            5. External Links &amp; Third-Party Services
          </h2>
          <p className="text-gray-300 leading-relaxed">
            The Platform may provide hyperlinks to third-party scientific databases, research papers, GitHub repositories, or meeting providers (e.g., Google Meet). Quantum Veda exerts no control over third-party infrastructure and assumes no liability for external content or availability.
          </p>
        </section>

        {/* Section 6 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            6. Inquiries &amp; Compliance Verification
          </h2>
          <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1 text-xs text-gray-300">
            <p><strong className="text-white">Organization:</strong> The Quantum Veda</p>
            <p><strong className="text-white">Legal &amp; Compliance:</strong> legal@quantumveda.in</p>
            <p><strong className="text-white">General Inquiries:</strong> support@quantumveda.in</p>
            <p><strong className="text-white">Jurisdiction:</strong> Uttar Pradesh, India</p>
          </div>
          <p className="text-xs text-gray-400 pt-2">
            For operational covenants and terms, please review our <Link href="/terms-and-conditions" className="text-orange-400 hover:text-white underline">Terms and Conditions</Link>.
          </p>
        </section>
      </div>
    </PageTransition>
  );
}
