import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import MotionRoot from "@/components/MotionRoot";
import "./globals.css";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});
const sans = Manrope({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "Ayaan Ahmad — Software, Systems & Operations",
  description:
    "Computer science student at Georgia State building software, administering systems, and connecting technology with operations. Interested in technology and IP law.",
};

export const viewport: Viewport = {
  themeColor: "#f8f4e9",
};

// Hide reveal targets only when scripts run and motion is welcome,
// so the page is fully readable without JavaScript.
const motionFlag = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion-ok')}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionFlag }} />
      </head>
      <body>
        <MotionRoot />
        {children}
      </body>
    </html>
  );
}
