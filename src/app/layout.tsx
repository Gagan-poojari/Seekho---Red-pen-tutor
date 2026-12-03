import type { Metadata } from "next";
import { Outfit, Caveat } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";

const ui = Outfit({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
});

const hand = Caveat({
  subsets: ["latin"],
  variable: "--font-hand",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Seekho — Red-Pen Tutor",
  description:
    "Photograph your Class 10 maths working. Seekho circles the exact line where it went wrong and guides you to fix it yourself.",
  icons: {
    icon: "/home/logo-icon.png",
    shortcut: "/home/logo-icon.png",
    apple: "/home/logo-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${ui.variable} ${hand.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}