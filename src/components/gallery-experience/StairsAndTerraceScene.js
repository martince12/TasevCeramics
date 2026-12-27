import { interval, smooth, patch } from "./timeline.mjs";
import { stairsSize, stairSteps, stairsTerrace, stairsFraming, stairsPieceProgress, stairsPhases } from "./stairsGeometry.mjs";

function polygon(context, points) {
  points.forEach(([x,y], i) => i ? context.lineTo(x,y) : context.moveTo(x,y));
  context.closePath();
}

export function createStairsAndTerraceScene(canvas, images) {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas unavailable");
  let textures = {}, steps, terrace, framing;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1800000 / Math.max(1, bounds.width * bounds.height)));
    const width = Math.round(bounds.width * ratio), height = Math.round(bounds.height * ratio);
    if (canvas.width === width && canvas.height === height && steps) return;
    canvas.width = width; canvas.height = height;
    framing = stairsFraming(width, height);
    const transform = points => points.map(([x,y]) => [x * framing.scale + framing.offsetX, y * framing.scale + framing.offsetY]);
    Object.values(textures).forEach(t => { t.width = t.height = 0; });
    textures = Object.fromEntries(Object.entries(images).map(([key,image]) => {
      const texture = document.createElement("canvas");
      texture.width = width; texture.height = height;
      const painter = texture.getContext("2d", { alpha: false });
      if (!painter) throw new Error("Texture canvas unavailable");
      painter.drawImage(image, framing.offsetX, framing.offsetY, stairsSize.width * framing.scale, stairsSize.height * framing.scale);
      return [key,texture];
    }));
    steps = stairSteps.map(s => Object.fromEntries(Object.entries(s).filter(([key]) => !["index","verticalScale"].includes(key)).map(([key,q]) => [key,transform(q)])));
    terrace = Object.fromEntries(Object.entries(stairsTerrace).map(([key,q]) => [key,transform(q)]));
  }

  function clip(shapes) {
    context.beginPath(); shapes.forEach(q => polygon(context,q)); context.clip();
  }

  function material(shapes, texture, masks = shapes, holes = []) {
    context.save(); clip(shapes);
    if (holes.length) {
      context.beginPath(); context.rect(-canvas.width*2,-canvas.height*2,canvas.width*5,canvas.height*5);
      holes.forEach(q => polygon(context,q)); context.clip("evenodd");
    }
    clip(masks); context.drawImage(texture,0,0); context.restore();
  }

  function place(shapes, amount, texture, distance = 8, holes = []) {
    if (!amount) return;
    if (amount === 1) { material(shapes,texture,shapes,holes); return; }
    context.save(); clip(shapes);
    if (holes.length) {
      context.beginPath(); context.rect(-canvas.width*2,-canvas.height*2,canvas.width*5,canvas.height*5);
      holes.forEach(q => polygon(context,q)); context.clip("evenodd");
    }
    const offset = (1-amount)*framing.scale*distance;
    context.translate(-offset*.3,-offset); clip(shapes);
    // Mask the source as well as its destination while a terrace piece moves.
    if (holes.length) {
      context.beginPath(); context.rect(-canvas.width*2,-canvas.height*2,canvas.width*5,canvas.height*5);
      holes.forEach(q => polygon(context,q)); context.clip("evenodd");
    }
    context.globalAlpha = Math.min(1, amount*5);
    context.drawImage(texture,0,0); context.restore();
  }

  function prepare(progress) {
    if (progress <= .08) return;
    const surfaces = [...steps.flatMap(s => [s.rawRiser,s.rawTread]),terrace.raw];
    if (progress >= .20) { material(surfaces,textures.prepared); return; }
    surfaces.forEach((q,i) => {
      const spread = smooth(interval(progress,.08+i*.003,.16+i*.003));
      material([q],textures.prepared,[patch(q,0,0,spread,1)]);
    });
  }

  function draw(progress) {
    if (!steps) return;
    context.drawImage(textures.initial,0,0);
    prepare(progress);
    // Risers are installed in their entirety before either screed or treads.
    steps.forEach((step,i) => place([step.riser],stairsPieceProgress(progress,i,steps.length,"risers"),textures.risers));

    if (progress > stairsPhases.screed[0]) {
      const surfaces = [...steps.map(s => s.screed),terrace.screed];
      surfaces.forEach((q,i) => {
        const spread = stairsPieceProgress(progress,i,surfaces.length,"screed");
        if (!spread) return;
        const masks = [patch(q,0,0,1,spread)];
        material([q],textures.screed,masks);
        if (i < steps.length) place([steps[i].screedSide],spread,textures.screed,0);
      });
      // Fixed ceramic risers occlude the screed filling behind their top edges.
      material(steps.map(s => s.riser),textures.risers);
    }

    // A separate interval installs the horizontal ceramic slabs and their
    // physical 2 cm noses / 1 cm ceramic edges. No metal profile is drawn.
    steps.forEach((step,i) => {
      const amount = stairsPieceProgress(progress,i,steps.length,"treads");
      place([step.treadSide],amount,textures.finished,0);
      place([step.tread,step.edge],amount,textures.finished,5);
      if (amount) {
        context.save(); clip([step.riser]); clip([step.shadow]);
        context.globalAlpha = .23*amount; context.fillStyle = "#171614";
        context.fillRect(0,0,canvas.width,canvas.height); context.restore();
      }
    });

    if (progress > .75) {
      const tiles = Array.from({length:6},(_,i) => patch(terrace.finished,(i%3)/3,Math.floor(i/3)/2,(i%3+1)/3,(Math.floor(i/3)+1)/2));
      const settled = tiles.filter((_,i) => stairsPieceProgress(progress,i,tiles.length,"terrace")===1);
      if (settled.length) material([terrace.finished],textures.finished,settled,[steps[5].tread]);
      tiles.forEach((q,i) => {
        const placed = stairsPieceProgress(progress,i,tiles.length,"terrace");
        if (placed && placed < 1) place([q],placed,textures.finished,5,[steps[5].tread]);
      });
    }
  }

  return { resize, draw, dispose() {
    Object.values(textures).forEach(t => { t.width = t.height = 0; });
    textures = {}; steps = undefined; canvas.width = canvas.height = 0;
  } };
}
