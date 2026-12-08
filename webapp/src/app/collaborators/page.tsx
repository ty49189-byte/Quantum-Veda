import { Metadata } from "next";
import { PageTransition } from "@/components/ui/motion-primitives";

export const metadata: Metadata = {
  title: "Our Collaborators | The Quantum Veda",
  description:
    "Space education organisations The Quantum Veda is building a collaborative network with for networking and knowledge-sharing.",
};

const collaborationAreas = [
  { title: "Experimental Learning", detail: "Joint workshops, educational programmes and hands-on space-tech experiences." },
  { title: "Builder Kits", detail: "Development and distribution of educational space kits, CubeSat kits, rocket models and DIY projects." },
  { title: "Students Platform", detail: "Learning platforms, competitions, idea challenges and mentorship programmes." },
  { title: "Innovation & Research", detail: "Student-led projects, research and development in space-related technologies." },
  { title: "Educational Initiatives", detail: "Workshops, webinars, lectures and practical learning opportunities." },
];

const frameworkItems = ["Intellectual property", "Confidentiality", "Internships", "Fellowships", "Research collaborations"];

export default function CollaboratorsPage() {
  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 space-y-12">
      <div className="space-y-4 max-w-3xl">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight uppercase leading-none border-l-4 border-white pl-4">
          OUR COLLABORATORS
        </h1>
        <p className="text-lg text-gray-400">
          Organisations we are building a knowledge-sharing network with to advance space and STEM education.
        </p>
      </div>

      <div className="border border-orange-500/30 bg-orange-500/5 p-5 sm:p-6 max-w-4xl">
        <p className="text-xs uppercase tracking-[0.2em] text-orange-400 mb-2">Networking Note</p>
        <p className="text-base sm:text-lg text-gray-100 leading-relaxed">
          Quantum Veda is building a collaborative network with space education companies, including Astrovate India, for networking and knowledge-sharing purposes. There are no financial arrangements involved.
        </p>
      </div>

      <article className="border border-white/10 p-5 sm:p-8 space-y-8 hover:border-orange-500/40 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/collaborators/astrovate-india.png"
            alt="Astrovate India logo"
            width={512}
            height={490}
            className="w-28 h-28 sm:w-32 sm:h-32 object-contain shrink-0"
          />
          <div className="space-y-1 min-w-0">
            <h2 className="text-2xl sm:text-3xl font-bold uppercase tracking-wide">Astrovate India</h2>
            <p className="text-sm text-gray-400 break-words">Registered name: Astrovate Space &amp; STEM Education Ltd.</p>
            <p className="text-sm font-mono text-[var(--color-plasma-orange)]">Bengaluru, India</p>
          </div>
        </div>

        <p className="text-gray-300 leading-relaxed max-w-4xl">
          Astrovate India (officially registered as Astrovate Space &amp; STEM Education Ltd.) is a Bengaluru-based space and STEM education company. It is an ISRO-recognized initiative dedicated to space education, experimental learning and innovation for young minds. The organisation partners with schools and colleges to build space labs and deliver hands-on STEM and astronomy learning.
        </p>

        <div className="space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-gray-400">Collaboration Areas</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {collaborationAreas.map((area, i) => (
              <div key={area.title} className="p-4 border border-white/10 bg-white/[0.02] space-y-2">
                <p className="text-xs font-mono text-orange-400">{String(i + 1).padStart(2, "0")}</p>
                <h4 className="font-bold uppercase tracking-wide text-sm">{area.title}</h4>
                <p className="text-sm text-gray-400 leading-relaxed">{area.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-gray-400">Proposed Collaboration Framework</h3>
          <p className="text-sm text-gray-400">The proposed collaboration framework covers:</p>
          <ul className="flex flex-wrap gap-2">
            {frameworkItems.map((item) => (
              <li key={item} className="px-3 py-1.5 border border-white/10 text-sm text-gray-200">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </article>
    </PageTransition>
  );
}
