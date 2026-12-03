import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Seekho - Red-Pen Class 10 Maths Tutor",
  description:
    "Diagnostic Socratic maths tutor that pinpoints where a student's handwritten working went wrong and guides them step-by-step.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
