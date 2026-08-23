import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "WhereCanILive UAE",
    template: "%s | WhereCanILive UAE",
  },
  description: "Compare Dubai neighbourhoods by cost, commute, transport, household needs and lifestyle.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
