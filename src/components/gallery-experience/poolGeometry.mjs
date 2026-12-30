import { interval, smooth, patch } from "./timeline.mjs";

export const poolDimensions = { length: 6, width: 3, depth: 1.4, mosaic: .02, sheet: .30, copingWidth: .35, copingLength: .60, patioTile: .60 };
export const poolPhases = { preparation: [.08,.25], waterproofing: [.25,.40], mosaic: [.40,.65], coping: [.65,.78], patio: [.78,.92], dry: [.92,.96], water: [.96,.995] };
const ellipse = (x,y,rx,ry) => Array.from({length:32},(_,i)=>[x+rx*Math.cos(i*Math.PI/16),y+ry*Math.sin(i*Math.PI/16)]);

// Corners run near-left, far-left, far-right, near-right. Hidden bottom corners
// extend behind the near rim; the basin aperture performs the actual occlusion.
export const poolLayouts = {
  landscape: {
    width:1672,height:941,
    top:[[190,532],[990,343],[1434,365],[1063,695]],
    bottom:[[190,760],[990,465],[1434,507],[1063,945]],
    outer:[[78,539],[980,337],[1479,363],[1121,750]],
    outerBottom:[[78,555],[980,337],[1479,374],[1121,773]],
    patio:[[0,418],[874,309],[1672,339],[1672,941],[0,941]],
    openings:[ellipse(659,488,10,15),ellipse(1201,404,10,10),ellipse(993,591,19,6)],
    protected:[[200,180],[700,240],[1150,275],[1580,180]],
  },
  portrait: {
    width:768,height:2048,
    top:[[105,1304],[437,1049],[659,1055],[580,1341]],
    bottom:[[105,1453],[437,1133],[659,1145],[580,1525]],
    outer:[[33,1325],[431,1044],[680,1052],[628,1374]],
    outerBottom:[[33,1339],[431,1044],[680,1060],[628,1391]],
    patio:[[0,1166],[367,1028],[768,1040],[768,2048],[0,2048]],
    openings:[ellipse(309,1182,6,12),ellipse(550,1085,6,7),ellipse(469,1247,14,5)],
    protected:[[80,920],[350,650],[700,990],[450,700]],
  },
};

export function poolGeometry(layoutName) {
  const layout=poolLayouts[layoutName],t=layout.top,b=layout.bottom,o=layout.outer,ob=layout.outerBottom;
  const interior=[
    {id:"bottom",quad:[b[1],b[2],b[3],b[0]],columns:10,rows:20},
    {id:"left-wall",quad:[t[0],t[1],b[1],b[0]],columns:20,rows:5},
    {id:"far-wall",quad:[t[1],t[2],b[2],b[1]],columns:10,rows:5},
  ].map(s=>({...s,role:"mosaic",clip:t,holes:layout.openings}));
  const coping=Array.from({length:4},(_,i)=>{
    const j=(i+1)%4,columns=i%2?5:10;
    return {id:`coping-${i}`,role:"coping",quad:[o[i],o[j],t[j],t[i]],columns,rows:1,
      edge:i>=2?[o[i],o[j],ob[j],ob[i]]:null,order:i};
  });
  // Extend the installation grid beyond every visible patio corner, including
  // the longer portrait foreground. The garden boundary supplies the crop.
  const groundPlane=patch([t[1],t[2],t[3],t[0]],...(layoutName==="portrait"?[-.9,-.2,1.5,1.5]:[-1.1,-.4,1.5,1.3]));
  const patio={id:"patio",role:"patio",quad:groundPlane,clip:layout.patio,
    holes:[[...o.slice(0,3),ob[2],ob[3],ob[0]]],columns:layoutName==="portrait"?12:13,rows:17};
  return {layout,interior,coping,patio};
}

export function poolFraming(width,height,layoutName=width<=height?"portrait":"landscape") {
  const size=poolLayouts[layoutName],scale=Math.max(width/size.width,height/size.height);
  return {scale,offsetX:(width-size.width*scale)/2,offsetY:(height-size.height*scale)*(layoutName==="portrait"?.68:.5),layoutName};
}

export function poolPieceProgress(progress,index,count,phase) {
  const [start,end]=poolPhases[phase],duration=phase==="mosaic"?.018:.028;
  const begins=start+index/Math.max(1,count-1)*(end-start-duration);
  return smooth(interval(progress,begins,begins+duration));
}

export function poolWaterLevel(progress) { return smooth(interval(progress,...poolPhases.water)); }
export function poolWaterPlane(layout,level) {
  // Water stops ten centimetres below the upper rim. It never reaches coping.
  const fraction=level*(1-.10/poolDimensions.depth);
  return layout.bottom.map((p,i)=>p.map((n,axis)=>n+(layout.top[i][axis]-n)*fraction));
}
