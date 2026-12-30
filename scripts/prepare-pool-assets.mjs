// Register generated plates to fixed architectural masks. All resampling is
// offline; the live renderer only draws cached images through surface clips.
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { poolGeometry, poolWaterPlane } from "../src/components/gallery-experience/poolGeometry.mjs";
import { planeCoordinates, planePoint } from "../src/components/gallery-experience/timeline.mjs";

const directory=process.argv[2];
if(!directory)throw new Error("Pass the original generated PNG directory from docs/pool-asset-prompts.json");
const files={
  landscape:{initial:"exec-b5700376-51d4-49d3-b9f0-82fd7de4242d.png",prepared:"exec-891c6765-b9d5-44f9-9863-65bd4f9c19ae.png",waterproofed:"exec-f0636282-2440-4942-a767-9211c5f6e738.png",dry:"exec-434d87f0-1449-4c4b-bc59-cdd3f556e7f1.png",water:"exec-96fd2a63-9773-4b36-b307-1705cdd751b6.png"},
  portrait:{initial:"exec-f811c745-2ee1-4645-9b43-2d2f0fc6218c.png",prepared:"exec-45b67fce-42ba-4f43-a4ee-1499866374d4.png",waterproofed:process.argv[3],dry:"exec-03f104f4-f64b-48b0-828b-20c69e652629.png",water:"exec-b05d901d-5065-4d06-bdde-4b1c6f127d7f.png"},
};
const names={initial:"unfinished",prepared:"prepared",waterproofed:"waterproofed",dry:"dry-finished",water:"finished-with-water"};
const inside=(q,x,y)=>{let hit=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],b=q[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;};

