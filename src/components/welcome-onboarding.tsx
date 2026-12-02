"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";

const features = [
  {
    number: "01",
    title: "Реальная история рынков",
    description: "Торгуй на исторических данных настоящих активов.",
    icon: "↗",
    from: "translate3d(-72vw,-38vh,0) rotate(-18deg)",
  },
  {
    number: "02",
    title: "Ноль риска",
    description: "Практикуйся без потери реальных денег.",
    icon: "◇",
    from: "translate3d(72vw,-42vh,0) rotate(16deg)",
  },
  {
    number: "03",
    title: "Развитие навыков",
    description: "Проверяй стратегии и учись читать рынок.",
    icon: "⌁",
    from: "translate3d(-76vw,10vh,0) rotate(12deg)",
  },
  {
    number: "04",
    title: "Новая сессия каждый день",
    description: "Возвращайся к графикам и тренируй дисциплину.",
    icon: "◷",
    from: "translate3d(76vw,12vh,0) rotate(-14deg)",
  },
  {
    number: "05",
    title: "Твой прогресс",
    description: "Следи за результатами и становись сильнее.",
    icon: "⌗",
    from: "translate3d(0,75vh,0) rotate(8deg)",
  },
];

export default function WelcomeOnboarding() {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (window.localStorage.getItem("urxo-intro-v3-completed") === "true") {
      setVisible(false);
    }
  }, []);

  const enterTerminal = () => {
    window.localStorage.setItem("urxo-intro-v3-completed", "true");
    setClosing(true);
  };

  if (!visible) return null;

  return (
    <div className={"urxo-assembly-intro" + (closing ? " is-closing" : "")} aria-label="Знакомство с URXO">
      <div className="urxo-assembly-noise" aria-hidden="true" />
      <div className="urxo-assembly-content">
        <div className="urxo-assembly-kicker">THE MARKET IS YOUR TRAINING GROUND</div>

        <div className="urxo-feature-grid" aria-label="Возможности URXO">
          {features.map((feature, index) => (
            <article
              className={`urxo-feature-card urxo-feature-card-${index + 1}`}
              key={feature.number}
              style={{ "--feature-from": feature.from } as CSSProperties}
            >
              <div className="urxo-feature-card-top">
                <span className="urxo-feature-icon">{feature.icon}</span>
                <span className="urxo-feature-number">{feature.number} / 05</span>
              </div>
              <h2>{feature.title}</h2>
              <p>{feature.description}</p>
              <span className="urxo-feature-line" />
            </article>
          ))}
        </div>

        <div className="urxo-assembly-finale">
          <div className="urxo-assembly-orbit" aria-hidden="true"><i /><i /><i /></div>
          <div className="urxo-assembly-brand">URXO<span>.</span></div>
          <div className="urxo-assembly-subtitle">TRADING TERMINAL</div>
          <p className="urxo-assembly-tagline">Тренируйся на рынке. Расти в мастерстве.</p>
          <a className="urxo-assembly-cta" href="/" onClick={enterTerminal}>
            <span>Войти в терминал</span>
            <span className="urxo-assembly-cta-arrow" aria-hidden="true">↗</span>
          </a>
          <div className="urxo-assembly-footnote">YOUR MARKET. YOUR SKILLS. YOUR EDGE.</div>
        </div>
      </div>
    </div>
  );
}
