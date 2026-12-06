"use client";

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

type Props = { words: string[]; children: ReactNode };

/**
 * Hero stage: stacked ghost words drift sideways in opposite directions while
 * scrolling and the foreground content eases up and fades out.
 */
export function HeroStage({ words, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const forward = useTransform(scrollYProgress, [0, 1], ["0%", "-22%"]);
  const backward = useTransform(scrollYProgress, [0, 1], ["-22%", "0%"]);
  const lift = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : -90]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, reduced ? 1 : 0]);
  const glow = useTransform(scrollYProgress, [0, 1], [1, 1.5]);

  return (
    <section ref={ref} id="home" className="hero" aria-labelledby="hero-title">
      <motion.div className="hero-glow" style={{ scale: reduced ? 1 : glow }} aria-hidden="true" />
      <div className="hero-ghosts" aria-hidden="true">
        {words.map((word, index) => (
          <motion.div
            key={`${word}-${index}`}
            className={`ghost-row${index % 2 ? " is-solid" : ""}`}
            style={{ x: reduced ? 0 : index % 2 ? backward : forward }}
          >
            {Array.from({ length: 4 }, (_, copy) => <span key={copy}>{word}</span>)}
          </motion.div>
        ))}
      </div>
      <motion.div className="shell hero-inner" style={{ y: lift, opacity: fade }}>
        {children}
      </motion.div>
      <div className="hero-scroll" aria-hidden="true"><span /></div>
    </section>
  );
}
