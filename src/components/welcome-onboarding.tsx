"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

declare global {
  interface Window {
    THREE?: any;
    gsap?: any;
  }
}

const THREE_CDN = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const GSAP_CDN = "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js";

function loadScript(src: string, globalName: "THREE" | "gsap") {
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
  const closeRef = useRef<(destination?: string) => void>(() => {});

  useEffect(() => {
    if (!visible || !hostRef.current) return;
    let disposed = false;
    let renderer: any;
    let scene: any;
    let camera: any;
    let frame = 0;
    let timeline: any;
    let flightTween: any;
    let fallbackTimer = 0;
    let currentStage = 0;
    let flightProgress = { value: 0.025 };
    let activeCameraPath: any = null;
    let roomHoldTarget: any = null;
    let path: any;
    let resizeHandler: (() => void) | undefined;

    const buildScene = async () => {
      try {
        await Promise.all([loadScript(THREE_CDN, "THREE"), loadScript(GSAP_CDN, "gsap")]);
      } catch {
        // CSS fallback remains animated if a CDN is unavailable.
      }
      if (disposed || !hostRef.current) return;
      const THREE = window.THREE;
      if (THREE) {
        try {
          scene = new THREE.Scene();
          scene.background = new THREE.Color(0x050705);
          scene.fog = new THREE.FogExp2(0x050705, 0.027);
          camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 180);
          camera.position.set(0, 0, 9);
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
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
            new THREE.Vector3(-1.3, 0.65, -160), new THREE.Vector3(0, 0, -250)
          ], false, "catmullrom", 0.45);
          const tunnel = new THREE.Mesh(
            new THREE.TubeGeometry(path, 320, 6.15, 28, false),
            new THREE.MeshBasicMaterial({ color: 0x18240b, side: THREE.BackSide, wireframe: true, transparent: true, opacity: 0.24 })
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

          const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x8fbf24, transparent: true, opacity: 0.22 });
          for (let t = 0.015; t < 0.995; t += 0.018) {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(5.95, 0.012, 4, 72), ringMaterial);
            ring.position.copy(centerAt(t));
            ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangentAt(t));
            scene.add(ring);
          }

          const railMaterial = new THREE.LineBasicMaterial({ color: 0x9dce30, transparent: true, opacity: 0.24 });
          for (let i = 0; i < 16; i++) {
            const points = [];
            for (let step = 0; step <= 160; step++) points.push(radialAt(step / 160, (i / 16) * Math.PI * 2, 5.95));
            scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), railMaterial));
          }

          // Three expanded spatial chambers branch out from the curved transit tunnel.
          const roomStops = [0.255, 0.505, 0.755];
          const roomPaths: any[] = [];
          const roomEntryT = roomStops.map((t) => Math.max(0.02, t - 0.032));
          const roomShellMaterial = new THREE.MeshBasicMaterial({
            color: 0x263713, side: THREE.BackSide, wireframe: true, transparent: true, opacity: 0.19
          });
          const roomRimMaterial = new THREE.MeshBasicMaterial({ color: 0xbfff00, transparent: true, opacity: 0.42 });
          roomStops.forEach((t, index) => {
            const roomCenter = centerAt(t);
            const tangent = tangentAt(t);
            const reference = Math.abs(tangent.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
            const side = new THREE.Vector3().crossVectors(tangent, reference).normalize().multiplyScalar(index % 2 === 0 ? 1 : -1);
            const roomCameraPosition = roomCenter.clone().addScaledVector(side, 8.15);
            roomPaths[index] = new THREE.CatmullRomCurve3([centerAt(Math.max(0.01, t - 0.032)), centerAt(Math.max(0.01, t - 0.014)), roomCenter.clone().addScaledVector(side, 4.2), roomCameraPosition], false, "catmullrom", 0.55);
            roomPaths[index].userData = { target: roomCenter.clone().addScaledVector(tangent, 1.8) };
            const chamber = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 19, 40, 1, true), roomShellMaterial);
            chamber.position.copy(roomCenter);
            chamber.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
            scene.add(chamber);
            [-9.2, 9.2].forEach((offset, rimIndex) => {
              const rim = new THREE.Mesh(new THREE.TorusGeometry(10.35, 0.045, 5, 96), roomRimMaterial);
              rim.position.copy(roomCenter).addScaledVector(tangent, offset);
              rim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
              scene.add(rim);
            });
            const core = new THREE.Mesh(
              new THREE.TorusGeometry(2.2 + index * 0.25, 0.018, 4, 80),
              new THREE.MeshBasicMaterial({ color: 0xbfff00, transparent: true, opacity: 0.22 })
            );
            core.position.copy(roomCenter).addScaledVector(tangent, -3.2);
            core.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
            scene.add(core);
          });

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

          // A visible terminal bulkhead and luminous portal make the tunnel's end readable.
          const endCenter = centerAt(1);
          const endTangent = tangentAt(1);
          const endCap = new THREE.Mesh(
            new THREE.CircleGeometry(5.98, 96),
            new THREE.MeshBasicMaterial({ color: 0x091006, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
          );
          endCap.position.copy(endCenter);
          endCap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), endTangent);
          scene.add(endCap);
          const endPortal = new THREE.Mesh(
            new THREE.TorusGeometry(5.82, 0.085, 8, 128),
            new THREE.MeshBasicMaterial({ color: 0xbfff00, transparent: true, opacity: 0.78 })
          );
          endPortal.position.copy(endCenter).addScaledVector(endTangent, -0.12);
          endPortal.quaternion.copy(endCap.quaternion);
          scene.add(endPortal);
          const endGlow = new THREE.PointLight(0xbfff00, 2.2, 30);
          endGlow.position.copy(endCenter).addScaledVector(endTangent, -4);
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
          const render = () => {
            if (disposed) return;
            const t = Math.max(0, Math.min(1, flightProgress.value));
            const now = performance.now();
            if (activeCameraPath) {
              camera.position.copy(activeCameraPath.getPointAt(activeCameraPath.progress ?? 1));
              if (flyingRef.current) lookTarget.copy(activeCameraPath.getPointAt(Math.min(1, (activeCameraPath.progress ?? 1) + 0.012)));
              else {
                camera.position.add(new THREE.Vector3(Math.sin(now * 0.00042) * 0.035, Math.sin(now * 0.00063) * 0.025, 0));
                lookTarget.copy(roomHoldTarget || activeCameraPath.userData.target);
                lookTarget.x += Math.sin(now * 0.00055) * 0.045;
                lookTarget.y += Math.sin(now * 0.0007) * 0.025;
              }
            } else {
              camera.position.copy(path.getPointAt(t));
              lookTarget.copy(path.getPointAt(Math.min(1, t + 0.012)));
              if (!flyingRef.current && currentStage === 3) {
                camera.position.x += Math.sin(now * 0.00042) * 0.035;
                camera.position.y += Math.sin(now * 0.00063) * 0.025;
                lookTarget.x += Math.sin(now * 0.00055) * 0.045;
                lookTarget.y += Math.sin(now * 0.0007) * 0.025;
              }
            }
            camera.up.set(0, 1, 0);
            camera.lookAt(lookTarget);
            camera.rotation.z = Math.sin(now * 0.00048) * (flyingRef.current ? 0.0015 : 0.004);
            const breath = 0.5 + 0.5 * Math.sin(performance.now() * 0.00072);
            ambient.intensity = 1.05 + breath * 0.42;
            endGlow.intensity = 1.55 + breath * 1.05;
            renderer.render(scene, camera);
            frame = requestAnimationFrame(render);
          };
          frame = requestAnimationFrame(render);

          const moveAlongTunnel = (target: number, duration: number, done: () => void) => {
            activeCameraPath = null;
            flightTween = window.gsap.to(flightProgress, { value: target, duration, ease: "power2.inOut", onComplete: done });
          };
          const enterRoom = (index: number) => {
            const curve: any = roomPaths[index];
            activeCameraPath = curve; curve.progress = 0; roomHoldTarget = curve.userData.target;
            flightTween = window.gsap.to(curve, { progress: 1, duration: 1.75, ease: "power2.inOut", onComplete: () => {
              currentStage = index; setStage(index); setFlying(false);
            }});
          };
          const arriveAtLogo = () => moveAlongTunnel(0.965, 2.8, () => {
            currentStage = 3; setStage(3); setFinalReady(true); setFlying(false);
          });
          const leaveRoomAndContinue = () => {
            const oldStage = currentStage, curve: any = roomPaths[currentStage];
            setFlying(true); curve.progress = 1;
            flightTween = window.gsap.to(curve, { progress: 0, duration: 1.55, ease: "power2.inOut", onComplete: () => {
              activeCameraPath = null; flightProgress.value = roomEntryT[oldStage]; roomHoldTarget = null;
              const next = oldStage + 1;
              if (next < 3) moveAlongTunnel(roomEntryT[next], 2.0, () => enterRoom(next));
              else arriveAtLogo();
            }});
          };
          advanceRef.current = () => {
            if (flyingRef.current || currentStage > 3) return;
            if (currentStage === 3) { closeRef.current("/"); return; }
            if (flightTween?.isActive?.()) return;
            setTextFading(true);
            window.setTimeout(() => {
              if (disposed) return;
              setTextFading(false); leaveRoomAndContinue();
            }, 520);
          };
          if (window.gsap) { setFlying(true); moveAlongTunnel(roomEntryT[0], 2.0, () => enterRoom(0)); }
          else { setStage(3); setFinalReady(true); setFlying(false); }
        } catch {
          setStage(3);
          setFinalReady(true);
          setFlying(false);
        }
      } else {
        setStage(3);
        setFinalReady(true);
        setFlying(false);
      }
    };

    void buildScene();
    return () => {
      disposed = true;
      window.clearTimeout(fallbackTimer);
      if (timeline) timeline.kill();
      if (flightTween) flightTween.kill();
      advanceRef.current = () => {};
      cancelAnimationFrame(frame);
      if (resizeHandler) window.removeEventListener("resize", resizeHandler);
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, [visible]);

  const closeIntro = (destination?: string) => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    window.setTimeout(() => {
      setVisible(false);
      if (destination) router.push(destination);
    }, 720);
  };

  closeRef.current = closeIntro;
  flyingRef.current = flying;
  const skip = () => closeIntro();
  const advance = () => advanceRef.current();

  if (!visible) return null;

  return (
    <div ref={hostRef} className={`urxo-motion-intro${closing ? " is-closing" : ""}${finalReady ? " final-ready" : ""}`} aria-label="URXO Trading Simulator intro">
      <div className="urxo-motion-vignette" aria-hidden="true" />
      <div className="urxo-motion-hud" aria-hidden="true">
        <span>URXO / MARKET ENGINE</span><span>LIVE SIMULATION&nbsp;&nbsp;·&nbsp;&nbsp;01</span>
      </div>
      <button className="urxo-motion-skip" type="button" onClick={skip}>SKIP <span>↗</span></button>
      <div key={`${stage}-${flying}`} className={`urxo-motion-feature${stage === 3 || flying ? " is-hidden" : ""}${textFading ? " is-fading" : ""}`}>
        <div className="urxo-motion-feature-kicker">{["01 / TRADING PRACTICE", "02 / HISTORICAL MARKET", "03 / PERFORMANCE ANALYTICS"][stage]}</div>
        <div className="urxo-motion-feature-title">{["Торгуй на движении рынка.", "Реальные исторические данные.", "Анализируй каждое решение."][stage]}</div>
        <div className="urxo-motion-feature-copy">{["Открывай сделки, проверяй точки входа и оттачивай стратегию в безопасной симуляции.", "Изучай поведение EUR/USD, золота и NAS100 на исторических котировках.", "Отслеживай сделки, процент побед и динамику собственного торгового результата."][stage]}</div>
        {!flying && <div className="urxo-motion-hint">НАЖМИ В ЛЮБОМ МЕСТЕ, ЧТОБЫ ПРОДОЛЖИТЬ</div>}
      </div>
      <div className={`urxo-motion-center${stage === 3 ? " is-visible" : ""}`} aria-hidden="true">
        <div className="urxo-motion-logo">URXO</div>
        <div className="urxo-motion-subtitle">TRADING SIMULATOR</div>
        <div className="urxo-motion-hint urxo-motion-final-hint">НАЖМИ В ЛЮБОМ МЕСТЕ, ЧТОБЫ ВОЙТИ</div>

      </div>
      <button className="urxo-motion-hitarea" type="button" onClick={advance} aria-label={stage === 3 ? "Войти в дашборд" : "Перейти к следующей функции"} disabled={flying} />
      <div className="urxo-motion-bottom" aria-hidden="true"><span>MARKET DATA STREAM</span><span>PRECISION · SPEED · DISCIPLINE</span></div>
      <style jsx global>{`
        .urxo-motion-intro{position:fixed;inset:0;z-index:10000;overflow:hidden;background:#050505;color:#f4f7ef;isolation:isolate;opacity:1;transition:opacity .72s cubic-bezier(.22,1,.36,1)}
        .urxo-motion-intro canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
        .urxo-motion-intro.is-closing{opacity:0;pointer-events:none}
        .urxo-motion-vignette{position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse at center,rgba(112,153,30,.055) 0%,transparent 36%,rgba(0,0,0,.22) 62%,#000 100%),linear-gradient(180deg,rgba(0,0,0,.35),transparent 25%,transparent 72%,rgba(0,0,0,.5));animation:urxo-bg-breathe 5.8s ease-in-out infinite alternate}@keyframes urxo-bg-breathe{0%{opacity:.68;transform:scale(1)}100%{opacity:1;transform:scale(1.055)}}
        .urxo-motion-hud,.urxo-motion-bottom{position:absolute;z-index:3;left:clamp(18px,4vw,54px);right:clamp(18px,4vw,54px);display:flex;justify-content:space-between;gap:16px;color:rgba(207,229,177,.55);font:10px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.18em}
        .urxo-motion-hud{top:clamp(18px,4vh,36px);padding-right:112px}.urxo-motion-bottom{bottom:clamp(18px,4vh,36px);color:rgba(207,229,177,.4)}
        .urxo-motion-skip{position:absolute;z-index:5;top:clamp(14px,3vh,28px);right:clamp(18px,4vw,54px);display:flex;align-items:center;gap:18px;padding:10px 15px;border:1px solid rgba(191,255,0,.35);border-radius:3px;background:rgba(4,8,2,.52);color:#d8e6c6;font:10px ui-monospace,monospace;letter-spacing:.2em;transition:background .2s,border-color .2s}
        .urxo-motion-skip:hover{background:rgba(191,255,0,.12);border-color:#bfff00}.urxo-motion-skip span{color:#bfff00;font-size:15px}
        .urxo-motion-center{position:absolute;z-index:3;left:50%;top:50%;display:grid;justify-items:center;transform:translate(-50%,-50%);pointer-events:none;width:100%;opacity:0;transition:opacity .9s ease}.urxo-motion-center.is-visible{opacity:1}
        .urxo-motion-feature{position:absolute;z-index:4;left:50%;top:50%;bottom:auto;transform:translate(-50%,-50%);width:min(720px,calc(100% - 44px));padding:clamp(22px,4vw,48px);text-align:center;display:flex;flex-direction:column;align-items:center;pointer-events:none;animation:urxo-feature-in .8s cubic-bezier(.16,1,.3,1) both;background:radial-gradient(ellipse at center,rgba(4,9,2,.52),rgba(4,9,2,.12) 68%,transparent 100%);}.urxo-motion-feature.is-hidden{opacity:0;visibility:hidden;transition:opacity .55s,visibility .55s}.urxo-motion-feature.is-fading{opacity:0;filter:blur(10px);transform:translate(-50%,-54%);transition:opacity .48s ease,filter .48s ease,transform .48s ease}.urxo-motion-feature-kicker{color:#bfff00;font:10px ui-monospace,monospace;letter-spacing:.24em;margin-bottom:16px}.urxo-motion-feature-title{font:600 clamp(28px,4.4vw,54px)/1.02 Inter,Arial,sans-serif;letter-spacing:-.055em;color:#f4f7ef;text-shadow:0 2px 30px #000}.urxo-motion-feature-copy{max-width:540px;margin:14px auto 0;color:rgba(230,239,218,.72);font:14px/1.7 Inter,Arial,sans-serif}.urxo-motion-hint{margin:22px auto 0;color:rgba(207,229,177,.48);font:9px ui-monospace,monospace;letter-spacing:.15em;animation:urxo-hint-pulse 2.4s ease-in-out infinite}@keyframes urxo-hint-pulse{0%,100%{opacity:.38}50%{opacity:.9}}.urxo-motion-hitarea{position:absolute;z-index:2;inset:0;width:100%;height:100%;background:transparent;border:0;cursor:pointer}.urxo-motion-hitarea:disabled{cursor:default}@keyframes urxo-feature-in{from{opacity:0;transform:translate(-50%,-46%);filter:blur(8px)}to{opacity:1;transform:translate(-50%,-50%);filter:blur(0)}}
        .urxo-motion-feature button{position:relative;z-index:6}
        .urxo-motion-logo{opacity:0;transform:scale(.82);filter:blur(14px);transition:opacity .85s ease,transform .85s cubic-bezier(.16,1,.3,1),filter .85s ease;color:#f2f5ed;font:600 clamp(68px,13vw,156px)/.9 Inter,Arial,sans-serif;letter-spacing:-.09em;text-shadow:0 0 18px rgba(191,255,0,.38),0 0 64px rgba(191,255,0,.2)}
        .urxo-motion-logo:after{content:"";display:block;width:72%;height:2px;margin:17px auto 0;background:linear-gradient(90deg,transparent,#bfff00,transparent);box-shadow:0 0 18px #bfff00}
        .urxo-motion-subtitle{opacity:0;transition:opacity .7s ease,transform .7s ease;margin-top:22px;color:#c9ef8a;font:600 11px/1.2 ui-monospace,monospace;letter-spacing:.32em}
        .urxo-motion-dashboard{pointer-events:auto;display:flex;align-items:center;gap:26px;margin-top:34px;padding:15px 22px;opacity:0;transform:translateY(14px) scale(.96);border:1px solid rgba(191,255,0,.62);border-radius:3px;background:linear-gradient(110deg,rgba(191,255,0,.16),rgba(191,255,0,.045));color:#efffd1;font:600 10px/1 ui-monospace,monospace;letter-spacing:.2em;box-shadow:0 0 28px rgba(191,255,0,.13),inset 0 0 18px rgba(191,255,0,.05);transition:background .25s,border-color .25s,box-shadow .25s,opacity .7s,transform .7s}
        .urxo-motion-dashboard:hover{background:rgba(191,255,0,.22);border-color:#d6ff66;box-shadow:0 0 42px rgba(191,255,0,.3)}
        .urxo-motion-dashboard-arrow{color:#bfff00;font-size:18px}
        .urxo-motion-center.is-visible .urxo-motion-logo{opacity:1;transform:scale(1);filter:blur(0)}
        .urxo-motion-center.is-visible .urxo-motion-subtitle{opacity:.82}.urxo-motion-center.is-visible .urxo-motion-final-hint{opacity:.72}
        .urxo-motion-center.is-visible .urxo-motion-dashboard{opacity:1;transform:translateY(0) scale(1)}
        @media(max-width:640px){.urxo-motion-hud span:last-child,.urxo-motion-bottom span:first-child{display:none}.urxo-motion-hud,.urxo-motion-bottom{font-size:8px}.urxo-motion-subtitle{font-size:9px}.urxo-motion-logo{font-size:clamp(66px,19vw,112px)}.urxo-motion-dashboard{margin-top:27px;padding:14px 17px;font-size:9px}.urxo-motion-feature{width:calc(100% - 28px);padding:18px 12px}.urxo-motion-feature-copy{font-size:12px}.urxo-motion-feature-title{font-size:clamp(29px,8vw,42px)}}
        @media(prefers-reduced-motion:reduce){.urxo-motion-intro{transition-duration:.25s}}
      `}</style>
    </div>
  );
}
