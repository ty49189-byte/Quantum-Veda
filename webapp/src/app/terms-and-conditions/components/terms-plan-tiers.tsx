import React from "react";

export function TermsPlanTiers() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 font-mono">
      <div className="border border-white/10 p-4 bg-white/[0.02] space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white uppercase text-sm">Learners Program</h3>
          <span className="text-[10px] text-orange-400 border border-orange-500/30 px-1.5 py-0.5">3 Months</span>
        </div>
        <p className="text-xs text-orange-400 font-bold">&#8377;50 Early-Bird <span className="text-gray-500 line-through font-normal">(Regular &#8377;99)</span></p>
        <p className="text-xs text-gray-400 leading-relaxed">
          Foundational aerospace engineering curriculum, self-paced orbital dynamics tutorials, and weekly mentor Q&amp;A sessions. Access granted for 3 consecutive months.
        </p>
      </div>

      <div className="border border-white/10 p-4 bg-white/[0.02] space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white uppercase text-sm">Innovators Track</h3>
          <span className="text-[10px] text-orange-400 border border-orange-500/30 px-1.5 py-0.5">6 Months</span>
        </div>
        <p className="text-xs text-orange-400 font-bold">&#8377;399 Early-Bird <span className="text-gray-500 line-through font-normal">(Regular &#8377;599)</span></p>
        <p className="text-xs text-gray-400 leading-relaxed">
          Advanced aerospace computing, orbital mechanics simulators, CubeSat architecture, and priority community mentorship. Access active for 6 consecutive months.
        </p>
      </div>

      <div className="border border-white/10 p-4 bg-white/[0.02] space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white uppercase text-sm">Builder Track (Digital)</h3>
          <span className="text-[10px] text-orange-400 border border-orange-500/30 px-1.5 py-0.5">12 Months (1 Year)</span>
        </div>
        <p className="text-xs text-orange-400 font-bold">&#8377;999 Early-Bird <span className="text-gray-500 line-through font-normal">(Regular &#8377;1,999)</span></p>
        <p className="text-xs text-gray-400 leading-relaxed">
          Full digital hardware simulation environments, capstone aerospace mission mentorship, direct engineering review, and lifetime alumni network privileges.
        </p>
      </div>

      <div className="border border-orange-500/40 p-4 bg-orange-500/[0.03] space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white uppercase text-sm">Builder Track (With Hardware Kit)</h3>
          <span className="text-[10px] text-orange-400 border border-orange-500/30 px-1.5 py-0.5">12 Months (1 Year)</span>
        </div>
        <p className="text-xs text-orange-400 font-bold">&#8377;1,499 Early-Bird <span className="text-gray-500 line-through font-normal">(Regular &#8377;2,299)</span></p>
        <p className="text-xs text-gray-400 leading-relaxed">
          Everything in Builder Digital plus a physical Quantum Veda IoT/Aerospace Hardware Developer Kit shipped directly to the student&apos;s registered address within India.
        </p>
      </div>
    </div>
  );
}
