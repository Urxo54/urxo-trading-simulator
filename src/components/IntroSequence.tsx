"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Phase = "history" | "execution" | "analytics" | "brand";
const candles = [[30,112,96,124,84],[66,96,105,116,88],[102,105,80,113,72],[138,80,88,98,65],[174,88,62,95,54],[210,62,72,83,49],[246,72,48,80,40],[282,48,57,69,34],[318,57,39,67,28],[354,39,48,60,22],[390,48,29,57,17],[426,29,38,51,12],[462,38,20,49,8],[498,20,29,40,5]] as const;

export default function IntroSequence() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("history");
  const [closing, setClosing] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const closed = useRef(false);
  const timers = useRef<number[]>([]);
  const exitTimer = useRef<number | null>(null);
  const previousBodyOverflow = useRef<string | null>(null);

  const enter = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    setClosing(true);
    exitTimer.current = window.setTimeout(() => {
      if (previousBodyOverflow.current !== null) {
        document.body.style.overflow = previousBodyOverflow.current;
        previousBodyOverflow.current = null;
      }
      router.push("/dashboard");
    }, 520);
  }, [router]);

  useEffect(() => {
    // Every mount starts at scene 1. Cleanup makes the sequence StrictMode-safe.
    previousBodyOverflow.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    timers.current = [
      window.setTimeout(() => setTransitioning(true), 1850),
      window.setTimeout(() => { setPhase("execution"); setTransitioning(false); }, 2200),
      window.setTimeout(() => setTransitioning(true), 4150),
      window.setTimeout(() => { setPhase("analytics"); setTransitioning(false); }, 4500),
      window.setTimeout(() => setTransitioning(true), 6150),
      window.setTimeout(() => { setPhase("brand"); setTransitioning(false); }, 6500),
    ];
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        enter();
      }
    };
    window.addEventListener("keydown", keydown);
    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current = [];
      if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
      if (previousBodyOverflow.current !== null) {
        document.body.style.overflow = previousBodyOverflow.current;
        previousBodyOverflow.current = null;
      }
      window.removeEventListener("keydown", keydown);
    };
  }, [enter]);

  return (
    <main className={`urxo-intro-scene phase-${phase}${transitioning ? " is-transitioning" : ""}${closing ? " is-closing" : ""}`} aria-label="URXO intro">
      <div className="urxo-intro-grid" /><div className="urxo-intro-vignette" /><div className="urxo-intro-spotlight" />
      <button className="urxo-intro-skip" onClick={enter} type="button">ПРОПУСТИТЬ ИНТРО <kbd>ESC</kbd></button>
      <div className="urxo-intro-camera">
        <section className="urxo-intro-layer urxo-intro-history">
          <div className="urxo-intro-kicker"><span>01 / HISTORICAL DATA</span><span>EURUSD · M1 · BID</span></div>
          <div className="urxo-intro-panel">
            <header><b>EUR / USD</b><span>HISTORICAL PRICE ACTION</span><strong>1.08426 <i>+0.42%</i></strong></header>
            <svg className="urxo-intro-candles" viewBox="0 0 540 150" preserveAspectRatio="none">
              {[30,70,110].map(y=><line key={y} x1="0" x2="540" y1={y} y2={y}/>)}
              {candles.map(([x,o,c,h,l])=><g key={x} className={c<o?"up":"down"}><line x1={x+6} x2={x+6} y1={h} y2={l}/><rect x={x} y={Math.min(o,c)} width="12" height={Math.max(4,Math.abs(c-o))}/></g>)}
              <line className="price" x1="0" x2="540" y1="25" y2="25"/>
            </svg>
            <footer><span>2020.03.12</span><b>→</b><span>2022.11.08</span><b>→</b><span>2024.05.20</span><em>REPLAY SOURCE</em></footer>
          </div>
          <div className="urxo-intro-caption"><b>РЕАЛЬНАЯ ИСТОРИЯ РЫНКА</b><span>Исторические котировки. Без синтетических сценариев.</span></div>
        </section>

        <section className="urxo-intro-layer urxo-intro-execution">
          <div className="urxo-intro-kicker"><span>02 / REPLAY & EXECUTION</span><span>SIMULATED ORDER FLOW</span></div>
          <div className="urxo-intro-exec-grid">
            <div className="urxo-intro-panel urxo-intro-replay">
              <header><b>EURUSD <small>· 5M</small></b><em>● REPLAY</em></header>
              <svg viewBox="0 0 500 170" preserveAspectRatio="none">
                {[35,75,115,155].map(y=><line key={y} x1="0" x2="500" y1={y} y2={y}/>)}
                {candles.slice(0,12).map(([x,o,c,h,l])=><g key={x} className={c<o?"up":"down"}><line x1={x*.9} x2={x*.9} y1={h*.9} y2={l*.9}/><rect x={x*.9-5} y={Math.min(o,c)*.9} width="10" height={Math.max(4,Math.abs(c-o)*.9)}/></g>)}
                <line className="replay-cursor" x1="345" x2="345" y1="0" y2="170"/>
              </svg>
              <footer className="replay-controls"><b>Ⅱ　REPLAY</b><div><i/></div><span>1.0×</span></footer>
            </div>
            <div className="urxo-intro-panel urxo-intro-ticket">
              <header><b>ORDER TICKET</b><span>MARKET</span></header>
              <small>ENTRY PRICE</small><strong className="entry">1.08426</strong>
              <div className="order-buttons"><b>LONG <small>BUY</small></b><b>SHORT <small>SELL</small></b></div>
              <p><span>STOP LOSS</span><b className="red">1.08290</b></p><p><span>TAKE PROFIT</span><b className="green">1.08888</b></p><p><span>RISK / REWARD</span><b>1 : 3.4</b></p>
            </div>
          </div>
          <div className="urxo-intro-caption"><b>ОТРАБОТКА БЕЗ РИСКА</b><span>Перемотка времени. Сделки и риск под контролем.</span></div>
        </section>

        <section className="urxo-intro-layer urxo-intro-analytics">
          <div className="urxo-intro-kicker"><span>03 / PERFORMANCE</span><span>SESSION REPORT · 0248</span></div>
          <div className="urxo-intro-bento">
            <div className="urxo-intro-stat"><small>WIN RATE</small><b>64.2<span>%</span></b><em>+4.8% vs previous</em></div>
            <div className="urxo-intro-stat"><small>PROFIT FACTOR</small><b>2.18</b><em>248 closed trades</em></div>
            <div className="urxo-intro-equity"><header><small>EQUITY CURVE</small><b>+18.64%</b></header>
              <svg viewBox="0 0 600 150" preserveAspectRatio="none"><path d="M0 125 L38 118 72 122 108 94 145 102 180 81 218 91 250 65 288 73 322 52 360 64 398 34 435 45 470 28 505 35 550 12 600 8 L600 150 L0 150Z" fill="#00C076" fillOpacity=".10"/><path d="M0 125 L38 118 72 122 108 94 145 102 180 81 218 91 250 65 288 73 322 52 360 64 398 34 435 45 470 28 505 35 550 12 600 8" fill="none" stroke="#00C076" strokeWidth="2.5"/></svg>
            </div>
          </div>
          <div className="urxo-intro-caption"><b>ТОЛЬКО ЦИФРЫ И ДИСЦИПЛИНА</b><span>Результат стратегии — в статистике, а не в обещаниях.</span></div>
        </section>
        <div className="urxo-intro-brand"><div>URXO</div><p>HISTORICAL TRADING SIMULATOR</p><button type="button" onClick={enter}>ОТКРЫТЬ ТЕРМИНАЛ <span>→</span></button><small>PRESS ENTER TO CONTINUE</small></div>
      </div>
      <div className="urxo-intro-footer"><span>URXO / MARKET SIMULATION</span><span>HISTORICAL DATA · CONTROLLED EXECUTION</span><span>EST. 2026</span></div>
    </main>
  );
}
