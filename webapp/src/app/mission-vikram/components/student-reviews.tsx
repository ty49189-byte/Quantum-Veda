"use client";

import { ScrollReveal } from "@/components/primitives/scroll-reveal";

const reviews = [
  {
    name: "Aarav Mehta",
    feedback: "The way the concepts were explained was just perfect. Everything was broken down into simple steps, and I actually understood the tough parts too. It also helped me see how this technology can be used in real life."
  },
  {
    name: "Ananya Sharma",
    feedback: "Loved how the session connected space technology with real-world problems. The examples were so relevant and made the whole topic feel practical, not just theoretical."
  },
  {
    name: "Rohan Verma",
    feedback: "As someone who's always been fascinated by space, this session was a dream! The way you explained satellites, orbits and space missions was super engaging. It really felt like a window into the future."
  },
  {
    name: "Kavya Singh",
    feedback: "The presentation style was so engaging! The speaker kept it interactive, asked good questions and made us think. I didn't feel bored even for a single minute."
  },
  {
    name: "Aditya Raj",
    feedback: "I really liked how you shared real-world connections and current missions. It gave me a clear idea of how space tech is actually being used and where it's headed."
  },
  {
    name: "Priyanshi Gupta",
    feedback: "This session really helped me understand how to build important skills like problem solving, critical thinking and research. I feel more confident about my future now."
  },
  {
    name: "Arjun Tiwari",
    feedback: "The hands-on part was my favourite! Seeing the live demos and practical examples made everything so much clearer. It felt like we were actually doing it, not just watching."
  },
  {
    name: "Ishita Patel",
    feedback: "The depth of content was impressive. You covered both the basics and the advanced concepts so well. It really opened my mind to new possibilities in space and quantum tech."
  },
  {
    name: "Dev Sharma",
    feedback: "This session honestly motivated me to learn more. I've already started exploring more about space missions and quantum technologies. This is exactly the kind of exposure we need!"
  },
  {
    name: "Nandini Mishra",
    feedback: "Overall, this was an amazing Mission Vikram experience! Learnt a lot, met some great people in the chat, and got really excited about the future. Looking forward to the next session!"
  }
];

export function StudentReviews() {
  return (
    <section className="space-y-12 py-16 border-t border-white/10 mt-16">
      <header className="space-y-4 text-center max-w-2xl mx-auto">
        <h2 className="text-3xl font-bold uppercase tracking-tight text-white">Learner Feedback</h2>
        <p className="text-gray-400 text-sm">Read genuine feedback and reviews from students and researchers who participated in Mission Vikram.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reviews.map((review, i) => (
          <ScrollReveal key={i}>
            <div className="border border-white/10 bg-[rgba(12,17,23,0.76)] backdrop-blur-md p-6 h-full flex flex-col gap-4 hover:border-orange-500/50 transition-colors rounded-none group">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-none border border-white/20 bg-white/5 flex items-center justify-center font-mono text-[10px] text-orange-500">
                  {review.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <p className="text-sm font-bold text-white tracking-wide uppercase">{review.name}</p>
                  <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Verified Participant</p>
                </div>
              </div>
              <p className="text-sm text-gray-300 leading-relaxed italic flex-1 relative">
                <span className="absolute -left-2 -top-2 text-3xl text-white/10 font-serif">"</span>
                {review.feedback}
              </p>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}

