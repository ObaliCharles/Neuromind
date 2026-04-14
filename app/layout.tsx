import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const uiFont = localFont({
  variable: "--font-ui",
  display: "swap",
  src: [
    { path: "./fonts/FiraSans-Light.otf", weight: "300", style: "normal" },
    { path: "./fonts/FiraSans-Regular.otf", weight: "400", style: "normal" },
    { path: "./fonts/FiraSans-Medium.otf", weight: "500", style: "normal" },
    { path: "./fonts/FiraSans-SemiBold.otf", weight: "600", style: "normal" },
    { path: "./fonts/FiraSans-Bold.otf", weight: "700", style: "normal" },
  ],
});

const displayFont = localFont({
  variable: "--font-display",
  display: "swap",
  src: [
    { path: "./fonts/NotoSerifDisplay-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/NotoSerifDisplay-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/NotoSerifDisplay-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/NotoSerifDisplay-Bold.ttf", weight: "700", style: "normal" },
  ],
});

const monoFont = localFont({
  variable: "--font-mono",
  display: "swap",
  src: [
    { path: "./fonts/FiraMono-Regular.otf", weight: "400", style: "normal" },
    { path: "./fonts/FiraMono-Medium.otf", weight: "500", style: "normal" },
  ],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  ),
  title: "Neuromind",
  description:
    "A professional Groq-powered learning workspace for clear explanations, deeper understanding, and memorable practice.",
  openGraph: {
    title: "Neuromind",
    description:
      "A professional Groq-powered learning workspace for clear explanations, deeper understanding, and memorable practice.",
    images: [
      {
        url: "/logo.png",
        width: 1024,
        height: 1024,
        alt: "Neuromind logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Neuromind",
    description:
      "A professional Groq-powered learning workspace for clear explanations, deeper understanding, and memorable practice.",
    images: ["/logo.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${uiFont.variable} ${displayFont.variable} ${monoFont.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
