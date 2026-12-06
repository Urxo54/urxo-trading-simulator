"use client";

import { useEffect, useRef } from "react";

type Scene="market"|"history"|"score"|"brand";
type Candle={open:number;high:number;low:number;close:number};
export default function IntroWorld({scene}:{scene:Scene}) {
  const ref=useRef<HTMLCanvasElement>(null),sceneRef=useRef(scene);
  useEffect(()=>{sceneRef.current=scene;},[scene]);
  useEffect(()=>{
    const canvas=ref.current,ctx=canvas?.getContext("2d");if(!canvas||!ctx)return;
    let raf=0,w=0,h=0,dpr=1,candles:Candle[]=[];
    const camera={z:-620,yaw:-.12,pitch:-.13};
    const resize=()=>{dpr=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);};
    resize();addEventListener("resize",resize);
    fetch("/api/historical/eurusd?timeframe=H1").then(r=>r.ok?r.json():null).then(data=>{
      if(data?.candles)candles=data.candles.slice(-100).map((c:Candle)=>({open:c.open,high:c.high,low:c.low,close:c.close}));
    }).catch(()=>{});
    const project=(x:number,y:number,z:number)=>{
      const dz=z-camera.z,rx=x*Math.cos(camera.yaw)-dz*Math.sin(camera.yaw),rz=x*Math.sin(camera.yaw)+dz*Math.cos(camera.yaw);
      const ry=y*Math.cos(camera.pitch)-rz*Math.sin(camera.pitch),depth=1250+rz*Math.cos(camera.pitch)+y*Math.sin(camera.pitch);
      const scale=1250/Math.max(100,depth);
      return {x:w*.5+rx*scale,y:h*.51-ry*scale,scale};
    };
    const segment=(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number},color:string,width=1)=>{
      const p=project(a.x,a.y,a.z),q=project(b.x,b.y,b.z);if(p.scale<=0||q.scale<=0)return;
      ctx.strokeStyle=color;ctx.lineWidth=Math.max(.5,width*(p.scale+q.scale)*.5);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
    };
    const render=()=>{
      const active=sceneRef.current;
      const targets:Record<Scene,{z:number;yaw:number;pitch:number}>={market:{z:-620,yaw:-.12,pitch:-.13},history:{z:650,yaw:.13,pitch:-.04},score:{z:1900,yaw:-.10,pitch:-.08},brand:{z:3150,yaw:0,pitch:0}};
      const target=targets[active];
      camera.z+=(target.z-camera.z)*.035;camera.yaw+=(target.yaw-camera.yaw)*.035;camera.pitch+=(target.pitch-camera.pitch)*.035;
      ctx.fillStyle="#08090A";ctx.fillRect(0,0,w,h);
      // Continuous perspective grid beneath the entire sequence.
      for(let z=-700;z<4100;z+=120){segment({x:-1300,y:-250,z},{x:1300,y:-250,z},"#1F2329",.8);}
      for(let x=-1300;x<=1300;x+=130){segment({x,y:-250,z:-700},{x,y:-250,z:4100},"#1a2027",.7);}
      // Scene 1: a dense, spatial candlestick field built from the repository's OHLC series.
      const source=candles.length?candles:Array.from({length:90},(_,i)=>{const o=1.08+Math.sin(i*.32)*.008+i*.00006,c=o+Math.sin(i*1.7)*.003;return {open:o,close:c,high:Math.max(o,c)+.002,low:Math.min(o,c)-.002};});
      const data=source.slice(-88),lo=Math.min(...data.map(c=>c.low)),hi=Math.max(...data.map(c=>c.high)),range=hi-lo||1;
      data.forEach((c,i)=>{
        const x=(i-data.length/2)*23,z=(i-data.length/2)*7;
        const yy=(v:number)=>-20+(v-lo)/range*420;
        const high=project(x,yy(c.high),z),low=project(x,yy(c.low),z),open=project(x,yy(c.open),z),close=project(x,yy(c.close),z);
        const color=c.close>=c.open?"#00C875":"#F04438";
        ctx.strokeStyle=color;ctx.lineWidth=Math.max(1.2,2.4*open.scale);ctx.beginPath();ctx.moveTo(high.x,high.y);ctx.lineTo(low.x,low.y);ctx.stroke();
        const bw=Math.max(4,12*open.scale),top=Math.min(open.y,close.y),bh=Math.max(3,Math.abs(close.y-open.y));
        ctx.fillStyle=color;ctx.fillRect(open.x-bw/2,top,bw,bh);
      });
      // Scene 2: timeline track, ticks and a moving cursor in its own depth plane.
      const tz=1350,ty=80;
      segment({x:-680,y:ty,z:tz},{x:680,y:ty,z:tz},"#59636E",2);
      for(let i=0;i<9;i++){const x=-680+i*170;segment({x,y:ty-34,z:tz},{x,y:ty+34,z:tz},"#7A828E",1.3);}
      const cursorX=Math.sin(performance.now()/850)*530;
      segment({x:cursorX,y:ty-150,z:tz},{x:cursorX,y:ty+150,z:tz},"#F59E0B",2.4);
      // Scene 3: a spatial points ledger with TP/SL bars and an equity path.
      const sz=2600;
      segment({x:-620,y:180,z:sz},{x:620,y:180,z:sz},"#59636E",1.5);
      for(let i=0;i<18;i++){const x=-570+i*67,y=80+Math.sin(i*.8)*95;segment({x,y:-220,z:sz},{x,y,z:sz},"#26313A",1);segment({x,y,z:sz},{x:x+35,y:y+Math.sin((i+1)*.8)*95,z:sz+5},i%4===0?"#F04438":"#00C875",2.2);}
      // Scene 4: monumental portal around the URXO wordmark.
      const bz=3850,bw=780,bh=440;
      segment({x:-bw/2,y:-bh/2,z:bz},{x:bw/2,y:-bh/2,z:bz},"#59636E",2);
      segment({x:bw/2,y:-bh/2,z:bz},{x:bw/2,y:bh/2,z:bz},"#59636E",2);
      segment({x:bw/2,y:bh/2,z:bz},{x:-bw/2,y:bh/2,z:bz},"#59636E",2);
      segment({x:-bw/2,y:bh/2,z:bz},{x:-bw/2,y:-bh/2,z:bz},"#59636E",2);
      for(let i=0;i<18;i++)segment({x:-620+i*73,y:-bh/2,z:bz-55},{x:-620+i*73,y:bh/2,z:bz-55},"#26313A",.7);
      // Camera parallax streaks reinforce forward movement without glow effects.
      ctx.globalAlpha=.12;ctx.strokeStyle="#7A828E";ctx.lineWidth=1;
      for(let i=0;i<22;i++){const x=(i*113+performance.now()*.018)%w;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+(x-w/2)*.025,h);ctx.stroke();}
      ctx.globalAlpha=1;
      raf=requestAnimationFrame(render);
    };
    raf=requestAnimationFrame(render);
    return()=>{cancelAnimationFrame(raf);removeEventListener("resize",resize);};
  },[]);
  return <canvas ref={ref} className="intro-world-canvas" aria-hidden="true"/>;
}
