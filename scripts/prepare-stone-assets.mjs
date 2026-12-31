// Offline registration keeps every stage attached to the initial architecture.
// Only the three wall planes change; no live texture triangulation is needed.
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { stoneGeometry } from "../src/components/gallery-experience/stoneGeometry.mjs";
import { planeCoordinates, planePoint } from "../src/components/gallery-experience/timeline.mjs";

const manifest = JSON.parse(await fs.readFile("docs/stone-asset-prompts.json", "utf8"));
const directory = process.argv[2] || manifest.sourceDirectory;
const names = { initial: "unfinished", prepared: "prepared", finished: "finished" };

for (const name of ["landscape", "portrait"]) {
  const g = stoneGeometry(name), { width, height } = g.layout;
  const images = {};
  for (const [key, file] of Object.entries(manifest.files[name])) {
    const image = sharp(path.join(directory, file)), metadata = await image.metadata();
    if (metadata.width !== width || metadata.height !== height) throw new Error(`Unexpected native size for ${file}`);
    images[key] = await image.removeAlpha().raw().toBuffer();
  }
  const mask = async points => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="black"/><polygon fill="white" points="${points.map(p=>p.join(',')).join(' ')}"/></svg>`)).removeAlpha().raw().toBuffer();
  async function project(target, source, surface, sourceQuad, contour, sourceWidth=width, sourceHeight=height) {
    const m = await mask(contour), dest = surface.quad;
    const minX = Math.max(0, Math.floor(Math.min(...dest.map(p=>p[0])))), maxX = Math.min(width-1, Math.ceil(Math.max(...dest.map(p=>p[0]))));
    const minY = Math.max(0, Math.floor(Math.min(...dest.map(p=>p[1])))), maxY = Math.min(height-1, Math.ceil(Math.max(...dest.map(p=>p[1]))));
    for (let y=minY; y<=maxY; y++) for (let x=minX; x<=maxX; x++) {
      const at=(y*width+x)*3, alpha=m[at]/255; if (!alpha) continue;
      const uv=planeCoordinates(dest,[x+.5,y+.5]).map(v=>Math.max(0,Math.min(1,v)));
      const [sx,sy]=planePoint(sourceQuad,...uv), ix=Math.min(sourceWidth-2,Math.max(0,Math.floor(sx))), iy=Math.min(sourceHeight-2,Math.max(0,Math.floor(sy)));
      const fx=Math.min(1,Math.max(0,sx-ix)), fy=Math.min(1,Math.max(0,sy-iy));
      for (let c=0;c<3;c++) {
        const value=source[(iy*sourceWidth+ix)*3+c]*(1-fx)*(1-fy)+source[(iy*sourceWidth+ix+1)*3+c]*fx*(1-fy)+source[((iy+1)*sourceWidth+ix)*3+c]*(1-fx)*fy+source[((iy+1)*sourceWidth+ix+1)*3+c]*fx*fy;
        target[at+c]=Math.round(target[at+c]*(1-alpha)+value*alpha);
      }
    }
  }
  const output={ initial:images.initial, prepared:Buffer.from(images.initial) };
  for (const [i,surface] of g.surfaces.entries()) await project(output.prepared,images.prepared,surface,manifest.registration[name].prepared[i],surface.quad);
  output.finished=Buffer.from(output.prepared);
  // Reuse one physical stone pattern in both camera views. The independently
  // generated portrait reference had larger pieces, so its material is replaced
  // by the calibrated landscape face, not by stretching the portrait building.
  const stonePhoto=name==="portrait"?await sharp(path.join(directory,manifest.files.landscape.finished)).removeAlpha().raw().toBuffer():images.finished;
  for (const [i,surface] of g.surfaces.entries()) await project(output.finished,stonePhoto,surface,manifest.registration.landscape.finished[i],surface.contour,1672,941);
  const destination=path.resolve("public/gallery-experience/stone",name==="portrait"?"mobile":"");
  await fs.mkdir(destination,{recursive:true});
  for (const [key,data] of Object.entries(output)) {
    const info=await sharp(data,{raw:{width,height,channels:3}}).webp({quality:92}).toFile(path.join(destination,names[key]+".webp"));
    console.log(name,names[key],info.size);
  }
}
