"use client";

import { useEffect, useRef } from "react";

type Scene="market"|"history"|"score"|"brand";
type Candle={open:number;high:number;low:number;close:number};
export default function IntroWorld({scene}:{scene:Scene}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const sceneRef=useRef(scene);
  sceneRef.current=scene;
  useEffect(()=>{
    const canvas=ref.current,ctx=canvas?.getContext("2d");if(!canvas||!ctx)return;
    let raf=0,start=0,w=0,h=0,dpr=1,candles:Candle[]=[];
    const resize=()=>{dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);};
    resize();addEventListener("resize",resize);
    fetch("/api/historical/eurusd?timeframe=H1").then(r=>r.ok?r.json():null).then(data=>{
      if(!data?.candles)return;
      candles=data.candles.slice(-120).map((c:Candle)=>({open:c.open,high:c.high,low:c.low,close:c.close}));
    }).catch(()=>{});
    const render=(now:number)=>{
      if(!start)start=now;const t=(now-start)/1000;
      const sceneName=sceneRef.current;
      ctx.fillStyle="#08090A";ctx.fillRect(0,0,w,h);
      const cx=w*.5,cy=h*.52;
      const chartMode=sceneName==="market";
      const yaw=Math.sin(t*.38)*.09+(sceneName==="history"?.12:sceneName==="score"?-.08:0);
      const pitch=chartMode?-.18:sceneName==="history"?.05:-.08;
      const perspective=1100;
      const project=(x:number,y:number,z:number)=>{
        const rx=x*Math.cos(yaw)-z*Math.sin(yaw),rz=x*Math.sin(yaw)+z*Math.cos(yaw);
        const ry=y*Math.cos(pitch)-rz*Math.sin(pitch),depth=perspective+z*Math.cos(pitch)+y*Math.sin(pitch);
        const scale=perspective/Math.max(240,depth);
        return {x:cx+rx*scale,y:cy-ry*scale,scale};
      };
      // Floor grid recedes under the flight path.
      ctx.strokeStyle="#1F2329";ctx.lineWidth=1;ctx.globalAlpha=.72;
      for(let i=-9;i<=9;i++){const a=project(i*105,210,-700),b=project(i*105,210,900);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
      for(let z=-700;z<=900;z+=110){const a=project(-1000,210,z),b=project(1000,210,z);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
      ctx.globalAlpha=1;
      if(chartMode){
        const source=candles.length?candles:Array.from({length:72},(_,i)=>{const o=1.08+Math.sin(i*.32)*.008+i*.00006,c=o+Math.sin(i*1.7)*.003;return {open:o,close:c,high:Math.max(o,c)+.002,low:Math.min(o,c)-.002};});
        const data=source.slice(-72),lo=Math.min(...data.map(c=>c.low)),hi=Math.max(...data.map(c=>c.high)),range=hi-lo||1;
        const drift=(t*18)%36;
        data.forEach((c,i)=>{
          const x=(i-data.length/2)*19+drift,z=(i-data.length/2)*8;
          const norm=(v:number)=>(v-lo)/range;
          const yHigh=170-norm(c.high)*340,yLow=170-norm(c.low)*340,yOpen=170-norm(c.open)*340,yClose=170-norm(c.close)*340;
          const p1=project(x,yHigh,z),p2=project(x,yLow,z),bodyTop=project(x,Math.min(yOpen,yClose),z),bodyBottom=project(x,Math.max(yOpen,yClose),z);
          const up=c.close>=c.open,color=up?"#00C875":"#F04438";
          ctx.strokeStyle=color;ctx.lineWidth=Math.max(1.1,2.1*bodyTop.scale);ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.stroke();
          ctx.fillStyle=color;const bw=Math.max(4,11*bodyTop.scale),bh=Math.max(3,Math.abs(bodyBottom.y-bodyTop.y));ctx.fillRect(bodyTop.x-bw/2,bodyTop.y,bw,bh);
        });
      }else{
        // A timeline rail / points ledger / brand portal occupies the camera's focus in each later shot.
        const color=sceneName==="score"?"#00C875":"#59636E";
        ctx.strokeStyle=color;ctx.lineWidth=2;
        const railY=sceneName==="history"?cy:cy+20;
        ctx.beginPath();ctx.moveTo(w*.16,railY);ctx.lineTo(w*.84,railY);ctx.stroke();
        for(let i=0;i<9;i++){const x=w*.16+i*w*.68/8;ctx.beginPath();ctx.moveTo(x,railY-14);ctx.lineTo(x,railY+14);ctx.stroke();}
        if(sceneName==="brand"){
          ctx.strokeStyle="#59636E";ctx.lineWidth=2;ctx.strokeRect(w*.23,h*.22,w*.54,h*.56);
        }
      }
      // Camera flight: continuous easing and parallax across scene landmarks.
      const target=sceneName==="market"?-.08:sceneName==="history"?.12:sceneName==="score"?-.08:0;
      ctx.globalAlpha=.16;ctx.strokeStyle="#7A828E";ctx.lineWidth=1;
      for(let i=0;i<18;i++){const x=(i*137+t*34)%w;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+(x-cx)*.035,h);ctx.stroke();}
      ctx.globalAlpha=1;
      ctx.strokeStyle="#7A828E55";ctx.beginPath();ctx.moveTo(cx-10,cy);ctx.lineTo(cx+10,cy);ctx.moveTo(cx,cy-10);ctx.lineTo(cx,cy+10);ctx.stroke();
      void target;
      raf=requestAnimationFrame(render);
    };
    raf=requestAnimationFrame(render);
    return()=>{cancelAnimationFrame(raf);removeEventListener("resize",resize);};
  },[]);
  return <canvas ref={ref} className="intro-world-canvas" aria-hidden="true"/>;
}
