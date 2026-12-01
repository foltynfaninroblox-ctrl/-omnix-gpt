import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./mobile-layout-fix.css";
import "./composer-mobile-fix.css";

const siteUrl = "https://omnix-gpt.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "OMNIX GPT | AI Assistant for Coding, Roblox & Research",
    template: "%s | OMNIX GPT"
  },
  description:
    "Meet OMNIX GPT, an AI assistant for everyday questions, coding help, Roblox and Luau scripting, debugging, research, writing, and creative ideas.",
  applicationName: "OMNIX GPT",
  keywords: [
    "OMNIX GPT",
    "OMNIX AI",
    "OMNIX",
    "AI assistant",
    "AI chatbot",
    "coding assistant",
    "Roblox AI",
    "Luau scripting assistant",
    "code debugging",
    "AI research assistant",
    "AI writing assistant"
  ],
  authors: [{ name: "Ivan James Espino" }],
  creator: "Ivan James Espino",
  publisher: "OMNIX GPT",
  category: "technology",
  alternates: {
    canonical: "/"
  },
  icons: {
    icon: "/omnix-core.svg",
    shortcut: "/omnix-core.svg"
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "OMNIX GPT",
    title: "OMNIX GPT | AI Assistant for Coding, Roblox & Research",
    description:
      "Chat with OMNIX GPT for coding help, Roblox and Luau scripting, debugging, research, writing, and creative ideas.",
    images: [
      {
        url: "/omnix-core.svg",
        alt: "OMNIX GPT logo"
      }
    ],
    locale: "en_US"
  },
  twitter: {
    card: "summary",
    title: "OMNIX GPT | AI Assistant for Coding, Roblox & Research",
    description:
      "An AI assistant for coding, Roblox and Luau scripting, debugging, research, writing, and everyday questions.",
    images: ["/omnix-core.svg"]
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1
    }
  },
  verification: {
    google: "nMF2MibWMqqMyiUtCp8YIe8zSkMzkSIwaQwvXFMCd54"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#08090c"
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "OMNIX GPT",
  alternateName: "OMNIX AI",
  applicationCategory: "ProductivityApplication",
  operatingSystem: "Web",
  url: siteUrl,
  description:
    "OMNIX GPT is an AI assistant for everyday questions, coding help, Roblox and Luau scripting, debugging, research, writing, and creative ideas.",
  featureList: [
    "AI chat assistant",
    "Coding help and code explanations",
    "Roblox and Luau scripting assistance",
    "Code debugging",
    "Research and writing assistance",
    "Conversation history",
    "Text file attachments"
  ],
  author: {
    "@type": "Person",
    name: "Ivan James Espino"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        />
        {children}
      </body>
    </html>
  );
}
