import { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { contactChannels } from "@/lib/site-data";
import { PageTransition } from "@/components/ui/motion-primitives";
import { FaqSection } from "@/components/ui/faq-section";

export const metadata: Metadata = {
  title: "Contact | The Quantum Veda",
  description: "Initiate collaboration or transmit an inquiry to The Quantum Veda team.",
};

export default function ContactPage() {
  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 space-y-16">
      <div className="space-y-4 max-w-3xl">
        <h1 className="text-5xl font-bold tracking-tight uppercase leading-none border-l-4 border-white pl-4">
          GET IN TOUCH
        </h1>
        <p className="text-lg text-gray-400">
          Establish direct contact for research collaborations, student applications, media requests, or sponsorships.
        </p>
      </div>

      <div id="contact" className="grid lg:grid-cols-[1fr_1.5fr] gap-12 scroll-mt-24">
        <div className="space-y-8">
          <h2 className="text-2xl font-bold uppercase tracking-widest">ACTIVE RELAY CHANNELS</h2>
          <div className="grid gap-4">
            {contactChannels.map((channel) => {
              const isEmail = channel.label.toLowerCase() === "email";
              return (
                <a
                  key={channel.label}
                  href={isEmail ? "#contact-form" : channel.href}
                  className="block p-5 border border-white/10 hover:border-orange-500/50 hover:bg-white/5 transition-colors group"
                  target={!isEmail && channel.href.startsWith("http") ? "_blank" : undefined}
                  rel={!isEmail && channel.href.startsWith("http") ? "noopener noreferrer" : undefined}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs uppercase tracking-[0.2em] text-gray-500 group-hover:text-orange-400 transition-colors">
                      {channel.label}
                    </p>
                    {isEmail && (
                      <span className="text-[10px] font-mono text-[var(--color-plasma-orange)] opacity-0 group-hover:opacity-100 transition-opacity">
                        Compose Draft &darr;
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-gray-100 font-mono break-all">
                    {channel.value}
                  </p>
                </a>
              );
            })}
          </div>
        </div>

        <div id="contact-form" className="scroll-mt-24">
          <ContactForm />
        </div>
      </div>

      <FaqSection />
    </PageTransition>
  );
}
