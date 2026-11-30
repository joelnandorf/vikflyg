import {area,proj,rot,bbox,allPts,seg,frame} from './engine.js';
export const C={sumi:'#1c1b1f',beni:'#c4183f',p0:'#2c4a8c',p1:'#fdfdfb',plate:'#e7eae6',crease:'#8f9ab4'};
/* painter by part (far part first), and by paper layer inside a part, so the outermost sheet is drawn on top */
export function project(sol,yaw,pitch){const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),G={};
 sol.forEach(o=>{let dsum=0;const pts=o.pts.map(([X,Y,Z])=>{const x1=X*cy-Y*sy,y1=X*sy+Y*cy;dsum+=y1*cp-Z*sp;return[x1,-(Z*cp+y1*sp)]});
  const a=area(pts),front=Math.sign(a)===o.fa;
  const n=Math.abs(a)/(Math.abs(area(o.pts.map(p=>[p[0],p[1]])))+Math.abs(area(o.pts.map(p=>[p[0],p[2]])))+Math.abs(area(o.pts.map(p=>[p[1],p[2]])))+1e-6);
  const g=G[o.grp]||(G[o.grp]={d:0,n:0,front:0,list:[]});g.d+=dsum/pts.length;g.n++;g.front+=front?1:-1;
  g.list.push({pts,idx:o.idx,vis:front?o.f:1-o.f,lit:Math.min(1,.55+n*.7)})});
 return Object.values(G).sort((a,b)=>b.d/b.n-a.d/a.n).flatMap(g=>g.list.sort((p,q)=>g.front>=0?p.idx-q.idx:q.idx-p.idx))}
export const mix=(a,b,t)=>{const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));const A=h(a),B=h(b);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')'};

/* ---------- drawing ---------- */
export const P2=p=>p[0].toFixed(2)+','+p[1].toFixed(2);
export function fit(box,W,H,pad){let [x0,y0,x1,y1]=box;const cx=(x0+x1)/2,cy=(y0+y1)/2;let w=(x1-x0)*(1+pad),h=(y1-y0)*(1+pad);if(w/h<W/H)w=h*W/H;else h=w*H/W;return[cx-w/2,cy-h/2,w,h]}
export function arrowSVG(info,k,prog,alpha){const op=info.op,sp=info.sp;let ax=0,ay=0,at=0;
 sp.mv.forEach(ly=>{const a=Math.abs(area(ly.pts));let cx=0,cy=0;ly.pts.forEach(p=>{cx+=p[0];cy+=p[1]});ax+=cx/ly.pts.length*a;ay+=cy/ly.pts.length*a;at+=a});
 if(!at)return'';const P=[ax/at,ay/at],Q=proj(sp.L,P,-1),d=Math.hypot(Q[0]-P[0],Q[1]-P[1]);
 let u=sp.L.u;if(u[1]>0||(u[1]===0&&u[0]<0))u=[-u[0],-u[1]];
 const m=[(P[0]+Q[0])/2+u[0]*d*.32,(P[1]+Q[1])/2+u[1]*d*.32];
 const path=`M${P2(P)} Q${P2(m)} ${P2(Q)}`;const sw=2.2*k;
 const head=(T,F,full)=>{const dx=T[0]-F[0],dy=T[1]-F[1],n=Math.hypot(dx,dy),ux=dx/n,uy=dy/n,s=11*k;const b=[T[0]-ux*s,T[1]-uy*s],l=[b[0]-uy*s*.5,b[1]+ux*s*.5],r=[b[0]+uy*s*.5,b[1]-ux*s*.5];
  return full?`<path d="M${P2(T)}L${P2(l)}L${P2(r)}Z" fill="${C.beni}"/>`:`<path d="M${P2(T)}L${P2(l)}L${P2(b)}" fill="${C.p1}" stroke="${C.beni}" stroke-width="${sw*.8}" stroke-linejoin="round"/>`};
 const show=prog>.97;
 return`<g opacity="${alpha}"><path d="${path}" fill="none" stroke="${C.p1}" stroke-width="${sw*2.6}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1-prog}" stroke-linecap="round" opacity=".85"/><path d="${path}" fill="none" stroke="${C.beni}" stroke-width="${sw}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1-prog}" stroke-linecap="round"/>${show?head(Q,m,op.kind!=='m'):''}${show&&op.unfold?head(P,m,false):''}</g>`}
