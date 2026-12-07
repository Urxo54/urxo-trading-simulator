"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

type Candle={time:number;open:number;high:number;low:number;close:number};
type Chapter="market"|"history"|"score"|"brand";
const chapters:Chapter[]=["market","history","score","brand"];
const dates=["12 MAR 2018","08 NOV 2020","14 OCT 2022","20 MAY 2024","03 DEC 2025"];

function PriceChart({data}:{data:Candle[]}) {
  const rows=data.slice(-72);
  if(!rows.length)return <div className="urxo-cinematic-empty">ЗАГРУЗКА ИСТОРИЧЕСКИХ ДАННЫХ / EURUSD H1</div>;
  const min=Math.min(...rows.map(x=>x.low)),max=Math.max(...rows.map(x=>x.high)),range=max-min||1;
  const y=(v:number)=>12+(max-v)/range*246;
  return <svg viewBox="0 0 1100 280" preserveAspectRatio="none" className="urxo-cinematic-chart" role="img" aria-label="Исторические свечи EURUSD, H1">
    {Array.from({length:6},(_,i)=><g key={i}><line x1="0" x2="1100" y1={12+i*49} y2={12+i*49} className="c-grid"/><text x="8" y={10+i*49} className="c-axis">{(max-range*i/5).toFixed(5)}</text></g>)}
    {rows.map((c,i)=>{const x=28+i*14.5,up=c.close>=c.open;return <g key={c.time} className={up?"c-up":"c-down"}><line x1={x+4} x2={x+4} y1={y(c.high)} y2={y(c.low)} stroke="currentColor" strokeWidth="1.5"/><rect x={x} y={y(Math.max(c.open,c.close))} width="8" height={Math.max(2,Math.abs(y(c.open)-y(c.close)))} fill="currentColor"/></g>;})}
    <line x1="0" x2="1100" y1={y(rows[rows.length-1].close)} y2={y(rows[rows.length-1].close)} className="c-last"/>
  </svg>;
}

