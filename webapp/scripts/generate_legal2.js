const fs = require('fs');

const createPage = (path, title, subtitle, contentLines) => {
  const contentHTML = contentLines.map(line => {
    if (line.startsWith('##')) return `<h2 className="text-xl font-bold uppercase tracking-widest mt-8 mb-4 text-orange-500">${line.replace('##', '').trim()}</h2>`;
    if (line.startsWith('- ')) return `<li className="ml-4 list-disc text-gray-400">${line.replace('- ', '').trim()}</li>`;
    return `<p className="text-gray-300 leading-relaxed">${line}</p>`;
  }).join('\n        ');

  const fileStr = `import { Metadata } from "next";
import { PageTransition } from "@/components/ui/motion-primitives";

export const metadata: Metadata = {
  title: "${title} | The Quantum Veda",
  description: "${subtitle}",
};

export default function ${title.replace(/ /g, '').replace(/&/g, '')}Page() {
  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 space-y-12 max-w-4xl mx-auto w-full">
      <div className="space-y-4">
        <p className="text-xs font-bold text-orange-500 uppercase tracking-widest font-mono">
          LEGAL & COMPLIANCE
        </p>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight uppercase leading-none border-l-4 border-white pl-4">
          ${title}
        </h1>
        <p className="text-lg text-gray-400 font-mono text-sm">
          ${subtitle}
        </p>
      </div>

      <div className="border border-white/10 bg-black/60 p-6 md:p-8 space-y-4 font-mono text-sm">
        ${contentHTML}
      </div>
    </PageTransition>
  );
}
`;

  fs.writeFileSync(path, fileStr);
};

createPage('src/app/terms-and-conditions/page.tsx', 'Terms and Conditions', 'Terms of service and user agreements.', [
  '## Acceptance of Terms',
  'By accessing or using the Quantum Veda platform, you agree to be bound by these Terms and Conditions. If you disagree with any part of the terms, you may not access the service.',
  '## Educational Purpose',
  'All content provided on this platform is for educational and informational purposes only. We are not responsible for any direct or indirect damages arising from the use of our educational materials.',
  '## User Conduct',
  'Users agree not to use the platform for any unlawful purpose or in any way that interrupts, damages, or impairs the service. Proper decorum must be maintained during live webinars and community forums.',
  '## Intellectual Property',
  'The content, organization, graphics, design, compilation, magnetic translation, digital conversion and other matters related to the Site are protected under applicable copyrights, trademarks and other proprietary rights.'
]);
