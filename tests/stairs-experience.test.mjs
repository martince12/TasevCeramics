import { test } from "node:test";
import assert from "node:assert/strict";
import { stairsSize, stairDimensions as dimensions, stairSteps, stairsTerrace, stairsFraming, stairsPhases, stairsPieceProgress } from "../src/components/gallery-experience/stairsGeometry.mjs";
import { planePoint, planeCoordinates } from "../src/components/gallery-experience/timeline.mjs";
import { createStairsAndTerraceScene } from "../src/components/gallery-experience/StairsAndTerraceScene.js";
import { attachScrollTimeline } from "../src/components/gallery-experience/ScrollTimeline.js";

const viewports = [320,375,390,430,768,1440,1920].map(w => [w,w<768?844:w===768?1024:900]);
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-7, `${a} != ${b}`);

test("stairs preserve one responsive transform, architectural focus and a wider composition", () => {
  for (const [w,h] of viewports) {
    const f = stairsFraming(w,h), transform = ([x,y]) => [x*f.scale+f.offsetX,y*f.scale+f.offsetY];
    assert.ok(f.offsetX<=0 && f.offsetY<=0);
    assert.ok(f.offsetX+stairsSize.width*f.scale>=w-1e-7);
    assert.ok(f.offsetY+stairsSize.height*f.scale>=h-1e-7);
    for (const p of [[650,535],[800,625],[900,700],[900,490]]) {
      const [x,y]=transform(p); assert.ok(x>0&&x<w&&y>0&&y<h, `${w}: missing wall, step, side or terrace ${p}`);
    }
    // The previous front tread was 383 source pixels wide at plain cover scale.
    const oldScale=Math.max(w/1448,h/1086), relative=(786-490)*f.scale/(383*oldScale);
    assert.ok(relative>.8&&relative<.87, "stairs should appear about 15–20% smaller");
    for (const q of [...stairSteps.flatMap(s=>[s.riser,s.screed,s.tread]),stairsTerrace.finished]) {
      for (const uv of [[0,0],[.3,.6],[1,1]]) {
        const expected=transform(planePoint(q,...uv)), actual=planePoint(q.map(transform),...uv);
        actual.forEach((v,i)=>close(v,expected[i]));
      }
    }
  }
});

test("six separate risers stand proud; screed leaves adhesive and tile allowance; noses are 2 cm", () => {
  assert.equal(stairSteps.length,6);
  for (const step of stairSteps) {
    const [left,right]=step.verticalScale;
    close((step.rawRiser[0][1]-step.riser[0][1])/left,.03);
    close((step.rawRiser[1][1]-step.riser[1][1])/right,.03);
    close((step.screed[3][1]-step.treadPlane[3][1])/left,dimensions.adhesive+dimensions.tileThickness);
    close((step.edge[3][1]-step.edge[0][1])/left,.01);
    close((step.edge[2][1]-step.edge[1][1])/right,.01);
    for (const p of step.tread.slice(2)) close((planeCoordinates(step.treadPlane,p)[1]-1)*dimensions.going,.02);
    // The finished rise between adjoining tread fronts remains 17 cm.
    if (step.index) close((step.rawRiser[3][1]-dimensions.riserLift*left-dimensions.tileThickness*left-step.treadPlane[3][1])/left,.17);
  }
});

test("all risers settle before screed, both drying holds are stationary and construction reverses", () => {
  const phases=["risers","screed","treads","terrace"];
  const counts=[6,7,6,6];
  for (const [index,phase] of phases.entries()) {
    const count=counts[index], [start,end]=stairsPhases[phase];
    for (let i=0;i<count;i++) {
      assert.equal(stairsPieceProgress(start,i,count,phase),0);
      close(stairsPieceProgress(end,i,count,phase),1);
      const middle=stairsPieceProgress((start+end)/2,i,count,phase);
      assert.ok(stairsPieceProgress((start+end)/2+.01,i,count,phase)>=middle);
      assert.equal(stairsPieceProgress((start+end)/2,i,count,phase),middle);
    }
  }
  for (const [start,end] of [stairsPhases.riserSetting,stairsPhases.screedDrying]) {
    for (const [index,phase] of phases.entries()) for (let i=0;i<counts[index];i++)
      close(stairsPieceProgress(start+.001,i,counts[index],phase),stairsPieceProgress(end-.001,i,counts[index],phase));
  }
  for (let i=0;i<6;i++) assert.equal(stairsPieceProgress(.4,i,6,"risers"),1);
  for (let i=0;i<6;i++) assert.equal(stairsPieceProgress(.57,i,6,"treads"),0);
});

