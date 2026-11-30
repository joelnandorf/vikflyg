import {RM} from "./player.js";
import {span,frame} from './engine.js';
import {stepSVG,solidSVG,solidBox,C} from "./draw.js";
import {V,MODELS} from './models.js';
import {Player} from './player.js';
/* ---------- render page ---------- */
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const dots=(lv,txt)=>`<span class="dots">${[1,2,3].map(k=>`<i class="${k<=lv?'on':''}"></i>`).join('')}&nbsp;${txt}</span>`;
document.getElementById('toc').innerHTML=MODELS.map((m,k)=>`<li><a href="#${m.id}"><span class="n">${k+1}</span><span><strong>${m.name}</strong><em>${m.flies}, ${m.steps.length} steg</em></span>${dots(m.level,m.levelTxt)}</a></li>`).join('');
const gyobi=`<svg viewBox="0 0 34 22" aria-hidden="true"><path d="M0 0h34v22L17 12 0 22z" fill="${C.sumi}"/></svg>`;
const ico={prev:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 3 5 8l5 5"/></svg>',next:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 3 5 5-5 5"/></svg>',re:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 8a5 5 0 1 1-1.5-3.5M13 2v3h-3"/></svg>'};
document.getElementById('models').innerHTML=MODELS.map((m,k)=>{const head=`<div class="mhead"><span class="n">${k+1}</span><h2 id="${m.id}-h">${m.name}</h2></div>`,facts=`<dl class="facts"><div><dt>Svårighet</dt><dd>${dots(m.level,m.levelTxt)}</dd></div><div><dt>Antal steg</dt><dd>${m.steps.length}</dd></div><div><dt>Flyger</dt><dd>${m.flies}</dd></div></dl>`;
 return`<section class="sheet model" id="${m.id}" aria-labelledby="${m.id}-h"><div class="in">
 <div class="mtext">${head}${facts}<ol class="steps">${m.steps.map((s,j)=>`<li><button type="button" data-j="${j}"><span class="k">${j+1}</span><span class="t">${esc(s.t)}<span class="w">${esc(s.w)}</span></span></button></li>`).join('')}</ol>
 <p class="throw"><b>Kasta:</b> ${esc(m.throw)}</p><button class="btn sheetbtn" type="button" data-a="sheet" aria-expanded="false">Visa alla steg på ett ark</button><div class="overview"></div></div>
 <div class="hashira" aria-hidden="true">${gyobi}<div class="v"><b>${[...m.kanji].map(c=>`<i>${c}</i>`).join('')}</b><span>${m.name}</span><span class="sc">steg 1 / ${m.steps.length}</span></div></div>
 <div class="mfig"><div class="stick">${head.replace(` id="${m.id}-h"`,'')}${facts}<div class="frame"><div class="fig" tabindex="0" aria-label="Vikdiagram för ${m.name}. Använd piltangenterna för att byta steg."></div></div>
 <p class="cap" aria-live="polite"></p>
 <div class="ctrl"><button class="btn" type="button" data-a="prev" aria-label="Förra steget">${ico.prev}<span class="lbl">Förra</span></button><button class="btn" type="button" data-a="re" aria-label="Vik steget igen">${ico.re}<span class="lbl">Vik igen</span></button><span class="sp"></span><button class="btn fill" type="button" data-a="next" aria-label="Nästa steg"><span class="lbl">Nästa steg</span>${ico.next}</button></div></div></div>
 </div></section>`}).join('');

MODELS.forEach(m=>{const sec=document.getElementById(m.id),fig=sec.querySelector('.fig'),btns=[...sec.querySelectorAll('.steps button')],cap=sec.querySelector('.cap'),sc=sec.querySelector('.sc'),prev=sec.querySelector('[data-a=prev]'),next=sec.querySelector('[data-a=next]');
 const p=Player(fig,m,{drag:true,onStep:i=>{btns.forEach((b,j)=>b.toggleAttribute('aria-current',false)||j===i&&b.setAttribute('aria-current','step'));cap.innerHTML=`<b>${i+1}.</b>${esc(m.steps[i].t)}`;sc.textContent=`steg ${i+1} / ${m.steps.length}`;prev.disabled=i===0;next.disabled=i===m.steps.length-1}});
 p.go(0,false);
 btns.forEach(b=>b.addEventListener('click',()=>{p.go(+b.dataset.j,true);if(innerWidth<=1020)fig.scrollIntoView({block:'center',behavior:RM.matches?'auto':'smooth'})}));
 prev.onclick=()=>p.go(p.i-1,true);next.onclick=()=>p.go(p.i+1,true);sec.querySelector('[data-a=re]').onclick=()=>p.replay();
 const sb=sec.querySelector('[data-a=sheet]'),ovl=sec.querySelector('.overview');sb.onclick=()=>{const on=ovl.classList.toggle('on');sb.setAttribute('aria-expanded',on);sb.textContent=on?'Dölj arket':'Visa alla steg på ett ark'};
 fig.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){p.go(p.i+1,true);e.preventDefault()}if(e.key==='ArrowLeft'){p.go(p.i-1,true);e.preventDefault()}});
 /* print overview */
 const sol=p.B.F[p.n-1].solid,box=solidBox(sol);
 sec.querySelector('.overview').innerHTML=p.B.F.map((info,j)=>`<figure>${info.op.t==='open'?solidSVG(sol,-.75,240,180,box):stepSVG(info,0,240,180,true)}<figcaption><b>${j+1}.</b> ${esc(m.steps[j].t)}</figcaption></figure>`).join('');
});

