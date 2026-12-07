"use client";

import { useEffect, useRef } from "react";

type Scene="market"|"history"|"score"|"brand";
type Candle={open:number;high:number;low:number;close:number};

type V3=[number,number,number];
type Color=[number,number,number];
type Vertex={p:V3;c:Color};

const GREEN:Color=[0,0.78,0.46], RED:Color=[0.94,0.26,0.22], WHITE:Color=[0.72,0.76,0.81], GRID:Color=[0.105,0.125,0.15], AMBER:Color=[0.96,0.62,0.05];
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const smooth=(t:number)=>t*t*(3-2*t);
const sub=(a:V3,b:V3):V3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a:V3,b:V3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:V3,b:V3):V3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=(a:V3):V3=>{const n=Math.hypot(...a)||1;return[a[0]/n,a[1]/n,a[2]/n];};

function lookAt(eye:V3,target:V3):Float32Array{
  const z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
function perspective(fov:number,aspect:number,near:number,far:number):Float32Array{
  const f=1/Math.tan(fov/2),nf=1/(near-far);
  return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);
}
function multiply(a:Float32Array,b:Float32Array):Float32Array{
  const out=new Float32Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)out[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
  return out;
}

export default function IntroWorld({scene}:{scene:Scene}) {
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const sceneRef=useRef(scene);
  useEffect(()=>{sceneRef.current=scene;},[scene]);

  useEffect(()=>{
    const canvas=canvasRef.current;
    const gl=canvas?.getContext("webgl",{alpha:false,antialias:true,powerPreference:"high-performance"});
    if(!canvas||!gl)return;
    const vertexShader=`
      attribute vec3 aPosition;
      attribute vec3 aColor;
      uniform mat4 uViewProjection;
      varying vec3 vColor;
      void main(){gl_Position=uViewProjection*vec4(aPosition,1.0);vColor=aColor;}
    `;
    const fragmentShader=`
      precision mediump float;
      varying vec3 vColor;
      void main(){gl_FragColor=vec4(vColor,1.0);}
    `;
    const compile=(type:number,source:string)=>{
      const shader=gl.createShader(type);if(!shader)throw new Error("WebGL shader allocation failed");
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader)||"WebGL shader error");
      return shader;
    };
    let program:WebGLProgram;
    try{program=gl.createProgram()!;gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexShader));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragmentShader));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||"WebGL link failed");}
    catch(error){console.error("[URXO intro] WebGL initialization failed",error);return;}
    gl.useProgram(program);
    const posLoc=gl.getAttribLocation(program,"aPosition"),colorLoc=gl.getAttribLocation(program,"aColor"),matrixLoc=gl.getUniformLocation(program,"uViewProjection");
    const triangleBuffer=gl.createBuffer()!;
    const lineBuffer=gl.createBuffer()!;
    const vertices:Vertex[]=[];
    const lineVertices:Vertex[]=[];
    const line=(a:V3,b:V3,color:Color)=>{lineVertices.push({p:a,c:color},{p:b,c:color});};
    const quad=(a:V3,b:V3,c:V3,d:V3,color:Color)=>{
      vertices.push({p:a,c:color},{p:b,c:color},{p:c,c:color},{p:a,c:color},{p:c,c:color},{p:d,c:color});
    };
    const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:Color)=>{
      const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2;
      quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],color);
      quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],color);
      quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],color);
      quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],color);
      quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],color);
      quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],color);
    };

    // Continuous architectural environment: a physical floor grid and structural ribs.
    for(let z=-1250;z<4700;z+=110)line([-1900,-190,z],[1900,-190,z],GRID);
    for(let x=-1900;x<=1900;x+=110)line([x,-190,-1250],[x,-190,4700],GRID);
    for(let i=0;i<34;i++){
      const z=-900+i*165;
      line([-1550,520,z],[-1550,-180,z],GRID);
      line([1550,520,z],[1550,-180,z],GRID);
      line([-1550,520,z],[1550,520,z],GRID);
    }

    // Market installation: real historical OHLC bars arranged as a large 3D price wall.
    const buildCandles=(data:Candle[])=>{
      const visible=data.slice(-112);if(!visible.length)return;
      const lo=Math.min(...visible.map(c=>c.low)),hi=Math.max(...visible.map(c=>c.high)),range=hi-lo||1;
      visible.forEach((c,i)=>{
        const x=(i-(visible.length-1)/2)*23,z=-360+(i%7)*7;
        const y=(v:number)=>-35+(v-lo)/range*520;
        const open=y(c.open),close=y(c.close),high=y(c.high),low=y(c.low),color=c.close>=c.open?GREEN:RED;
        line([x,low,z],[x,high,z],color);
        box(x,(open+close)/2,z,12,Math.max(4,Math.abs(close-open)),12,color);
      });
    };

    // Timeline is a separate suspended technical instrument, not a floating decorative card.
    const timelineZ=1120;
    line([-900,110,timelineZ],[900,110,timelineZ],WHITE);
    for(let i=0;i<=24;i++){
      const x=-900+i*75;
      line([x,70,timelineZ],[x,150,timelineZ],i%4===0?WHITE:GRID);
      if(i%4===0)box(x,110,timelineZ,3,3,3,AMBER);
    }
    for(let z=timelineZ-150;z<timelineZ+170;z+=35)line([-900,35,z],[900,35,z],GRID);

    // Score scene: ledger columns and a precise equity curve.
    const scoreZ=2600;
    line([-820,-120,scoreZ],[820,-120,scoreZ],WHITE);
    for(let i=0;i<30;i++){
      const x=-720+i*49,base=-120,height=65+Math.sin(i*.48)*105;
      box(x,base+height/2,scoreZ,15,height,20,i%7===0?RED:GREEN);
      line([x,base-25,scoreZ+18],[x,base+height+25,scoreZ+18],GRID);
    }
    // A large framed terminal plane at the end of the camera path.
    const z=4050,w=1020,h=590;
    line([-w/2,-h/2,z],[w/2,-h/2,z],WHITE);line([w/2,-h/2,z],[w/2,h/2,z],WHITE);
    line([w/2,h/2,z],[-w/2,h/2,z],WHITE);line([-w/2,h/2,z],[-w/2,-h/2,z],WHITE);
    for(let i=0;i<18;i++)line([-w/2+60+i*53,-h/2+30,z-22],[-w/2+60+i*53,h/2-30,z-22],GRID);

    const upload=()=>{
      const pack=(items:Vertex[])=>{
        const data=new Float32Array(items.length*6);
        items.forEach((v,i)=>{const o=i*6;data[o]=v.p[0];data[o+1]=v.p[1];data[o+2]=v.p[2];data[o+3]=v.c[0];data[o+4]=v.c[1];data[o+5]=v.c[2];});
        return data;
      };
      gl.bindBuffer(gl.ARRAY_BUFFER,triangleBuffer);gl.bufferData(gl.ARRAY_BUFFER,pack(vertices),gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER,lineBuffer);gl.bufferData(gl.ARRAY_BUFFER,pack(lineVertices),gl.STATIC_DRAW);
    };
    const bindAttributes=(target:WebGLBuffer)=>{
      gl.bindBuffer(gl.ARRAY_BUFFER,target);
      gl.enableVertexAttribArray(posLoc);gl.vertexAttribPointer(posLoc,3,gl.FLOAT,false,24,0);
      gl.enableVertexAttribArray(colorLoc);gl.vertexAttribPointer(colorLoc,3,gl.FLOAT,false,24,12);
    };
    upload();

    const controller=new AbortController();
    fetch("/api/historical/eurusd?timeframe=H1",{signal:controller.signal})
      .then(r=>r.ok?r.json():null).then(data=>{
        if(!Array.isArray(data?.candles))return;
        buildCandles(data.candles);upload();
      }).catch(()=>{});

    let width=0,height=0,raf=0;
    const resize=()=>{
      const dpr=Math.min(window.devicePixelRatio||1,2);
      width=window.innerWidth;height=window.innerHeight;
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
      canvas.style.width=width+"px";canvas.style.height=height+"px";
      gl.viewport(0,0,canvas.width,canvas.height);
    };
    resize();window.addEventListener("resize",resize);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0.031,0.035,0.039,1);

    // Camera dolly path. The path is time-based and continuous across all four chapters.
    const path=[
      {t:0,p:[-260,105,-1500] as V3,target:[0,80,-250] as V3},
      {t:3.2,p:[-120,35,-700] as V3,target:[0,100,-250] as V3},
      {t:7,p:[80,30,360] as V3,target:[0,90,1120] as V3},
      {t:10.5,p:[-180,120,870] as V3,target:[0,100,1120] as V3},
      {t:14,p:[-80,55,1780] as V3,target:[0,70,2600] as V3},
      {t:18.5,p:[180,90,2240] as V3,target:[0,60,2600] as V3},
      {t:24.5,p:[0,0,3220] as V3,target:[0,0,4050] as V3},
      {t:27,p:[0,0,3540] as V3,target:[0,0,4050] as V3},
    ];
    const started=performance.now();
    const render=(now:number)=>{
      const elapsed=Math.min(27,(now-started)/1000);
      let index=0;while(index<path.length-2&&elapsed>path[index+1].t)index++;
      const a=path[index],b=path[index+1],raw=Math.max(0,Math.min(1,(elapsed-a.t)/(b.t-a.t))),e=smooth(raw);
      const camera:V3=[mix(a.p[0],b.p[0],e),mix(a.p[1],b.p[1],e),mix(a.p[2],b.p[2],e)];
      const target:V3=[mix(a.target[0],b.target[0],e),mix(a.target[1],b.target[1],e),mix(a.target[2],b.target[2],e)];
      const drift=Math.sin(now*.00032)*7;
      camera[0]+=drift;camera[1]+=Math.sin(now*.00024)*3.5;
      const view=lookAt(camera,target),projection=perspective(Math.PI/3,Math.max(.5,width/Math.max(1,height)),1,9000);
      const vp=multiply(projection,view);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(matrixLoc,false,vp);
      // Render actual solid prisms and separate structural line geometry.
      bindAttributes(triangleBuffer);
      gl.drawArrays(gl.TRIANGLES,0,vertices.length);
      bindAttributes(lineBuffer);
      gl.lineWidth(1);
      gl.drawArrays(gl.LINES,0,lineVertices.length);
      raf=window.requestAnimationFrame(render);
    };
    raf=window.requestAnimationFrame(render);
    return()=>{
      controller.abort();window.cancelAnimationFrame(raf);window.removeEventListener("resize",resize);
      gl.deleteBuffer(triangleBuffer);gl.deleteBuffer(lineBuffer);gl.deleteProgram(program);
    };
  },[]);

  return <canvas ref={canvasRef} className="intro-world-canvas" aria-hidden="true" data-scene={scene}/>;
}
