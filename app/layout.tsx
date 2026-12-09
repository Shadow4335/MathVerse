import type { Metadata } from "next";
import { Gochi_Hand, Patrick_Hand, Nunito, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/lib/motion";
import { WobbleFilter } from "@/components/ui/WobbleFilter";

const gochi = Gochi_Hand({ weight: "400", subsets: ["latin"], variable: "--font-gochi" });
const patrick = Patrick_Hand({ weight: "400", subsets: ["latin"], variable: "--font-patrick" });
const nunito = Nunito({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-nunito" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });
export const metadata: Metadata = { title: "MathVerse", description: "Understand mathematics, one concept at a time." };

const themeInit = `try{var t=localStorage.getItem('mv-theme');if(t)document.documentElement.dataset.theme=t;var m=localStorage.getItem('mv-motion');document.documentElement.dataset.motion=m||'full'}catch(e){}`;
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${gochi.variable} ${patrick.variable} ${nunito.variable} ${mono.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInit }} /></head>
      <body><WobbleFilter /><MotionProvider>{children}</MotionProvider></body>
    </html>
  );
}
