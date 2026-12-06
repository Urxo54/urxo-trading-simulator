"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type ModuleData = {
  id: string;
  number: string;
  label: string;
  title: ReactNode;
  body: string;
  tag: string;
  icon: LucideIcon;
};

export default function CylinderModule({ item, index }: { item: ModuleData; index: number }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = element.getBoundingClientRect();
        const distance = (rect.top + rect.height * .5 - window.innerHeight * .52) / (window.innerHeight * .9);
        const angle = Math.max(-22, Math.min(22, distance * 26));
        const scale = Math.max(.91, 1 - Math.abs(distance) * .055);
        const opacity = Math.max(.35, 1 - Math.max(0, Math.abs(distance) - .12) * .7);
        element.style.transform = `perspective(1200px) rotateX(${angle}deg) scale(${scale})`;
        element.style.opacity = String(opacity);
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
  const Icon = item.icon;

  return <article ref={ref} className={`welcome-module module-${index+1}`}>
    <div className="module-index"><span>{item.number} / 04</span><Icon size={18}/></div>
    <div className="module-copy"><span className="module-label">{item.label}</span><h3>{item.title}</h3><p>{item.body}</p><div className="module-tag">{item.tag}</div></div>
    <div className="module-visual">
      {index===0&&<div className="module-data"><div><small>AVAILABLE MARKETS</small><b>03</b></div><div><small>HISTORY RANGE</small><b>2018—2025</b></div><div><small>BASE INTERVAL</small><b>M1 / BID</b></div></div>}
      {index===1&&<div className="module-timeline"><div className="timeline-years"><span>2018</span><span>2020</span><span>2022</span><span>2024</span><span>2025</span></div><div className="timeline-rail"><i/><b/></div><div className="timeline-readout"><small>REPLAY POSITION</small><strong>14 OCT 2022 <em>09:42 UTC</em></strong></div></div>}
      {index===2&&<div className="module-order"><div><span>POSITION</span><b>LONG</b></div><div><span>ENTRY</span><b>1.08426</b></div><div><span>TAKE PROFIT</span><b className="positive">1.08706</b></div><div><span>STOP LOSS</span><b className="negative">1.08306</b></div><div className="order-ratio"><span>RISK / REWARD</span><b>1 : 2.3</b></div></div>}
      {index===3&&<div className="module-points"><small>ACCOUNT BALANCE</small><strong>5 283 <i>PTS</i></strong><div><span>TAKE PROFIT</span><b className="positive">+28</b></div><div><span>STOP LOSS</span><b className="negative">−12</b></div></div>}
    </div>
    <div className="module-corner">URXO / {item.number}</div>
  </article>;
}
