"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import IntroWorld from "./IntroWorld";

type Scene = "market" | "history" | "score" | "brand";
type Candle = { time:number; open:number; high:number; low:number; close:number };
const historyDates = ["12 MAR 2018","08 NOV 2020","14 OCT 2022","20 MAY 2024","03 DEC 2025"];

function MarketChart({ candles }: { candles:Candle[] }) {
  const visible = candles.slice(-54);
  if (!visible.length) return <div className="intro-chart-loading">LOADING HISTORICAL EURUSD / H1 DATA…</div>;
  const min = Math.min(...visible.map(c=>c.low));
  const max = Math.max(...visible.map(c=>c.high));
  const range = max-min || 1;
  const y = (price:number) => 18+(max-price)/range*230;
  return <svg className="intro-real-chart" viewBox="0 0 920 286" preserveAspectRatio="none" role="img" aria-label="Исторический свечной график EURUSD">
    {Array.from({length:6},(_,i)=><g key={i}><line x1="0" x2="920" y1={18+i*46} y2={18+i*46} className="intro-chart-gridline"/><text x="8" y={14+i*46} className="intro-chart-axis">{(max-range*i/5).toFixed(5)}</text></g>)}
    {visible.map((c,i)=>{const x=28+i*16.1,up=c.close>=c.open,top=y(Math.max(c.open,c.close)),height=Math.max(2,Math.abs(y(c.open)-y(c.close)));return <g key={c.time} className={up?"intro-candle-up":"intro-candle-down"}><line x1={x+4} x2={x+4} y1={y(c.high)} y2={y(c.low)} stroke="currentColor" strokeWidth="1.4"/><rect x={x} y={top} width="8" height={height} fill="currentColor"/></g>;})}
    <line x1="0" x2="920" y1={y(visible[visible.length-1].close)} y2={y(visible[visible.length-1].close)} className="intro-current-price"/>
  </svg>;
}

