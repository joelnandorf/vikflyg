import {rot,build} from './engine.js';
import {stepSVG,solidSVG,solidBox} from './draw.js';
export const RM=matchMedia('(prefers-reduced-motion: reduce)');
/* ---------- player ---------- */
export function Player(fig,model,opt){const B=build(model);const n=B.F.length;let i=0,t=1,raf=0,start=0,yaw=-.75,drag=null,visible=true,auto=opt.auto;
 const sol=B.F[n-1].solid,sbox=solidBox(sol);const no=document.createElement('div');no.className='no';const hint=document.createElement('div');hint.className='hint';
 const A=document.createElement('div'),Bx=document.createElement('div');[A,Bx].forEach(e=>{e.style.cssText='position:absolute;inset:0'});fig.append(A,Bx,no,hint);
 const dur=info=>info.op.t==='rot'?1800:info.op.t==='open'?900:2400;
 function draw(){const W=fig.clientWidth||400,H=fig.clientHeight||300,info=B.F[i];no.innerHTML=`${i+1}<small> / ${n}</small>`;
  if(info.op.t==='open'){const prev=B.F[i-1],tf=t;A.style.opacity=String(1-tf);A.innerHTML=tf<1?stepSVG(prev,1,W,H):'';Bx.style.opacity=String(tf);Bx.innerHTML=solidSVG(sol,yaw,W,H,sbox);hint.textContent=opt.drag?'Dra för att vrida planet':'';fig.classList.toggle('grab',!!opt.drag)}
  else{A.style.opacity='1';A.innerHTML=stepSVG(info,t,W,H);Bx.innerHTML='';hint.textContent='';fig.classList.remove('grab')}}
 function loop(now){raf=0;const info=B.F[i];if(!visible)return;
  if(t<1){t=Math.min(1,(now-start)/dur(info));}
  if(info.op.t==='open'&&!drag&&!RM.matches)yaw+=.004;
  draw();
  if(t<1||(info.op.t==='open'&&!RM.matches)){raf=requestAnimationFrame(loop)}
  if(t>=1&&auto){clearTimeout(api.tm);if(!api.tm){api.tm=setTimeout(()=>{api.tm=0;go((i+1)%n,true)},info.op.t==='open'?4200:1100)}}}
 function kick(){if(!raf&&visible)raf=requestAnimationFrame(loop)}
 function go(k,play){i=Math.max(0,Math.min(n-1,k));if(play&&!RM.matches){t=0;start=performance.now()}else t=1;
  if(i===0&&auto)yaw=-.75;opt.onStep&&opt.onStep(i);draw();kick()}
 fig.addEventListener('pointerdown',e=>{if(!opt.drag||B.F[i].op.t!=='open')return;drag={x:e.clientX,y:yaw};fig.setPointerCapture(e.pointerId)});
 fig.addEventListener('pointermove',e=>{if(!drag)return;yaw=drag.y+(e.clientX-drag.x)*.012;draw()});
 const end=()=>{drag=null;kick()};fig.addEventListener('pointerup',end);fig.addEventListener('pointercancel',end);
 new ResizeObserver(()=>draw()).observe(fig);
 new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)kick()}).observe(fig);
 const api={B,n,go,get i(){return i},tm:0,replay:()=>go(i,true)};return api}

