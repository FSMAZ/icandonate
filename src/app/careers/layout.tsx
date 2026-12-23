import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Careers",
  description:
    "icandonate is hiring a teacher researcher for 10 days, up to 9 hours a day. Male and female applicants can apply.",
  alternates: { canonical: "/careers" },
};

export default function CareersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
