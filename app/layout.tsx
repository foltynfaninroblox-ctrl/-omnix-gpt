import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./typography.css";
import "./mobile-layout-fix.css";
import "./composer-mobile-fix.css";

const siteUrl = "https://omnix-gpt.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "OMNIX GPT – Official AI Assistant",
    template: "%s | OMNIX GPT"
  },
  description:
    "OMNIX GPT is Ivan James Espino’s AI assistant for coding, Roblox and Luau scripting, debugging, research, writing, and everyday questions. Try the AI workspace online.",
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
    title: "OMNIX GPT – Official AI Assistant",
    description:
      "Visit the official OMNIX GPT AI assistant by Ivan James Espino for coding help, Roblox and Luau scripting, debugging, research, writing, and everyday questions.",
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
    title: "OMNIX GPT – Official AI Assistant",
    description:
      "The official OMNIX GPT AI assistant for coding, Roblox scripting, research, writing, and everyday questions.",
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
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "OMNIX GPT",
      alternateName: "OMNIX GPT AI Assistant",
      url: siteUrl,
      inLanguage: "en"
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${siteUrl}/#app`,
      name: "OMNIX GPT",
      alternateName: "OMNIX GPT AI Assistant",
      applicationCategory: "ProductivityApplication",
      operatingSystem: "Web",
      url: siteUrl,
      description: "OMNIX GPT is an AI assistant for coding, Roblox and Luau scripting, debugging, research, writing, and everyday questions.",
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
      },
      isPartOf: { "@id": `${siteUrl}/#website` }
    }
  ]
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
