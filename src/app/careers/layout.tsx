import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Careers",
  description:
    "icandonate is hiring a teacher for remote work over 15 days. Male and female teachers can apply.",
  alternates: { canonical: "/careers" },
};

export default function CareersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
