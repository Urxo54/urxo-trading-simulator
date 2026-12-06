"use client";

import Link from "next/link";
import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Clock3 } from "lucide-react";
import UrxoPageShell from "@/components/urxo-page-shell";
import { readPointsAccount,type PointsAccount,type TradeHistoryItem } from "@/lib/points-account";

export default function HistoryPage(){
  const router=useRouter();
  const [account,setAccount]=useState<PointsAccount>({balance:100,trades:[]});
  useEffect(()=>{const refresh=()=>setAccount(readPointsAccount());refresh();window.addEventListener("storage",refresh);window.addEventListener("urxo-points-updated",refresh);return()=>{window.removeEventListener("storage",refresh);window.removeEventListener("urxo-points-updated",refresh)}},[]);
  function openReview(trade:TradeHistoryItem){window.sessionStorage.setItem("urxo-trade-review",JSON.stringify({instrument:trade.instrument,timeframe:trade.timeframe,sessionTime:trade.sessionTime,currentReplayTime:trade.closeTime,marks:trade.marks,tradeResult:trade.result}));router.push("/training?mode=review")}
  const wins=account.trades.filter(t=>t.result==="take-profit").length;
  return <UrxoPageShell active="/history" title="История сделок">
    <section><p className="urxo-eyebrow mb-3">Журнал решений</p><h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Каждая сделка — опыт.</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Возвращайся к закрытым позициям, изучай точки входа и разбирай, что сработало, а что можно улучшить.</p></section>
    <section className="grid gap-3 sm:grid-cols-3"><article className="urxo-stat-card p-5"><p className="text-xs text-zinc-500">Всего сделок</p><p className="mt-3 text-3xl font-semibold tabular-nums">{account.trades.length}</p></article><article className="urxo-stat-card p-5"><p className="text-xs text-zinc-500">Прибыльных</p><p className="mt-3 text-3xl font-semibold">{wins}</p></article><article className="urxo-stat-card p-5"><p className="text-xs text-zinc-500">Чистый результат</p><p className="mt-3 text-3xl font-semibold">{account.balance-100>0?"+":""}{account.balance-100} <span className="text-sm font-normal text-zinc-500">очков</span></p></article></section>
    <section className="urxo-panel p-5 md:p-7"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="urxo-eyebrow">Торговый журнал</p><h3 className="mt-2 text-lg font-semibold">Закрытые сделки</h3></div><span className="text-xs text-zinc-500 tabular-nums">{account.trades.length} записей</span></div>
      {account.trades.length===0?<div className="rounded-xl border border-dashed border-white/10 px-4 py-16 text-center"><Clock3 size={28} className="mx-auto mb-3 text-zinc-600"/><p className="text-sm text-zinc-300">Здесь пока пусто</p><p className="mt-2 text-xs text-zinc-500">Первая закрытая сделка появится в журнале автоматически.</p><Link href="/training" className="urxo-accent mt-5 inline-flex rounded-xl px-5 py-3 text-xs font-semibold">Открыть тренажёр</Link></div>:<div className="space-y-2">{[...account.trades].reverse().map(trade=><button key={trade.id} type="button" onClick={()=>openReview(trade)} className="group flex w-full flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 text-left transition hover:border-[#00C076]/30 hover:bg-white/[0.045]"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><b className="text-sm">{trade.instrument.toUpperCase()}</b><span className="rounded-md bg-white/[0.06] px-2 py-1 text-[10px] text-zinc-400">{trade.timeframe}</span><span className={trade.result==="take-profit"?"rounded-md bg-[#00C076]/10 px-2 py-1 text-[10px] text-[#00C076]":"rounded-md bg-white/[0.07] px-2 py-1 text-[10px] text-zinc-400"}>{trade.result==="take-profit"?"ТЕЙК-ПРОФИТ":"СТОП-ЛОСС"}</span><span className="text-[10px] text-zinc-500 tabular-nums">RR 1:{trade.rr??"—"}</span></div><p className="mt-2 text-[11px] text-zinc-500 tabular-nums">{new Date(trade.closeTime*1000).toLocaleString("ru-RU",{timeZone:"UTC"})} · UTC</p></div><div className="text-right"><p className={trade.pointsDelta>0?"text-sm font-semibold text-[#00C076]":"text-sm font-semibold text-zinc-300"}>{trade.pointsDelta>0?"+":""}{trade.pointsDelta} очков</p><p className="mt-1 text-[10px] text-zinc-500 tabular-nums">Баланс {trade.balanceAfter}</p></div><ArrowUpRight size={17} className="text-zinc-600 transition group-hover:text-[#00C076]"/></button>)}</div>}
    </section>
  </UrxoPageShell>;
}
