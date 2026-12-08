import { Metadata } from "next";
import { PageTransition } from "@/components/ui/motion-primitives";
import { getAdvisors } from "@/lib/api";
import { AdvisorsShowcase } from "./components/advisors-showcase";

export const metadata: Metadata = {
  title: "Advisory Council | The Quantum Veda",
  description:
    "Meet the executive advisors stewarding The Quantum Veda in Business, Funds, Financial Roadmap & Corporate World. Featuring Mr. Umakant Pandey (Ex-IIT BHU Alumni, 18+ Years Corporate Exposure).",
  alternates: {
    canonical: "https://quantumveda.in/advisors",
  },
  openGraph: {
    title: "Advisory Council | The Quantum Veda",
    description:
      "Executive corporate guidance, capital allocation, and financial roadmaps for aerospace development at The Quantum Veda.",
    url: "https://quantumveda.in/advisors",
    siteName: "The Quantum Veda",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/images/advisors/umakant-pandey-poster.jpg",
        width: 1200,
        height: 630,
        alt: "The Quantum Veda Advisory Council Induction - Mr. Umakant Pandey",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Advisory Council | The Quantum Veda",
    description:
      "Executive corporate guidance, capital allocation, and financial roadmaps for aerospace development at The Quantum Veda.",
    images: ["/images/advisors/umakant-pandey-poster.jpg"],
  },
};

export default async function AdvisorsPage() {
  const advisors = await getAdvisors();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://quantumveda.in",
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Advisors",
            "item": "https://quantumveda.in/advisors",
          },
        ],
      },
      ...advisors.map((advisor) => ({
        "@type": "Person",
        "name": advisor.name,
        "jobTitle": advisor.title,
        "worksFor": {
          "@type": "Organization",
          "name": "The Quantum Veda",
          "url": "https://quantumveda.in",
        },
        "alumniOf": {
          "@type": "EducationalOrganization",
          "name": "Indian Institute of Technology (BHU) Varanasi",
        },
        "description": advisor.bio,
        "image": `https://quantumveda.in${advisor.image}`,
      })),
    ],
  };

  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 relative w-full min-h-screen">
      {/* Background Specular Glow */}
      <div className="absolute top-0 right-1/4 -z-10 w-[600px] h-[600px] bg-orange-950/15 rounded-full blur-[120px] pointer-events-none opacity-60" />
      <div className="absolute top-1/3 left-1/6 -z-10 w-[500px] h-[500px] bg-amber-950/10 rounded-full blur-[140px] pointer-events-none opacity-40" />

      {/* Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <AdvisorsShowcase advisors={advisors} />
    </PageTransition>
  );
}
