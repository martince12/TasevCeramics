import { test } from 'node:test';
import assert from 'node:assert/strict';
import { poolDimensions, poolLayouts, poolGeometry, poolFraming, poolPhases, poolPieceProgress, poolWaterLevel, poolWaterPlane } from '../src/components/gallery-experience/poolGeometry.mjs';
import { planePoint, planeCoordinates } from '../src/components/gallery-experience/timeline.mjs';
import { createPoolScene } from '../src/components/gallery-experience/PoolScene.js';

const viewports=[320,375,390,430,768,1440,1920].map(w=>[w,w<768?844:w===768?1024:900]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);

test('pool framing preserves image proportions and applies the identical transform to every surface',()=>{
  for(const [w,h] of viewports){
    const f=poolFraming(w,h),g=poolGeometry(f.layoutName),map=([x,y])=>[x*f.scale+f.offsetX,y*f.scale+f.offsetY];
    assert.ok(f.offsetX<=0&&f.offsetY<=0);
    assert.ok(f.offsetX+g.layout.width*f.scale>=w-1e-7&&f.offsetY+g.layout.height*f.scale>=h-1e-7);
    if(w<=768)for(const p of g.layout.outer){const [x,y]=map(p);assert.ok(x>0&&x<w&&y>0&&y<h,`${w}: coping remains visible`);}
    for(const s of [...g.interior,...g.coping,g.patio])for(const uv of [[0,0],[.35,.7],[1,1]]){
      const a=map(planePoint(s.quad,...uv)),b=planePoint(s.quad.map(map),...uv);a.forEach((v,i)=>close(v,b[i]));
    }
  }
});

test('fine mosaic is grouped into sheets; four coping bands share continuous fitted corners',()=>{
  assert.equal(poolDimensions.mosaic,.02); close(poolDimensions.sheet/poolDimensions.mosaic,15);
  for(const name of Object.keys(poolLayouts)){
    const g=poolGeometry(name);
    assert.equal(g.interior.reduce((n,s)=>n+s.rows*s.columns,0),350);
    assert.equal(g.coping.reduce((n,s)=>n+s.rows*s.columns,0),30);
    for(const [i,s] of g.coping.entries()){
      const next=g.coping[(i+1)%4];assert.deepEqual(s.quad[1],next.quad[0]);assert.deepEqual(s.quad[2],next.quad[3]);
    }
    for(const s of g.interior){assert.equal(s.clip,g.layout.top);assert.equal(s.holes.length,3);}
    assert.equal(g.patio.holes.length,1);
    for(const point of g.layout.patio)for(const coordinate of planeCoordinates(g.patio.quad,point))assert.ok(coordinate>=0&&coordinate<=1,'installation reaches the entire patio before the dry reveal');
  }
});

test('mosaic, coping and patio finish sequentially; dry hold has no water and filling stops below the rim',()=>{
  for(const [phase,count] of [['mosaic',350],['coping',30],['patio',221],['patio',204]]){
    const [start,end]=poolPhases[phase];
    for(let i=0;i<count;i++){
      assert.equal(poolPieceProgress(start,i,count,phase),0);close(poolPieceProgress(end,i,count,phase),1);
      const p=(start+end)/2,a=poolPieceProgress(p,i,count,phase);
      assert.ok(poolPieceProgress(p+.01,i,count,phase)>=a);assert.equal(poolPieceProgress(p,i,count,phase),a);
    }
  }
  for(const p of [0,.4,.65,.78,.92,.94,.96])assert.equal(poolWaterLevel(p),0);
  assert.equal(poolWaterLevel(.995),1);assert.equal(poolWaterLevel(1),1);
  for(const layout of Object.values(poolLayouts)){
    assert.deepEqual(poolWaterPlane(layout,0),layout.bottom);
    for(const [i,p] of poolWaterPlane(layout,1).entries())close((p[1]-layout.top[i][1])/(layout.bottom[i][1]-layout.top[i][1]),.1/1.4);
  }
});

test('pool compositor caches five textures, bounds resolution, stays finite and releases canvases',()=>{
  const previous={window:globalThis.window,document:globalThis.document},textures=[];
  const context=new Proxy({}, {get:(_,key)=>(...args)=>{if(key!=='drawImage')for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),key);},set:()=>true});
  globalThis.window={devicePixelRatio:3};
  globalThis.document={createElement:()=>{const texture={calls:[],getContext:()=>({drawImage:(...args)=>texture.calls.push(args)})};textures.push(texture);return texture;}};
  try{
    for(const [width,height] of viewports){
      const name=width<=height?'portrait':'landscape',canvas={getContext:()=>context,getBoundingClientRect:()=>({width,height})};
      const scene=createPoolScene(canvas,{initial:{},prepared:{},waterproofed:{},dry:{},water:{}},name);
      scene.resize();const count=textures.length;scene.resize();assert.equal(textures.length,count);assert.ok(canvas.width*canvas.height<=1803000);
      for(const t of textures.slice(-5)){assert.equal(t.calls.length,1);const [,,,w,h]=t.calls[0];close(w/h,poolLayouts[name].width/poolLayouts[name].height);}
      for(const p of [0,.17,.33,.53,.65,.71,.78,.85,.94,.978,1,.978,.53,0])scene.draw(p);
      assert.equal(textures.length,count);scene.dispose();assert.equal(canvas.width,0);
    }
    assert.ok(textures.every(t=>t.width===0&&t.height===0));
  }finally{Object.assign(globalThis,previous);}
});