test("stairs compositor stays finite, bounds texture resolution, bakes once and releases resources", () => {
  const previous={window:globalThis.window,document:globalThis.document},textures=[];
  const context=new Proxy({}, {get:(_,key)=>(...args)=>{if(key!=="drawImage") for(const n of args) if(typeof n==="number") assert.ok(Number.isFinite(n),key);},set:()=>true});
  globalThis.window={devicePixelRatio:3};
  globalThis.document={createElement:()=>{const texture={calls:[],getContext:()=>({drawImage:(...args)=>texture.calls.push(args)})};textures.push(texture);return texture;}};
  try {
    for(const [width,height] of viewports) {
      const canvas={getContext:()=>context,getBoundingClientRect:()=>({width,height})};
      const scene=createStairsAndTerraceScene(canvas,{initial:{},prepared:{},risers:{},screed:{},finished:{}});
      scene.resize();const count=textures.length;scene.resize();assert.equal(textures.length,count);
      assert.ok(canvas.width*canvas.height<=1803000);
      for(const texture of textures.slice(-5)) {assert.equal(texture.calls.length,1);const [,x,y,w,h]=texture.calls[0];close(w/h,4/3);assert.ok(x<=0&&y<=0&&x+w>=canvas.width-1e-7&&y+h>=canvas.height-1e-7);}
      for(const p of [0,.16,.3,.38,.48,.55,.66,.75,.81,.92,.99,.55,.38,0]) scene.draw(p);
      scene.dispose();assert.equal(canvas.width,0);
    }
    assert.ok(textures.every(t=>t.width===0&&t.height===0));
  } finally {Object.assign(globalThis,previous);}
});

test("short drying captions enter, hold and leave smoothly without changing the default text fade", () => {
  const previous={window:globalThis.window,ResizeObserver:globalThis.ResizeObserver,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
  const events=new Map(),frames=[];let p=0;
  globalThis.window={addEventListener:(n,fn)=>events.set(n,fn),removeEventListener:n=>events.delete(n)};
  globalThis.ResizeObserver=class {observe(){} disconnect(){}};
  globalThis.requestAnimationFrame=fn=>{frames.push(fn);return 1;};globalThis.cancelAnimationFrame=()=>{};
  const text=[{style:{}},{style:{}},{style:{}}];
  const root={dataset:{},querySelectorAll:()=>text,querySelector:()=>({style:{}}),getBoundingClientRect:()=>({top:-p*5000,height:6000})};
  try {
    const detach=attachScrollTimeline(root,{clientHeight:1000},{resize(){},draw(){}},[{start:0,end:.2},{start:.37,end:.4,compactFade:true},{start:.96,end:1,compactFade:true}],()=>assert.fail("timeline failed"));
    const sample=value=>{p=value;events.get("scroll")();frames.splice(0).forEach(fn=>fn());return text.map(t=>t.style.opacity);};
    assert.equal(sample(0)[0],0);assert.ok(sample(.025)[0]>0&&sample(.025)[0]<1);
    assert.equal(sample(.37)[1],0);assert.ok(sample(.375)[1]>0&&sample(.375)[1]<1);
    assert.equal(sample(.385)[1],1);assert.ok(sample(.395)[1]>0&&sample(.395)[1]<1);
    assert.equal(sample(.4)[1],0);assert.equal(sample(.99)[2],1);
    detach();
  } finally {Object.assign(globalThis,previous);}
});
