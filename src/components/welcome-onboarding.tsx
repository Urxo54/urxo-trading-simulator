"use client";

/* Three.js is loaded dynamically from a CDN, so its runtime API has no local type declarations. */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

declare global {
  interface Window {
    THREE?: any;
  }
}

const THREE_CDN = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";

function loadScript(src: string, globalName: "THREE") {
  return new Promise<void>((resolve, reject) => {
    if (window[globalName]) return resolve();
    const existing = document.querySelector<HTMLScriptElement>(`script[data-urxo-src="${src}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Script load failed")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.dataset.urxoSrc = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Script load failed"));
    document.head.appendChild(script);
  });
}

export default function WelcomeOnboarding() {
  const router = useRouter();
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);
  const [finalReady, setFinalReady] = useState(false);
  const [stage, setStage] = useState(0);
  const [flying, setFlying] = useState(true);
  const [textFading, setTextFading] = useState(false);
  const advanceRef = useRef<() => void>(() => {});
  const closingRef = useRef(false);
  const flyingRef = useRef(true);
 
  const closeIntro = useCallback((destination?: string) => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    window.setTimeout(() => {
      setVisible(false);
      // Keep the dashboard hidden until React has committed removal of the intro.
      // Release the pre-paint guard on the next frame to prevent a one-frame flash.
      window.requestAnimationFrame(() => {
        document.documentElement.classList.remove("urxo-intro-pending");
        if (destination) router.push(destination);
      });
    }, 720);
  }, [router]);

  useEffect(() => {
    if (!visible || !hostRef.current) return;
    let disposed = false;
    let renderer: any;
    let scene: any;
    let camera: any;
    let frame = 0;
    let currentStage = 0;
    const flightProgress = { value: 0.025 };
    let flightFrame = 0;
    let advanceTimer = 0;
    let path: any;
    let resizeHandler: (() => void) | undefined;

    const featureStops = [0.225, 0.475, 0.725, 0.86];
    const moveToFeature = (index: number) => {
      const start = flightProgress.value;
      const target = featureStops[index];
      const startedAt = performance.now();
      const duration = index === 0 ? 5200 : 4100;
      setFlying(true);
      flyingRef.current = true;

      const tick = (now: number) => {
        if (disposed) return;
        const progress = Math.min(1, (now - startedAt) / duration);
        const eased = progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        flightProgress.value = start + (target - start) * eased;

        if (progress < 1) {
          flightFrame = requestAnimationFrame(tick);
          return;
        }

        flightFrame = 0;
        currentStage = index;
        setStage(index);
        setTextFading(false);
        flyingRef.current = false;
        setFlying(false);
        if (index === 3) setFinalReady(true);
      };

      flightFrame = requestAnimationFrame(tick);
    };

    const installAdvanceHandler = () => {
      advanceRef.current = () => {
        if (flyingRef.current || currentStage > 3) return;
        if (currentStage === 3) {
          closeIntro("/");
          return;
        }
        setTextFading(true);
        window.clearTimeout(advanceTimer);
        advanceTimer = window.setTimeout(() => {
          if (!disposed) moveToFeature(currentStage + 1);
        }, 420);
      };
    };

    const buildScene = () => {
      // The intro timeline starts immediately. Three.js is an optional visual enhancement.
      installAdvanceHandler();
      moveToFeature(0);
      void loadScript(THREE_CDN, "THREE").then(() => {
        if (disposed || !hostRef.current || !window.THREE) return;
        const THREE = window.THREE;
        try {
          scene = new THREE.Scene();
          scene.background = null;
          scene.fog = new THREE.FogExp2(0x050705, 0.027);
          camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 180);
          camera.position.set(0, 0, 9);
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
          renderer.setClearColor(0x050705, 0);
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
          renderer.setSize(window.innerWidth, window.innerHeight);
          renderer.outputEncoding = THREE.sRGBEncoding;
          hostRef.current.appendChild(renderer.domElement);

          const lime = new THREE.Color(0xbfff00);
          // A long spline tunnel: the camera follows the same centerline as the environment.
          path = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 10), new THREE.Vector3(-1.7, 0.35, -22),
            new THREE.Vector3(-2.8, 0.8, -48), new THREE.Vector3(1.9, 0.2, -76),
            new THREE.Vector3(2.7, -0.55, -104), new THREE.Vector3(-2.1, -0.2, -132),
            new THREE.Vector3(-1.3, 0.65, -160), new THREE.Vector3(0, 0, -380)
          ], false, "catmullrom", 0.45);
          const tunnel = new THREE.Mesh(
            new THREE.TubeGeometry(path, 320, 6.15, 28, false),
            new THREE.MeshBasicMaterial({ color: 0x18240b, side: THREE.BackSide, wireframe: false, transparent: true, opacity: 0.055 })
          );
          scene.add(tunnel);
          const centerAt = (t: number) => path.getPointAt(Math.max(0, Math.min(1, t)));
          const tangentAt = (t: number) => path.getTangentAt(Math.max(0, Math.min(1, t))).normalize();
          const radialAt = (t: number, angle: number, radius: number) => {
            const tangent = tangentAt(t);
            const reference = Math.abs(tangent.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
            const side = new THREE.Vector3().crossVectors(tangent, reference).normalize();
            const up = new THREE.Vector3().crossVectors(side, tangent).normalize();
            return centerAt(t).addScaledVector(side, Math.cos(angle) * radius).addScaledVector(up, Math.sin(angle) * radius);
          };

          const railMaterial = new THREE.LineBasicMaterial({ color: 0x9dce30, transparent: true, opacity: 0.24 });
          for (let i = 0; i < 16; i++) {
            const points = [];
            for (let step = 0; step <= 160; step++) points.push(radialAt(step / 160, (i / 16) * Math.PI * 2, 5.95));
            scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), railMaterial));
          }

          // Feature moments are staged directly along the central tunnel; no side rooms.

                    const candleGroup = new THREE.Group();
          const wickMat = new THREE.MeshBasicMaterial({ color: 0xcaff65, transparent: true, opacity: 0.72 });
          const upMat = new THREE.MeshBasicMaterial({ color: 0xbfff00, emissive: 0x354d00 });
          const downMat = new THREE.MeshBasicMaterial({ color: 0xc9d2bd, transparent: true, opacity: 0.68 });
          for (let i = 0; i < 360; i++) {
            const angle = Math.random() * Math.PI * 2;
            const t = 0.025 + Math.random() * 0.94;
            const position = radialAt(t, angle, 5.55 + Math.random() * 0.08);
            const h = 0.22 + Math.random() * 0.95;
            const wick = new THREE.Mesh(new THREE.BoxGeometry(0.025, h * 1.85, 0.035), wickMat);
            wick.position.copy(position);
            wick.lookAt(position.x * 1.5, position.y * 1.5, position.z);
            candleGroup.add(wick);
            const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, h, 0.075), Math.random() > 0.42 ? upMat : downMat);
            body.position.copy(position).add(new THREE.Vector3(0, 0, (Math.random() - 0.5) * 0.06));
            body.lookAt(position.x * 1.5, position.y * 1.5, position.z);
            candleGroup.add(body);
          }
          scene.add(candleGroup);

          // Multiple glowing price traces wrap around the tunnel walls.
          for (let trace = 0; trace < 18; trace++) {
            const points = [];
            const baseAngle = (trace / 18) * Math.PI * 2;
            for (let step = 0; step <= 150; step++) {
              const progress = step / 150;
              const angle = baseAngle + Math.sin(progress * 18 + trace) * 0.12;
              const radius = 5.78 + Math.sin(progress * 31 + trace * 0.8) * 0.16 + Math.sin(progress * 9 + trace) * 0.1;
              points.push(radialAt(progress, angle, radius));
            }
            const traceMaterial = new THREE.LineBasicMaterial({ color: trace % 3 === 0 ? 0xbfff00 : 0x739b2b, transparent: true, opacity: trace % 3 === 0 ? 0.72 : 0.34 });
            scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), traceMaterial));
          }

          // Floating data panes with procedurally drawn market traces.
          for (let p = 0; p < 28; p++) {
            const canvas = document.createElement("canvas");
            canvas.width = 512; canvas.height = 256;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.fillStyle = "rgba(5,10,5,.68)";
              ctx.fillRect(0, 0, 512, 256);
              ctx.strokeStyle = "rgba(190,255,0,.13)";
              ctx.lineWidth = 1;
              for (let x = 0; x < 512; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke(); }
              for (let y = 0; y < 256; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
              ctx.strokeStyle = "#bfff00"; ctx.lineWidth = 3; ctx.beginPath();
              for (let x = 0; x < 512; x += 8) {
                const y = 128 + Math.sin(x * 0.027 + p) * 34 + Math.sin(x * 0.009 + p * 2) * 48 + (Math.random() - 0.5) * 12;
                if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
              }
              ctx.stroke();
              ctx.fillStyle = "rgba(210,255,160,.8)";
              ctx.font = "16px monospace";
              ctx.fillText(["BTC/USD  +2.48%", "EUR/USD  1.0842", "MARKET FLOW", "VOL  84.6K"][p % 4], 20, 28);
            }
            const texture = new THREE.CanvasTexture(canvas);
            const pane = new THREE.Mesh(
              new THREE.PlaneGeometry(3.1, 1.55),
              new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
            );
            const angle = (p / 28) * Math.PI * 2 + (Math.floor(p / 7) % 2) * 0.12;
            const radius = 5.42;
            pane.position.copy(radialAt(0.035 + (p / 28) * 0.92, angle, radius));
            pane.lookAt(centerAt(0.035 + (p / 28) * 0.92));
            scene.add(pane);
          }

          // Open continuation: no end wall or portal behind the final logo.
          const endGlow = new THREE.PointLight(0xbfff00, 1.8, 34);
          endGlow.position.copy(centerAt(0.84));
          scene.add(endGlow);

          const particleCount = 1100;
          const positions = new Float32Array(particleCount * 3);
          for (let i = 0; i < particleCount; i++) {
            const a = Math.random() * Math.PI * 2;
            const r = 1 + Math.random() * 5.3;
            const pos = radialAt(0.02 + Math.random() * 0.96, a, r);
            positions[i * 3] = pos.x;
            positions[i * 3 + 1] = pos.y;
            positions[i * 3 + 2] = pos.z;
          }
          const particleGeometry = new THREE.BufferGeometry();
          particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
          scene.add(new THREE.Points(particleGeometry, new THREE.PointsMaterial({ color: lime, size: 0.035, transparent: true, opacity: 0.7 })));

          const ambient = new THREE.PointLight(0xbfff00, 1.3, 35);
          ambient.position.set(0, 0, -42);
          scene.add(ambient);

          resizeHandler = () => {
            if (!camera || !renderer) return;
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.fov = window.innerWidth < 640 ? 82 : 72;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
          };
          window.addEventListener("resize", resizeHandler);

          const lookTarget = new THREE.Vector3();
          const cameraForward = new THREE.Vector3();
          const cameraUp = new THREE.Vector3();
          const worldUp = new THREE.Vector3(0, 1, 0);
          const render = () => {
            if (disposed) return;
            const t = Math.max(0, Math.min(1, flightProgress.value));
            const now = performance.now();
            camera.position.copy(path.getPointAt(t));
            cameraForward.copy(path.getTangentAt(t)).normalize();
            lookTarget.copy(path.getPointAt(Math.min(1, t + 0.014)));
            if (!flyingRef.current && currentStage === 3) {
              const breathe = now * 0.00045;
              camera.position.y += Math.sin(breathe) * 0.008;
            }
            // Keep the camera's up axis perpendicular to the tunnel direction.
            // A fixed world-up vector can cause sudden roll changes on curved spline sections.
            cameraUp.copy(worldUp).addScaledVector(cameraForward, -worldUp.dot(cameraForward));
            if (cameraUp.lengthSq() < 0.0001) cameraUp.set(1, 0, 0);
            camera.up.copy(cameraUp.normalize());
            camera.lookAt(lookTarget);
            const breath = 0.5 + 0.5 * Math.sin(now * 0.00072);
            ambient.intensity = 1.05 + breath * 0.42;
            endGlow.intensity = 1.55 + breath * 1.05;
            renderer.render(scene, camera);
            frame = requestAnimationFrame(render);
          };
          frame = requestAnimationFrame(render);
        } catch {
          // The CSS tunnel remains active if WebGL setup fails.
          if (renderer) {
            renderer.dispose();
            renderer.domElement.remove();
            renderer = undefined;
          }
        }
      }).catch(() => {
        // Keep the immediate CSS intro running when the CDN is unavailable.
      });
    };

    void buildScene();
    return () => {
      disposed = true;
      window.clearTimeout(advanceTimer);
      advanceRef.current = () => {};
      cancelAnimationFrame(frame);
      cancelAnimationFrame(flightFrame);
      if (resizeHandler) window.removeEventListener("resize", resizeHandler);
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, [visible, closeIntro]);

  const skip = () => closeIntro();
  const advance = () => advanceRef.current();

  if (!visible) return null;

  return (
    <div ref={hostRef} className={`urxo-motion-intro${closing ? " is-closing" : ""}${finalReady ? " final-ready" : ""}`} aria-label="URXO Trading Simulator intro" style={{ position: "fixed", inset: 0, zIndex: 2147483647, overflow: "hidden", background: "radial-gradient(ellipse at 50% 48%, #101a0a 0%, #080d06 42%, #030403 100%)", color: "#f4f7ef", isolation: "isolate", opacity: closing ? 0 : 1, pointerEvents: closing ? "none" : "auto" }}>
      <div className="urxo-motion-vignette" aria-hidden="true" />
      <button className="urxo-motion-skip" type="button" onClick={skip}>SKIP <span>↗</span></button>
      {!flying && stage < 3 && (
      <div key={stage} className={`urxo-motion-feature${textFading ? " is-fading" : ""}`}>
        <div className="urxo-motion-feature-kicker">{["01 / TRADING PRACTICE", "02 / HISTORICAL MARKET", "03 / PERFORMANCE ANALYTICS"][stage]}</div>
        <div className="urxo-motion-feature-title">{["Торгуй на движении рынка.", "Реальные исторические данные.", "Анализируй каждое решение."][stage]}</div>
        <div className="urxo-motion-feature-copy">{["Открывай сделки, проверяй точки входа и оттачивай стратегию в безопасной симуляции.", "Изучай поведение EUR/USD, золота и NAS100 на исторических котировках.", "Отслеживай сделки, процент побед и динамику собственного торгового результата."][stage]}</div>
        {!flying && <div className="urxo-motion-hint">НАЖМИ В ЛЮБОМ МЕСТЕ, ЧТОБЫ ПРОДОЛЖИТЬ</div>}
      </div>
      )}
      <div className={`urxo-motion-center${stage === 3 ? " is-visible" : ""}`}>
        <div className="urxo-motion-logo">URXO</div>
        <div className="urxo-motion-subtitle">TRADING SIMULATOR</div>
        <div className="urxo-motion-hint urxo-motion-final-hint">ТВОЯ ТОРГОВАЯ СРЕДА ГОТОВА</div>
        <button className="urxo-motion-dashboard" type="button" onClick={() => closeIntro("/")}>
          <span>ОТКРЫТЬ ДАШБОРД</span><span className="urxo-motion-dashboard-arrow">↗</span>
        </button>
      </div>
      <button className="urxo-motion-hitarea" type="button" onClick={advance} aria-label={stage === 3 ? "Войти в дашборд" : "Перейти к следующей функции"} disabled={flying || stage === 3} />

    </div>
  );
}
