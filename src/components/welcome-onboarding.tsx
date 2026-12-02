"use client";

import { useEffect, useState } from "react";

export default function WelcomeOnboarding() {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (window.localStorage.getItem("urxo-clock-intro-v2-completed") === "true") {
      setVisible(false);
      return;
    }

    const finishTimer = window.setTimeout(() => {
      window.localStorage.setItem("urxo-clock-intro-v2-completed", "true");
      setClosing(true);
    }, 4300);
    const removeTimer = window.setTimeout(() => setVisible(false), 5050);

    return () => {
      window.clearTimeout(finishTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className={"urxo-clock-intro" + (closing ? " is-closing" : "")} aria-label="URXO">
      <div className="urxo-clock-stage" aria-hidden="true">
        <svg className="urxo-clock-svg" viewBox="0 0 520 520" fill="none">
          <defs>
            <linearGradient id="urxo-clock-metal" x1="90" y1="80" x2="430" y2="440" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F4F7F1" />
              <stop offset=".48" stopColor="#AAB8AF" />
              <stop offset="1" stopColor="#59665F" />
            </linearGradient>
            <radialGradient id="urxo-clock-face">
              <stop stopColor="#17221D" />
              <stop offset="1" stopColor="#080D0B" />
            </radialGradient>
          </defs>

          {/* Outer case: separate fragments converge into the center. */}
          <g className="clock-part part-case">
            <circle cx="260" cy="260" r="176" stroke="url(#urxo-clock-metal)" strokeWidth="9" />
            <circle cx="260" cy="260" r="165" stroke="#B8F28B" strokeOpacity=".22" strokeWidth="1" />
          </g>
          <g className="clock-part part-face">
            <circle cx="260" cy="260" r="157" fill="url(#urxo-clock-face)" stroke="#DDE8DF" strokeOpacity=".28" strokeWidth="1.5" />
            <circle cx="260" cy="260" r="145" stroke="#B8F28B" strokeOpacity=".16" />
          </g>

          <g className="clock-part part-markers" stroke="#DCE8DF" strokeLinecap="round">
            {Array.from({ length: 60 }, (_, i) => {
              const angle = (i * Math.PI) / 30;
              const major = i % 5 === 0;
              const r1 = major ? 128 : 135;
              const r2 = 143;
              const x1 = (260 + Math.sin(angle) * r1).toFixed(3);
              const y1 = (260 - Math.cos(angle) * r1).toFixed(3);
              const x2 = (260 + Math.sin(angle) * r2).toFixed(3);
              const y2 = (260 - Math.cos(angle) * r2).toFixed(3);
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={major ? 3 : 1.2} opacity={major ? .95 : .42} />;
            })}
          </g>

          <g className="clock-part part-numerals" fill="#E8F0E9" fontFamily="Arial, sans-serif" fontSize="17" textAnchor="middle">
            <text x="260" y="115">12</text>
            <text x="405" y="266">3</text>
            <text x="260" y="415">6</text>
            <text x="115" y="266">9</text>
          </g>

          <g className="clock-part part-brand" fill="#B8F28B" fontFamily="Arial, sans-serif" textAnchor="middle">
            <text x="260" y="205" fontSize="13" letterSpacing="5">URXO</text>
            <path d="M238 218H282" stroke="#B8F28B" strokeOpacity=".6" />
          </g>

          <g className="clock-part part-hands">
            <path d="M260 260 L260 159" stroke="#EAF0EA" strokeWidth="5" strokeLinecap="round" />
            <path d="M260 260 L329 286" stroke="#B8F28B" strokeWidth="4" strokeLinecap="round" />
            <path d="M260 278 L260 145" stroke="#B8F28B" strokeWidth="1.4" strokeLinecap="round" />
          </g>
          <g className="clock-part part-center">
            <circle cx="260" cy="260" r="9" fill="#B8F28B" />
            <circle cx="260" cy="260" r="3" fill="#101712" />
          </g>

          <g className="clock-part part-screws" fill="#B8F28B">
            <circle cx="260" cy="84" r="3" />
            <circle cx="436" cy="260" r="3" />
            <circle cx="260" cy="436" r="3" />
            <circle cx="84" cy="260" r="3" />
          </g>
        </svg>
        <div className="urxo-clock-wordmark">TIME TO TRADE</div>
      </div>
    </div>
  );
}
