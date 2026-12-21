import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "katex/dist/katex.min.css";
import "./globals.css";
import Link from "next/link";
import { ServiceWorker } from "@/components/ServiceWorker";

// Self-hosted from npm (@fontsource-variable): builds stay offline and browsers
// never contact a third party (DECISIONS.md, M0 and Phase 1).
const nunito = localFont({
  src: "../../node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2",
  variable: "--font-nunito",
  weight: "200 1000",
  display: "swap",
});
const rubik = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource-variable/rubik/files/rubik-latin-wght-italic.woff2",
      style: "italic",
    },
  ],
  variable: "--font-rubik",
  weight: "300 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Past Paper Game",
  description: "Practise GCSE exam-style questions and compete with friends.",
  appleWebApp: { capable: true, title: "Paper Game", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1eeff" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1145" },
  ],
};

// Decorative symbols behind every page: [symbol, left %, top %, size rem, rotate deg]
const BACKDROP: [string, number, number, number, number][] = [
  ["π", 78, 12, 6, -12],
  ["√", 4, 46, 7, 8],
  ["Σ", 82, 64, 6.5, 10],
  ["H₂O", 30, 88, 4, -6],
  ["Δ", 12, 8, 4.5, 14],
  ["x²", 60, 34, 4, -8],
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full antialiased ${nunito.variable} ${rubik.variable}`}>
      <body className="flex min-h-full flex-col font-sans">
        <div className="backdrop" aria-hidden="true">
          {BACKDROP.map(([s, left, top, size, rot], i) => (
            <span
              key={s}
              style={{
                left: `${left}%`,
                top: `${top}%`,
                fontSize: `${size}rem`,
                rotate: `${rot}deg`,
                animationDelay: `${i * -3}s`,
              }}
            >
              {s}
            </span>
          ))}
        </div>
        <ServiceWorker />
        {children}
        <footer className="text-muted mx-auto w-full max-w-2xl px-4 pb-6 text-center text-sm">
          <Link href="/privacy" className="inline-block min-h-11 content-center underline">
            Privacy
          </Link>
        </footer>
      </body>
    </html>
  );
}
