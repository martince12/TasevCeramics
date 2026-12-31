import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stoneGeometry, stoneFraming, stoneLayouts, stoneDimensions, stoneCourses, stoneEdge, stonePieceProgress } from '../src/components/gallery-experience/stoneGeometry.mjs';
import { planePoint } from '../src/components/gallery-experience/timeline.mjs';
import { createStoneScene } from '../src/components/gallery-experience/StoneScene.js';

const viewports=[320,375,390,430,768,1440,1920].map(w=>[w,w<768?844:w===768?1024:900]);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);

test('stone cover preserves proportions and every placement uses the image transform',()=>{
  for(const [w,h] of viewports){
    const f=stoneFraming(w,h),g=stoneGeometry(f.layoutName),map=([x,y])=>[x*f.scale+f.offsetX,y*f.scale+f.offsetY];
    assert.ok(f.offsetX<=0&&f.offsetY<=0);
    assert.ok(f.offsetX+g.layout.width*f.scale>=w-1e-7&&f.offsetY+g.layout.height*f.scale>=h-1e-7);
    for(const surface of g.surfaces)for(const uv of [[0,0],[.3,.6],[1,1]]){
      const a=map(planePoint(surface.quad,...uv)),b=planePoint(surface.quad.map(map),...uv);a.forEach((v,i)=>close(v,b[i]));
    }
    // Main face, inside corner and neutral foreground stay in the composition.
    for(const p of [planePoint(g.surfaces[0].quad,.45,.5),planePoint(g.surfaces[0].quad,1,.5),[g.layout.width*.6,g.layout.height*.8]]){
      const [x,y]=map(p);assert.ok(x>0&&x<w&&y>0&&y<h,`${w}: missing wall/corner/patio`);
    }
  }
});

test('small staggered stones, varying course heights and continuous corner geometry',()=>{
  assert.equal(stoneDimensions.thickness,.02);
  const g=stoneGeometry();assert.ok(g.stones.length>1500&&g.stones.length<2200);
  for(const stone of g.stones){
    assert.ok(stone.height>=.03&&stone.height<=.05);
    assert.ok(stone.length>0&&stone.length<=.16200001);
  }
  assert.ok(new Set(g.stones.map(s=>s.height.toFixed(4))).size>3);
  for(let row=0;row<60;row++){
    const pieces=g.stones.filter(s=>s.surfaceIndex===0&&s.row===row);
    close(pieces[0].x0,stoneEdge(row));close(pieces.at(-1).x1,1);
    for(let i=1;i<pieces.length;i++)close(pieces[i-1].x1,pieces[i].x0);
    if(row<59)close(stoneCourses[row].bottom,stoneCourses[row+1].top);
  }
  assert.notEqual(g.stones.find(s=>s.row===0&&s.surfaceIndex===0).x1,g.stones.find(s=>s.row===1&&s.surfaceIndex===0).x1);
  for(const layout of Object.values(stoneLayouts))for(let i=1;i<layout.walls.length;i++){
    assert.deepEqual(layout.walls[i-1].quad[1],layout.walls[i].quad[0]);
    assert.deepEqual(layout.walls[i-1].quad[2],layout.walls[i].quad[3]);
  }
});

test('irregular termination follows each course; stones install bottom-up and finish before the hold',()=>{
  const g=stoneGeometry(),n=g.stones.length;
  assert.ok(new Set(stoneCourses.map((_,row)=>stoneEdge(row))).size>=6);
  for(let i=0;i<n;i++){
    if(i)assert.ok(g.stones[i].row<=g.stones[i-1].row);
    assert.equal(stonePieceProgress(.32,i,n),0);close(stonePieceProgress(.9,i,n),1);
    const middle=stonePieceProgress(.61,i,n);assert.ok(stonePieceProgress(.62,i,n)>=middle);assert.equal(stonePieceProgress(.61,i,n),middle);
    assert.equal(stonePieceProgress(.93,i,n),stonePieceProgress(1,i,n));
  }
  assert.equal(g.surfaces[0].contour.length,123);
});

test('stone renderer caches three textures, stays finite, caps resolution and cleans up',()=>{
  const previous={window:globalThis.window,document:globalThis.document},textures=[];
  const context=new Proxy({}, {get:(_,key)=>(...args)=>{if(key!=='drawImage')for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),key);},set:()=>true});
  globalThis.window={devicePixelRatio:3};
  globalThis.document={createElement:()=>{const texture={calls:[],getContext:()=>({drawImage:(...args)=>texture.calls.push(args)})};textures.push(texture);return texture;}};
  try{
    for(const [width,height] of viewports){
      const name=width<=height?'portrait':'landscape',canvas={getContext:()=>context,getBoundingClientRect:()=>({width,height})};
      const scene=createStoneScene(canvas,{initial:{},prepared:{},finished:{}},name);
      scene.resize();const count=textures.length;scene.resize();assert.equal(textures.length,count);assert.ok(canvas.width*canvas.height<=1803000);
      for(const t of textures.slice(-3)){assert.equal(t.calls.length,1);const [,,,w,h]=t.calls[0];close(w/h,stoneLayouts[name].width/stoneLayouts[name].height);}
      for(const p of [0,.12,.22,.32,.33,.55,.72,.899,.9,.97,1,.55,.22,0])scene.draw(p);
      assert.equal(textures.length,count);scene.dispose();assert.equal(canvas.width,0);
    }
    assert.ok(textures.every(t=>t.width===0&&t.height===0));
  }finally{Object.assign(globalThis,previous);}
});
