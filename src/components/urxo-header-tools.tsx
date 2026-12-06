"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Bell, Search, UserRound, Settings, Home, X, Command, ArrowUpRight, CheckCheck } from "lucide-react";
import { readPointsAccount, type PointsAccount } from "@/lib/points-account";

const destinations = [
  { title: "Обзор", detail: "Главная панель и состояние счёта", href: "/dashboard", keywords: "главная дашборд обзор" },
  { title: "Тренировка", detail: "Открыть график и торговую сессию", href: "/training", keywords: "график торговля свечи рынок" },
  { title: "EUR/USD", detail: "Валютный инструмент · открыть график", href: "/training", keywords: "eurusd евро доллар форекс валютная пара" },
  { title: "Статистика", detail: "Результаты, процент побед и баланс", href: "/statistics", keywords: "аналитика результаты winrate" },
  { title: "История сделок", detail: "Закрытые позиции и разбор сделок", href: "/history", keywords: "журнал сделки история" },
  { title: "Профиль", detail: "Имя и данные демо-аккаунта", href: "/profile", keywords: "аккаунт пользователь профиль" },
  { title: "Настройки", detail: "Тема и параметры интерфейса", href: "/settings", keywords: "оформление интерфейс настройки" },
  { title: "Центр помощи", detail: "Инструкции по работе с URXO", href: "/help", keywords: "помощь инструкция обучение" },
];

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "U";
}

