"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BarChart3, CandlestickChart, CircleHelp, Clock3, Database, LayoutDashboard, Settings, ShieldCheck, ChevronDown, Bell } from "lucide-react";
import { readPointsAccount } from "@/lib/points-account";

const navigation = [
  { label: "Обзор", href: "/", Icon: LayoutDashboard },
  { label: "Тренировка", href: "/training", Icon: CandlestickChart },
  { label: "Статистика", href: "/statistics", Icon: BarChart3 },
  { label: "История", href: "/history", Icon: Clock3 },
];
const secondary = [
  { label: "Рыночные данные", href: "/#market-data", Icon: Database },
  { label: "Настройки", href: "/settings", Icon: Settings },
  { label: "Помощь", href: "/help", Icon: CircleHelp },
];

export default function UrxoPageShell({ active, title, eyebrow = "Рабочее пространство", children }: {
  active: string; title: string; eyebrow?: string; children: React.ReactNode;
}) {
  const [balance, setBalance] = useState(100);
  useEffect(() => {
    const refresh = () => setBalance(readPointsAccount().balance);
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("urxo-points-updated", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("urxo-points-updated", refresh); };
  }, []);

  return (
    <main className="urxo-workspace">
      <aside className="urxo-workspace-rail">
        <Link href="/" className="urxo-workspace-brand" aria-label="URXO — обзор"><CandlestickChart size={21}/></Link>
        <nav className="urxo-workspace-nav" aria-label="Основная навигация">
          {navigation.map(({label,href,Icon}) => <Link key={href} href={href} title={label} aria-label={label} aria-current={active===href?"page":undefined} className={active===href?"urxo-workspace-navlink is-active":"urxo-workspace-navlink"}><Icon size={19}/></Link>)}
        </nav>
        <div className="urxo-workspace-nav urxo-workspace-nav-secondary">
          {secondary.map(({label,href,Icon}) => <Link key={href} href={href} title={label} aria-label={label} aria-current={active===href?"page":undefined} className={active===href?"urxo-workspace-navlink is-active":"urxo-workspace-navlink"}><Icon size={18}/></Link>)}
        </div>
        <div className="urxo-workspace-rail-bottom"><div className="urxo-workspace-avatar">UX</div></div>
      </aside>

      <section className="urxo-workspace-main">
        <header className="urxo-workspace-topbar">
          <div className="urxo-workspace-wordmark"><span>URXO</span><small>TRADING LAB</small></div>
          <div className="urxo-workspace-breadcrumb"><span>РАБОЧЕЕ ПРОСТРАНСТВО</span><b>/</b>{eyebrow}</div>
          <div className="urxo-workspace-actions">
            <span className="urxo-workspace-balance">БАЛАНС · {balance.toLocaleString("ru-RU")} ОЧКОВ</span>
            <button type="button" className="urxo-workspace-icon" aria-label="Уведомления"><Bell size={17}/></button>
            <div className="urxo-workspace-user"><div className="urxo-workspace-avatar">UX</div><div><b>Мой аккаунт</b><small>Демо-счёт</small></div><ChevronDown size={14}/></div>
          </div>
        </header>

        <div className="urxo-workspace-content">
          <div className="urxo-workspace-heading"><div><p>{eyebrow.toUpperCase()}</p><h1>{title}</h1></div><span className="urxo-workspace-safe"><ShieldCheck size={14}/>СИМУЛЯТОР · БЕЗ РЕАЛЬНЫХ СРЕДСТВ</span></div>
          <div className="urxo-workspace-page">{children}</div>
          <footer className="urxo-workspace-footer"><span>URXO TRADING LAB</span><span>ТОЛЬКО СИМУЛЯЦИЯ · 2026</span></footer>
        </div>
      </section>
    </main>
  );
}
