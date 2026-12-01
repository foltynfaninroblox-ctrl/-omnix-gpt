import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./mobile-layout-fix.css";
import "./composer-mobile-fix.css";

export const metadata: Metadata = {
  title: "OMNIX GPT — Intelligence, Unlocked",
  description: "A modern AI workspace powered by DeepSeek.",
  applicationName: "OMNIX GPT",
  verification: {
    google: "nMF2MibWMqqMyiUtCp8YIe8zSkMzkSIwaQwvXFMCd54"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#08090c"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
