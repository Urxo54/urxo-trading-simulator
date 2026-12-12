"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAnimate } from "framer-motion";
import { ArrowRight } from "lucide-react";

type Candle = { time: number; open: number; high: number; low: number; close: number };
const replayDates = ["2020.03", "2022.11", "2024.01"];

function PriceChart({ data }: { data: Candle[] }) {
  const rows = data.slice(-84);
  if (!rows.length) return <div className="c-chart-loading">ЗАГРУЗКА ИСТОРИЧЕСКИХ БАРОВ / EURUSD H1</div>;
  const min = Math.min(...rows.map((c) => c.low));
  const max = Math.max(...rows.map((c) => c.high));
  const range = max - min || 1;
  const y = (price: number) => 16 + ((max - price) / range) * 238;
  return (
    <svg viewBox="0 0 1180 280" preserveAspectRatio="none" className="c-price-chart" role="img" aria-label="Исторические свечи EURUSD H1">
      {Array.from({ length: 6 }, (_, i) => <line key={i} x1="0" x2="1180" y1={16 + i * 47} y2={16 + i * 47} className="c-grid-line" />)}
      {rows.map((c, i) => {
        const x = 20 + i * 13.55;
        const up = c.close >= c.open;
        return <g key={c.time} className={`c-candle ${up ? "c-up" : "c-down"}`} style={{ animationDelay: `${i * 7}ms` }}>
          <line x1={x + 4} x2={x + 4} y1={y(c.high)} y2={y(c.low)} stroke="currentColor" strokeWidth="1.5" />
          <rect x={x} y={y(Math.max(c.open, c.close))} width="8" height={Math.max(2, Math.abs(y(c.open) - y(c.close)))} fill="currentColor" />
        </g>;
      })}
      <line x1="0" x2="1180" y1={y(rows[rows.length - 1].close)} y2={y(rows[rows.length - 1].close)} className="c-price-marker" />
      <line x1="0" x2="0" y1="0" y2="280" className="c-chart-scanline" />
    </svg>
  );
}

