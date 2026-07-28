import type { Metadata } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import Script from "next/script";
import { Providers } from "@/components/Providers";
import { getSiteUrl } from "@/lib/config";
import "./globals.css";

const GA_ID = "G-VTHPNT52J4";
const siteUrl = getSiteUrl();

const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const siteDescription =
  "Buy, sell, or donate used books with a verified local community in Karachi. Save money, reduce waste, and help another person succeed.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "icandonate - Give books a second life",
    template: "%s · icandonate",
  },
  description: siteDescription,
  applicationName: "icandonate",
  keywords: [
    "used books Karachi",
    "donate books",
    "school books Pakistan",
    "icandonate",
    "textbook exchange",
  ],
  authors: [{ name: "icandonate" }],
  creator: "icandonate",
  publisher: "icandonate",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/favicon.png?v=4", type: "image/png", sizes: "32x32" },
      {
        url: "/images/favicon-512.png?v=4",
        type: "image/png",
        sizes: "512x512",
      },
      {
        url: "/favicon-light-theme.png?v=4",
        type: "image/png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/favicon-dark-theme.png?v=4",
        type: "image/png",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    shortcut: "/favicon.png?v=4",
    apple: [{ url: "/favicon.png?v=4", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: siteUrl,
    siteName: "icandonate",
    title: "icandonate - Give books a second life",
    description: siteDescription,
    images: [
      {
        url: "/images/Logo_icandonate_main.png",
        width: 1200,
        height: 630,
        alt: "icandonate",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "icandonate - Give books a second life",
    description: siteDescription,
    images: ["/images/Logo_icandonate_main.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${hankenGrotesk.variable} ${bricolageGrotesque.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('icandonate-theme');var dark=t==='dark';if(dark){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}else{document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light';}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
          strategy="afterInteractive"
        />
        <Script id="gtag-init" strategy="afterInteractive">{`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}');
        `}</Script>

        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
