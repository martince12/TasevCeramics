"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { createKitchenScene } from "./KitchenScene";
import { attachScrollTimeline } from "./ScrollTimeline";
import "./gallery-experience.css";

const sceneFactories = { kitchen: createKitchenScene };

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

export default function GalleryExperience({ config }) {
  const root = useRef(null);
  const canvas = useRef(null);

  useEffect(() => {
    const element = root.current;
    const surface = canvas.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false, generation = 0, cleanup = () => {};
    const setup = async () => {
      const current = ++generation;
      cleanup();
      cleanup = () => {};
      delete element.dataset.enhanced;
      delete element.dataset.progress;
      if (preference.matches || !window.ResizeObserver || !sceneFactories[config.id]) return;
      try {
        if (!surface.getContext("2d")) return;
        // The initial image is server-rendered. Only two additional compressed
        // plates are needed, and they load after hydration, not before first paint.
        const entries = await Promise.all(Object.entries(config.assets).map(async ([key, src]) => [key, await loadImage(src)]));
        if (disposed || current !== generation) return;
        const scene = sceneFactories[config.id](surface, Object.fromEntries(entries));
        try {
          // Reserve the scroll layout while the unfinished poster stays visible.
          // Canvas and text are revealed together after the first measured frame.
          element.dataset.enhanced = "pending";
          const detach = attachScrollTimeline(element, surface, scene, config.stages, () => {
            delete element.dataset.enhanced;
            cleanup();
          }, () => { element.dataset.enhanced = "true"; });
          cleanup = () => { detach(); scene.dispose(); };
        } catch (error) { scene.dispose(); throw error; }
      } catch {
        // Asset or rendering failure leaves normal-flow imagery and real work
        // accessible. Never leave a multi-screen empty sticky container behind.
        delete element.dataset.enhanced;
      }
    };
    setup();
    preference.addEventListener("change", setup);
    return () => { disposed = true; generation++; cleanup(); preference.removeEventListener("change", setup); };
  }, [config]);

  return (
    <>
      <Link className="experience-back" href={config.backHref} aria-label="Назад кон галеријата на почетната страница"><span aria-hidden="true">←</span> Назад</Link>
      <section ref={root} className="gallery-experience" aria-label="Концептуелна визуелизација на реновирање кујна">
        <div className="experience-sticky">
          <Image className="experience-poster" src={config.assets.initial} alt="Концептуелна кујна пред реновирање, со необработени ѕидови и бетонски под" fill sizes="100vw" priority />
          <canvas ref={canvas} className="experience-canvas" aria-hidden="true" />
          <div className="experience-shade" aria-hidden="true" />
          <div className="experience-texts" aria-hidden="true">
            {config.stages.map(stage => <div key={stage.title} data-scene-text className="experience-text">
              <h2>{stage.title}</h2><p>{stage.description}</p>
            </div>)}
          </div>
          <div className="experience-scroll" data-scroll-indicator aria-hidden="true"><span>Scroll down</span><span className="experience-arrows">↓ ↓</span></div>
        </div>
        <div className="experience-fallback">
          <p className="experience-caption">Концептуелна визуелизација · Подготовката се избира според подлогата.</p>
          <div className="experience-stages">
            <figure><Image src={config.assets.prepared} width={1536} height={1024} sizes="(max-width: 700px) 100vw, 50vw" loading="lazy" alt="Концептуелната кујна со подготвени ѕидови и израмнет под" /><figcaption>Подготовка на ѕидовите и израмнување на подот.</figcaption></figure>
            <figure><Image src={config.assets.finished} width={1536} height={1024} sizes="(max-width: 700px) 100vw, 50vw" loading="lazy" alt="Истата концептуелна кујна со завршени керамички површини" /><figcaption>Прецизно поставена керамика и чисти споеви.</figcaption></figure>
          </div>
        </div>
      </section>
    </>
  );
}
