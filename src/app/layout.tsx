import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Globe News — Interactive 3D Global News Platform",
  description:
    "Explore real-time international news, regional hotspots, and geopolitical dispatches on an interactive 3D WebGL globe.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#050914] text-slate-100 font-sans selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
