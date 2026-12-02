"use client";

import { useEffect,useState } from "react";
import { Moon,Sun,Monitor,Check } from "lucide-react";
import UrxoPageShell from "@/components/urxo-page-shell";
import { applyTheme } from "@/components/theme-provider";

type Theme="dark"|"light";
export default function SettingsPage(){
  const [theme,setTheme]=useState<Theme>("dark");
  useEffect(()=>{const current=document.documentElement.dataset.theme;setTheme(current==="light"?"light":"dark")},[]);
  function choose(value:Theme){applyTheme(value);setTheme(value)}
  return <UrxoPageShell active="/settings" title="Настройки">
    <section><p className="urxo-eyebrow mb-3">Персонализация</p><h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Рабочее пространство под тебя.</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Настрой внешний вид тренажёра. Выбор сохраняется на этом устройстве и применяется ко всем разделам.</p></section>
    <section className="urxo-panel max-w-4xl p-6 md:p-8"><div className="flex items-start gap-3"><div className="rounded-xl bg-[#b8f28b]/10 p-3 text-[#b8f28b]"><Monitor size={20}/></div><div><h3 className="font-semibold">Тема оформления</h3><p className="mt-1 text-sm text-zinc-500">Выбери комфортный режим интерфейса.</p></div></div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2">
        <button type="button" aria-pressed={theme==="dark"} onClick={()=>choose("dark")} className={theme==="dark"?"rounded-2xl border border-[#b8f28b]/60 bg-[#b8f28b]/[0.06] p-5 text-left":"rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-left transition hover:border-white/25"}><div className="mb-5 flex items-center justify-between"><Moon size={21} className="text-[#b8f28b]"/>{theme==="dark"&&<Check size={18} className="text-[#b8f28b]"/>}</div><b className="text-sm">Тёмная</b><p className="mt-1 text-xs text-zinc-500">Графитовая рабочая среда</p><div className="mt-5 flex h-20 overflow-hidden rounded-xl border border-white/10 bg-[#0b1012] p-2"><div className="w-1/4 rounded-lg bg-[#172125]"/><div className="ml-2 flex-1 rounded-lg bg-[#11191c]"/></div></button>
        <button type="button" aria-pressed={theme==="light"} onClick={()=>choose("light")} className={theme==="light"?"rounded-2xl border border-[#789e60] bg-[#789e60]/[0.07] p-5 text-left":"rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-left transition hover:border-white/25"}><div className="mb-5 flex items-center justify-between"><Sun size={21} className="text-[#b8f28b]"/>{theme==="light"&&<Check size={18} className="text-[#b8f28b]"/>}</div><b className="text-sm">Светлая</b><p className="mt-1 text-xs text-zinc-500">Чистая светлая рабочая среда</p><div className="mt-5 flex h-20 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-2"><div className="w-1/4 rounded-lg bg-slate-300"/><div className="ml-2 flex-1 rounded-lg bg-white"/></div></button>
      </div><p className="mt-5 text-xs text-zinc-500">Тема хранится локально в браузере. Настройка не влияет на торговые данные и результаты.</p>
    </section>
  </UrxoPageShell>;
}
