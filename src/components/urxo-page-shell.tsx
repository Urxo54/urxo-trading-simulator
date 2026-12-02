"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Activity, BarChart3, CandlestickChart, CircleHelp, Clock3, Database, LayoutDashboard, Settings, ShieldCheck } from "lucide-react";
import { readPointsAccount } from "@/lib/points-account";

const navigation = [
  { label: "Обзор", href: "/", Icon: LayoutDashboard },
  { label: "Тренировка", href: "/training", Icon: CandlestickChart },
  { label: "Статистика", href: "/statistics", Icon: BarChart3 },
  { label: "История", href: "/history", Icon: Clock3 },
];

export default function UrxoPageShell({ active, title, eyebrow = "Рабочее пространство", children }: {
  active: string;
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
}) {
  const [balance, setBalance] = useState(100);
  useEffect(() => {
    const refresh = () => setBalance(readPointsAccount().balance);
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("urxo-points-updated", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("urxo-points-updated", refresh);
    };
  }, []);

  return (
    <main className="urxo-shell min-h-screen">
      <aside className="urxo-sidebar fixed inset-y-0 left-0 z-40 hidden w-[252px] border-r p-6 lg:flex lg:flex-col">
        <Link href="/" className="mb-12 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#b8f28b] text-[#172319]"><CandlestickChart size={23}/></div>
          <div><span className="text-lg font-bold tracking-[0.18em]">URXO</span><p className="text-[10px] tracking-[0.2em] text-zinc-500">TRADING LAB</p></div>
        </Link>
        <p className="urxo-eyebrow mb-4">Рабочее пространство</p>
        <nav className="space-y-2" aria-label="Основная навигация">
          {navigation.map(({label,href,Icon}) => <Link key={href} href={href} aria-current={active===href?"page":undefined} className={active===href?"urxo-nav-active flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium":"flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-zinc-500 transition hover:bg-white/[0.05] hover:text-white"}><Icon size={18}/>{label}{active===href&&<span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#b8f28b]"/>}</Link>)}
        </nav>
        <div className="mt-10">
          <p className="urxo-eyebrow mb-4">Система</p>
          <div className="space-y-4 text-sm text-zinc-500">
            <Link href="/#market-data" className="flex items-center gap-3 hover:text-white"><Database size={18}/>Рыночные данные</Link>
            <Link href="/settings" className="flex items-center gap-3 hover:text-white"><Settings size={18}/>Настройки</Link>
            <Link href="/help" className="flex items-center gap-3 hover:text-white"><CircleHelp size={18}/>Помощь</Link>
          </div>
        </div>
        <div className="mt-auto rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
          <div className="mb-3 flex items-center gap-2"><ShieldCheck size={17} className="text-[#b8f28b]"/><span className="text-xs font-medium">Режим симуляции</span></div>
          <p className="text-[11px] leading-5 text-zinc-500">Практика на исторических данных — без риска реальными деньгами.</p>
          <div className="mt-3 flex items-center gap-2 text-[10px] text-zinc-300"><span className="h-1.5 w-1.5 rounded-full bg-[#b8f28b]"/>Симулятор готов</div>
        </div>
      </aside>
      <section className="min-h-screen lg:ml-[252px]">
        <header className="urxo-topbar sticky top-0 z-30 flex min-h-[76px] items-center justify-between border-b px-5 md:px-10">
          <div><p className="text-xs text-zinc-500">URXO <span className="mx-1 text-zinc-700">/</span>{eyebrow}</p><h1 className="mt-1 text-lg font-semibold">{title}</h1></div>
          <div className="flex items-center gap-3"><span className="hidden rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-500 sm:block">БАЛАНС · {balance.toLocaleString("ru-RU")} ОЧКОВ</span><div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#b8f28b]/25 bg-[#b8f28b]/10 text-sm font-semibold text-[#b8f28b]">UX</div></div>
        </header>
        <nav className="urxo-mobile-nav lg:hidden" aria-label="Основная навигация">
          {navigation.map(({label,href})=><Link key={href} href={href} aria-current={active===href?"page":undefined}>{label}</Link>)}
          <Link href="/settings">Настройки</Link><Link href="/help">Помощь</Link>
        </nav>
        <div className="mx-auto max-w-[1400px] space-y-7 p-5 md:p-9 xl:p-10">{children}
          <footer className="flex flex-wrap justify-between gap-3 border-t border-white/[0.08] pt-6 text-[10px] tracking-wide text-zinc-600"><span>URXO TRADING LAB · ТРЕЙДИНГ-ТРЕНАЖЁР</span><span>ТОЛЬКО СИМУЛЯЦИЯ</span></footer>
        </div>
      </section>
    </main>
  );
}
