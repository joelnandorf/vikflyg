
/* ---------- folding geometry ---------- */
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
export const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
export const mkL=l=>{const a=l[0],d=sub(l[1],a),n=Math.hypot(d[0],d[1]);return{a,u:[d[0]/n,d[1]/n]}};
export const sd=(L,p)=>L.u[0]*(p[1]-L.a[1])-L.u[1]*(p[0]-L.a[0]);
export function clip(P,L,s){const o=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],dp=s*sd(L,p),dq=s*sd(L,q);if(dp>=-1e-7)o.push(p);if((dp>1e-7&&dq<-1e-7)||(dp<-1e-7&&dq>1e-7)){const t=dp/(dp-dq);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return o}
export const proj=(L,p,c)=>{const vx=p[0]-L.a[0],vy=p[1]-L.a[1],al=vx*L.u[0]+vy*L.u[1],px=vx-al*L.u[0],py=vy-al*L.u[1];return[L.a[0]+al*L.u[0]+c*px,L.a[1]+al*L.u[1]+c*py]};
export const bis=(P,Q)=>{const m=[(P[0]+Q[0])/2,(P[1]+Q[1])/2],d=[Q[0]-P[0],Q[1]-P[1]];return[[m[0]-d[1]*4,m[1]+d[0]*4],[m[0]+d[1]*4,m[1]-d[0]*4]]};
export const rot=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)];
export const match=(ly,o)=>!o||(typeof o==='string'?ly.g===o:Object.keys(o).every(k=>ly[k]===o[k]));
export const bbox=(pts,b=[1e9,1e9,-1e9,-1e9])=>{pts.forEach(p=>{b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])});return b};
export const allPts=ls=>ls.flatMap(l=>l.pts);
export function span(layers,L){let lo=1e9,hi=-1e9;layers.forEach(ly=>{const P=ly.pts;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],dp=sd(L,p),dq=sd(L,q);const hit=r=>{const t=(r[0]-L.a[0])*L.u[0]+(r[1]-L.a[1])*L.u[1];lo=Math.min(lo,t);hi=Math.max(hi,t)};if(Math.abs(dp)<1e-6)hit(p);if(dp*dq<0){const t=dp/(dp-dq);hit([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}});if(lo>hi)return null;return[[L.a[0]+L.u[0]*lo,L.a[1]+L.u[1]*lo],[L.a[0]+L.u[0]*hi,L.a[1]+L.u[1]*hi]]}

export function split(S,op){const L=mkL(op.line),s=sd(L,op.move)>0?1:-1,stay=[],mv=[];
 S.layers.forEach(ly=>{if(!match(ly,op.only)){stay.push(ly);return}
  const a=clip(ly.pts,L,-s),b=clip(ly.pts,L,s);
  if(Math.abs(area(a))>.3)stay.push({...ly,pts:a,g:op.tag?op.tag[1]:ly.g});
  if(Math.abs(area(b))>.3)mv.push({...ly,pts:b,g:op.tag?op.tag[0]:ly.g,p:op.mark||ly.p})});
 return{L,stay,mv,seg:span(mv,L)||span(S.layers,L)}}
export function foldLayers(F,kind,th){const c=Math.cos(th);let m=F.mv.map(ly=>({...ly,pts:ly.pts.map(p=>proj(F.L,p,c)),f:c<0?1-ly.f:ly.f}));if(c<0)m=m.reverse();return kind==='m'?[...m,...F.stay]:[...F.stay,...m]}

export function build(model){
 let S={layers:[{pts:[[0,0],[210,0],[210,297],[0,297]],f:1,g:'S'}],creases:[]};
 const states=[S],F=[];
 model.steps.forEach(st=>{const op=st.op;let N,info={op};
  if(op.t==='fold'){const sp=split(S,op);info.sp=sp;if(!sp.mv.length)throw new Error('Fold line misses the paper: no layer moves ('+JSON.stringify(op.line)+')');
   let creases=op.clear?[]:S.creases.slice();
   if(op.unfold){N={layers:S.layers,creases:sp.seg?[...creases,sp.seg]:creases}}
   else N={layers:foldLayers(sp,op.kind,Math.PI),creases}}
  else if(op.t==='rot'){const a=op.deg*Math.PI/180,b=bbox(allPts(S.layers)),c=[(b[0]+b[2])/2,(b[1]+b[3])/2];info.c=c;info.a=a;
   N={layers:S.layers.map(ly=>({...ly,pts:ly.pts.map(p=>rot(p,a))})),creases:S.creases.map(s=>s.map(p=>rot(p,a)))}}
  else{N=S;info.solid=solid(states[op.from],op)}
  info.before=S;info.after=N;F.push(info);states.push(N);S=N});
 F.forEach(info=>{if(info.op.t==='open')return;let b;for(let i=0;i<=10;i++){b=bbox(allPts(frame(info,i/10*1).layers),b)}info.box=b});
 F.forEach((info,i)=>{if(info.op.t==='open')info.box=F[i-1].box});
 return{states,F};
}
export const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
export const seg=(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a)));
/* t: 0..1 drive of a step; returns layers + overlay */
export function frame(info,t){const op=info.op;
 if(op.t==='fold'){let th;
  if(op.unfold){const u=seg(t,.36,.66),d=seg(t,.72,.96);th=ease(u)*Math.PI*.94*(1-ease(d))}
  else th=ease(seg(t,.36,.92))*Math.PI;
  return{layers:foldLayers(info.sp,op.kind,th),creases:info.before.creases}}
 if(op.t==='rot'){const k=ease(seg(t,.3,.9)),c=info.c,Rc=rot(c,info.a),off=[c[0]-Rc[0],c[1]-Rc[1]];
  const f=p=>{const q=rot(sub(p,c),info.a*k);return[c[0]+q[0]-k*off[0],c[1]+q[1]-k*off[1]]};
  return{layers:info.before.layers.map(ly=>({...ly,pts:ly.pts.map(f)})),creases:info.before.creases.map(s=>s.map(f))}}
 return{layers:info.before.layers,creases:info.before.creases}}

