"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import UrxoPageShell from "@/components/urxo-page-shell";
import { readPointsAccount, type PointsAccount } from "@/lib/points-account";

export default function StatisticsPage() {
  const [account,setAccount]=useState<PointsAccount>({balance:100,trades:[]});
  useEffect(()=>{const refresh=()=>setAccount(readPointsAccount());refresh();window.addEventListener("storage",refresh);window.addEventListener("urxo-points-updated",refresh);return()=>{window.removeEventListener("storage",refresh);window.removeEventListener("urxo-points-updated",refresh)}},[]);
  const ordered=useMemo(()=>[...account.trades].reverse(),[account.trades]);
  const values=useMemo(()=>[100,...ordered.map(t=>t.balanceAfter)],[ordered]);
  const wins=account.trades.filter(t=>t.result==="take-profit").length;
  const losses=account.trades.length-wins;
  const winRate=account.trades.length?Math.round(wins/account.trades.length*100):0;
  let streak=0,bestStreak=0;for(const trade of ordered){streak=trade.result==="take-profit"?streak+1:0;bestStreak=Math.max(bestStreak,streak)}
  const maxDrawdown=(()=>{let peak=values[0],worst=0;for(const value of values){peak=Math.max(peak,value);worst=Math.max(worst,peak-value)}return worst})();
  const min=Math.min(...values,100)-5,max=Math.max(...values,100)+5,span=Math.max(1,max-min);
  const points=values.map((value,index)=>({x:16+index*608/Math.max(1,values.length-1),y:164-(value-min)/span*140}));
  const average=account.trades.length?(account.balance-100)/account.trades.length:null;
  const cards=[
    {label:"Текущий баланс",value:account.balance.toLocaleString("ru-RU")+" очков",note:"Твой виртуальный счёт",Icon:Wallet},
    {label:"Чистый результат",value:(account.balance-100>0?"+":"")+(account.balance-100)+" очков",note:"Относительно старта",Icon:Activity},
    {label:"Процент побед",value:account.trades.length?winRate+"%":"—",note:account.trades.length?wins+" прибыльных · "+losses+" убыточных":"Появится после первой сделки",Icon:TrendingUp},
    {label:"Макс. просадка",value:"−"+maxDrawdown+" очков",note:"Наибольшее падение от пика",Icon:TrendingDown},
  ];
  return <UrxoPageShell active="/statistics" title="Статистика">
    <section><p className="urxo-eyebrow mb-3">Аналитика результатов</p><h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Торговля в цифрах.</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Следи за динамикой баланса, качеством решений и стабильностью своей стратегии.</p></section>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({label,value,note,Icon})=><article key={label} className="urxo-stat-card p-5"><div className="flex items-center justify-between"><span className="text-xs text-zinc-500">{label}</span><Icon size={18} className="text-[#00C076]"/></div><p className="mt-5 text-2xl font-semibold tracking-tight tabular-nums">{value}</p><p className="mt-2 text-[11px] text-zinc-600">{note}</p></article>)}</section>
    <section className="urxo-panel p-5 md:p-7"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="urxo-eyebrow">Кривая капитала</p><h3 className="mt-2 text-lg font-semibold">Изменение баланса</h3><p className="mt-1 text-xs text-zinc-500">После каждой закрытой сделки</p></div><span className="rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-400">Старт · 100 очков</span></div>
      {account.trades.length===0?<div className="flex min-h-64 flex-col items-center justify-center text-center"><BarChart3 size={30} className="mb-3 text-zinc-600"/><p className="text-sm text-zinc-300">Пока недостаточно данных</p><p className="mt-2 text-xs text-zinc-500">Кривая появится после закрытия первой сделки.</p><Link href="/training" className="urxo-accent mt-5 rounded-xl px-5 py-3 text-xs font-semibold">Начать тренировку</Link></div>:<svg viewBox="0 0 640 180" role="img" aria-label="График изменения баланса очков" className="h-64 w-full overflow-visible"><line x1="16" y1={164-(100-min)/span*140} x2="624" y2={164-(100-min)/span*140} stroke="rgba(150,170,155,.35)" strokeDasharray="5 5"/><polyline points={points.map(p=>p.x+","+p.y).join(" ")} fill="none" stroke="#00C076" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>{points.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="3" fill="#00C076"/>)}</svg>}
      <div className="mt-3 flex justify-between text-[10px] text-zinc-600"><span>100 · старт</span><span>{account.trades.length} сделок</span><span>{account.balance} · сейчас</span></div>
    </section>
    <section className="grid gap-3 sm:grid-cols-2"><article className="urxo-panel p-5"><p className="text-xs text-zinc-500">Лучшая серия побед</p><p className="mt-3 text-3xl font-semibold tabular-nums">{bestStreak} <span className="text-sm font-normal text-zinc-500">сделок подряд</span></p></article><article className="urxo-panel p-5"><p className="text-xs text-zinc-500">Средний результат на сделку</p><p className="mt-3 text-3xl font-semibold">{average===null?"—":(average>0?"+":"")+average.toFixed(1)} <span className="text-sm font-normal text-zinc-500">очков</span></p></article></section>
  </UrxoPageShell>;
}
