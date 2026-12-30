import { interval, smooth, patch } from "./timeline.mjs";
import { poolGeometry, poolFraming, poolPieceProgress, poolWaterLevel, poolWaterPlane } from "./poolGeometry.mjs";

function polygon(context,points) {
  points.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));context.closePath();
}

export function createPoolScene(canvas,images,layoutName="landscape") {
  const context=canvas.getContext("2d",{alpha:false});
  if(!context)throw new Error("Canvas unavailable");
  const geometry=poolGeometry(layoutName);
  let textures={},surfaces,framing,transform;

  function resize() {
    const bounds=canvas.getBoundingClientRect();
    const ratio=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(1800000/Math.max(1,bounds.width*bounds.height)));
    const width=Math.round(bounds.width*ratio),height=Math.round(bounds.height*ratio);
    if(canvas.width===width&&canvas.height===height&&surfaces)return;
    canvas.width=width;canvas.height=height;
    framing=poolFraming(width,height,layoutName);
    transform=q=>q.map(([x,y])=>[x*framing.scale+framing.offsetX,y*framing.scale+framing.offsetY]);
    Object.values(textures).forEach(t=>{t.width=t.height=0;});
    textures=Object.fromEntries(Object.entries(images).map(([key,image])=>{
      const texture=document.createElement("canvas");texture.width=width;texture.height=height;
      const painter=texture.getContext("2d",{alpha:false});
      if(!painter)throw new Error("Texture canvas unavailable");
      painter.imageSmoothingEnabled=true;painter.imageSmoothingQuality="high";
      painter.drawImage(image,framing.offsetX,framing.offsetY,geometry.layout.width*framing.scale,geometry.layout.height*framing.scale);
      return[key,texture];
    }));
    surfaces=[...geometry.interior,...geometry.coping,geometry.patio].map(s=>{
      const quad=transform(s.quad),tiles=[];
      for(let row=0;row<s.rows;row++)for(let col=0;col<s.columns;col++)
        tiles.push(patch(quad,col/s.columns,row/s.rows,(col+1)/s.columns,(row+1)/s.rows));
      return {...s,quad,clip:transform(s.clip||s.quad),holes:(s.holes||[]).map(transform),edge:s.edge?transform(s.edge):null,tiles};
    });
  }

  function clip(shapes) {context.beginPath();shapes.forEach(q=>polygon(context,q));context.clip();}
  function boundary(surface) {
    clip([surface.clip]);
    if(surface.holes.length){
      context.beginPath();context.rect(-canvas.width*2,-canvas.height*2,canvas.width*5,canvas.height*5);
      surface.holes.forEach(q=>polygon(context,q));context.clip("evenodd");
    }
  }
  function material(surface,texture,masks) {
    context.save();boundary(surface);clip(masks);context.drawImage(texture,0,0);context.restore();
  }
  function preparation(progress) {
    for(const surface of surfaces){
      const start=surface.id==="bottom"?.12:surface.role==="patio"?.10:.08;
      const passes=Array.from({length:4},(_,i)=>{
        const spread=smooth(interval(progress,start+i*.009,.223+i*.009));
        return patch(surface.quad,i/4,0,(i+1)/4,spread);
      });
      material(surface,textures.prepared,passes);
      if(surface.edge)material({...surface,clip:surface.edge},textures.prepared,[surface.edge]);
    }
  }
  function waterproof(progress) {
    for(const surface of surfaces.filter(s=>s.role==="mosaic")){
      const passes=Array.from({length:4},(_,i)=>patch(surface.quad,i/4,0,(i+1)/4,smooth(interval(progress,.25+i*.012,.364+i*.012))));
      material(surface,textures.waterproofed,passes);
    }
  }
  function install(progress,role) {
    const group=surfaces.filter(s=>s.role===role);
    const count=group.reduce((n,s)=>n+s.tiles.length,0);let first=0;
    for(const surface of group){
      const amounts=surface.tiles.map((_,i)=>poolPieceProgress(progress,first+i,count,role));
      first+=surface.tiles.length;
      const settled=surface.tiles.filter((_,i)=>amounts[i]===1);
      // One shared clip for settled sheets: the photo supplies fine mosaic
      // joints, never a second grid outlining the 30 cm installation groups.
      if(settled.length)material(surface,textures.dry,settled.length===surface.tiles.length?[surface.quad]:settled);
      if(surface.edge){
        const edgeTiles=amounts.flatMap((a,i)=>a===1?[patch(surface.edge,i/surface.columns,0,(i+1)/surface.columns,1)]:[]);
        if(edgeTiles.length)material({...surface,clip:surface.edge},textures.dry,edgeTiles);
      }
      surface.tiles.forEach((tile,i)=>{
        const amount=amounts[i];if(!amount||amount===1)return;
        const distance=(1-amount)*framing.scale*(role==="mosaic"?3:7);
        context.save();boundary(surface);clip([tile]);context.translate(distance*.15,-distance);
        boundary(surface);clip([tile]);context.globalAlpha=Math.min(1,amount*5);
        context.drawImage(textures.dry,0,0);context.restore();
        if(surface.edge){
          context.save();context.globalAlpha=amount;
          material({...surface,clip:surface.edge},textures.dry,[patch(surface.edge,i/surface.columns,0,(i+1)/surface.columns,1)]);
          context.restore();
        }
      });
    }
  }
  function draw(progress) {
    if(!surfaces)return;
    context.drawImage(progress>=.92?textures.dry:progress>=.40?textures.waterproofed:progress>=.25?textures.prepared:textures.initial,0,0);
    if(progress>.08&&progress<.25)preparation(progress);
    if(progress>.25&&progress<.40)waterproof(progress);
    if(progress>=.40&&progress<.92){
      install(progress,"mosaic");
      if(progress>.65)install(progress,"coping");
      if(progress>.78)install(progress,"patio");
    }
    const water=poolWaterLevel(progress);
    if(water){
      context.save();clip([transform(geometry.layout.top)]);clip([transform(poolWaterPlane(geometry.layout,water))]);
      context.globalAlpha=smooth(interval(water,0,.16));context.drawImage(textures.water,0,0);context.restore();
    }
  }
  return {resize,draw,dispose(){Object.values(textures).forEach(t=>{t.width=t.height=0;});textures={};surfaces=undefined;canvas.width=canvas.height=0;}};
}
