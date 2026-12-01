import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Trader",
  description: "Next.js, Tailwind CSS, Framer Motion and MongoDB starter.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
