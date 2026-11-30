import test from 'node:test';
import assert from 'node:assert/strict';
import {build,area} from '../src/engine.js';
import {MODELS,V,M} from '../src/models.js';

const A4=210*297;
const total=state=>state.layers.reduce((s,l)=>s+Math.abs(area(l.pts)),0);
const near=(a,b,eps=1e-3)=>assert.ok(Math.abs(a-b)<=eps,`${a} not within ${eps} of ${b}`);
const mid=[[105,0],[105,297]];
const model=ops=>({steps:ops.map(op=>({op}))});

test('shipped models build and end with an opened solid', () => {
  for (const m of MODELS) {
    const {F}=build(m);
    assert.equal(F.length,m.steps.length,m.id);
    const last=F[F.length-1];
    assert.equal(last.op.t,'open',m.id);
    assert.ok(last.solid.length>0,m.id);
  }
});

test('shipped models have the published step counts', () => {
  const counts=Object.fromEntries(MODELS.map(m=>[m.id,m.steps.length]));
  assert.deepEqual(counts,{pilen:10,glidaren:13,nakamura:12});
});

test('folding the sheet on the centre line halves the footprint and doubles the layers', () => {
  const {states}=build(model([V(mid,[50,150])]));
  const s=states[1];
  assert.equal(s.layers.length,2);
  near(total(s),A4);
  s.layers.forEach(l=>near(Math.abs(area(l.pts)),A4/2));
});

test('every fold and rotate conserves total paper area', () => {
  for (const m of MODELS) {
    const {states,F}=build(m);
    F.forEach((info,i)=>{
      if(info.op.t==='open')return;
      near(total(states[i+1]),A4,5);
    });
  }
});

test('fold-and-unfold leaves the layers unchanged and adds exactly one crease', () => {
  const {states}=build(model([V(mid,[50,150],{unfold:true})]));
  assert.equal(states[1].layers.length,1);
  assert.equal(states[1].creases.length,1);
  assert.deepEqual(states[1].layers[0].pts,states[0].layers[0].pts);
});

test('valley and mountain folds put the moved layer on opposite sides of the stack', () => {
  const tag=['moved','kept'];
  const v=build(model([V(mid,[50,150],{tag})])).states[1].layers.map(l=>l.g);
  const m=build(model([M(mid,[50,150],{tag})])).states[1].layers.map(l=>l.g);
  assert.deepEqual(v,['kept','moved']);
  assert.deepEqual(m,['moved','kept']);
});

test('a fold flips the side of the moved layer', () => {
  const {states}=build(model([V(mid,[50,150],{tag:['moved','kept']})]));
  const by=Object.fromEntries(states[1].layers.map(l=>[l.g,l.f]));
  assert.equal(by.kept,1);
  assert.equal(by.moved,0);
});

test('a layer filter folds only the matching layers', () => {
  const {states}=build(model([
    V(mid,[50,150],{tag:['L','R']}),
    V([[0,148.5],[300,148.5]],[150,20],{only:'L'})
  ]));
  const gs=states[2].layers.map(l=>l.g);
  assert.equal(states[2].layers.length,3);
  assert.equal(gs.filter(g=>g==='R').length,1);
  assert.equal(gs.filter(g=>g==='L').length,2);
});

test('a rotate step preserves area and keeps creases on the paper', () => {
  const {states}=build(model([
    V(mid,[50,150],{unfold:true}),
    {t:'rot',deg:-90}
  ]));
  near(total(states[2]),A4);
  assert.equal(states[2].creases.length,1);
  const [a,b]=states[2].creases[0];
  // the centre crease was vertical and must now be horizontal
  near(a[1],b[1],1e-6);
});

test('a fold line that misses the paper is rejected', () => {
  assert.throws(()=>build(model([V([[0,500],[210,500]],[100,600])])),/misses the paper/);
});

test('the opened plane is symmetric left/right and centred along its length', () => {
  for (const m of MODELS) {
    const {F}=build(m);
    const pts=F[F.length-1].solid.flatMap(o=>o.pts);
    const ext=i=>[Math.min(...pts.map(p=>p[i])),Math.max(...pts.map(p=>p[i]))];
    const [x0,x1]=ext(0),[y0,y1]=ext(1);
    near(x0+x1,0,1e-6);
    near(y0+y1,0,1e-6);
  }
});

test('wings rise above the keel through the dihedral', () => {
  for (const m of MODELS) {
    const {F}=build(m);
    const solid=F[F.length-1].solid;
    const wing=solid.filter(o=>o.grp.startsWith('wing')).flatMap(o=>o.pts);
    const keel=solid.filter(o=>o.grp.startsWith('keel')).flatMap(o=>o.pts);
    assert.ok(Math.min(...wing.map(p=>p[2]))>=-1e-9,m.id);
    assert.ok(Math.max(...keel.map(p=>p[2]))<=1e-9,m.id);
  }
});
