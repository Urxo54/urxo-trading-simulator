"use client";

import { useEffect, useRef } from "react";

type V3 = { x:number; y:number; z:number };
type Segment = { a:V3; b:V3; color:string; width:number };

export default function IntroWorld() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas=ref.current;
    const ctx=canvas?.getContext("2d");
    if(!canvas||!ctx) return;
    let raf=0, start=0, w=0, h=0, dpr=1;
    const resize=()=>{dpr=Math.min(window.devicePixelRatio||1,2);w=window.innerWidth;h=window.innerHeight;canvas.width=w*dpr;canvas.height=h*dpr;canvas.style.width=w+"px";canvas.style.height=h+"px";ctx.setTransform(dpr,0,0,dpr,0,0)};
    resize();window.addEventListener("resize",resize);
    const line=(a:V3,b:V3,color="#26313a",width=1)=>({a,b,color,width});
    const project=(p:V3,c:V3,yaw:number,pitch:number)=>{
      let x=p.x-c.x,z=p.z-c.z,y=p.y-c.y;
      const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
      const rx=x*cy-z*sy,rz=x*sy+z*cy,ry=y*cp-rz*sp,zz=y*sp+rz*cp;
      const focal=Math.min(w,h)*.92,depth=zz+680;
      if(depth<20)return null;
      return {x:w/2+rx*focal/depth,y:h*.51-ry*focal/depth,scale:focal/depth,depth};
    };
    const drawSeg=(s:Segment,c:V3,yaw:number,pitch:number)=>{
      const a=project(s.a,c,yaw,pitch),b=project(s.b,c,yaw,pitch);if(!a||!b)return;
      ctx!.strokeStyle=s.color;ctx!.lineWidth=Math.max(.55,s.width*(a.scale+b.scale)*.5);ctx!.beginPath();ctx!.moveTo(a.x,a.y);ctx!.lineTo(b.x,b.y);ctx!.stroke();
    };
    const world:Segment[]=[];
    // Endless floor grid, converging into the flight path.
    for(let z=-700;z<3900;z+=130){world.push(line({x:-1300,y:-230,z},{x:1300,y:-230,z},"#202a32",.7))}
    for(let x=-1300;x<=1300;x+=130)world.push(line({x,y:-230,z:-700},{x,y:-230,z:3900},"#1a242c",.7));
    // A real 3D candlestick field: separate high/low wicks and solid-looking bodies,
    // with alternating bullish/bearish candles at different depths.
    for(let i=0;i<64;i++){
      const x=-520+(i%16)*69;
      const z=-90+Math.floor(i/16)*205;
      const base=-225;
      const wave=Math.sin(i*1.71)*58+Math.cos(i*.43)*36;
      const open=base+95+wave;
      const close=open+(Math.sin(i*2.37)*58);
      const high=Math.max(open,close)+24+(i%5)*8;
      const low=Math.min(open,close)-22-(i%4)*7;
      const color=close>=open?"#00e08a":"#ff5148";
      world.push(line({x,y:low,z},{x,y:high,z},color,1.35));
      world.push(line({x:x-10,y:open,z},{x:x+10,y:open,z},color,1));
      world.push(line({x,y:open,z},{x,y:close,z},color,11));
      // Fine edge highlights give each body a readable rectangular silhouette.
      world.push(line({x:x-10,y:Math.min(open,close),z},{x:x+10,y:Math.min(open,close),z},color,1.1));
      world.push(line({x:x-10,y:Math.max(open,close),z},{x:x+10,y:Math.max(open,close),z},color,1.1));
    }
    // Historical timeline: a huge floating instrument rail.
    for(let i=0;i<9;i++){
      const x=-500+i*125,z=820;
      world.push(line({x,y:-30,z},{x,y:175,z},"#35434e",1));
      world.push(line({x,y:175,z},{x:x+5,y:175,z},"#00c875",2));
    }
    world.push(line({x:-570,y:55,z:820},{x:570,y:55,z:820},"#00c875",2));
    // Floating market data frames at different depths.
    for(let k=0;k<8;k++){
      const z=1060+k*38,x=-430+(k%2)*860,y=100+(k%3)*65;
      const ww=170,hh=90;
      world.push(line({x,y,z},{x:x+ww,y,z},"#34414b",1),line({x:x+ww,y,z},{x:x+ww,y:y+hh,z},"#34414b",1),line({x:x+ww,y:y+hh,z},{x,y:y+hh,z},"#34414b",1),line({x,y:y+hh,z},{x,y,z},"#34414b",1));
      for(let j=0;j<5;j++)world.push(line({x:x+16+j*28,y:y+14,z:z-3},{x:x+16+j*28,y:y+25+(j*19)%48,z:z-3},j%3===0?"#f04438":"#00c875",2));
    }
    // Trade result architecture, crossed by a luminous price path.
    for(let i=0;i<24;i++){
      const x=-470+i*40,y=-60+Math.sin(i*.72)*95,z=1900+i*4;
      world.push(line({x,y,z},{x:x+40,y:-60+Math.sin((i+1)*.72)*95,z:z+4},"#00c875",2.4));
      world.push(line({x,y:-220,z},{x,y:y,z},"#27333c",.8));
    }
    for(let i=0;i<7;i++){
      const x=-360+i*120,z=2050,top=80+(i%3)*48;
      world.push(line({x,y:-220,z},{x,y:top,z},"#34434d",1.3));
      world.push(line({x:x-28,y:top,z},{x:x+28,y:top,z},"#00c875",2));
    }
    // Brand reveal: monumental open rectangular portal.
    const z=2920,ww=620,hh=310;
    world.push(line({x:-ww/2,y:-hh/2,z},{x:ww/2,y:-hh/2,z},"#53616b",2),line({x:ww/2,y:-hh/2,z},{x:ww/2,y:hh/2,z},"#53616b",2),line({x:ww/2,y:hh/2,z},{x:-ww/2,y:hh/2,z},"#53616b",2),line({x:-ww/2,y:hh/2,z},{x:-ww/2,y:-hh/2,z},"#53616b",2));
    for(let i=0;i<18;i++)world.push(line({x:-520+i*61,y:-225,z:2800},{x:-520+i*61,y:225,z:2800},"#26323a",.8));
    const render=(now:number)=>{
      if(!start)start=now;const t=(now-start)/1000;
      const duration=28,progress=Math.min(t/duration,1);
      const ease=(v:number)=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
      const zcam=-520+ease(progress)*3440;
      const c={x:Math.sin(t*.75)*42,y:Math.sin(t*.53)*24,z:zcam};
      const yaw=Math.sin(t*.62)*.105 + (progress>.2&&progress<.36?.10:0);
      const pitch=-.12+Math.sin(t*.48)*.045;
      ctx!.clearRect(0,0,w,h);
      const bg=ctx!.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,Math.max(w,h)*.8);bg.addColorStop(0,"#10171d");bg.addColorStop(.55,"#090d11");bg.addColorStop(1,"#070809");ctx!.fillStyle=bg;ctx!.fillRect(0,0,w,h);
      // Render distant geometry first, nearest geometry last.
      const visible=world.map(s=>({s,z:(s.a.z+s.b.z)*.5})).filter(o=>o.z>zcam-500&&o.z<zcam+1150).sort((a,b)=>b.z-a.z);
      for(const o of visible)drawSeg(o.s,c,yaw,pitch);
      // Camera streaks create real forward parallax.
      const phase=(t*260)%h;
      ctx!.globalAlpha=.18;ctx!.strokeStyle="#5c7483";ctx!.lineWidth=1;
      for(let i=0;i<22;i++){const x=(i*97)%w;ctx!.beginPath();ctx!.moveTo(x,((i*73+phase)%h));ctx!.lineTo(x+(x-w/2)*.08,((i*73+phase)%h)+38);ctx!.stroke()}
      ctx!.globalAlpha=1;
      // HUD reticle and subtle vignette.
      ctx!.strokeStyle="#71818b55";ctx!.lineWidth=1;ctx!.beginPath();ctx!.moveTo(w/2-13,h/2);ctx!.lineTo(w/2+13,h/2);ctx!.moveTo(w/2,h/2-13);ctx!.lineTo(w/2,h/2+13);ctx!.stroke();
      const vignette=ctx!.createRadialGradient(w/2,h/2,Math.min(w,h)*.25,w/2,h/2,Math.max(w,h)*.72);vignette.addColorStop(0,"transparent");vignette.addColorStop(1,"#030506cc");ctx!.fillStyle=vignette;ctx!.fillRect(0,0,w,h);
      raf=requestAnimationFrame(render);
    };
    raf=requestAnimationFrame(render);
    return()=>{cancelAnimationFrame(raf);window.removeEventListener("resize",resize)};
  },[]);
  return <canvas ref={ref} className="intro-world-canvas" aria-hidden="true"/>;
}
