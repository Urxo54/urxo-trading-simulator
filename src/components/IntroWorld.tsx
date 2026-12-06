"use client";

import { useEffect, useRef } from "react";

type Scene="market"|"history"|"score"|"brand";
type Candle={open:number;high:number;low:number;close:number};

export default function IntroWorld({scene}:{scene:Scene}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const sceneRef=useRef(scene);
  useEffect(()=>{sceneRef.current=scene;},[scene]);

  useEffect(()=>{
    const canvas=ref.current,ctx=canvas?.getContext("2d");
    if(!canvas||!ctx)return;
    let raf=0,w=0,h=0,dpr=1,candles:Candle[]=[];
    const camera={x:-180,y:35,z:-1480,yaw:-.34,pitch:-.20,roll:-.025};
    const resize=()=>{
      dpr=Math.min(window.devicePixelRatio||1,2);
      w=window.innerWidth;h=window.innerHeight;
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      canvas.style.width=w+"px";canvas.style.height=h+"px";
      ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    resize();window.addEventListener("resize",resize);
    const controller=new AbortController();
    fetch("/api/historical/eurusd?timeframe=H1",{signal:controller.signal})
      .then(r=>r.ok?r.json():null)
      .then(data=>{if(Array.isArray(data?.candles))candles=data.candles.slice(-110);})
      .catch(()=>{});

    const project=(x:number,y:number,z:number)=>{
      const dx=x-camera.x,dy=y-camera.y,dz=z-camera.z;
      const rx=dx*Math.cos(camera.yaw)-dz*Math.sin(camera.yaw);
      const rz=dx*Math.sin(camera.yaw)+dz*Math.cos(camera.yaw);
      const ry=dy*Math.cos(camera.pitch)-rz*Math.sin(camera.pitch);
      const depth=1450+rz*Math.cos(camera.pitch)+dy*Math.sin(camera.pitch);
      const scale=1450/Math.max(90,depth);
      const sx=rx*scale,sy=-ry*scale;
      const cr=Math.cos(camera.roll),sr=Math.sin(camera.roll);
      return {x:w*.5+sx*cr-sy*sr,y:h*.51+sx*sr+sy*cr,scale};
    };
    const segment=(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number},color:string,width=1)=>{
      const p=project(a.x,a.y,a.z),q=project(b.x,b.y,b.z);
      if(p.scale<=0||q.scale<=0)return;
      ctx.strokeStyle=color;ctx.lineWidth=Math.max(.45,width*(p.scale+q.scale)*.5);
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
    };
    const render=(now:number)=>{
      const active=sceneRef.current;
      const targets:Record<Scene,{x:number;y:number;z:number;yaw:number;pitch:number;roll:number}>={
        market:{x:0,y:0,z:-620,yaw:-.12,pitch:-.13,roll:0},
        history:{x:95,y:45,z:650,yaw:.16,pitch:-.08,roll:.018},
        score:{x:-90,y:-35,z:1900,yaw:-.13,pitch:-.11,roll:-.012},
        brand:{x:0,y:0,z:3150,yaw:0,pitch:0,roll:0}
      };
      const target=targets[active];
      const ease=.026;
      camera.x+=(target.x-camera.x)*ease;
      camera.y+=(target.y-camera.y)*ease;
      camera.z+=(target.z-camera.z)*ease;
      camera.yaw+=(target.yaw-camera.yaw)*ease;
      camera.pitch+=(target.pitch-camera.pitch)*ease;
      camera.roll+=(target.roll-camera.roll)*ease;
      // Subtle handheld crane drift continues even while the camera is travelling.
      camera.x+=Math.sin(now*.00042)*.34;
      camera.y+=Math.sin(now*.00031)*.22;
      ctx.fillStyle="#08090A";ctx.fillRect(0,0,w,h);

      // Perspective floor and long vanishing-point rails make forward travel legible.
      for(let z=-900;z<4300;z+=105)segment({x:-1650,y:-250,z},{x:1650,y:-250,z},"#242a32",.9);
      for(let x=-1650;x<=1650;x+=115)segment({x,y:-250,z:-900},{x,y:-250,z:4300},"#1b222a",.8);
      segment({x:-1650,y:-250,z:-900},{x:0,y:-250,z:4300},"#343d48",1.3);
      segment({x:1650,y:-250,z:-900},{x:0,y:-250,z:4300},"#343d48",1.3);

      // A spatial field of real EURUSD OHLC candles.
      const data=candles.slice(-100);
      if(data.length){
        const lo=Math.min(...data.map(c=>c.low)),hi=Math.max(...data.map(c=>c.high)),range=hi-lo||1;
        data.forEach((c,i)=>{
          const x=(i-data.length/2)*25,z=(i-data.length/2)*11;
          const yy=(v:number)=>-15+(v-lo)/range*470;
          const high=project(x,yy(c.high),z),low=project(x,yy(c.low),z);
          const open=project(x,yy(c.open),z),close=project(x,yy(c.close),z);
          const color=c.close>=c.open?"#00C875":"#F04438";
          ctx.strokeStyle=color;ctx.lineWidth=Math.max(1.1,2.1*open.scale);
          ctx.beginPath();ctx.moveTo(high.x,high.y);ctx.lineTo(low.x,low.y);ctx.stroke();
          const bw=Math.max(2.5,13*open.scale),top=Math.min(open.y,close.y),bh=Math.max(2,Math.abs(close.y-open.y));
          ctx.fillStyle=color;ctx.fillRect(open.x-bw/2,top,bw,bh);
        });
      }

      // Historical replay control plane.
      const tz=1350,ty=80;
      segment({x:-760,y:ty,z:tz},{x:760,y:ty,z:tz},"#7A828E",2);
      for(let i=0;i<11;i++){const x=-760+i*152;segment({x,y:ty-42,z:tz},{x,y:ty+42,z:tz},"#7A828E",1.4);}
      const cursorX=Math.sin(now/850)*590;
      segment({x:cursorX,y:ty-190,z:tz},{x:cursorX,y:ty+190,z:tz},"#F59E0B",3);

      // Performance ledger and equity path.
      const sz=2600;
      segment({x:-700,y:180,z:sz},{x:700,y:180,z:sz},"#59636E",1.8);
      for(let i=0;i<20;i++){
        const x=-640+i*67,y=80+Math.sin(i*.8)*105;
        segment({x,y:-250,z:sz},{x,y,z:sz},"#26313A",1.1);
        segment({x,y,z:sz},{x:x+34,y:y+Math.sin((i+1)*.8)*105,z:sz+8},i%4===0?"#F04438":"#00C875",2.5);
      }

      // Final monolithic frame.
      const bz=3850,bw=900,bh=510;
      segment({x:-bw/2,y:-bh/2,z:bz},{x:bw/2,y:-bh/2,z:bz},"#7A828E",2.2);
      segment({x:bw/2,y:-bh/2,z:bz},{x:bw/2,y:bh/2,z:bz},"#7A828E",2.2);
      segment({x:bw/2,y:bh/2,z:bz},{x:-bw/2,y:bh/2,z:bz},"#7A828E",2.2);
      segment({x:-bw/2,y:bh/2,z:bz},{x:-bw/2,y:-bh/2,z:bz},"#7A828E",2.2);
      for(let i=0;i<20;i++)segment({x:-700+i*73,y:-bh/2,z:bz-65},{x:-700+i*73,y:bh/2,z:bz-65},"#26313A",.8);

      // Motion streaks intensify with camera travel and recede at the final mark.
      const travel=Math.abs(target.z-camera.z);
      ctx.globalAlpha=Math.min(.24,.06+travel/9000);
      ctx.strokeStyle="#AAB3BE";ctx.lineWidth=1;
      for(let i=0;i<28;i++){
        const x=(i*137+now*(.035+travel*.000008))%w;
        ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+(x-w/2)*.07,h);ctx.stroke();
      }
      ctx.globalAlpha=1;
      raf=window.requestAnimationFrame(render);
    };
    raf=window.requestAnimationFrame(render);
    return()=>{
      controller.abort();window.cancelAnimationFrame(raf);
      window.removeEventListener("resize",resize);
    };
  },[]);

  return <canvas ref={ref} className="intro-world-canvas" aria-hidden="true"/>;
}