/* nav scroll cue */
{const nv=document.querySelector('.rail nav');const upd=()=>nv.classList.toggle('more',nv.scrollLeft+nv.clientWidth<nv.scrollWidth-4);nv.addEventListener('scroll',upd,{passive:true});new ResizeObserver(upd).observe(nv);upd()}
/* cover */
{const cap=document.getElementById('coverCap'),cnt=document.getElementById('coverCount'),m=MODELS[0];
 const cp=Player(document.getElementById('coverFig'),m,{auto:!RM.matches,onStep:i=>{cap.innerHTML=`<b>${i+1}.</b>${esc(m.steps[i].t)}`;cnt.textContent=`Steg ${i+1} av ${m.steps.length}`}});
 cp.go(RM.matches?cp.n-1:0,!RM.matches)}

/* notation plates */
const sq='<rect x="30" y="18" width="100" height="100" fill="#fdfdfb" stroke="#1c1b1f" stroke-width="2"/>';
const MARKS=[
 ['Kant och veck','Tjock linje är papperets kant. Tunn linje är ett veck du redan gjort.',`${sq}<path d="M30 68h100" stroke="${C.crease}" stroke-width="1.5"/>`],
 ['Dalvik','Streckad linje. Vik papperet mot dig så att vecket bildar en dal.',`${sq}<path d="M30 68h100" stroke="#1c1b1f" stroke-width="2" stroke-dasharray="8 5"/><path d="M80 104 Q118 72 80 34" fill="none" stroke="${C.beni}" stroke-width="2.4"/><path d="M80 34 l-2 13 l10 -6z" fill="${C.beni}"/>`],
 ['Bergvik','Streck och prickar. Vik papperet bort från dig, bakåt, så att vecket bildar en ås.',`${sq}<path d="M30 68h100" stroke="#1c1b1f" stroke-width="2" stroke-dasharray="10 4 2 4 2 4"/><path d="M80 104 Q118 72 80 34" fill="none" stroke="${C.beni}" stroke-width="2.4"/><path d="M80 34 l-1 14 l-7 -4z" fill="#fdfdfb" stroke="${C.beni}" stroke-width="2" stroke-linejoin="round"/>`],
 ['Vik och vik upp','Pil med huvud åt båda håll. Vik, pressa vecket och öppna igen.',`${sq}<path d="M80 18v100" stroke="#1c1b1f" stroke-width="2" stroke-dasharray="8 5"/><path d="M50 74 Q80 44 110 74" fill="none" stroke="${C.beni}" stroke-width="2.4"/><path d="M110 74 l-12 -4 l6 -9z" fill="${C.beni}"/><path d="M50 74 l2 -13 l7 5z" fill="#fdfdfb" stroke="${C.beni}" stroke-width="2" stroke-linejoin="round"/>`],
 ['Vrid','Rund pil. Vrid papperet på bordet åt pilens håll. Ingen vikning.',`<rect x="45" y="34" width="70" height="70" fill="#fdfdfb" stroke="#1c1b1f" stroke-width="2" transform="rotate(-12 80 69)"/><path d="M118 40 A52 52 0 0 0 42 40" fill="none" stroke="${C.beni}" stroke-width="2.4"/><path d="M42 40 l13 -2 l-6 10z" fill="${C.beni}"/>`]];
document.getElementById('marks').innerHTML=MARKS.map(([h,p,s])=>`<figure><svg viewBox="0 0 160 136" aria-hidden="true">${s}</svg><h3>${h}</h3><p>${p}</p></figure>`).join('');

/* troubleshooting + timeline */
const FIX=[['Dyker','Böj upp bakkanten på båda vingarna 1–2 mm.','Bakkanten fungerar som höjdroder och lyfter nosen.'],
 ['Stiger, stannar och faller','Böj ner bakkanterna lite, eller kasta mjukare.','Planet steglar när nosen pekar för högt för farten.'],
 ['Svänger åt vänster','Böj upp bakkanten på höger vinge lite.','Höger vinge trycks ner och planet lutar tillbaka.'],
 ['Svänger åt höger','Böj upp bakkanten på vänster vinge lite.','Samma sak, spegelvänt.'],
 ['Vinglar och fladdrar','Pressa om alla veck och ge vingarna en lätt V-form.','Mjuka veck ger efter i luften; V-formen rätar upp planet.'],
 ['Flyger kort','Kontrollera att vingarna är lika och kasta rakt fram, inte uppåt.','Ett osymmetriskt plan bromsar sig självt.']];
document.getElementById('fixes').innerHTML=FIX.map(r=>`<tr><td data-l="Planet">${r[0]}</td><td data-l="Gör så här">${r[1]}</td><td data-l="Varför">${r[2]}</td></tr>`).join('');
const TIME=[['600-talet','Papperet kommer till Japan från Kina, via Koreahalvön.'],
 ['794–1185','Under Heianperioden bestämmer hovet hur pengar och gåvor ska slås in i vikt papper.'],
 ['1300–1500-talen','Klanerna Ogasawara och Ise formar etiketten för vikt papper. Geometriska former som noshi, gåvoinslaget, lever kvar än i dag.'],
 ['1680','Poeten Ihara Saikaku skriver om vikta pappersfjärilar som föreställer brud och brudgum.'],
 ['1797','Hiden Senbazuru Orikata, ”Den hemliga konsten att vika tusen tranor”, blir den äldsta kända boken om vikning för nöjes skull. Munken Gidō står för de 49 modellerna, Akisato Ritō för dikterna.'],
 ['1954','Akira Yoshizawa presenterar sitt teckensystem för vikdiagram i boken Atarashii Origami Geijutsu.'],
 ['1961','Samuel Randlett beskriver systemet i The Art of Origami. Tillsammans med Robert Harbin gör han det till standard, med samma linjer och pilar som på den här sidan.']];
document.getElementById('time').innerHTML=TIME.map(r=>`<li><span class="y">${r[0]}</span><p>${r[1]}</p></li>`).join('');
