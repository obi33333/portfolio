import type { Metadata } from "next";
import Link from "next/link";
import { Instrument_Sans, Newsreader } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";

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
  title: "Obadiah Bernstein | Portfolio",
  description:
    "Portfolio of Obadiah Bernstein: robotics, creative technology and immersive media.",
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
            <Link href="/projects">Projects</Link>
          </footer>
        </div>
      </body>
    </html>
  );
}
