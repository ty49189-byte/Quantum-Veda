import { Metadata } from "next";
import { AdminCleanup } from "./admin-cleanup";

export const metadata: Metadata = {
  title: "Admin Panel | The Quantum Veda",
  robots: {
    index: false,
    follow: false,
  },
};

const adminIsolatedStyles = `
  #darpan-widget,
  #darpan-widget-container,
  #darpan-chat-button,
  [id*="darpan"],
  [class*="darpan"],
  iframe[src*="darpan"],
  iframe[title*="chat" i] {
    display: none !important;
    visibility: hidden !important;
    opacity: 0 !important;
    pointer-events: none !important;
    position: absolute !important;
    top: -9999px !important;
    left: -9999px !important;
    width: 0 !important;
    height: 0 !important;
    clip: rect(0, 0, 0, 0) !important;
    z-index: -9999 !important;
  }

  /* Full-bleed administrative console: removes marketing page padding and container constraints */
  main:has([data-admin-root]),
  body:has([data-admin-root]) main {
    max-width: 100% !important;
    padding: 0 !important;
    margin: 0 !important;
    width: 100% !important;
  }
`;

export default function ControlMatrixLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div data-admin-root className="w-full min-h-screen flex flex-col bg-black text-white">
      <meta name="robots" content="noindex, nofollow" />
      <style dangerouslySetInnerHTML={{ __html: adminIsolatedStyles }} />
      <AdminCleanup />
      {children}
    </div>
  );
}