export default function IntroSequence(){
  const router=useRouter();
  const cameraRef=useRef<HTMLDivElement>(null);
  const [candles,setCandles]=useState<Candle[]>([]);
  const [chapter,setChapter]=useState<Chapter>("market");
  const [dateIndex,setDateIndex]=useState(0);
  const [timeline,setTimeline]=useState(50);
  const [balance,setBalance]=useState(5267);
  const balanceValue=useRef(5267);
  const [tradeStep,setTradeStep]=useState(0);
  const [closing,setClosing]=useState(false);
  const [visible,setVisible]=useState(true);
  const raf=useRef(0);
  const closed=useRef(false);
  const balanceFrame=useRef(0);
  const timers=useRef<number[]>([]);

  const finish=useCallback(()=>{
    if(closed.current)return;
    closed.current=true;
    setClosing(true);
    window.setTimeout(()=>{document.body.style.overflow="";setVisible(false);router.push("/");},650);
  },[router]);

  const countBalance=useCallback((target:number)=>{
    window.cancelAnimationFrame(balanceFrame.current);
    const from=balanceValue.current,started=performance.now();
    const tick=(now:number)=>{const p=Math.min(1,(now-started)/1000),e=1-Math.pow(1-p,3);const next=Math.round(from+(target-from)*e);balanceValue.current=next;setBalance(next);if(p<1)balanceFrame.current=requestAnimationFrame(tick);};
    balanceFrame.current=requestAnimationFrame(tick);
  },[]);

  useEffect(()=>{
    document.body.style.overflow="hidden";
    const controller=new AbortController();
    fetch("/api/historical/eurusd?timeframe=H1",{signal:controller.signal}).then(r=>{if(!r.ok)throw new Error("Historical data unavailable");return r.json();}).then(v=>{if(Array.isArray(v.candles))setCandles(v.candles);}).catch(()=>{});
    timers.current=[
      window.setTimeout(()=>setChapter("history"),7000),
      window.setTimeout(()=>setChapter("score"),14000),
      window.setTimeout(()=>setTradeStep(1),15800),
      window.setTimeout(()=>countBalance(5295),17400),
      window.setTimeout(()=>setTradeStep(2),19400),
      window.setTimeout(()=>countBalance(5283),21000),
      window.setTimeout(()=>setChapter("brand"),24500),
    ];
    const key=(e:KeyboardEvent)=>{if(e.key==="Escape")finish();};
    window.addEventListener("keydown",key);
    return()=>{controller.abort();timers.current.forEach(clearTimeout);cancelAnimationFrame(raf.current);cancelAnimationFrame(balanceFrame.current);window.removeEventListener("keydown",key);document.body.style.overflow="";};
  },[countBalance,finish]);

  useEffect(()=>{
    if(chapter!=="history")return;
    const id=window.setInterval(()=>{setDateIndex(v=>(v+1)%dates.length);setTimeline(v=>v>=94?12:v+7);},520);
    return()=>window.clearInterval(id);
  },[chapter]);

  useEffect(()=>{
    const start=performance.now();
    const duration=27000;
    const path=[
      {t:0,x:-420,y:120,z:-1100,rx:5,ry:-13,rz:1,scale:.82},
      {t:3400,x:-130,y:10,z:-150,rx:-2,ry:8,rz:-1,scale:1.04},
      {t:7000,x:340,y:-70,z:1050,rx:3,ry:15,rz:1.5,scale:.88},
      {t:10500,x:-300,y:120,z:1750,rx:-3,ry:-13,rz:-1,scale:1.12},
      {t:14000,x:280,y:-80,z:2650,rx:4,ry:12,rz:1,scale:.9},
      {t:18500,x:-240,y:80,z:3250,rx:-3,ry:-11,rz:-1,scale:1.1},
      {t:24500,x:80,y:0,z:4300,rx:2,ry:5,rz:0,scale:.94},
      {t:27000,x:0,y:0,z:4650,rx:0,ry:0,rz:0,scale:1.08},
    ];
    const ease=(v:number)=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
    const frame=(now:number)=>{
      const t=Math.min(duration,now-start);
      let i=0;while(i<path.length-2&&t>path[i+1].t)i++;
      const a=path[i],b=path[i+1],p=ease(Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))));
      const v=(key:"x"|"y"|"z"|"rx"|"ry"|"rz"|"scale")=>a[key]+(b[key]-a[key])*p;
      const drift=Math.sin(now*.00055)*11;
      if(cameraRef.current)cameraRef.current.style.transform=`translate3d(${-v("x")+drift}px,${-v("y")+Math.sin(now*.00031)*5}px,${-v("z")}px) rotateX(${-v("rx")}deg) rotateY(${-v("ry")}deg) rotateZ(${-v("rz")}deg) scale(${v("scale")})`;
      if(t<duration)raf.current=requestAnimationFrame(frame);
    };
    raf.current=requestAnimationFrame(frame);
    return()=>cancelAnimationFrame(raf.current);
  },[]);

  const formatted=useMemo(()=>balance.toLocaleString("ru-RU"),[balance]);
  if(!visible)return null;
  return <main className={`urxo-cinematic ${closing?"is-closing":""}`} aria-label="URXO market training introduction">
    <div className="urxo-cinematic-world" ref={cameraRef}>
      <section className={`c-scene c-market ${chapter==="market"?"is-current":""}`} style={{transform:"translate3d(0,0,0)"}}>
        <div className="c-copy"><small>01 / MARKET DATA · EURUSD · H1</small><h1>Рынок.<br/>Без упрощений.</h1><p>PRICE ACTION / MARKET STRUCTURE / EXECUTION</p></div>
        <div className="c-terminal c-chart-panel"><header><b>EURUSD / BID</b><span>DUKASCOPY · HISTORICAL FEED</span><strong>H1 <i>{candles.length?candles.length.toLocaleString("ru-RU")+" BARS":"LOADING"}</i></strong></header><PriceChart data={candles}/><footer><span>OHLC</span><span>SPREAD-AWARE HISTORY</span><span>2018—2025</span></footer></div>
        <div className="c-coordinate">51°30'26.4"N / MARKET DATA FEED</div>
      </section>
      <section className={`c-scene c-history ${chapter==="history"?"is-current":""}`} style={{transform:"translate3d(0,0,1450px)"}}>
        <div className="c-copy"><small>02 / HISTORICAL REPLAY · TIME CONTROL</small><h1>Каждый бар.<br/>В нужном порядке.</h1><p>ПЕРЕМОТКА ИСТОРИИ / ПОШАГОВЫЙ АНАЛИЗ / ПОВТОР СЕТАПА</p></div>
        <div className="c-terminal c-replay-panel"><header><b>HISTORICAL REPLAY</b><span>EURUSD · M15 / UTC</span><strong>2018—2025</strong></header><div className="c-time-track"><div className="c-time-fill" style={{width:timeline+"%"}}/><div className="c-time-cursor" style={{left:timeline+"%"}}><span/><small>REPLAY CURSOR</small></div></div><div className="c-years"><b>2018</b><b>2020</b><b>2022</b><b>2024</b><b>2025</b></div><div className="c-date"><span>SELECTED BAR / UTC</span><strong>{dates[dateIndex]} <i>09:42:00</i></strong></div><input aria-label="Позиция исторического воспроизведения" type="range" min="0" max="100" value={timeline} onChange={e=>setTimeline(Number(e.target.value))}/><footer><span>NO LIVE EXECUTION</span><span>HISTORICAL SIMULATION</span></footer></div>
        <div className="c-coordinate">TIME INDEX / REPLAY CONTROL</div>
      </section>
      <section className={`c-scene c-score ${chapter==="score"?"is-current":""}`} style={{transform:"translate3d(0,0,2900px)"}}>
        <div className="c-terminal c-ledger"><header><b>TRAINING ACCOUNT / 001</b><span>SIMULATED EXECUTION</span></header><div className="c-balance-label">ACCOUNT BALANCE</div><strong className="c-balance">{formatted}<small>PTS</small></strong><div className="c-trade-list">
          {tradeStep>=1&&<article className="c-trade c-profit"><div><b>TAKE PROFIT</b><small>EURUSD · H1 · LONG · CLOSED</small></div><strong>+28</strong><time>09:31:06 UTC</time></article>}
          {tradeStep>=2&&<article className="c-trade c-loss"><div><b>STOP LOSS</b><small>US100 · M15 · SHORT · CLOSED</small></div><strong>−12</strong><time>09:44:12 UTC</time></article>}
          {!tradeStep&&<div className="c-awaiting">AWAITING CLOSED POSITION</div>}
        </div><footer><span>WIN / LOSS LEDGER</span><span>RISK CONTROL · TRAINING ONLY</span></footer></div>
        <div className="c-copy c-score-copy"><small>03 / PERFORMANCE LOG</small><h1>Результат<br/>фиксируется.</h1><p>Баланс меняется после закрытия позиции. Реальный капитал не используется.</p></div>
        <div className="c-coordinate">P&amp;L / ACCOUNT LEDGER</div>
      </section>
      <section className={`c-scene c-brand ${chapter==="brand"?"is-current":""}`} style={{transform:"translate3d(0,0,4350px)"}}>
        <div className="c-brand-lockup"><div>URXO<span>®</span></div><i/><p>HISTORICAL MARKET TRAINING SYSTEM</p><button type="button" onClick={finish}>ПРОДОЛЖИТЬ <ArrowRight size={16}/></button><small>SIMULATED EXECUTION · NO REAL CAPITAL</small></div>
      </section>
    </div>
    <div className="c-topline"><span>URXO / MARKET TRAINING SYSTEM</span><button type="button" onClick={finish}>ПРОПУСТИТЬ <kbd>ESC</kbd></button></div>
    <div className="c-bottomline"><span>HISTORICAL DATA · SIMULATED EXECUTION</span><span>{chapters.indexOf(chapter)+1} / 04</span></div>
  </main>;
}