export function lineSVG(segm,kind,k,alpha){if(!segm)return'';const da=kind==='m'?[9,3.5,1.6,3.5,1.6,3.5]:[7,4.5];const d=`M${P2(segm[0])}L${P2(segm[1])}`;
 return`<g opacity="${alpha}"><path d="${d}" stroke="${C.p1}" stroke-width="${4.6*k}" opacity=".8"/><path d="${d}" stroke="${C.sumi}" stroke-width="${1.7*k}" stroke-dasharray="${da.map(v=>v*k).join(' ')}"/></g>`}
export function rotSVG(layers,k,alpha){const b=bbox(allPts(layers)),c=[(b[0]+b[2])/2,(b[1]+b[3])/2],r=Math.max(b[2]-b[0],b[3]-b[1])*.42;
 const a0=-Math.PI*.78,a1=-Math.PI*.22,p=a=>[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r];const s=p(a1),e=p(a0);
 const T=e,ux=Math.cos(a0+Math.PI/2),uy=Math.sin(a0+Math.PI/2),z=12*k;const B=[T[0]+ux*z,T[1]+uy*z];
 return`<g opacity="${alpha}"><path d="M${P2(s)}A${r} ${r} 0 0 0 ${P2(e)}" fill="none" stroke="${C.beni}" stroke-width="${2.2*k}"/><path d="M${P2(T)}L${P2([B[0]-uy*z*.5,B[1]+ux*z*.5])}L${P2([B[0]+uy*z*.5,B[1]-ux*z*.5])}Z" fill="${C.beni}"/></g>`}
export function flatSVG(fr,vb,k){let s='';
 fr.layers.forEach(ly=>{s+=`<path d="M${ly.pts.map(P2).join('L')}Z" fill="${ly.f?C.p1:C.p0}" stroke="${C.sumi}" stroke-width="${1.4*k}" stroke-linejoin="round"/>`});
 fr.creases.forEach(c=>{s+=`<path d="M${P2(c[0])}L${P2(c[1])}" stroke="${C.crease}" stroke-width="${1*k}"/>`});return s}
export function stepSVG(info,t,W,H,book){const vb=fit(info.box,W,H,.16),k=vb[2]/W,fr=frame(info,book?0:t),op=info.op;let s=flatSVG(fr,vb,k);
 if(op.t==='fold'){const la=Math.min(1,seg(t,0,.12)),ap=seg(t,.1,.36),rest=t>=1&&!book;s+=lineSVG(info.sp.seg,op.kind,k,book?1:rest?.9:la);s+=arrowSVG(info,k,book||rest?1:ap,book?1:rest?.32:(t>.92?1-seg(t,.92,1)*.68:1))}
 if(op.t==='rot'&&(book||t<.3))s+=rotSVG(fr.layers,k,1);
 return`<svg viewBox="${vb.join(' ')}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${s}</svg>`}
export function solidSVG(sol,yaw,W,H,box){const pr=project(sol,yaw,.62);const vb=fit(box,W,H,.12),k=vb[2]/W;let s='';
 pr.forEach(o=>{const base=o.vis?[C.p1,'#b9c0cf']:['#5a7ac0','#16244a'];s+=`<path d="M${o.pts.map(P2).join('L')}Z" fill="${mix(base[1],base[0],o.lit)}" stroke="${C.sumi}" stroke-width="${1*k}" stroke-linejoin="round" stroke-opacity=".75"/>`});
 const shadow=`<ellipse cx="${(vb[0]+vb[2]/2).toFixed(1)}" cy="${(vb[1]+vb[3]*.9).toFixed(1)}" rx="${(vb[2]*.28).toFixed(1)}" ry="${(vb[3]*.035).toFixed(1)}" fill="${C.sumi}" opacity=".12"/>`;
 return`<svg viewBox="${vb.join(' ')}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${shadow}${s}</svg>`}
export function solidBox(sol){let b;for(let i=0;i<24;i++){b=bbox(project(sol,i/24*Math.PI*2,.62).flatMap(o=>o.pts),b)}return b}

