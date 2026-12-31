import UiIcon from "@/components/UiIcon";
﻿import Link from "next/link";
import { imagesByCategory, categories } from "@/data/galleryData";
import { notFound } from "next/navigation";
import GalleryLightboxGrid from "@/components/GalleryLightboxGrid";
import JsonLd from "@/components/JsonLd";
import { breadcrumbSchema, pageMetadata } from "@/lib/seo";
import { localService, serviceContent } from "@/data/serviceContent";
import GalleryExperience from "@/components/gallery-experience/GalleryExperience";
import { kitchenExperience, bathroomExperience, livingRoomExperience, stairsAndTerraceExperience, poolExperience, stoneExperience } from "@/data/galleryExperiences";

export function generateStaticParams() {
  return categories.map(({ slug }) => ({ category: slug }));
}

export async function generateMetadata({ params }) {
  const { category } = await params;
  const selected = categories.find((item) => item.slug === category);
  if (!selected) notFound();
  return pageMetadata({
    title: selected.seoTitle,
    description: selected.description,
    path: `/gallery/${selected.slug}`,
    image: { url: selected.cover, width: selected.coverWidth, height: selected.coverHeight, alt: selected.imageAlt },
  });
}

export default async function CategoryPage({ params }) {
  const { category } = await params;
  const selected = categories.find((item) => item.slug === category);
  if (!selected) notFound();
  const images = imagesByCategory[category];
  const experience = category === "kitchen" ? kitchenExperience : category === "bathroom" ? bathroomExperience : category === "living-room" ? livingRoomExperience : category === "stairs-and-terrace" ? stairsAndTerraceExperience : category === "pools" ? poolExperience : category === "stone" ? stoneExperience : null;
  const immersive = Boolean(experience);
  const content = (
    <>
      {immersive && <p className={`${category}-concept-label`}>Воведот е концептуелна визуелизација на процесот. Фотографиите подолу се од нашите реални изработки.</p>}
      <nav className="breadcrumbs" aria-label="Патека до страницата">
        <ol>
          <li><Link href="/">Почетна</Link></li>
          <li><span aria-hidden="true">/</span><Link href="/#gallery">Галерија</Link></li>
          <li><span aria-hidden="true">/</span><span aria-current="page">{selected.title}</span></li>
        </ol>
      </nav>
      <div className="section-heading" data-reveal="up"><div><p className="eyebrow">Изработени проекти / Галерија{category === "kitchen" ? " / Кујна" : ""}</p><h1>{category === "kitchen" ? "Нашите изработки" : selected.title}</h1></div><p>{selected.description}<span className="category-count">{images.length} фотографии · Погледнете ја изработката одблиску.</span></p></div>
      <nav className="category-nav" aria-label="Категории на проекти">{categories.map((item) => <Link key={item.slug} href={`/gallery/${item.slug}`} aria-current={item.slug === category ? "page" : undefined}>{item.title}</Link>)}</nav>
      <GalleryLightboxGrid images={images} title={selected.title} imageAlt={selected.imageAlt} />
      <section className="service-section service-copy" aria-labelledby="category-service-title">
        <h2 id="category-service-title">{selected.seoTitle}</h2>
        {serviceContent[category].paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <p>За подготовката и текот на работата, прочитајте повеќе за услугите на <Link className="service-inline-link" href={localService.path}>керамичар во Кавадарци</Link>. За планирање на буџетот, погледнете ја <Link className="service-inline-link" href="/#pricing">ориентативната проценка на цена</Link>.</p>
      </section>
      <div className="gallery-end"><p>Имате проект на ум?</p><Link href="/#contact" className="text-link">Разговарајте со нас <UiIcon /></Link></div>
    </>
  );
  return (
    <main id="main-content" className={immersive ? `immersive-${category}` : "category-page container"}>
      <JsonLd data={breadcrumbSchema(selected)} />
      {immersive && <GalleryExperience config={experience} />}
      {immersive ? <div className={`category-page container ${category}-projects`}>{content}</div> : content}
    </main>
  );
}