/* ---------- 3D (opened plane) ---------- */
export function solid(S,op){const spine=bbox(allPts(S.layers))[3],c=op.c,sw=op.sw||0,dih=Math.tan((op.dih||7)*Math.PI/180);
 const cy=spine-c,out=[];const Lc=mkL([[0,cy],[1,cy]]),Lw=mkL([[0,cy-sw],[1,cy-sw]]);
 const front=S.layers[S.layers.length-1].g;
 S.layers.forEach((ly,idx)=>{const side=ly.g===front?-1:1,fa=Math.sign(area(ly.pts))||1;
  const parts=[[clip(ly.pts,Lc,1),'keel'],[clip(ly.pts,Lc,-1),'wing']];
  parts.forEach(([P,kind])=>{if(Math.abs(area(P))<.3)return;
   const sub2=kind==='wing'&&sw?[[clip(P,Lw,1),'wing'],[clip(P,Lw,-1),'tip']]:[[P,kind]];
   sub2.forEach(([Q,k])=>{if(Math.abs(area(Q))<.3)return;
    const pts=Q.map(([x,y])=>{if(k==='keel')return[x,side*.6,(spine-y)-c];const s=cy-y;if(k==='tip')return[x,side*sw,(s-sw)+sw*dih];return[x,side*s,s*dih]});
    out.push({pts,f:ly.f,fa,idx,grp:k+side})})})});
 const xb=bbox(out.flatMap(o=>o.pts.map(p=>[p[0],0])));const mid=(xb[0]+xb[2])/2;out.forEach(o=>o.pts=o.pts.map(p=>[p[0]-mid,p[1],p[2]]));
 return out}
