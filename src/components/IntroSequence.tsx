"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import IntroWorld from "./IntroWorld";

type Scene = "market" | "history" | "score" | "brand";
const bars = [38,52,45,68,57,76,61,83,70,91,73,102,88,112,96,124,104,132,115,142,126,150,132,161];
const historyDates = ["12 MAR 2018", "08 NOV 2020", "14 OCT 2022", "20 MAY 2024", "03 DEC 2025"];

export default function IntroSequence() {
  const router = useRouter();
  const [scene, setScene] = useState<Scene>("market");
  const [balance, setBalance] = useState(5267);
  const [dateIndex, setDateIndex] = useState(0);
  const [closing, setClosing] = useState(false);
  const [visible, setVisible] = useState(true);
  const timers = useRef<number[]>([]);
  const closeTimer = useRef<number | null>(null);
  const closed = useRef(false);

  const continueToWelcome = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    timers.current.forEach((timer) => window.clearTimeout(timer));
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      document.body.style.overflow = "";
      setVisible(false);
      router.push("/");
    }, 480);
  }, [router]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    timers.current = [
      window.setTimeout(() => setScene("history"), 6500),
      window.setTimeout(() => setScene("score"), 13000),
      window.setTimeout(() => setBalance(5295), 15800),
      window.setTimeout(() => setBalance(5283), 17400),
      window.setTimeout(() => setScene("brand"), 21000),
    ];
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") continueToWelcome();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      timers.current.forEach(window.clearTimeout);
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [continueToWelcome]);

  useEffect(() => {
    if (scene !== "history") return;
    const interval = window.setInterval(() => setDateIndex((current) => (current + 1) % historyDates.length), 680);
    return () => window.clearInterval(interval);
  }, [scene]);

  if (!visible) return null;

  return (
    <div className={`urxo-intro urxo-intro--${scene}${closing ? " is-closing" : ""}`} aria-label="URXO introduction">
      <IntroWorld />
      <div className="intro-grid" aria-hidden="true" />
      <div className="intro-topline"><span>URXO / MARKET TRAINING SYSTEM</span><button type="button" onClick={continueToWelcome}>ПРОПУСТИТЬ <kbd>ESC</kbd></button></div>
      <div key={scene} className={`intro-camera intro-camera--${scene}`}>
        {scene === "market" && <section className="intro-scene intro-market">
          <div className="intro-overline">01 / MARKET DATA <span>PRICE ACTION · M1</span></div>
          <div className="intro-market-screen">
            <div className="intro-screen-head"><b>MARKET / STREAM</b><span>SIMULATED FEED <i /></span><strong>1.08426 <em>+0.42%</em></strong></div>
            <div className="intro-candles">{bars.map((h, i) => <i key={i} style={{height: h, animationDelay: `${i * 34}ms`}} className={i % 5 === 1 || i % 5 === 2 ? "is-red" : ""} />)}</div>
            <div className="intro-axis"><span>09:00:00</span><span>09:14:00</span><span>09:28:00</span><span>09:42:00</span><span>09:56:00</span></div>
          </div>
          <h1>реальный рынок<span> / 01</span></h1>
          <p>PRICE DISCOVERY · MARKET STRUCTURE · EXECUTION</p>
        </section>}
        {scene === "history" && <section className="intro-scene intro-history">
          <div className="intro-overline">02 / HISTORICAL REPLAY <span>TIME CONTROL</span></div>
          <div className="intro-time-panel">
            <div className="intro-screen-head"><b>HISTORICAL TIMELINE</b><span>REPLAY CURSOR / ACTIVE</span></div>
            <div className="intro-time-track"><div className="intro-track-line"><i /><b /></div><div className="intro-pointer"><span /><small>CURSOR</small></div></div>
            <div className="intro-years"><b>2018</b><b>2020</b><b>2022</b><b>2024</b><b>2025</b></div>
            <div className="intro-date-readout"><span>SELECTED HISTORY</span><strong>{historyDates[dateIndex]} <i>09:42:00 UTC</i></strong></div>
          </div>
          <h1>исторические данные<span> / 02</span></h1>
          <p>REPLAY THE MARKET. STUDY THE DECISION. CONTROL THE TIMELINE.</p>
        </section>}
        {scene === "score" && <section className="intro-scene intro-score">
          <div className="intro-overline">03 / PERFORMANCE SYSTEM <span>VIRTUAL POINTS · NO DEPOSIT RISK</span></div>
          <div className="intro-score-layout">
            <div className="intro-score-main">
              <div className="intro-screen-head"><b>ACCOUNT BALANCE</b><span>TRAINING ACCOUNT / 001</span></div>
              <strong key={balance} className="intro-balance">{balance.toLocaleString("ru-RU")} <small>ОЧКОВ</small></strong>
              <div className="intro-trades">
                <div className="intro-trade intro-trade--loss"><span className="intro-trade-type">STOP LOSS <small>SHORT · CLOSED</small></span><b className="intro-points">−12</b><span className="intro-trade-meta">US100 · M15 <small>09:44:12 UTC</small></span></div>
                <div className="intro-trade intro-trade--profit"><span className="intro-trade-type">TAKE PROFIT <small>LONG · CLOSED</small></span><b className="intro-points">+28</b><span className="intro-trade-meta">EURUSD · H1 <small>09:31:06 UTC</small></span></div>
              </div>
            </div>
            <div className="intro-score-copy"><span>POINTS ENGINE / 03</span><h1>система очков.<br/><i>Нет риска</i></h1><p>Результат тренировки измеряется очками. Реальный капитал не участвует.</p></div>
          </div>
        </section>}
        {scene === "brand" && <section className="intro-scene intro-brand">
          <div className="intro-brand-mark">URXO<span>®</span></div>
          <div className="intro-brand-rule" />
          <p>HISTORICAL MARKET TRAINING SYSTEM</p>
          <button type="button" onClick={continueToWelcome}>ПРОДОЛЖИТЬ <ArrowRight size={16}/></button>
          <small>PRESS ENTER TO CONTINUE</small>
        </section>}
      </div>
      <div className="intro-footer"><span>URXO / 2026</span><span>MARKET DATA IS HISTORICAL · EXECUTION IS SIMULATED</span><span>01—04</span></div>
    </div>
  );
}