export default function UrxoHeaderTools({ balance }: { balance?: number }) {
  const router = useRouter();
  const [account, setAccount] = useState<PointsAccount>({ balance: 100, trades: [] });
  const [profileName, setProfileName] = useState("Мой аккаунт");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [readTradeId, setReadTradeId] = useState("");

  useEffect(() => {
    const refresh = () => setAccount(readPointsAccount());
    const refreshProfile = () => {
      try {
        setProfileName(localStorage.getItem("urxo-profile-name") || "Мой аккаунт");
        setReadTradeId(localStorage.getItem("urxo-notifications-read-trade-id") || "");
      } catch { /* Local profile is optional. */ }
    };
    refresh();
    refreshProfile();
    window.addEventListener("storage", refresh);
    window.addEventListener("urxo-points-updated", refresh);
    window.addEventListener("urxo-profile-updated", refreshProfile);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("urxo-points-updated", refresh);
      window.removeEventListener("urxo-profile-updated", refreshProfile);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("ru");
    return destinations.filter((item) => !normalized || (item.title + " " + item.detail + " " + item.keywords).toLocaleLowerCase("ru").includes(normalized));
  }, [query]);
  const latestTrade = account.trades[0];
  const unread = latestTrade && latestTrade.id !== readTradeId ? 1 : 0;
  const displayBalance = balance ?? account.balance;
  const avatar = initials(profileName);

  function go(href: string) {
    setSearchOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
    setQuery("");
    router.push(href);
  }

  function markRead() {
    const latestId = latestTrade?.id ?? "";
    setReadTradeId(latestId);
    try { localStorage.setItem("urxo-notifications-read-trade-id", latestId); } catch { /* Ignore unavailable storage. */ }
  }

  return (
    <>
      <button type="button" onClick={() => { setSearchOpen(true); setNotificationsOpen(false); setProfileOpen(false); }} className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-zinc-400 hover:border-[#00C076]/30 hover:text-[#00C076] md:hidden" aria-label="Поиск"><Search size={16}/></button>
      <button type="button" onClick={() => { setSearchOpen(true); setNotificationsOpen(false); setProfileOpen(false); }}
        className="hidden md:flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.025] px-3 py-2 text-left text-xs text-zinc-500 transition hover:border-[#00C076]/30 hover:text-zinc-300"
        aria-label="Открыть поиск" aria-keyshortcuts="Control+K Meta+K">
        <Search size={15}/><span>Поиск по разделам</span><kbd className="ml-5 rounded border border-white/10 px-1.5 py-0.5 text-[10px]">⌘ K</kbd>
      </button>
      <div className="relative flex items-center gap-2">
        <button type="button" onClick={() => { setNotificationsOpen((open) => !open); setProfileOpen(false); setSearchOpen(false); }}
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-zinc-400 transition hover:border-[#00C076]/30 hover:text-[#00C076]"
          aria-label="Уведомления" aria-expanded={notificationsOpen}>
          <Bell size={17}/>{unread > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#00C076] ring-2 ring-[#10120e]"/>}
        </button>
        {notificationsOpen && <div className="absolute right-0 top-12 z-50 w-[min(340px,calc(100vw-32px))] rounded-2xl border border-white/10 bg-[#12151A] p-4 shadow-2xl">
          <div className="flex items-center justify-between"><b className="text-sm text-zinc-100">Уведомления</b><button type="button" onClick={markRead} className="text-[11px] text-[#00C076] hover:underline">Прочитать всё</button></div>
          {latestTrade ? <button type="button" onClick={() => go("/history")} className="mt-4 flex w-full items-start gap-3 rounded-xl bg-white/[0.04] p-3 text-left hover:bg-white/[0.07]">
            <span className="mt-0.5 rounded-lg bg-[#00C076]/10 p-2 text-[#00C076]"><CheckCheck size={16}/></span>
            <span className="min-w-0 flex-1"><b className="block text-xs text-zinc-200">Последняя сделка закрыта</b><span className="mt-1 block text-[11px] text-zinc-400">{latestTrade.instrument.toUpperCase()} · {latestTrade.result === "take-profit" ? "Тейк-профит" : "Стоп-лосс"} · {latestTrade.pointsDelta > 0 ? "+" : ""}{latestTrade.pointsDelta} очков</span><span className="mt-2 block text-[10px] text-zinc-600">Открыть журнал сделок</span></span>
            {unread > 0 && <i className="mt-1 h-2 w-2 rounded-full bg-[#00C076]"/>}
          </button> : <div className="py-8 text-center"><Bell size={22} className="mx-auto mb-2 text-zinc-600"/><p className="text-xs text-zinc-300">Пока нет уведомлений</p><p className="mt-1 text-[11px] text-zinc-500">Здесь появятся события по закрытым сделкам.</p></div>}
        </div>}
        <button type="button" onClick={() => { setProfileOpen((open) => !open); setNotificationsOpen(false); setSearchOpen(false); }}
          className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-left transition hover:bg-white/[0.05]" aria-expanded={profileOpen} aria-label="Открыть меню профиля">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#00C076]/25 bg-[#00C076]/10 text-[11px] font-semibold text-[#00C076]">{avatar}</span>
          <span className="hidden min-w-0 sm:block"><b className="block max-w-28 truncate text-xs text-zinc-200">{profileName}</b><small className="block text-[10px] text-zinc-500">Демо-счёт · {displayBalance.toLocaleString("ru-RU")} очков</small></span>
          <UserRound size={14} className="text-zinc-500"/>
        </button>
        {profileOpen && <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-white/10 bg-[#12151A] p-2 shadow-2xl">
          <div className="border-b border-white/[0.07] px-3 py-3"><b className="block truncate text-xs text-zinc-100">{profileName}</b><span className="text-[10px] text-zinc-500">Учебный аккаунт URXO</span></div>
          <Link href="/profile" onClick={() => setProfileOpen(false)} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-zinc-300 hover:bg-white/[0.06]"><UserRound size={15}/>Мой профиль</Link>
          <Link href="/settings" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-zinc-300 hover:bg-white/[0.06]"><Settings size={15}/>Настройки</Link>
          <button type="button" onClick={() => go("/dashboard")} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-zinc-400 hover:bg-white/[0.06]"><Home size={15}/>На главную</button>
        </div>}
      </div>

      {searchOpen && <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/65 px-4 pt-[12vh] " onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
        <div role="dialog" aria-modal="true" aria-label="Поиск по приложению" className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#12151A] shadow-2xl">
          <div className="flex items-center gap-3 border-b border-white/[0.08] px-4"><Search size={18} className="text-[#00C076]"/><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Найти раздел или действие…" className="h-14 min-w-0 flex-1 bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-600"/><button type="button" onClick={() => setSearchOpen(false)} aria-label="Закрыть поиск" className="rounded-lg p-2 text-zinc-500 hover:bg-white/[0.06]"><X size={16}/></button></div>
          <div className="max-h-[55vh] overflow-y-auto p-2">
            {filtered.length ? filtered.map((item) => <button key={item.title} type="button" onClick={() => go(item.href)} className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left transition hover:bg-white/[0.06]"><span><b className="block text-xs text-zinc-200">{item.title}</b><small className="mt-1 block text-[11px] text-zinc-500">{item.detail}</small></span><ArrowUpRight size={15} className="text-zinc-600"/></button>) : <p className="px-3 py-8 text-center text-xs text-zinc-500">Ничего не найдено</p>}
          </div>
          <div className="flex items-center gap-2 border-t border-white/[0.08] px-4 py-3 text-[10px] text-zinc-600"><Command size={12}/> Ctrl/⌘ K — поиск <span className="ml-auto">Esc — закрыть</span></div>
        </div>
      </div>}
    </>
  );
}
