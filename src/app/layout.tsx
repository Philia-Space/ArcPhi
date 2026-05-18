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
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
