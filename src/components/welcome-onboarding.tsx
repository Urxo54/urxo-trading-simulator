"use client";

import { useEffect, useState } from "react";

const features = [
  { number: "01", title: "Реальная история рынков", description: "Торгуй на исторических данных настоящих активов.", icon: "↗" },
  { number: "02", title: "Ноль риска", description: "Практикуйся без потери реальных денег.", icon: "◇" },
  { number: "03", title: "Развитие навыков", description: "Проверяй стратегии и учись читать рынок.", icon: "⌁" },
  { number: "04", title: "Торговля каждый день", description: "Новая рыночная сессия — когда удобно тебе.", icon: "◷" },
  { number: "05", title: "Твой прогресс", description: "Следи за результатами и становись сильнее.", icon: "⌗" },
  { number: "06", title: "Месяц за один день", description: "Тестируй торговую стратегию на большом отрезке истории.", icon: "⏱" },
];

export default function WelcomeOnboarding() {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (window.localStorage.getItem("urxo-intro-v4-completed") === "true") setVisible(false);
  }, []);

  const enterTerminal = () => {
    window.localStorage.setItem("urxo-intro-v4-completed", "true");
    setClosing(true);
  };

  if (!visible) return null;

  return (
    <div className={"urxo-assembly-intro" + (closing ? " is-closing" : "")} aria-label="Знакомство с URXO">
      <div className="urxo-assembly-noise" aria-hidden="true" />
      <div className="urxo-assembly-content">
        <div className="urxo-assembly-kicker">THE MARKET IS YOUR TRAINING GROUND</div>
        <div className="urxo-feature-grid" aria-label="Возможности URXO">
          {features.map((feature) => (
            <article className="urxo-feature-card" key={feature.number}>
              <div className="urxo-feature-card-inner">
                <div className="urxo-feature-card-top">
                  <span className="urxo-feature-icon">{feature.icon}</span>
                  <span className="urxo-feature-number">{feature.number} / 06</span>
                </div>
                <h2>{feature.title}</h2>
                <p>{feature.description}</p>
                <span className="urxo-feature-line" />
              </div>
            </article>
          ))}
        </div>

        <div className="urxo-assembly-burst" aria-hidden="true">
          <i /><i /><i /><i /><i /><i /><i /><i /><b />
        </div>

        <div className="urxo-assembly-finale">
          <div className="urxo-assembly-orbit" aria-hidden="true"><i /><i /><i /></div>
          <div className="urxo-assembly-brand"><span className="urxo-assembly-logo-shine">URXO</span><span className="urxo-assembly-dot">.</span></div>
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
