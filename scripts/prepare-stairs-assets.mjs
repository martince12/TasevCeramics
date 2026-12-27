// Offline source-plate registration. Runtime rendering still uses the existing
// single-draw Canvas compositor; no per-frame pixel reprojection is introduced.
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { planePoint, planeCoordinates } from "../src/components/gallery-experience/timeline.mjs";
import { stairSteps, stairsTerrace, stairsSize } from "../src/components/gallery-experience/stairsGeometry.mjs";

const sourceDirectory = process.argv[2];
if (!sourceDirectory) throw new Error("Pass the directory of the original generated PNGs documented in docs/stairs-asset-prompts.json");
const files = {
  initial: "exec-3e04538c-2e9e-4df6-a353-ffcdb5802da8.png",
  prepared: "exec-6d6bc5a9-d2ac-4d41-9305-36bf7ed86c44.png",
  risers: "exec-71665111-e3ea-4def-ab13-f7f6d1d0ed30.png",
  screed: "exec-ddffa48c-0c63-4163-b263-916ff0ccff0c.png",
  finished: "exec-cd1031f4-eea9-463c-a7d0-eaebc74280f6.png",
};
const { width, height } = stairsSize;
const sources = Object.fromEntries(await Promise.all(Object.entries(files).map(async ([key, file]) => [key,
  await sharp(path.join(sourceDirectory, file)).removeAlpha().raw().toBuffer()])));
const sourceRisers = [
  [[430,783],[829,815],[829,896],[430,855]], [[493,700],[872,724],[872,785],[493,760]],
  [[548,629],[911,647],[911,704],[548,683]], [[595,566],[944,578],[944,630],[595,615]],
  [[640,508],[978,517],[978,565],[640,551]], [[682,456],[1009,463],[1009,505],[682,497]],
];
const sourceScreed = [
  [[493,761],[872,784],[829,811],[429,783]], [[548,680],[910,702],[872,723],[493,700]],
  [[596,615],[944,627],[910,644],[548,628]], [[640,550],[978,563],[944,576],[596,565]],
  [[682,496],[1009,505],[978,515],[640,507]], [[727,449],[1040,455],[1009,459],[682,454]],
];
const sourceTreads = [
  [[491,755],[872,781],[829,803],[428,775]], [[547,677],[911,700],[872,715],[489,694]],
  [[596,610],[944,627],[911,637],[544,622]], [[641,548],[978,562],[944,570],[593,559]],
  [[681,493],[1009,502],[978,510],[638,502]], [[725,447],[1040,454],[1009,455],[681,449]],
];
const sourceTerrace = [[857,435],[1510,414],[1510,459],[682,453]];
const plasterDonor = [[980,660],[1020,650],[1020,720],[980,730]];
const sourceRawRisers = [
  [[443,777],[826,809],[826,888],[443,850]], [[504,699],[870,725],[870,782],[504,758]],
  [[559,629],[910,648],[910,704],[559,682]], [[609,566],[945,577],[945,630],[609,616]],
  [[653,508],[978,516],[978,566],[653,552]], [[693,454],[1009,463],[1009,508],[693,499]],
];
const sourceRawTreads = sourceRawRisers.map((q,i) => [...(i<5 ? [sourceRawRisers[i+1][3],sourceRawRisers[i+1][2]] : [[728,450],[1036,460]]),q[1],q[0]]);

// Inverse-map whole planar faces. No triangles or independently antialiased
// triangle edges: only genuine architectural boundaries receive coverage AA.
function project(target, source, destinationQuad, sourceQuad, opacity = 1) {
  const xs = destinationQuad.map(p => p[0]), ys = destinationQuad.map(p => p[1]);
  const minX = Math.max(0, Math.floor(Math.min(...xs))), maxX = Math.min(width - 1, Math.ceil(Math.max(...xs)));
  const minY = Math.max(0, Math.floor(Math.min(...ys))), maxY = Math.min(height - 1, Math.ceil(Math.max(...ys)));
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    let coverage = 0;
    for (const dx of [.25,.75]) for (const dy of [.25,.75]) {
      const [u,v] = planeCoordinates(destinationQuad, [x+dx,y+dy]);
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) coverage++;
    }
    if (!coverage) continue;
    const uv = planeCoordinates(destinationQuad, [x+.5,y+.5]).map(v => Math.min(1,Math.max(0,v)));
    const p = planePoint(sourceQuad, ...uv);
    const sx = Math.min(width-1.001,Math.max(0,p[0]-.5)), sy = Math.min(height-1.001,Math.max(0,p[1]-.5));
    const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx-ix, fy = sy-iy, alpha = coverage/4*opacity;
    for (let c = 0; c < 3; c++) {
      const color = source[(iy*width+ix)*3+c]*(1-fx)*(1-fy) + source[(iy*width+ix+1)*3+c]*fx*(1-fy)
        + source[((iy+1)*width+ix)*3+c]*(1-fx)*fy + source[((iy+1)*width+ix+1)*3+c]*fx*fy;
      const at = (y*width+x)*3+c;
      target[at] = Math.round(target[at]*(1-alpha)+color*alpha);
    }
  }
}

const outputs = { initial: Buffer.from(sources.initial) };
outputs.prepared = Buffer.from(outputs.initial);
project(outputs.prepared,sources.prepared,stairsTerrace.raw,[[857,435],[1510,414],[1510,464],[693,454]]);
for (const step of stairSteps) {
  project(outputs.prepared,sources.prepared,step.rawTread,sourceRawTreads[step.index]);
  project(outputs.prepared,sources.prepared,step.rawRiser,sourceRawRisers[step.index]);
}
outputs.risers = Buffer.from(outputs.prepared);
for (const step of stairSteps) project(outputs.risers,sources.risers,step.riser,sourceRisers[step.index]);
outputs.screed = Buffer.from(outputs.risers);
project(outputs.screed,sources.screed,stairsTerrace.screed,sourceTerrace);
for (const step of [...stairSteps].reverse()) {
  project(outputs.screed,sources.initial,step.screedSide,plasterDonor);
  project(outputs.screed,sources.screed,step.screed,sourceScreed[step.index]);
}
// Riser ceramic never changes while the screed is filling behind it.
for (const step of stairSteps) project(outputs.screed,outputs.risers,step.riser,step.riser);
outputs.finished = Buffer.from(outputs.screed);
project(outputs.finished,sources.finished,stairsTerrace.finished,sourceTerrace);
for (const step of [...stairSteps].reverse()) {
  project(outputs.finished,sources.initial,step.treadSide,plasterDonor);
  project(outputs.finished,sources.finished,step.tread,sourceTreads[step.index]);
  const donor = sourceTreads[step.index];
  const edgeSource = [donor[3],donor[2],[donor[2][0],donor[2][1]+4],[donor[3][0],donor[3][1]+4]];
  project(outputs.finished,sources.finished,step.edge,edgeSource);
}
const directory = path.resolve("public/gallery-experience/stairs-and-terrace");
await fs.mkdir(directory,{recursive:true});
const names = { initial:"unfinished", prepared:"prepared", risers:"risers-installed", screed:"screed-complete", finished:"finished" };
for (const [key, buffer] of Object.entries(outputs)) {
  const info = await sharp(buffer,{raw:{width,height,channels:3}}).webp({quality:88}).toFile(path.join(directory,names[key]+".webp"));
  console.log(names[key],info.size);
}
