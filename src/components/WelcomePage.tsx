"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowDownRight, ArrowRight, BarChart3, CalendarClock, Crosshair, Database, ShieldCheck, TimerReset, TrendingUp } from "lucide-react";

const sections = [
  { id: "market", number: "01", label: "MARKET DATA", title: <>Рынок без<br/><span>догадок.</span></>, body: "Работай с историческими котировками реальных инструментов. EURUSD, XAUUSD и USATECHIDXUSD — минутные данные, из которых строится рыночная последовательность.", tag: "EURUSD / XAUUSD / USATECHIDXUSD", icon: Database },
  { id: "replay", number: "02", label: "HISTORICAL REPLAY", title: <>Верни время.<br/><span>Не будущее.</span></>, body: "Выбирай исторический момент, двигайся по свечам и контролируй скорость воспроизведения. Следующая свеча остается скрытой, пока симуляция не продвинется вперед.", tag: "M1 → H1 → D1 · CONTROLLED PLAYBACK", icon: TimerReset },
  { id: "execution", number: "03", label: "TRADE EXECUTION", title: <>Планируй вход.<br/><span>Проверяй риск.</span></>, body: "Выставляй Long или Short, отмечай Stop Loss и Take Profit. Наблюдай за исполнением идеи на последовательности исторических цен — без подключения реального капитала.", tag: "LONG / SHORT · TP / SL · MARKET / LIMIT", icon: Crosshair },
  { id: "points", number: "04", label: "POINTS ENGINE", title: <>Результат —<br/><span>в цифрах.</span></>, body: "Каждая завершенная тренировка отражается в балансе очков. Система оценивает дистанцию до TP или SL. Депозит, плечо и реальные деньги не используются.", tag: "VIRTUAL POINTS · NO DEPOSIT RISK", icon: BarChart3 },
];

