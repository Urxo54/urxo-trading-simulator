
import type { Metadata } from "next";
import ThemeProvider from "@/components/theme-provider";
import WelcomeOnboarding from "@/components/welcome-onboarding";
import RouteTransition from "@/components/route-transition";
import "./globals.css";
import "./terminal-redesign.css";
import "./intro-sequence.css";

export const metadata: Metadata = {
  title: "URXO — Trading Simulator",
  description: "Практика торговли на исторических рыночных данных. Анализируй графики, тренируй стратегии и управляй риском без реальных денег.",
};

const themeScript = `(function(){try{var t=localStorage.getItem("urxo-theme");document.documentElement.dataset.theme=t==="light"?"light":"dark"}catch(e){document.documentElement.dataset.theme="dark"}})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: "html.urxo-intro-pending #urxo-app-content{visibility:hidden!important}html.urxo-intro-pending{background:#030403!important}" }} />
        <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.classList.add("urxo-intro-pending");' }} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body><ThemeProvider><div id="urxo-app-content"><RouteTransition>{children}</RouteTransition></div><WelcomeOnboarding /></ThemeProvider></body>
    </html>
  );
}
