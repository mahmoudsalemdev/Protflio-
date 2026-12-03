"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { ProjectItem } from "@/lib/content-types";

type Props = { heading: string; items: ProjectItem[] };

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Selected work as a pinned horizontal gallery: on wide screens the section
 * sticks while vertical scrolling slides the cards sideways. On narrow screens
 * and with reduced motion it falls back to a native swipeable row.
 */
export function WorkGallery({ heading, items }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const [pinned, setPinned] = useState(false);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const media = window.matchMedia("(min-width: 900px)");
    const measure = () => {
      const track = trackRef.current;
      const enabled = media.matches && !reducedMotion;
      setPinned(enabled);
      if (!track || !enabled) return setDistance(0);
      setDistance(Math.max(0, track.scrollWidth - window.innerWidth));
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
  const x = useTransform(smooth, [0, 1], [0, -distance]);
  const progress = useTransform(smooth, [0, 1], ["0%", "100%"]);

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="work"
      data-pinned={pinned ? "" : undefined}
      aria-labelledby="projects-title"
      style={pinned ? { height: `calc(100vh + ${distance}px)` } : undefined}
    >
      <div className="work-sticky">
        <div className="shell work-header">
          <h2 id="projects-title">{heading}</h2>
          <p className="work-meta">
            <span>{pad(items.length)} projects</span>
            <span className="work-hint" aria-hidden="true">{pinned ? "Scroll to explore →" : "Swipe to explore →"}</span>
          </p>
        </div>

        <motion.div ref={trackRef} className="work-track" style={pinned ? { x } : undefined}>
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

        {pinned && (
          <div className="shell work-progress" aria-hidden="true">
            <motion.span style={{ width: progress }} />
          </div>
        )}
      </div>
    </section>
  );
}
