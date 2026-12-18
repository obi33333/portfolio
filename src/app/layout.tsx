import type { Metadata } from "next";
import { Instrument_Sans, Newsreader } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import MiniPlayer from "@/components/MiniPlayer";

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://obadiah.dev"),
  title: "Obadiah Bernstein | Portfolio",
  description:
    "Portfolio of Obadiah Bernstein: robotics, creative technology and immersive media.",
  // The picture and text that show when a link to the site is shared
  openGraph: {
    title: "Obadiah Bernstein | Portfolio",
    description: "Robots and interactive projects by Obadiah Bernstein.",
    url: "https://obadiah.dev",
    siteName: "Obadiah Bernstein",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "The T0-B1 droid" }],
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrument.variable} ${newsreader.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="page flex w-full flex-1 flex-col">
          <SiteHeader />
          {children}
          <footer className="site-footer mt-auto">
            <span>Obadiah Bernstein</span>
          </footer>
        </div>
        <MiniPlayer />
      </body>
    </html>
  );
}
