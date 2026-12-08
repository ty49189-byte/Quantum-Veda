import { Metadata } from "next";
import { PageTransition } from "@/components/ui/motion-primitives";
import { CookieSettingsTrigger } from "@/components/legal/cookie-settings-trigger";

export const metadata: Metadata = {
  title: "Cookie Policy | The Quantum Veda",
  description:
    "Technical disclosure of cookies, local storage keys, Firebase authentication tokens, Razorpay gateway cookies, and Cloudflare/Vercel telemetry on Quantum Veda.",
};

export default function CookiePolicyPage() {
  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 space-y-12 max-w-4xl mx-auto w-full">
      {/* Header Banner */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-xs font-mono font-bold text-orange-400 uppercase tracking-widest">
          <span className="w-1.5 h-1.5 bg-orange-500 animate-pulse" />
          STORAGE &amp; COOKIE ARCHITECTURE
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight uppercase leading-none border-l-4 border-white pl-4">
          Cookie Policy
        </h1>
        <p className="text-gray-400 font-mono text-sm leading-relaxed">
          Technical disclosure of essential cookies, local storage keys, Firebase session tokens, Razorpay payment cookies, and edge telemetry for The Quantum Veda (quantumveda.in).
        </p>
      </div>

      {/* Interactive Preferences Panel */}
      <div className="border border-orange-500/30 bg-black/80 p-6 md:p-8 space-y-4 font-mono text-sm">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-orange-500 animate-pulse" />
          <h2 className="text-sm font-bold uppercase tracking-widest text-orange-500">
            Granular Cookie Consent Control
          </h2>
        </div>
        <p className="text-gray-300 leading-relaxed text-xs">
          Manage your telemetry and cookie preferences in real time. We strictly observe Google Consent Mode v2: all non-essential analytics and tracking remain blocked by default until you grant explicit opt-in.
        </p>
        <div className="pt-1">
          <CookieSettingsTrigger label="Open Cookie Settings" />
        </div>
      </div>

      {/* Policy Details */}
      <div className="border border-white/10 bg-black/60 p-6 md:p-8 space-y-8 font-mono text-sm">
        {/* Section 1 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            1. Core Architecture &amp; Storage Technologies
          </h2>
          <p className="text-gray-300 leading-relaxed">
            Quantum Veda employs HTTP cookies, Browser LocalStorage, and SessionStorage to power secure user authentication, checkout resilience, and user interface preferences. We adhere to India&apos;s Digital Personal Data Protection (DPDP) Act and global ePrivacy mandates.
          </p>
        </section>

        {/* Section 2 */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            2. Strictly Necessary Cookies &amp; Storage Keys
          </h2>
          <p className="text-gray-300 leading-relaxed">
            These essential technologies are mandatory for platform operation, account security, and payment checkout. They cannot be toggled off:
          </p>

          <div className="space-y-3 pt-1">
            <div className="border border-white/10 p-4 bg-white/[0.02] space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white text-xs uppercase">Firebase Authentication &amp; Session Tokens</h3>
                <span className="text-[10px] text-gray-400 border border-white/20 px-1.5 py-0.5">Strictly Necessary</span>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                Maintains encrypted authentication tokens (<code className="text-orange-400">__session</code>, Firebase Auth IndexedDB keys) to sustain verified cadet sessions, authorize curriculum access, and evaluate Firestore security rules.
              </p>
              <p className="text-[11px] text-zinc-500">Duration: Session to 30 days renewal.</p>
            </div>

            <div className="border border-white/10 p-4 bg-white/[0.02] space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white text-xs uppercase">Razorpay Payment Gateway Infrastructure</h3>
                <span className="text-[10px] text-gray-400 border border-white/20 px-1.5 py-0.5">Strictly Necessary</span>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                Tokens and anti-tamper cookies injected during Razorpay modal checkout (<code className="text-orange-400">rzp_checkout_anon_id</code>, CSRF validation tokens) for Mission Vikram tiers and masterclasses. Prevents double-debiting and transaction forgery.
              </p>
              <p className="text-[11px] text-zinc-500">Duration: Transaction session.</p>
            </div>

            <div className="border border-white/10 p-4 bg-white/[0.02] space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white text-xs uppercase">Platform Security &amp; LocalStorage Keys</h3>
                <span className="text-[10px] text-gray-400 border border-white/20 px-1.5 py-0.5">Strictly Necessary</span>
              </div>
              <ul className="text-xs text-gray-400 space-y-1 list-disc list-inside">
                <li><code className="text-orange-400">qv_auth_token</code>: Authenticated API token state.</li>
                <li><code className="text-orange-400">qv_theme</code>: Visual theme state (dark brutalist default).</li>
                <li><code className="text-orange-400">qv_cookie_consent_v2</code>: Cryptographic consent status record.</li>
                <li><code className="text-orange-400">qv_audio_pref</code>: Audio cue &amp; ambient sound telemetry preferences.</li>
              </ul>
              <p className="text-[11px] text-zinc-500">Duration: Up to 180 days in LocalStorage.</p>
            </div>
          </div>
        </section>

        {/* Section 3 */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            3. Third-Party Integrations &amp; Telemetry
          </h2>
          <div className="space-y-3">
            <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1">
              <h3 className="font-bold text-white text-xs uppercase">Cloudflare &amp; Vercel Edge Telemetry</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Cloudflare and Vercel edge nodes utilize ephemeral routing headers (<code className="text-zinc-300">__cf_bm</code>, ray identifiers) solely to combat distributed DDoS attacks, inspect anomalous bot traffic, and optimize global asset delivery.
              </p>
            </div>

            <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1">
              <h3 className="font-bold text-white text-xs uppercase">Google Analytics 4 &amp; Consent Mode v2</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                When enabled by affirmative cadet consent, GA4 logs anonymized page interactions without storing personally identifiable information. IP anonymization is permanently enforced. If denied, zero measurement scripts run.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            4. Managing &amp; Clearing Browser Storage
          </h2>
          <p className="text-gray-300 leading-relaxed">
            You maintain full autonomy to adjust consent or clear storage at any moment:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-gray-300 pl-2">
            <li>Use the &quot;Open Cookie Settings&quot; module above to toggle analytical and functional storage flags.</li>
            <li>Clear cached cookies and Web Storage keys (<code className="text-orange-400">qv_*</code>) via your browser settings (Chrome, Firefox, Safari, Edge) under Privacy &amp; Security.</li>
          </ul>
        </section>

        {/* Section 5 */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-orange-500">
            5. Inquiries &amp; Governance
          </h2>
          <div className="border border-white/10 p-4 bg-white/[0.02] space-y-1 text-xs text-gray-300">
            <p><strong className="text-white">Organization:</strong> The Quantum Veda</p>
            <p><strong className="text-white">Privacy Officer:</strong> privacy@quantumveda.in</p>
            <p><strong className="text-white">Support Desk:</strong> support@quantumveda.in</p>
            <p><strong className="text-white">Jurisdiction:</strong> Uttar Pradesh, India</p>
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
