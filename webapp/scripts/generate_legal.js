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

export default function ${title.replace(/ /g, '')}Page() {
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

createPage('src/app/return-policy/page.tsx', 'Return Policy', 'Standard return policy for physical and digital products.', [
  '## Returns',
  'Our policy lasts 7 days for physical merchandise. If 7 days have gone by since your purchase, unfortunately we can’t offer you a return or exchange.',
  'To be eligible for a return, your item must be unused and in the same condition that you received it. It must also be in the original packaging.',
  'Several types of goods are exempt from being returned, including digital downloads, event tickets, and specialized research hardware once unsealed.',
  '## Shipping',
  'To return your product, you should mail your product to: Quantum Veda Office, Uttar Pradesh, India.',
  'You will be responsible for paying for your own shipping costs for returning your item. Shipping costs are non-refundable. If you receive a refund, the cost of return shipping will be deducted from your refund.'
]);

createPage('src/app/refund-policy/page.tsx', 'Refund Policy', 'Standard refund policy for events, subscriptions, and merchandise.', [
  '## Refunds (if applicable)',
  'Once your return is received and inspected, we will send you an email to notify you that we have received your returned item. We will also notify you of the approval or rejection of your refund.',
  'If you are approved, then your refund will be processed, and a credit will automatically be applied to your credit card or original method of payment, within 7-10 business days.',
  '## Late or missing refunds (if applicable)',
  'If you haven’t received a refund yet, first check your bank account again.',
  'Then contact your credit card company, it may take some time before your refund is officially posted.',
  'Next contact your bank. There is often some processing time before a refund is posted.',
  'If you’ve done all of this and you still have not received your refund yet, please contact us at thequantumveda42@gmail.com.',
  '## Webinars & Events',
  'Refunds for webinars, workshops, or the Mission Vikram guest lecture series are only granted if the event is cancelled or rescheduled by The Quantum Veda. User cancellations are non-refundable.'
]);

createPage('src/app/privacy-policy/page.tsx', 'Privacy Policy', 'How we handle your data and telemetry.', [
  '## Data Collection',
  'We collect information from you when you register on our site, subscribe to our newsletter, respond to a survey, fill out a form or register for a webinar.',
  'When ordering or registering on our site, as appropriate, you may be asked to enter your: name, e-mail address, mailing address, phone number or credit card information. You may, however, visit our site anonymously.',
  '## Use of Information',
  'Any of the information we collect from you may be used in one of the following ways:',
  '- To personalize your experience (your information helps us to better respond to your individual needs)',
  '- To improve our website (we continually strive to improve our website offerings based on the information and feedback we receive from you)',
  '- To process transactions',
  'Your information, whether public or private, will not be sold, exchanged, transferred, or given to any other company for any reason whatsoever, without your consent, other than for the express purpose of delivering the purchased product or service requested.',
  '## Security',
  'We implement a variety of security measures to maintain the safety of your personal information when you place an order or enter, submit, or access your personal information.'
]);

createPage('src/app/disclaimer/page.tsx', 'Disclaimer', 'Liability, warranty, and professional disclaimers.', [
  '## General Disclaimer',
  'The information contained on this website is for general information and educational purposes only. The information is provided by The Quantum Veda and while we endeavour to keep the information up to date and correct, we make no representations or warranties of any kind, express or implied, about the completeness, accuracy, reliability, suitability or availability with respect to the website or the information, products, services, or related graphics contained on the website for any purpose.',
  '## Aerospace & Technical Projects',
  'The technical data, schematics, and project specifications shared (such as Vayusat or Pragyaan-01) are educational prototypes. Any reliance you place on such information is therefore strictly at your own risk. Do not attempt to replicate experimental propulsion or satellite hardware without proper safety supervision, legal clearance, and expert guidance.',
  '## External Links',
  'Through this website you are able to link to other websites which are not under the control of The Quantum Veda. We have no control over the nature, content and availability of those sites. The inclusion of any links does not necessarily imply a recommendation or endorse the views expressed within them.'
]);
