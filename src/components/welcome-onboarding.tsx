"use client";

import { useEffect, useState } from "react";

const features = [
  { number: "01", title: "Исторические рынки", description: "Торгуй на данных реальных рыночных движений.", icon: "↗" },
  { number: "02", title: "Без риска", description: "Практикуйся, не рискуя настоящими деньгами.", icon: "◇" },
  { number: "03", title: "Живой график", description: "Изучай движение цены на свечном графике.", icon: "⌁" },
  { number: "04", title: "Ручное управление", description: "Сам выбирай точку входа и направление.", icon: "⌖" },
  { number: "05", title: "TP и SL", description: "Задавай цели прибыли и ограничивай убыток.", icon: "⊙" },
  { number: "06", title: "Отложенные ордера", description: "Планируй вход заранее с помощью лимиток.", icon: "⌑" },
  { number: "07", title: "Гибкий масштаб", description: "Приближай график и следи за деталями.", icon: "⌕" },
  { number: "08", title: "Ускоренное время", description: "Проходи длинные отрезки рынка быстрее.", icon: "⏱" },
  { number: "09", title: "Проверка идей", description: "Анализируй сценарий до открытия сделки.", icon: "◎" },
  { number: "10", title: "Очки за результат", description: "Получай баллы за качество торговых решений.", icon: "✳" },
  { number: "11", title: "История сделок", description: "Возвращайся к прошлым входам и результатам.", icon: "▤" },
  { number: "12", title: "Личный прогресс", description: "Отслеживай статистику и развитие навыков.", icon: "⌗" },
];

export default function WelcomeOnboarding() {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);
  const [phase, setPhase] = useState<"cards" | "ready" | "collapsing" | "finale">("cards");

  useEffect(() => {
    const readyTimer = window.setTimeout(() => setPhase("ready"), 3650);
    return () => window.clearTimeout(readyTimer);
  }, []);

  useEffect(() => {
    if (window.localStorage.getItem("urxo-intro-v4-completed") === "true") setVisible(false);
  }, []);

  const continueIntro = () => {
    if (phase !== "ready") return;
    setPhase("collapsing");
    window.setTimeout(() => setPhase("finale"), 980);
  };

  const enterTerminal = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.stopPropagation();
    window.localStorage.setItem("urxo-intro-v4-completed", "true");
    setClosing(true);
  };

  if (!visible) return null;

  return (
    <div
      className={"urxo-assembly-intro phase-" + phase + (closing ? " is-closing" : "")}
      aria-label="Знакомство с URXO"
      onClick={continueIntro}
    >
      <div className="urxo-assembly-noise" aria-hidden="true" />
      <div className="urxo-assembly-content">
        <div className="urxo-assembly-kicker">THE MARKET IS YOUR TRAINING GROUND</div>
        <div className="urxo-feature-grid" aria-label="Возможности URXO">
          {features.map((feature) => (
            <article className="urxo-feature-card" key={feature.number}>
              <div className="urxo-feature-card-inner">
                <div className="urxo-feature-card-top">
                  <span className="urxo-feature-icon">{feature.icon}</span>
                  <span className="urxo-feature-number">{feature.number} / 12</span>
                </div>
                <h2>{feature.title}</h2>
                <p>{feature.description}</p>
                <span className="urxo-feature-line" />
              </div>
            </article>
          ))}
        </div>

        <div className="urxo-assembly-prompt" aria-live="polite">Нажми в любое место, чтобы продолжить</div>

        <div className="urxo-assembly-burst" aria-hidden="true">
          <i /><i /><i /><i /><i /><i /><i /><i /><b />
        </div>

        <div className="urxo-assembly-finale">
          <div className="urxo-assembly-brand"><span className="urxo-assembly-logo-shine">URXO</span><span className="urxo-assembly-dot">.</span></div>
          <a className="urxo-assembly-cta" href="/" onClick={enterTerminal}>
            <span>Войти в терминал</span>
            <span className="urxo-assembly-cta-arrow" aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </div>
  );
}
