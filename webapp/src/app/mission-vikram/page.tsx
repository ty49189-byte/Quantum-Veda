import { Metadata } from "next";
import { MissionVikramViewport } from "@/components/mission/mission-viewport";

export const metadata: Metadata = {
  title: "Mission Vikram | Aerospace Education & Builder Program",
  description:
    "Mission Vikram is Quantum Veda's flagship educational initiative offering Learners, Innovators, and Builder Program tracks to bridge theoretical physics and hands-on space engineering.",
  alternates: {
    canonical: "/mission-vikram",
  },
  openGraph: {
    title: "Mission Vikram | Aerospace Education & Builder Program",
    description:
      "Join Mission Vikram: Three engagement tiers bringing aerospace, propulsion, and satellite development directly to students.",
    url: "/mission-vikram",
    type: "website",
    images: [
      {
        url: "/images/mission-vikram-poster.jpg",
        width: 1200,
        height: 630,
        alt: "Mission Vikram Poster",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mission Vikram | Aerospace Education Initiative",
    description: "Hands-on satellite engineering and aerospace training program.",
    images: ["/images/mission-vikram-poster.jpg"],
  },
};

const courseJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Course",
      "@id": "https://quantumveda.in/mission-vikram#course",
      name: "Mission Vikram: Space Systems Engineering & Aerospace Program",
      description:
        "A multi-tiered aerospace and satellite systems initiative covering orbital mechanics, avionics, satellite communications, and hands-on propulsion engineering.",
      courseCode: "QV-MV-2026",
      provider: {
        "@id": "https://quantumveda.in/#organization",
      },
      educationalCredentialAwarded: "Certificate in Space Technology & Mission Engineering",
      teaches: [
        "Orbital Mechanics",
        "CubeSat Design & Communications",
        "Propulsion Systems",
        "Embedded Aerospace Avionics",
      ],
      hasCourseInstance: [
        {
          "@type": "CourseInstance",
          "@id": "https://quantumveda.in/mission-vikram#tier-learners",
          name: "Mission Vikram - Learners Track (3 Months)",
          description: "Foundation training in satellite systems, orbital dynamics, and space communication with 3 months access.",
          courseMode: "online",
          offers: {
            "@type": "Offer",
            price: "50",
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
            url: "https://quantumveda.in/mission-vikram#pricing",
          },
        },
        {
          "@type": "CourseInstance",
          "@id": "https://quantumveda.in/mission-vikram#tier-innovators",
          name: "Mission Vikram - Innovators Track (6 Months)",
          description: "Deep-dive engineering track with propulsion modules, simulation labs, and guest mentorship with 6 months access.",
          courseMode: "blended",
          offers: {
            "@type": "Offer",
            price: "399",
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
            url: "https://quantumveda.in/mission-vikram#pricing",
          },
        },
        {
          "@type": "CourseInstance",
          "@id": "https://quantumveda.in/mission-vikram#tier-builder-digital",
          name: "Mission Vikram - Builder Program Digital (12 Months)",
          description: "Direct involvement in Quantum Veda satellite payload engineering, simulation architecture, and 12-month cohort access without hardware kit.",
          courseMode: "blended",
          offers: {
            "@type": "Offer",
            price: "999",
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
            url: "https://quantumveda.in/mission-vikram#pricing",
          },
        },
        {
          "@type": "CourseInstance",
          "@id": "https://quantumveda.in/mission-vikram#tier-builder-kit",
          name: "Mission Vikram - Builder Program With Hardware Kit (12 Months)",
          description: "Direct involvement in Quantum Veda satellite payload engineering, hands-on hardware kit shipment, and 12-month cohort access.",
          courseMode: "blended",
          offers: {
            "@type": "Offer",
            price: "1499",
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
            url: "https://quantumveda.in/mission-vikram#pricing",
          },
        },
      ],
    },
  ],
};

export default async function MissionVikramPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(courseJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <MissionVikramViewport />
    </>
  );
}
