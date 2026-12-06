"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { ProjectItem } from "@/lib/content-types";

type Props = { heading: string; items: ProjectItem[] };

const pad = (value: number) => String(value).padStart(2, "0");

/** One card travelling along the spiral: position/scale/blur derive from its distance to the centre. */
function HelixCard({ item, index, count, progress }: { item: ProjectItem; index: number; count: number; progress: MotionValue<number> }) {
  const d = (v: number) => index - v * (count - 1);
  const transform = useTransform(progress, (v) => {
    const k = d(v);
    const x = Math.sin(k * 0.95) * 30;
    const y = k * 38;
    const scale = Math.max(0.32, 1 - Math.abs(k) * 0.34);
    const rotate = Math.sin(k * 0.95) * -7;
    return `translate(-50%, -50%) translate(${x}vw, ${y}vh) scale(${scale}) rotate(${rotate}deg)`;
  });
  const opacity = useTransform(progress, (v) => Math.max(0, Math.min(1, 1.3 - Math.abs(d(v)) * 0.5)));
  const filter = useTransform(progress, (v) => `blur(${Math.min(Math.abs(d(v)) * 2.4, 9).toFixed(1)}px)`);
  const zIndex = useTransform(progress, (v) => Math.round(100 - Math.abs(d(v)) * 10));
  const { title, category, href, image } = item;
  const external = href.startsWith("http");

  return (
    <motion.a
      className="helix-card"
      style={{ transform, opacity, filter, zIndex }}
      href={href || undefined}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener" : undefined}
      aria-label={`${title} — ${category}`}
    >
      {image ? (
        <Image src={image} alt="" width={1600} height={1200} sizes="460px" loading="eager" />
      ) : (
        <span className="work-placeholder" aria-hidden="true">{title}</span>
      )}
      <span className="helix-play" aria-hidden="true"><ArrowUpRight size={22} /></span>
    </motion.a>
  );
}

/**
 * Selected work as a pinned horizontal gallery: on wide screens the section
 * sticks while vertical scrolling slides the cards sideways. On narrow screens
 * and with reduced motion it falls back to a native swipeable row.
 */
export function WorkGallery({ heading, items }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const media = window.matchMedia("(min-width: 900px)");
    const measure = () => {
      const enabled = media.matches && !reducedMotion;
      setPinned(enabled);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (trackRef.current) observer.observe(trackRef.current);
    media.addEventListener("change", measure);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", measure);
      window.removeEventListener("resize", measure);
    };
  }, [reducedMotion, items.length]);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.35 });
  const [active, setActive] = useState(0);
  useMotionValueEvent(smooth, "change", (v) => setActive(Math.max(0, Math.min(items.length - 1, Math.round(v * (items.length - 1))))));

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="work"
      data-pinned={pinned ? "" : undefined}
      aria-labelledby="projects-title"
      style={pinned ? { height: `${100 + (items.length - 1) * 62}vh` } : undefined}
    >
      <div className="work-sticky">
        <div className="shell work-header">
          <h2 id="projects-title">{heading}</h2>
          <p className="work-meta">
            <span>{pad(items.length)} projects</span>
            <span className="work-hint" aria-hidden="true">{pinned ? "Scroll to spin →" : "Swipe to explore →"}</span>
          </p>
        </div>

        {pinned && (
          <div className="helix">
            <div className="helix-info" aria-live="polite">
              <p className="work-index"><span>{pad(active + 1)}</span>{items[active]?.category}</p>
              <h3>{items[active]?.title}</h3>
              <p className="work-description">{items[active]?.description}</p>
              {items[active]?.stack && <p className="stack">{items[active].stack}</p>}
            </div>
            {items.map((item, index) => (
              <HelixCard key={`${item.title}-${index}`} item={item} index={index} count={items.length} progress={smooth} />
            ))}
          </div>
        )}

        <motion.div ref={trackRef} className="work-track" hidden={pinned} style={undefined}>
          {items.map(({ title, category, stack, description, href, image, theme }, index) => (
            <article className="work-card" data-theme={theme} key={`${title}-${index}`}>
              <a
                className="work-media"
                href={href || undefined}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noopener" : undefined}
                aria-label={href ? `Open ${title}` : undefined}
                tabIndex={href ? undefined : -1}
              >
                {image ? (
                  <Image
                    src={image}
                    alt={`${title} — ${category}`}
                    width={1600}
                    height={1200}
                    sizes="(min-width: 900px) 640px, 86vw"
                    loading="eager"
                  />
                ) : (
                  <span className="work-placeholder" aria-hidden="true">{title}</span>
                )}
                {href && (
                  <span className="work-open" aria-hidden="true">
                    <ArrowUpRight size={22} />
                  </span>
                )}
              </a>
              <div className="work-body">
                <p className="work-index">
                  <span>{pad(index + 1)}</span>
                  {category}
                </p>
                <h3>{title}</h3>
                <p className="work-description">{description}</p>
                {stack && <p className="stack">{stack}</p>}
              </div>
            </article>
          ))}
        </motion.div>

      </div>
    </section>
  );
}
