import { interval, smooth, patch, planePoint } from "./timeline.mjs";

export const stoneDimensions = { length: .15, height: .04, thickness: .02, wallHeight: 2.4 };
export const stonePhases = { preparation: [.12, .32], installation: [.32, .90], finished: [.90, 1] };
export const stoneLayouts = {
  landscape: {
    width: 1672, height: 941,
    walls: [
      { id: "main", length: 3.6, quad: [[504,294],[1245,305],[1245,725],[504,736]], irregular: true },
      { id: "return", length: .45, quad: [[1245,305],[1304,285],[1304,736],[1245,725]] },
      { id: "pier", length: .32, quad: [[1304,285],[1370,287],[1370,736],[1304,736]] },
    ],
    protected: [[350,480],[750,170],[900,840],[1500,670]],
  },
  portrait: {
    width: 941, height: 1672,
    walls: [
      { id: "main", length: 3.6, quad: [[172,606],[755,657],[755,1046],[173,1085]], irregular: true },
      { id: "return", length: .45, quad: [[755,657],[814,644],[814,1055],[755,1046]] },
      { id: "pier", length: .32, quad: [[814,644],[856,648],[856,1053],[814,1055]] },
    ],
    protected: [[120,900],[440,400],[500,1300],[900,1000]],
  },
};

// Shared physical course heights carry continuously around both corners.
const rawHeights = Array.from({ length: 60 }, (_, row) => [.034,.042,.038,.048,.036,.044,.04][row % 7]);
const totalHeight = rawHeights.reduce((a, b) => a + b, 0);
export const stoneCourses = rawHeights.reduce((rows, height, row) => {
  const top = row ? rows[row - 1].bottom : 0;
  rows.push({ top, bottom: row === 59 ? 1 : top + height / totalHeight }); return rows;
}, []);
export const stoneEdge = row => .022 + [0,.018,.007,.026,.012,.003,.021,.009][row % 8];

export function stoneGeometry(layoutName = "landscape") {
  const layout = stoneLayouts[layoutName], stones = [];
  const surfaces = layout.walls.map((wall, surfaceIndex) => {
    const left = row => wall.irregular ? stoneEdge(row) : 0;
    const contourUV = [[left(0),0],[1,0],[1,1]];
    for (let row = stoneCourses.length - 1; row >= 0; row--) {
      contourUV.push([left(row),stoneCourses[row].bottom],[left(row),stoneCourses[row].top]);
    }
    const contour = contourUV.map(([u,v]) => planePoint(wall.quad,u,v));
    for (const [row, course] of stoneCourses.entries()) {
      let start = -(row % 2 ? .075 : 0), column = 0;
      while (start < wall.length) {
        const length = .15 + Math.sin(row * 7 + column * 13) * .012;
        const x0 = Math.max(left(row), start / wall.length), x1 = Math.min(1,(start + length) / wall.length);
        if (x1 > x0) {
          const quad = patch(wall.quad,x0,course.top,x1,course.bottom);
          // Slightly chipped approach outlines; settled cells share exact edges,
          // leaving the natural irregularity and relief to the photographic face.
          const outline = [[x0,course.top],[x0+(x1-x0)*.47,course.top+.025*(course.bottom-course.top)],
            [x1,course.top],[x1-.008*(x1-x0),course.bottom],[x0+(x1-x0)*.45,course.bottom-.02*(course.bottom-course.top)],[x0,course.bottom]]
            .map(([u,v]) => planePoint(wall.quad,u,v));
          stones.push({ surfaceIndex, row, column, x0, x1, quad, outline, length: (x1-x0)*wall.length, height: (course.bottom-course.top)*stoneDimensions.wallHeight });
        }
        start += length; column++;
      }
    }
    return { ...wall, contour };
  });
  stones.sort((a,b) => b.row-a.row || a.surfaceIndex-b.surfaceIndex || a.column-b.column);
  return { layout, surfaces, stones };
}

export function stoneFraming(width, height, layoutName = width <= height ? "portrait" : "landscape") {
  const size = stoneLayouts[layoutName], scale = Math.max(width/size.width,height/size.height);
  return { scale, offsetX: (width-size.width*scale)/2, offsetY: (height-size.height*scale)*(layoutName === "portrait" ? .57 : .5), layoutName };
}
export function stonePieceProgress(progress, index, count) {
  const start = .32 + index/Math.max(1,count-1)*.57;
  return smooth(interval(progress,start,start+.01));
}
