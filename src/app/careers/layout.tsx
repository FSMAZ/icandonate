import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Careers",
  description:
    "icandonate is hiring teacher researchers. Part-time, remote, flexible 10 days contract. Current teachers preferred. Apply with your school details and CV.",
  alternates: { canonical: "/careers" },
};

export default function CareersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