export default function WelcomePage() {
  const sectionRefs = useRef<HTMLElement[]>([]);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const center = window.innerHeight * .52;
        sectionRefs.current.forEach((element) => {
          if (!element) return;
          const rect = element.getBoundingClientRect();
          const distance = (rect.top + rect.height * .5 - center) / (window.innerHeight * .9);
          const angle = Math.max(-22, Math.min(22, distance * 26));
          const scale = Math.max(.91, 1 - Math.abs(distance) * .055);
          const opacity = Math.max(.35, 1 - Math.max(0, Math.abs(distance) - .12) * .7);
          element.style.transform = `perspective(1200px) rotateX(${angle}deg) scale(${scale})`;
          element.style.opacity = String(opacity);
        });
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return <main className="urxo-welcome">
    <header className="welcome-nav">
      <Link href="/" className="welcome-logo">URXO<span>®</span></Link>
      <div className="welcome-nav-meta"><span>HISTORICAL MARKET TRAINING</span><i/> SYSTEM / 01</div>
      <a href="#overview" className="welcome-nav-link">О ПРОЕКТЕ <ArrowDownRight size={14}/></a>
    </header>

    <section className="welcome-hero" id="overview">
      <div className="welcome-hero-copy">
        <div className="welcome-eyebrow"><i/> TRADING SIMULATOR <span>BUILD 2026.12</span></div>
        <h1>Тренируй<br/>решения.<br/><em>Не депозит.</em></h1>
        <p>Исторический рынок. Контролируемое воспроизведение. Проверка торговой идеи без риска для реального капитала.</p>
        <a href="#system" className="welcome-scroll">ИЗУЧИТЬ СИСТЕМУ <ArrowDownRight size={15}/></a>
      </div>
      <div className="welcome-hero-visual">
        <div className="welcome-visual-head"><span>FIG. 001 / PRICE STRUCTURE</span><span>HISTORICAL DATA</span></div>
        <div className="welcome-chart">
          <div className="welcome-chart-grid"/>
          <svg viewBox="0 0 720 330" preserveAspectRatio="none" aria-label="Схематичный свечной график">
            {Array.from({length:26},(_,i)=>{const x=18+i*27;const o=210-Math.sin(i*.68)*62-i*3.1;const c=o+(Math.cos(i*.91)*28);const hi=Math.min(o,c)-18-(i%3)*7;const lo=Math.max(o,c)+18+(i%4)*5;return <g key={i} className={c<o?"up":"down"}><line x1={x+6} x2={x+6} y1={hi} y2={lo}/><rect x={x} y={Math.min(o,c)} width="12" height={Math.max(4,Math.abs(c-o))}/></g>;})}
            <line x1="0" x2="720" y1="118" y2="118" className="welcome-price-line"/>
            <line x1="535" x2="535" y1="0" y2="330" className="welcome-now-line"/>
          </svg>
          <div className="welcome-price-label">1.08426</div>
          <div className="welcome-chart-axis"><span>09:00</span><span>11:00</span><span>13:00</span><span>15:00</span><span>17:00</span></div>
        </div>
        <div className="welcome-visual-foot"><span>EURUSD · M1 · BID</span><span>SCHEMATIC PREVIEW / NOT LIVE FEED</span></div>
      </div>
      <div className="welcome-hero-index">URXO <b>—</b> 001 / 004</div>
    </section>

    <div className="welcome-marquee"><span>MARKET STRUCTURE</span><i/><span>HISTORICAL REPLAY</span><i/><span>TRADE EXECUTION</span><i/><span>POINTS ENGINE</span><i/><span>DECISION ANALYSIS</span></div>

    <section className="welcome-system" id="system">
      <div className="welcome-system-head"><div><span>THE WORKFLOW / 01—04</span><h2>Четыре этапа.<br/><em>Одна система.</em></h2></div><p>Прокручивай страницу. Каждый блок входит в кадр по цилиндрической траектории — как секция механического барабана.</p></div>
      <div className="welcome-cylinder">
        {sections.map((item,index)=>{const Icon=item.icon;return <article className={`welcome-module module-${index+1}`} key={item.id} ref={(el)=>{if(el)sectionRefs.current[index]=el;}}>
          <div className="module-index"><span>{item.number} / 04</span><Icon size={18}/></div>
          <div className="module-copy"><span className="module-label">{item.label}</span><h3>{item.title}</h3><p>{item.body}</p><div className="module-tag">{item.tag}</div></div>
          <div className="module-visual">
            {index===0&&<div className="module-data"><div><small>AVAILABLE MARKETS</small><b>03</b></div><div><small>HISTORY RANGE</small><b>2018—2025</b></div><div><small>BASE INTERVAL</small><b>M1 / BID</b></div></div>}
            {index===1&&<div className="module-timeline"><div className="timeline-years"><span>2018</span><span>2020</span><span>2022</span><span>2024</span><span>2025</span></div><div className="timeline-rail"><i/><b/></div><div className="timeline-readout"><small>REPLAY POSITION</small><strong>14 OCT 2022 <em>09:42 UTC</em></strong></div></div>}
            {index===2&&<div className="module-order"><div><span>POSITION</span><b>LONG</b></div><div><span>ENTRY</span><b>1.08426</b></div><div><span>TAKE PROFIT</span><b className="positive">1.08706</b></div><div><span>STOP LOSS</span><b className="negative">1.08306</b></div><div className="order-ratio"><span>RISK / REWARD</span><b>1 : 2.3</b></div></div>}
            {index===3&&<div className="module-points"><small>ACCOUNT BALANCE</small><strong>5 283 <i>PTS</i></strong><div><span>TAKE PROFIT</span><b className="positive">+28</b></div><div><span>STOP LOSS</span><b className="negative">−12</b></div></div>}
          </div>
          <div className="module-corner">URXO / {item.number}</div>
        </article>;})}
      </div>
    </section>

    <section className="welcome-principles">
      <div className="principle-heading"><span>DESIGN PRINCIPLES / 05</span><h2>Никаких денег<br/>на кону.</h2></div>
      <div className="principle-list">
        <div><ShieldCheck size={18}/><span><b>Без реального депозита</b><small>Все операции происходят внутри симулятора.</small></span></div>
        <div><CalendarClock size={18}/><span><b>Рынок из прошлого</b><small>Котировки воспроизводятся в исторической последовательности.</small></span></div>
        <div><TrendingUp size={18}/><span><b>Измеримый результат</b><small>Очки и история помогают оценивать качество решений.</small></span></div>
      </div>
    </section>

    <section className="welcome-final">
      <div><span>URXO / READY WHEN YOU ARE</span><h2>Сначала анализ.<br/><em>Потом действие.</em></h2><p>Перейди в рабочее пространство и начни тренировочную сессию.</p></div>
      <Link href="/dashboard" className="welcome-enter">ВОЙТИ В РАБОЧЕЕ ПРОСТРАНСТВО <ArrowRight size={17}/></Link>
    </section>
    <footer className="welcome-footer"><Link href="/" className="welcome-logo">URXO<span>®</span></Link><span>HISTORICAL MARKET TRAINING SYSTEM</span><span>© 2026 URXO</span></footer>
  </main>;
}
