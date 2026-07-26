import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Operations",
};

/** Isolated from public AppNav / marketing shell. */
export default function ConsoleRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
