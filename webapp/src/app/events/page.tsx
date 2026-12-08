import { Metadata } from "next";
import { PageTransition } from "@/components/ui/motion-primitives";
import { getEvents } from "@/lib/api";
import { Suspense } from "react";
import { EventsBoardClient } from "./components/events-board-client";

export const metadata: Metadata = {
  title: "Events & Webinars",
  description:
    "Event Schedule: View upcoming aerospace speaker sessions, webinars, workshops, and propulsion symposiums from The Quantum Veda.",
  alternates: {
    canonical: "/events",
  },
  openGraph: {
    title: "Events & Webinars | The Quantum Veda",
    description:
      "Explore aerospace webinars, workshops, and engineering speaker sessions from The Quantum Veda.",
    url: "/events",
    type: "website",
    images: [
      {
        url: "/images/og-banner.png",
        width: 1200,
        height: 630,
        alt: "The Quantum Veda Events & Webinars",
      },
    ],
  },
};

export default async function EventsPage() {
  const events = await getEvents();

  const eventSchemas = events.map((event) => {
    const isOnline =
      event.publicMetadata?.format?.toLowerCase().includes("virtual") ||
      event.publicMetadata?.format?.toLowerCase().includes("online") ||
      event.publicMetadata?.location?.toLowerCase().includes("online") ||
      event.publicMetadata?.location?.toLowerCase().includes("google meet");

    const attendanceMode = isOnline
      ? "https://schema.org/OnlineEventAttendanceMode"
      : "https://schema.org/OfflineEventAttendanceMode";

    let isoDate: string | undefined = undefined;
    if (event.publicMetadata?.date) {
      const parsed = new Date(event.publicMetadata.date);
      if (!isNaN(parsed.getTime())) {
        isoDate = parsed.toISOString();
      }
    }

    return {
      "@type": "Event",
      "@id": `https://quantumveda.in/events#event-${event.id}`,
      name: event.publicMetadata?.title || "Quantum Veda Session",
      description:
        event.publicMetadata?.summary ||
        "Aerospace and satellite engineering educational session hosted by The Quantum Veda.",
      ...(isoDate ? { startDate: isoDate } : {}),
      eventAttendanceMode: attendanceMode,
      eventStatus: "https://schema.org/EventScheduled",
      location: isOnline
        ? {
            "@type": "VirtualLocation",
            url: "https://quantumveda.in/events",
          }
        : {
            "@type": "Place",
            name: event.publicMetadata?.location || "Quantum Veda Lab",
            address: {
              "@type": "PostalAddress",
              addressLocality: event.publicMetadata?.location || "India",
              addressCountry: "IN",
            },
          },
      image: [
        event.publicMetadata?.posterImage ||
          "https://quantumveda.in/images/logo.png",
      ],
      organizer: {
        "@id": "https://quantumveda.in/#organization",
      },
      ...(event.publicMetadata?.speaker
        ? {
            performer: {
              "@type": "Person",
              name: event.publicMetadata.speaker,
            },
          }
        : {}),
      offers: {
        "@type": "Offer",
        price: event.pricing?.isFree ? 0 : event.pricing?.cost || 0,
        priceCurrency: event.pricing?.currency || "INR",
        availability:
          event.pricing?.showSoldOut &&
          event.pricing.capacity > 0 &&
          event.pricing.seatsSold >= event.pricing.capacity
            ? "https://schema.org/SoldOut"
            : "https://schema.org/InStock",
        url: "https://quantumveda.in/events",
        ...(isoDate ? { validFrom: isoDate } : {}),
      },
    };
  });

  const eventsGraph = {
    "@context": "https://schema.org",
    "@graph": eventSchemas,
  };

  return (
    <>
      {eventSchemas.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(eventsGraph).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 relative w-full min-h-screen">
        <div className="absolute top-0 right-0 -z-10 w-[800px] h-[800px] bg-orange-900/10 rounded-full blur-[120px] pointer-events-none opacity-50" />

        <div className="space-y-16">
          <header className="space-y-4 max-w-4xl">
            <h1 className="text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-white">
              Upcoming sessions and public events.
            </h1>
          </header>

          <Suspense
            fallback={
              <div className="h-32 flex items-center justify-center font-mono text-[10px] uppercase tracking-widest text-white/50">
                Loading events...
              </div>
            }
          >
            <EventsBoardClient allEvents={events} />
          </Suspense>
        </div>
      </PageTransition>
    </>
  );
}
