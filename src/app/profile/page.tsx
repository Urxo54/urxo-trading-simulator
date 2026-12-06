"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { Activity, BadgeCheck, Save, UserRound, Wallet } from "lucide-react";
import UrxoPageShell from "@/components/urxo-page-shell";
import { readPointsAccount } from "@/lib/points-account";

export default function ProfilePage() {
  const [name, setName] = useState("Мой аккаунт");
  const [draft, setDraft] = useState("Мой аккаунт");
  const [saved, setSaved] = useState(false);
  const [balance, setBalance] = useState(100);
  const [trades, setTrades] = useState(0);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const stored = localStorage.getItem("urxo-profile-name") || "Мой аккаунт";
        setName(stored);
        setDraft(stored);
      } catch { /* Use the default local profile. */ }
      const account = readPointsAccount();
      setBalance(account.balance);
      setTrades(account.trades.length);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = draft.trim().replace(/\s+/g, " ").slice(0, 32);
    if (!next) return;
    try { localStorage.setItem("urxo-profile-name", next); } catch { return; }
    setName(next);
    setDraft(next);
    setSaved(true);
    window.dispatchEvent(new Event("urxo-profile-updated"));
  }

  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "U";

  return <UrxoPageShell active="/profile" title="Мой профиль" eyebrow="Аккаунт и персональные данные">
    <section className="urxo-panel max-w-4xl p-6 md:p-8">
      <div className="flex flex-wrap items-center gap-4 border-b border-white/[0.08] pb-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d2ff24]/25 bg-[#d2ff24]/10 text-xl font-semibold text-[#d2ff24]">{initials}</div>
        <div className="min-w-0 flex-1"><p className="urxo-eyebrow">Локальный профиль</p><h2 className="mt-1 truncate text-xl font-semibold">{name}</h2><p className="mt-1 text-xs text-zinc-500">Демо-аккаунт · данные хранятся в этом браузере</p></div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d2ff24]/20 bg-[#d2ff24]/[0.06] px-3 py-1.5 text-[10px] text-[#d2ff24]"><BadgeCheck size={13}/>Учебный режим</span>
      </div>
      <form onSubmit={saveProfile} className="mt-7 max-w-xl">
        <label htmlFor="profile-name" className="mb-2 block text-xs font-medium text-zinc-300">Отображаемое имя</label>
        <input id="profile-name" value={draft} onChange={(event) => { setDraft(event.target.value); setSaved(false); }} maxLength={32} required
          className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 text-sm text-zinc-100 outline-none transition focus:border-[#d2ff24]/50"/>
        <p className="mt-2 text-[11px] text-zinc-500">Это имя отображается в шапке приложения. До 32 символов.</p>
        <div className="mt-5 flex flex-wrap items-center gap-3"><button type="submit" disabled={!draft.trim() || draft.trim() === name} className="inline-flex items-center gap-2 rounded-xl bg-[#d2ff24] px-5 py-3 text-xs font-semibold text-[#14170c] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"><Save size={15}/>Сохранить профиль</button>{saved && <span role="status" className="text-xs text-[#d2ff24]">Изменения сохранены</span>}</div>
      </form>
    </section>
    <section className="grid max-w-4xl gap-3 sm:grid-cols-2">
      <article className="urxo-stat-card flex items-center gap-4 p-5"><span className="rounded-xl bg-white/[0.05] p-3 text-[#d2ff24]"><Wallet size={20}/></span><div><p className="text-xs text-zinc-500">Виртуальный баланс</p><b className="mt-1 block text-2xl tabular-nums">{balance.toLocaleString("ru-RU")} <small className="text-xs font-normal text-zinc-500">очков</small></b></div></article>
      <article className="urxo-stat-card flex items-center gap-4 p-5"><span className="rounded-xl bg-white/[0.05] p-3 text-[#d2ff24]"><Activity size={20}/></span><div><p className="text-xs text-zinc-500">Закрытые сделки</p><b className="mt-1 block text-2xl tabular-nums">{trades}</b></div></article>
    </section>
    <section className="max-w-4xl rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5"><div className="flex items-start gap-3"><UserRound size={18} className="mt-0.5 text-zinc-500"/><div><h3 className="text-sm font-medium">О демо-аккаунте</h3><p className="mt-2 text-xs leading-6 text-zinc-500">В URXO пока нет регистрации и серверной учётной записи. Имя профиля и торговая статистика сохраняются локально в браузере. Виртуальные очки не являются реальными денежными средствами.</p><Link href="/settings" className="mt-3 inline-flex text-xs text-[#d2ff24] hover:underline">Перейти к настройкам</Link></div></div></section>
  </UrxoPageShell>;
}