for(const layoutName of ["landscape","portrait"]){
  const g=poolGeometry(layoutName),{width,height}=g.layout;
  const source={};
  for(const [key,file] of Object.entries(files[layoutName])){
    if(!file)throw new Error("Pass the portrait waterproofing PNG filename as the third argument");
    const image=sharp(path.join(directory,file)),metadata=await image.metadata();
    if(Math.abs(metadata.width-width)>1||Math.abs(metadata.height-height)>1)throw new Error(`Unexpected native size for ${file}`);
    // A generated water plate is one pixel narrower. Extend that outermost
    // background column rather than rescaling the architecture.
    if(metadata.width<width||metadata.height<height)image.extend({right:Math.max(0,width-metadata.width),bottom:Math.max(0,height-metadata.height),extendWith:"copy"});
    source[key]=await image.removeAlpha().raw().toBuffer();
  }
  const polygon=(q,color)=>`<polygon points="${q.map(p=>p.join(',')).join(' ')}" fill="${color}"/>`;
  async function mask(shapes,holes=[]){
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="black"/>${shapes.map(q=>polygon(q,"white")).join('')}${holes.map(q=>polygon(q,"black")).join('')}</svg>`;
    return sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer();
  }
  const basinMask=await mask([g.layout.top],g.layout.openings),patioMask=await mask([g.layout.patio],g.patio.holes);
  const allMask=await mask([g.layout.patio,g.layout.outer,...g.coping.filter(s=>s.edge).map(s=>s.edge)],g.layout.openings);
  const blend=(target,photo,m)=>{for(let i=0;i<target.length;i++){const a=m[i]/255;if(a)target[i]=Math.round(target[i]*(1-a)+photo[i]*a);}};
  const output={initial:Buffer.from(source.initial),prepared:Buffer.from(source.initial)};
  blend(output.prepared,source.prepared,allMask);
  output.waterproofed=Buffer.from(output.prepared);blend(output.waterproofed,source.waterproofed,basinMask);
  output.dry=Buffer.from(output.prepared);blend(output.dry,source.dry,patioMask);

  // Correct slight generated coping-outline drift without changing the camera.
  const sourceTop=layoutName==="landscape"?[[170,531],[990,345],[1434,367],[1069,697]]:g.layout.top;
  const sourceOuter=layoutName==="landscape"?[[51,539],[978,337],[1487,363],[1127,755]]:g.layout.outer;
  function project(target,photo,dest,src,clipMask){
    const minX=Math.max(0,Math.floor(Math.min(...dest.map(p=>p[0])))),maxX=Math.min(width-1,Math.ceil(Math.max(...dest.map(p=>p[0]))));
    const minY=Math.max(0,Math.floor(Math.min(...dest.map(p=>p[1])))),maxY=Math.min(height-1,Math.ceil(Math.max(...dest.map(p=>p[1]))));
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const at=(y*width+x)*3,a=clipMask[at]/255;if(!a)continue;
      const uv=planeCoordinates(dest,[x+.5,y+.5]).map(n=>Math.min(1,Math.max(0,n))),[sx,sy]=planePoint(src,...uv);
      const ix=Math.min(width-2,Math.max(0,Math.floor(sx))),iy=Math.min(height-2,Math.max(0,Math.floor(sy))),fx=Math.min(1,Math.max(0,sx-ix)),fy=Math.min(1,Math.max(0,sy-iy));
      for(let c=0;c<3;c++){
        const value=photo[(iy*width+ix)*3+c]*(1-fx)*(1-fy)+photo[(iy*width+ix+1)*3+c]*fx*(1-fy)+photo[((iy+1)*width+ix)*3+c]*(1-fx)*fy+photo[((iy+1)*width+ix+1)*3+c]*fx*fy;
        target[at+c]=Math.round(target[at+c]*(1-a)+value*a);
      }
    }
  }
  project(output.dry,source.dry,g.layout.top,sourceTop,basinMask);
  for(const [i,s] of g.coping.entries()){
    const j=(i+1)%4;project(output.dry,source.dry,s.quad,[sourceOuter[i],sourceOuter[j],sourceTop[j],sourceTop[i]],await mask([s.quad]));
    if(s.edge)blend(output.dry,source.dry,await mask([s.edge]));
  }

  // Image models approximate mosaic size. Calibrate the interior to 2 cm using
  // the photographed colour/illumination field and an antialiased micro-grid.
  // Only material colour is prefiltered; house, garden, coping and patio remain
  // the original sharp photographs. No 30 cm sheet grid is added to the image.
  async function mosaic(target,amount){
    const field=await sharp(target,{raw:{width,height,channels:3}}).blur(5).raw().toBuffer();
    for(const surface of g.interior){
      const countX=surface.id==="left-wall"?300:150,countY=surface.id==="bottom"?300:70;
      const m=await mask([surface.quad],g.layout.openings);
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const at=(y*width+x)*3;if(!m[at]||!basinMask[at]||!inside(surface.quad,x+.5,y+.5))continue;
        let factor=0;
        for(const dx of [.125,.375,.625,.875])for(const dy of [.125,.375,.625,.875]){
          const [u,v]=planeCoordinates(surface.quad,[x+dx,y+dy]),tx=u*countX,ty=v*countY,ix=Math.floor(tx),iy=Math.floor(ty);
          const grain=((Math.imul(ix+41,73856093)^Math.imul(iy+17,19349663))>>>0)%101/100;
          const grout=tx-ix<.045||ty-iy<.045;
          factor+=(grout?1.14:.94+grain*.12)/16;
        }
        const a=amount*Math.min(m[at],basinMask[at])/255;
        for(let c=0;c<3;c++)target[at+c]=Math.round(target[at+c]*(1-a)+Math.min(255,field[at+c]*factor)*a);
      }
    }
  }
  await mosaic(output.dry,1);
  output.water=Buffer.from(output.dry);
  const wetMask=await mask([poolWaterPlane(g.layout,1)]);
  // Keep the original outlet/drain images beneath the water plate's refraction.
  const waterBasin=await mask([g.layout.top]);
  for(let i=0;i<wetMask.length;i++)wetMask[i]=Math.min(wetMask[i]||0,waterBasin[i]);
  blend(output.water,source.water,wetMask);
  await mosaic(output.water,1);
  const destination=path.resolve("public/gallery-experience/pools",layoutName==="portrait"?"mobile":"");
  await fs.mkdir(destination,{recursive:true});
  for(const [key,data]of Object.entries(output)){
    const info=await sharp(data,{raw:{width,height,channels:3}}).webp({quality:90}).toFile(path.join(destination,names[key]+".webp"));
    console.log(layoutName,names[key],info.size);
  }
}
