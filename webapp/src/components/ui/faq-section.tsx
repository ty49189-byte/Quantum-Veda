"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ScrollReveal } from "@/components/primitives/scroll-reveal";

const faqs = [
  {
    q: "What is The Quantum Veda?",
    a: "The Quantum Veda is a student-led organization focused on aerospace, space education, research, innovation, and emerging technologies."
  },
  {
    q: "Who can join The Quantum Veda?",
    a: "Students, educators, and young technology enthusiasts interested in space, science, engineering, robotics, AI, and related fields can be part of our community."
  },
  {
    q: "What does The Quantum Veda work on?",
    a: "Our work includes aerospace projects, avionics, space missions, satellite concepts, robotics, AI, astronomy, and STEM education initiatives."
  },
  {
    q: "What is MV (Mission Vikram)?",
    a: "MV is our learning community designed to help students explore space science, rockets, microcontrollers, AI, robotics, astronomy, and aerospace through structured learning and practical activities."
  },
  {
    q: "Do I need prior technical knowledge to join?",
    a: "No. Beginners are welcome. Our activities are designed to help students learn concepts progressively and apply them through experiments and projects."
  },
  {
    q: "Is The Quantum Veda only for engineering students?",
    a: "No. Students from different academic backgrounds can participate, especially those interested in science, technology, innovation, and space."
  },
  {
    q: "Do you conduct workshops and events?",
    a: "Yes. We conduct educational sessions, hands-on activities, demonstrations, webinars, and STEM outreach programs for students."
  },
  {
    q: "Can schools collaborate with The Quantum Veda?",
    a: "Yes. Schools and educational institutions can collaborate with us for STEM workshops, space-education programs, demonstrations, and student innovation activities."
  },
  {
    q: "Can students work on real projects?",
    a: "Yes. We encourage project-based learning through activities involving electronics, programming, robotics, aerospace concepts, simulations, and other emerging technologies."
  },
  {
    q: "Do you provide certificates?",
    a: "Certificates may be provided for selected programs, workshops, or activities depending on the specific program."
  },
  {
    q: "How can I join or collaborate with The Quantum Veda?",
    a: "You can contact our team through the contact details provided on our website. For collaborations, please mention your institution/organization and the nature of the collaboration."
  },
  {
    q: "Is The Quantum Veda a school, college, or coaching institute?",
    a: "No. The Quantum Veda is a student-led organization focused on learning, experimentation, research, innovation, and STEM outreach."
  },
  {
    q: "Where is The Quantum Veda based?",
    a: "The Quantum Veda operates as a student-led initiative with activities and collaborations that can extend beyond a single location."
  },
  {
    q: "How can I stay updated about upcoming programs?",
    a: "Follow our official social media channels and check the website for announcements about upcoming programs, workshops, and opportunities."
  },
  {
    q: "Does The Quantum Veda build its own aerospace projects?",
    a: "Yes. The team works on student-led aerospace and avionics projects, combining electronics, programming, simulations, mechanical design, and experimentation to develop practical engineering experience."
  }
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"browse" | "ask">("browse");
  const [userQuestion, setUserQuestion] = useState("");
  const [userContext, setUserContext] = useState("");
  const [copied, setCopied] = useState(false);

  const companyEmail = "thequantumveda42@gmail.com";

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const questionText = userQuestion.trim() || "(Specific question here)";
  const contextText = userContext.trim() || "(Optional background, institution, or context)";

  const emailSubject = `Question for The Quantum Veda FAQ${userQuestion.trim() ? `: ${userQuestion.trim().slice(0, 40)}...` : ""}`;

  const plaintextDraft = `FAQ INQUIRY

Category: Knowledge Base
Timestamp: ${new Date().toISOString()}

----------------------------------------
QUESTION:
${questionText}

----------------------------------------
CONTEXT:
${contextText || "(None provided)"}
----------------------------------------
Sent via The Quantum Veda FAQ`;

  const mailtoUrl = `mailto:${companyEmail}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(plaintextDraft.replace(/\r?\n/g, '\r\n'))}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plaintextDraft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  return (
    <section className="border-t border-white/10 pt-16 pb-8 lg:pt-20 lg:pb-12 relative z-20">
      <ScrollReveal>
        <div className="text-center mb-8">
          <p className="text-xs uppercase tracking-widest text-[var(--color-plasma-orange)] font-mono mb-3">
            Knowledge Base
          </p>
          <h2 className="text-3xl lg:text-5xl font-bold uppercase tracking-tight text-white mb-4">
            Frequently Asked Questions
          </h2>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center justify-center gap-2 mb-10">
          <button
            type="button"
            onClick={() => setActiveTab("browse")}
            className={`px-4 py-2.5 text-xs font-mono uppercase tracking-[0.2em] border transition-colors rounded-none ${
              activeTab === "browse"
                ? "bg-white text-black border-white font-bold"
                : "bg-black text-gray-400 border-white/10 hover:border-white/30 hover:text-white"
            }`}
          >
            Browse Answers ({faqs.length})
          </button>
          
          <button
            type="button"
            onClick={() => setActiveTab("ask")}
            className={`px-4 py-2.5 text-xs font-mono uppercase tracking-[0.2em] border transition-colors flex items-center gap-2 rounded-none ${
              activeTab === "ask"
                ? "bg-[var(--color-plasma-orange)] text-white border-[var(--color-plasma-orange)] font-bold"
                : "bg-black text-gray-400 border-white/10 hover:border-[var(--color-plasma-orange)]/50 hover:text-white"
            }`}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <span>Ask a Question</span>
          </button>
        </div>
      </ScrollReveal>

      {/* TAB 1: BROWSE FAQS */}
      {activeTab === "browse" && (
        <div className="max-w-4xl mx-auto space-y-4">
          {faqs.map((faq, idx) => (
            <ScrollReveal delay={0.05 + (idx * 0.03)} key={idx}>
              <div className="border border-white/10 bg-black overflow-hidden hover:border-white/30 transition-colors">
                <button
                  onClick={() => toggle(idx)}
                  className="w-full text-left px-6 py-5 flex justify-between items-center focus:outline-none"
                  aria-expanded={openIndex === idx}
                >
                  <span className="text-sm md:text-base font-bold uppercase tracking-wide text-white pr-4">
                    {faq.q}
                  </span>
                  <span className={`text-[var(--color-plasma-orange)] transform transition-transform duration-300 font-mono text-xl ${openIndex === idx ? "rotate-45" : ""}`}>
                    +
                  </span>
                </button>
                <AnimatePresence>
                  {openIndex === idx && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                    >
                      <div className="px-6 pb-5 pt-0 border-t border-white/5 mt-2">
                        <p className="text-sm text-gray-400 leading-relaxed pt-4">
                          {faq.a}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </ScrollReveal>
          ))}

          {/* Bottom callout */}
          <div className="mt-10 p-6 border border-white/10 bg-black/60 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-[var(--color-plasma-orange)]">
                Unresolved Inquiry?
              </p>
              <p className="text-sm text-gray-300 mt-1">
                Draft a question or use the contact form above to get in touch with our team.
              </p>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <a
                href="#contact-form"
                className="flex-1 sm:flex-none text-center px-5 py-3 border border-white/20 bg-transparent hover:bg-white/10 text-white transition-colors text-xs font-mono uppercase tracking-widest font-bold whitespace-nowrap rounded-none"
              >
                Contact Form &uarr;
              </a>
              <button
                type="button"
                onClick={() => setActiveTab("ask")}
                className="flex-1 sm:flex-none text-center px-5 py-3 border border-[var(--color-plasma-orange)] bg-[var(--color-plasma-orange)] hover:bg-orange-600 text-white transition-colors text-xs font-mono uppercase tracking-widest font-bold whitespace-nowrap rounded-none"
              >
                Ask a Question
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ASK A QUESTION (EMAIL DRAFT) */}
      {activeTab === "ask" && (
        <div className="max-w-2xl mx-auto">
          <div className="border border-white/10 bg-black p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="text-sm md:text-base font-bold uppercase text-white tracking-widest">
                Ask a Question
              </h3>
              <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Route: {companyEmail}</p>
            </div>

            <div className="space-y-4">
              <textarea
                id="faq-question"
                rows={4}
                maxLength={500}
                value={userQuestion}
                onChange={(e) => setUserQuestion(e.target.value)}
                placeholder="ENTER YOUR QUESTION..."
                className="w-full bg-black border border-white/20 p-4 text-white placeholder:text-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] transition-colors font-mono text-xs leading-relaxed resize-none rounded-none"
              />
              <input
                type="text"
                id="faq-context"
                maxLength={200}
                value={userContext}
                onChange={(e) => setUserContext(e.target.value)}
                placeholder="YOUR NAME OR EMAIL (OPTIONAL)"
                className="w-full bg-black border border-white/20 p-3 text-white placeholder:text-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] transition-colors font-mono text-xs rounded-none"
              />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <a
                href={mailtoUrl}
                className="flex-1 flex items-center justify-center px-6 py-3.5 bg-white text-black font-semibold text-[10px] sm:text-xs uppercase tracking-[0.2em] hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors duration-300 rounded-none border border-transparent focus:outline-none"
              >
                <span>Send Question</span>
              </a>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex-1 sm:flex-none px-6 py-3.5 border border-white/20 bg-transparent hover:bg-white/10 text-white transition-colors text-[10px] font-mono uppercase tracking-widest rounded-none"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("browse")}
                  className="flex-1 sm:flex-none px-6 py-3.5 border border-white/20 bg-transparent hover:bg-white/10 text-gray-400 hover:text-white transition-colors text-[10px] font-mono uppercase tracking-widest rounded-none"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
