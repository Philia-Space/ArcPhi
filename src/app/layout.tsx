import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Philia Space",
  description: "Community platform for Japanese language immersion learning",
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