export default function IntroSequence() {
  const router = useRouter();
  const [scope, animate] = useAnimate();
  const [candles, setCandles] = useState<Candle[]>([]);
  const [dateIndex, setDateIndex] = useState(0);
  const [balance, setBalance] = useState(5267);
  const [tradeStep, setTradeStep] = useState(0);
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);
  const [finished, setFinished] = useState(false);
  const closed = useRef(false);

  const finish = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    setClosing(true);
    window.setTimeout(() => {
      document.body.style.overflow = "";
      setVisible(false);
      router.push("/");
    }, 520);
  }, [router]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const controller = new AbortController();
    fetch("/api/historical/eurusd?timeframe=H1", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Historical data unavailable");
        return response.json();
      })
      .then((payload) => {
        if (Array.isArray(payload.candles)) setCandles(payload.candles);
      })
      .catch(() => undefined);

    const scheduledTimers: number[] = [];
    const schedule = (delay: number, callback: () => void) => {
      scheduledTimers.push(window.setTimeout(callback, delay));
    };
    schedule(9200, () => setDateIndex(1));
    schedule(10800, () => setDateIndex(2));
    schedule(14800, () => setTradeStep(1));
    schedule(15800, () => setBalance(5295));
    schedule(16600, () => setTradeStep(2));
    schedule(17600, () => setBalance(5283));
    schedule(29800, () => setFinished(true));

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKeyDown);

    let cancelled = false;
    const runMasterTimeline = async () => {
      const ease = [0.16, 1, 0.3, 1] as const;
      const controls = animate([
        [".urxo-cinematic-world", {
          x: [0, -12, 10, -8, 8, -6, 5, 0],
          y: [0, 5, -4, 5, -4, 3, -2, 0],
          z: [0, 0, 0, 0, 0, 0, 0, 0],
          rotateX: [0, 1.2, -.8, 1, -.7, .6, -.4, 0],
          rotateY: [0, -1.5, 1.8, -1.2, 1, -.8, .5, 0],
          rotateZ: [0, -.25, .3, -.25, .2, -.15, .1, 0],
          scale: [1, 1.025, 1.035, 1.025, 1.03, 1.02, 1.015, 1],
        }, { at: 0, duration: 30, times: [0, .1, .24, .39, .6, .69, .81, .9], ease: "linear" }],
        [".c-intertitle", { opacity: [1, 1, 0, 0] }, { at: 0, duration: 3.2, times: [0, .42, .92, 1], ease }],
        [".c-intro-title", { opacity: [0, 1, 1, 0], filter: ["blur(16px)", "blur(0px)", "blur(0px)", "blur(16px)"], scale: [.72, 1, 1, 1.35], letterSpacing: [".12em", "-.075em", "-.075em", ".2em"] }, { at: 0, duration: 3.2, times: [0, .18, .7, 1], ease }],
        [".c-intertitle-orbit", { opacity: [0, 1, 1, 0], rotate: [0, 110, 270, 420], scale: [.4, 1, 1.15, 1.8] }, { at: .2, duration: 2.8, ease }],
        [".c-market", { opacity: [0, 1, 1, 0], filter: ["blur(18px)", "blur(0px)", "blur(0px)", "blur(20px)"] }, { at: 2.7, duration: 5.2, times: [0, .12, .82, 1], ease }],
        [".c-market-copy", { opacity: [0, 1], x: [120, 0], filter: ["blur(12px)", "blur(0px)"] }, { at: 5.1, duration: 1.2, ease }],
        [".c-history", { opacity: [0, 1, 1, 0], filter: ["blur(18px)", "blur(0px)", "blur(0px)", "blur(18px)"] }, { at: 7.3, duration: 5.1, times: [0, .12, .82, 1], ease }],
        [".c-history-copy", { opacity: [0, 1], x: [100, 0], filter: ["blur(10px)", "blur(0px)"] }, { at: 10.1, duration: 1, ease }],
        [".c-history-cursor", { x: [300, 0, 340, 70], y: [190, 10, -42, 4], rotate: [-24, 0, 12, 0], opacity: [0, 1, 1, .9] }, { at: 8, duration: 3.5, times: [0, .25, .7, 1], ease }],
        [".c-history-thumb", { x: [0, 180, -110, 0] }, { at: 8.1, duration: 3.5, times: [0, .34, .72, 1], ease }],
        [".c-score", { opacity: [0, 1, 1, 0], filter: ["blur(18px)", "blur(0px)", "blur(0px)", "blur(18px)"] }, { at: 12, duration: 6.5, times: [0, .1, .85, 1], ease }],
        [".c-score-copy", { opacity: [0, 1], x: [90, 0], filter: ["blur(10px)", "blur(0px)"] }, { at: 15.4, duration: 1, ease }],
        [".c-profit", { opacity: [0, 1], y: [-44, 0], scale: [.9, 1] }, { at: 14.3, duration: .55, ease }],
        [".c-profit-pop", { opacity: [0, 1, 1, 0], y: [10, -48, -54, -10], scale: [.6, 1.18, 1, .5] }, { at: 14.65, duration: 1.1, times: [0, .35, .65, 1], ease }],
        [".c-profit", { y: [0, 64] }, { at: 16.3, duration: .5, ease }],
        [".c-loss", { opacity: [0, 1], y: [-44, 0], scale: [.9, 1] }, { at: 16.3, duration: .55, ease }],
        [".c-loss-pop", { opacity: [0, 1, 1, 0], y: [10, -48, -54, -10], scale: [.6, 1.18, 1, .5] }, { at: 16.55, duration: 1.1, times: [0, .35, .65, 1], ease }],
        [".c-balance", { scale: [1, 1.09, 1, 1.07, 1], y: [0, -10, 0, -8, 0] }, { at: 15, duration: 2.2, times: [0, .18, .43, .72, 1], ease }],
        [".c-network-scene", { opacity: [0, 1, 1, 0], filter: ["blur(14px)", "blur(0px)", "blur(0px)", "blur(14px)"] }, { at: 18.1, duration: 3.5, ease }],
        [".c-network", { opacity: [0, 1, 1, 0], scale: [.4, 1, 1.15, .7], rotate: [-40, 0, 130, 220] }, { at: 18.2, duration: 3.3, ease }],
        [".c-metrics-scene", { opacity: [0, 1, 1, 0], filter: ["blur(14px)", "blur(0px)", "blur(0px)", "blur(14px)"] }, { at: 20.6, duration: 4.4, ease }],
        [".c-metric-wall", { opacity: [0, 1, 1, 0], y: [100, 0, 0, -90], filter: ["blur(12px)", "blur(0px)", "blur(0px)", "blur(12px)"] }, { at: 20.7, duration: 4.2, times: [0, .2, .78, 1], ease }],
        [".c-metric", { opacity: [0, 1], y: [34, 0], scale: [.9, 1] }, { at: 21, duration: .75, delay: .12, ease }],
        [".c-motion-scene", { opacity: [0, 1, 1, 0], filter: ["blur(14px)", "blur(0px)", "blur(0px)", "blur(14px)"] }, { at: 24.4, duration: 3.5, ease }],
        [".c-motion-board", { opacity: [0, 1, 1, 0], scale: [.82, 1, 1, 1.2], filter: ["blur(14px)", "blur(0px)", "blur(0px)", "blur(14px)"] }, { at: 24.5, duration: 3.4, ease }],
        [".c-pattern", { backgroundPosition: ["0px 0px", "180px 120px"] }, { at: 24.7, duration: 3.1, ease: "linear" }],
        [".c-brand", { opacity: [0, 1], filter: ["blur(18px)", "blur(0px)"] }, { at: 27.1, duration: 2.8, ease }],
        [".c-brand-line", { scaleX: [0, 1], opacity: [0, 1] }, { at: 27.4, duration: .8, ease }],
        [".c-brand-lockup", { opacity: [0, 1], scale: [.64, 1], filter: ["blur(14px)", "blur(0px)"] }, { at: 27.7, duration: 1.7, ease }],
        [".c-continue", { opacity: [0, 1], y: [18, 0] }, { at: 28.7, duration: .9, ease }],
        [".c-hud", { opacity: [0, 1] }, { at: 0, duration: .3, ease }],
      ], { defaultTransition: { ease } });
      await controls;
      if (!cancelled) setFinished(true);
    };
    void runMasterTimeline();

    return () => {
      cancelled = true;
      controller.abort();
      scheduledTimers.forEach(window.clearTimeout);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [animate, finish]);

  const formattedBalance = useMemo(() => balance.toLocaleString("ru-RU"), [balance]);
  if (!visible) return null;

  return (
    <main ref={scope} className={`urxo-cinematic ${closing ? "is-closing" : ""}`} aria-label="URXO cinematic introduction">
      <div className="urxo-cinematic-world">
        <section className="c-scene c-intertitle" style={{ transform: "translate3d(0,0,0)" }}>
          <div className="c-intro-grid" /><div className="c-intertitle-orbit"><i /><i /><i /><i /><b /></div>
          <div className="c-intro-title">Не угадывай.<br /><span>Отрабатывай.</span></div>
          <div className="c-intertitle-index">URXO / MARKET TRAINING SYSTEM</div>
        </section>

        <section className="c-scene c-market" style={{ transform: "translate3d(0,0,0px)" }}>
          <div className="c-market-meta"><span>EURUSD / H1</span><span>HISTORICAL PRICE ACTION</span><span>01 — MARKET</span></div>
          <div className="c-market-chart-wrap">
            <div className="c-market-chart-head"><b>EURUSD</b><span>DUKASCOPY · HISTORICAL FEED</span><strong>H1 <i>{candles.length ? candles.length.toLocaleString("ru-RU") + " BARS" : "LOADING"}</i></strong></div>
            <PriceChart data={candles} />
            <div className="c-tick-tape"><div className="c-tick-track" aria-label="Исторический поток цен">
              <span>HISTORICAL TICK REPLAY</span><b>1.08426</b><i>+0.00018</i><b>1.08428</b><i>−0.00003</i><b>1.08425</b><i>+0.00007</i><b>1.08432</b>
              <span>HISTORICAL TICK REPLAY</span><b>1.08426</b><i>+0.00018</i><b>1.08428</b><i>−0.00003</i><b>1.08425</b><i>+0.00007</i><b>1.08432</b>
            </div></div>
            <div className="c-market-chart-foot"><span>OHLC / BID</span><span>SPREAD-AWARE HISTORY</span><span>2018—2025</span></div>
          </div>
          <div className="c-scene-copy c-market-copy"><small>01 / MARKET DATA</small><h1>реальный<br />рынок</h1><p>Исторические котировки. Реальная структура цены.</p></div>
          <div className="c-scene-coordinate">{"51°30'26.4\"N / HISTORICAL DATA STREAM"}</div>
        </section>

        <section className="c-scene c-history" style={{ transform: "translate3d(0,0,0px)" }}>
          <div className="c-history-meta">02 / HISTORICAL REPLAY · TIME CONTROL</div>
          <div className="c-history-panel">
            <div className="c-history-panel-head"><span>HISTORICAL REPLAY</span><b>EURUSD · M15 / UTC</b><i>2018—2025</i></div>
            <div className="c-history-track"><div className="c-history-progress" /><div className="c-history-thumb"><span /></div></div>
            <div className="c-history-years"><span>2018</span><span>2020</span><span>2022</span><span>2024</span><span>2025</span></div>
            <div className="c-history-selected"><small>SELECTED PERIOD / UTC</small><strong>{replayDates[dateIndex]}</strong><span>09:42:00</span></div>
            <div className="c-history-scale"><span>PREVIOUS BAR</span><span>REPLAY POSITION</span><span>NEXT BAR HIDDEN</span></div>
          </div>
          <svg className="c-history-cursor" viewBox="0 0 38 48" aria-hidden="true"><path d="M3 2 L3 38 L13 28 L21 45 L28 42 L20 25 L35 24 Z" fill="#F2F4F7" stroke="#08090A" strokeWidth="2" /></svg>
          <div className="c-scene-copy c-history-copy"><small>02 / TIME CONTROL</small><h1>исторические<br />данные</h1><p>Перемотка по барам. Контроль каждого шага.</p></div>
          <div className="c-scene-coordinate">TIME INDEX / REPLAY CONTROL</div>
        </section>

        <section className="c-scene c-score" style={{ transform: "translate3d(0,0,0px)" }}>
          <div className="c-ledger">
            <div className="c-ledger-head"><span>TRAINING ACCOUNT / 001</span><b>SIMULATED EXECUTION</b></div>
            <small className="c-balance-label">ACCOUNT BALANCE</small>
            <strong className="c-balance">{formattedBalance}<i>ОЧКОВ</i></strong>
            <div className="c-trade-stack">
              <article className="c-trade c-loss"><div><b>STOP LOSS</b><small>US100 · M15 · SHORT · CLOSED</small></div><strong>−12</strong><time>09:44:12 UTC</time></article>
              <article className="c-trade c-profit"><div><b>TAKE PROFIT</b><small>EURUSD · H1 · LONG · CLOSED</small></div><strong>+28</strong><time>09:31:06 UTC</time></article>
              {!tradeStep && <div className="c-trade-placeholder">AWAITING CLOSED POSITION</div>}
            </div>
            <div className="c-ledger-foot"><span>WIN / LOSS LEDGER</span><span>NO REAL CAPITAL</span></div>
            <b className="c-profit-pop">+28</b><b className="c-loss-pop">−12</b>
          </div>
          <div className="c-scene-copy c-score-copy"><small>03 / PERFORMANCE LOG</small><h1>система очков.<br /><span>Нет риска</span></h1><p>Каждая закрытая позиция отражается в результате тренировки.</p></div>
          <div className="c-scene-coordinate">P&amp;L / ACCOUNT LEDGER</div>
        </section>

        <section className="c-scene c-network-scene" style={{ transform: "translate3d(0,0,0px)" }}><div className="c-network"><i /><i /><i /><i /><i /><i /><i /><i /><b /></div><div className="c-network-label">MARKET STRUCTURE / LIVE CONNECTIONS</div></section>
        <section className="c-scene c-metrics-scene" style={{ transform: "translate3d(0,0,0px)" }}><div className="c-metric-wall"><div className="c-metric-heading">Результат считается. Не предполагается.</div><div className="c-metric"><small>WIN RATE</small><strong>68.4<span>%</span></strong><i>+4.2% / SAMPLE</i></div><div className="c-metric"><small>RISK / REWARD</small><strong>1:2.4</strong><i>AVERAGE R MULTIPLE</i></div><div className="c-metric"><small>TRADES</small><strong>1 284</strong><i>HISTORICAL SESSIONS</i></div><div className="c-metric"><small>MAX DRAWDOWN</small><strong>−6.8<span>%</span></strong><i>SIMULATED EQUITY</i></div></div></section>
        <section className="c-scene c-motion-scene" style={{ transform: "translate3d(0,0,0px)" }}><div className="c-motion-board"><div className="c-pattern" /><div className="c-motion-title">КОНТРОЛЬ<br /><span>КАЖДОГО</span><br />ДВИЖЕНИЯ</div><div className="c-motion-eases"><i /><i /><i /><i /><i /><i /></div><small>PRICE ACTION / TIME / EXECUTION</small></div></section>
        <section className="c-scene c-brand" style={{ transform: "translate3d(0,0,0px)" }}>
          <div className="c-brand-lockup">
            <div className="c-brand-line" />
            <strong>URXO</strong>
            <small>HISTORICAL MARKET TRAINING SYSTEM</small>
            <button className="c-continue" type="button" onClick={finish}>ПРОДОЛЖИТЬ <ArrowRight size={16} /></button>
          </div>
        </section>
      </div>
      <div className="c-hud">
        <span>URXO / MARKET TRAINING SYSTEM</span>
        <button type="button" onClick={finish}>ПРОПУСТИТЬ <kbd>ESC</kbd></button>
      </div>
      <div className="c-frame-index"><span>HISTORICAL DATA · SIMULATED EXECUTION</span><span>{finished ? "READY" : "INTRO / 00:30"}</span></div>
    </main>
  );
}
