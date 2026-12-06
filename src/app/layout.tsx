
import type { Metadata } from "next";
import IntroSequence from "@/components/IntroSequence";
import "./globals.css";
import "./terminal-redesign.css";
import "./intro-sequence.css";

export const metadata: Metadata = {
  title: "URXO — Trading Simulator",
  description: "Практика торговли на исторических рыночных данных. Анализируй графики, тренируй стратегии и управляй риском без реальных денег.",
};

const themeScript = `document.documentElement.dataset.theme="dark";`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body><div id="urxo-app-content">{children}</div><IntroSequence /></body>
    </html>
  );
}