export default function IntroSequence() {
  const router=useRouter();
  const [scene,setScene]=useState<Scene>("market");
  const [candles,setCandles]=useState<Candle[]>([]);
  const [dateIndex,setDateIndex]=useState(0);
  const [balance,setBalance]=useState(5267);
  const [closing,setClosing]=useState(false);
  const [visible,setVisible]=useState(true);
  const [tradeStep,setTradeStep]=useState(0);
  const [timeline,setTimeline]=useState(50);
  const timers=useRef<number[]>([]);
  const balanceFrame=useRef<number|null>(null);
  const balanceRef=useRef(5267);
  const closeTimer=useRef<number|null>(null);
  const closed=useRef(false);

  const animateBalance=useCallback((target:number)=>{
    if(balanceFrame.current!==null)window.cancelAnimationFrame(balanceFrame.current);
    const from=balanceRef.current;
    const started=performance.now();
    const tick=(now:number)=>{const progress=Math.min(1,(now-started)/850);const eased=1-Math.pow(1-progress,3);const next=Math.round(from+(target-from)*eased);balanceRef.current=next;setBalance(next);if(progress<1)balanceFrame.current=window.requestAnimationFrame(tick);else balanceFrame.current=null;};
    balanceFrame.current=window.requestAnimationFrame(tick);
  },[]);

  const continueToWelcome=useCallback(()=>{
    if(closed.current)return;
    closed.current=true;
    timers.current.forEach(window.clearTimeout);
    setClosing(true);
    closeTimer.current=window.setTimeout(()=>{document.body.style.overflow="";setVisible(false);router.push("/");},520);
  },[router]);

  useEffect(()=>{
    document.body.style.overflow="hidden";
    const controller=new AbortController();
    fetch("/api/historical/eurusd?timeframe=H1",{signal:controller.signal})
      .then(r=>{if(!r.ok)throw new Error("Historical data unavailable");return r.json();})
      .then(data=>{if(Array.isArray(data.candles))setCandles(data.candles);})
      .catch(()=>{});
    timers.current=[
      window.setTimeout(()=>setScene("history"),7000),
      window.setTimeout(()=>setScene("score"),14000),
      window.setTimeout(()=>setTradeStep(1),15800),
      window.setTimeout(()=>animateBalance(5295),17400),
      window.setTimeout(()=>setTradeStep(2),19400),
      window.setTimeout(()=>animateBalance(5283),21000),
      window.setTimeout(()=>setScene("brand"),24500),
    ];
    const onKey=(e:KeyboardEvent)=>{if(e.key==="Escape")continueToWelcome();};
    window.addEventListener("keydown",onKey);
    return()=>{controller.abort();timers.current.forEach(window.clearTimeout);if(closeTimer.current!==null)window.clearTimeout(closeTimer.current);if(balanceFrame.current!==null)window.cancelAnimationFrame(balanceFrame.current);document.body.style.overflow="";window.removeEventListener("keydown",onKey);};
  },[continueToWelcome,animateBalance]);

  useEffect(()=>{
    if(scene!=="history")return;
    const id=window.setInterval(()=>{setDateIndex(v=>(v+1)%historyDates.length);setTimeline(v=>v>=94?12:v+7);},520);
    return()=>window.clearInterval(id);
  },[scene]);

  const formattedBalance=useMemo(()=>balance.toLocaleString("ru-RU"),[balance]);
  if(!visible)return null;
  return <div className={`urxo-intro urxo-intro--${scene}${closing?" is-closing":""}`} aria-label="URXO introduction">
    <IntroWorld scene={scene}/>
    <div className="intro-topline"><span>URXO / MARKET TRAINING SYSTEM</span><button type="button" onClick={continueToWelcome}>ПРОПУСТИТЬ <kbd>ESC</kbd></button></div>
    <div key={scene} className={`intro-camera intro-camera--${scene}`}>
      {scene==="market"&&<section className="intro-scene intro-market">
        <div className="intro-copy intro-copy-market"><div className="intro-overline">01 / MARKET DATA <span>EURUSD · HISTORICAL H1</span></div><h1>реальный рынок</h1><p>PRICE ACTION · MARKET STRUCTURE · EXECUTION</p></div>
        <div className="intro-market-screen"><div className="intro-screen-head"><b>EURUSD / BID CHART</b><span>HISTORICAL FEED <i/></span><strong>H1 <em>{candles.length?candles.length.toLocaleString("ru-RU")+" BARS":"DATA LOADING"}</em></strong></div><MarketChart candles={candles}/><div className="intro-axis"><span>OPEN</span><span>HIGH / LOW</span><span>CLOSE</span><span>DUKASCOPY · M1 → H1</span></div></div>
      </section>}
      {scene==="history"&&<section className="intro-scene intro-history">
        <div className="intro-copy intro-copy-history"><div className="intro-overline">02 / HISTORICAL REPLAY <span>TIME CONTROL</span></div><h1>исторические данные</h1><p>ПЕРЕМАТЫВАЙ РЫНОК. ИЗУЧАЙ КОНТЕКСТ. КОНТРОЛИРУЙ МОМЕНТ.</p></div>
        <div className="intro-time-panel"><div className="intro-screen-head"><b>HISTORICAL TIMELINE</b><span>REPLAY CURSOR / ACTIVE</span></div><div className="intro-time-track"><div className="intro-track-line"><i style={{width:`${timeline}%`}}/><b style={{left:`${timeline}%`}}/></div><div className="intro-pointer" style={{left:`${timeline}%`}}><svg viewBox="0 0 20 26" aria-hidden="true"><path d="M2 1 L2 21 L7 16 L11 25 L15 23 L11 14 L18 13 Z" fill="#F2F4F7" stroke="#08090A" strokeWidth="1.5"/></svg><span/><small>CURSOR</small></div></div><div className="intro-years"><b>2018</b><b>2020</b><b>2022</b><b>2024</b><b>2025</b></div><div className="intro-date-readout"><span>SELECTED HISTORY</span><strong>{historyDates[dateIndex]} <i>09:42:00 UTC</i></strong></div><div className="intro-time-range"><span>2018.01.01</span><input aria-label="Историческая дата" type="range" min="0" max="100" value={timeline} onChange={e=>setTimeline(Number(e.target.value))}/><span>2025.12.31</span></div></div>
      </section>}
      {scene==="score"&&<section className="intro-scene intro-score">
        <div className="intro-score-layout"><div className="intro-score-main"><div className="intro-screen-head"><b>ACCOUNT BALANCE</b><span>TRAINING ACCOUNT / 001</span></div><strong key={balance} className="intro-balance">{formattedBalance} <small>ОЧКОВ</small></strong><div className="intro-trades">
          {tradeStep>=2&&<div className="intro-trade intro-trade--loss trade-enter"><span className="intro-trade-type">STOP LOSS <small>SHORT · CLOSED</small></span><b className="intro-points">−12</b><span className="intro-trade-meta">US100 · M15 <small>09:44:12 UTC</small></span></div>}
          {tradeStep>=1&&<div className="intro-trade intro-trade--profit"><span className="intro-trade-type">TAKE PROFIT <small>LONG · CLOSED</small></span><b className="intro-points">+28</b><span className="intro-trade-meta">EURUSD · H1 <small>09:31:06 UTC</small></span></div>}
          {tradeStep===0&&<div className="intro-trade-placeholder">AWAITING CLOSED POSITION</div>}
        </div></div><div className="intro-score-copy"><div className="intro-overline">03 / PERFORMANCE SYSTEM</div><h1>система очков.<br/><i>Нет риска</i></h1><p>Результат тренировки измеряется очками. Реальный капитал не участвует.</p></div></div>
      </section>}
      {scene==="brand"&&<section className="intro-scene intro-brand"><div className="intro-brand-mark">URXO<span>®</span></div><div className="intro-brand-rule"/><p>HISTORICAL MARKET TRAINING SYSTEM</p><button type="button" onClick={continueToWelcome}>ПРОДОЛЖИТЬ <ArrowRight size={16}/></button><small>PRESS ENTER TO CONTINUE</small></section>}
    </div>
    <div className="intro-footer"><span>URXO / 2026</span><span>HISTORICAL MARKET DATA · SIMULATED EXECUTION</span><span>01—04</span></div>
  </div>;
}
