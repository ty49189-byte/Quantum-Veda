import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Event Management | The Quantum Veda",
  robots: {
    index: false,
    follow: false,
  },
};

export default function QvOpsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <meta name="robots" content="noindex, nofollow" />
      {children}
    </>
  );
}
