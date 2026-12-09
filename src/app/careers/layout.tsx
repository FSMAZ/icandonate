import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Careers",
  description:
    "icandonate is hiring a teacher in Karachi. Apply with your subjects, classes, and contact details.",
  alternates: { canonical: "/careers" },
};

export default function CareersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
