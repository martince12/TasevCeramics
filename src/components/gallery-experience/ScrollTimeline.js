import { interval, scrollProgress, smooth } from "./timeline.mjs";

// Passive native scrolling, one isolated canvas redraw per requested frame.
// There is no continuous animation loop and no React state update on scroll.
export function attachScrollTimeline(root, canvas, scene, stages, onFailure, onReady = () => {}) {
  const texts = [...root.querySelectorAll("[data-scene-text]")];
  const indicator = root.querySelector("[data-scroll-indicator]");
  let frame = 0;
  let needsResize = true;
  let lastProgress = -1;
  let failed = false;
  const render = () => {
    frame = 0;
    if (failed) return;
    const resized = needsResize;
    try {
      if (needsResize) { scene.resize(); needsResize = false; }
      const bounds = root.getBoundingClientRect();
      const progress = scrollProgress(bounds.top, bounds.height, canvas.clientHeight);
      if (progress === lastProgress && !resized) return;
      const initializing = lastProgress < 0;
      lastProgress = progress;
      scene.draw(progress);
      root.dataset.progress = progress.toFixed(4);
      texts.forEach((element, index) => {
        const stage = stages[index];
        const enter = smooth(interval(progress, stage.start + 0.012, stage.start + 0.035));
        const leave = index === stages.length - 1 ? 1 : 1 - smooth(interval(progress, stage.end - 0.035, stage.end - 0.008));
        const opacity = enter * leave;
        element.style.opacity = opacity;
        element.style.transform = `translateY(${(1 - opacity) * 12}px)`;
      });
      indicator.style.opacity = 1 - interval(progress, 0.02, 0.1);
      if (initializing) onReady();
    } catch {
      failed = true;
      onFailure();
    }
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
  const resize = () => { needsResize = true; schedule(); };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  schedule();
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", resize);
  };
}
