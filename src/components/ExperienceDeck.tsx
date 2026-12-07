"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import type { ExperienceItem } from "@/lib/content-types";

type Props = { heading: string; items: ExperienceItem[] };

const pad = (value: number) => String(value).padStart(2, "0");
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/* Deck tuning. f runs from 0 (first role in front) to count - 1 (last role in front);
   a card's distance from the front is d = index - f. */
const STEP = 78; // vh of scroll per role
const HOLD = 0.35; // share of a step held still at each end
const FOLLOW = 0.1; // how fast the deck catches up with the scroll position
const DEPTH = 210; // px each waiting card sits further back
const LIFT = 44; // px each waiting card sits higher
const BLUR = 2.6; // px of blur per card of distance
const VISIBLE = 3; // waiting cards drawn behind the front one

/**
 * Experience as a deck of glass cards in depth, in the spirit of the work
 * helix: while the section is pinned, scrolling brings each role to the
 * front. Waiting roles sit behind it, smaller, dimmer and blurred; the front
 * one lifts off towards the viewer and dissolves as the next arrives. A gold
 * rail beside the deck fills with the progress through the timeline.
 */
export function ExperienceDeck({ heading, items }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<(HTMLLIElement | null)[]>([]);
  const railRef = useRef<HTMLDivElement>(null);
  const still = useReducedMotion() ?? false;
  const [active, setActive] = useState(0);
  const count = items.length;
  const steps = Math.max(1, count - 1);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || still || !count) return;
    let current = 0;
    let started = false;
    let shown = -1;
    let raf = 0;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom < -vh || rect.top > vh * 2) return;
      const span = rect.height - vh;
      const target = span > 0 ? clamp(-rect.top / span, 0, 1) : 0;
      if (!started) {
        current = target;
        started = true;
      } else {
        current += (target - current) * FOLLOW;
        if (Math.abs(target - current) < 1e-4) current = target;
      }

      const f = clamp(current * (steps + HOLD * 2) - HOLD, 0, steps);
      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        const d = i - f;
        if (d > VISIBLE + 0.5 || d < -1) {
          card.style.visibility = "hidden";
          return;
        }
        card.style.visibility = "visible";
        let z: number;
        let y: number;
        let opacity: number;
        let blur: number;
        let tilt: number;
        if (d >= 0) {
          // Waiting: further back and higher, fading into the dark.
          z = -d * DEPTH;
          y = -d * LIFT;
          opacity = clamp(1 - d * 0.3, 0, 1) * clamp(VISIBLE + 0.5 - d, 0, 1);
          blur = d * BLUR;
          tilt = d * 2.5;
        } else {
          // Leaving: lifts towards the viewer and dissolves.
          const t = -d;
          z = t * 340;
          y = t * 90;
          opacity = clamp(1 - t * 2.3, 0, 1);
          blur = t * 14;
          tilt = -t * 6;
        }
        card.style.transform = `translate3d(-50%, calc(-50% + ${y.toFixed(1)}px), ${z.toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg)`;
        card.style.opacity = opacity.toFixed(3);
        card.style.filter = blur > 0.25 ? `blur(${blur.toFixed(1)}px)` : "";
        card.style.zIndex = String(100 - Math.round(d * 10));
      });
      railRef.current?.style.setProperty("--fill", (f / steps).toFixed(4));
      const nearest = Math.round(f);
      if (nearest !== shown) {
        shown = nearest;
        setActive(nearest);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [count, steps, still]);

  return (
    <section
      id="experience"
      ref={sectionRef}
      className="xp"
      data-still={still ? "" : undefined}
      aria-labelledby="experience-title"
      style={still ? undefined : { height: `calc(100vh + ${Math.round(steps * STEP + 30)}vh)` }}
    >
      <div className="xp-pin">
        <header className="shell xp-header">
          <h2 id="experience-title">{heading}<span>.</span></h2>
          <p className="xp-meta">
            <span>{pad(count)} roles</span>
            {!still && <span aria-hidden="true">{pad(active + 1)} / {pad(count)}</span>}
          </p>
        </header>

        {!still && (
          <div ref={railRef} className="xp-rail" aria-hidden="true">
            {items.map(({ period, organization }, index) => (
              <span key={`${period}-${index}`} className="xp-rail-stop" data-on={index <= active ? "" : undefined} data-current={index === active ? "" : undefined}>
                <small>{period}</small>
                <em>{organization}</em>
              </span>
            ))}
          </div>
        )}

        <ol className="xp-deck">
          {items.map(({ role, organization, period, duration, summary, contribution }, index) => {
            const ongoing = /present|now|current/i.test(period);
            return (
              <li
                key={`${role}-${index}`}
                ref={(node) => { cardRefs.current[index] = node; }}
                className="xp-card"
                aria-current={!still && index === active ? "step" : undefined}
              >
                <span className="xp-ghost" aria-hidden="true">{pad(index + 1)}</span>
                <div className="xp-card-top">
                  <span className="xp-num">{pad(index + 1)}</span>
                  <span className="xp-org">{organization}</span>
                  <span className="xp-when">
                    {ongoing && <i className="xp-live" aria-hidden="true" />}
                    {period}
                    {duration && <b>{duration}</b>}
                  </span>
                </div>
                <h3>{role}</h3>
                <div className="xp-body">
                  <div>
                    <p className="xp-label">Overview</p>
                    <p>{summary}</p>
                  </div>
                  {contribution && (
                    <div>
                      <p className="xp-label">Contribution</p>
                      <p>{contribution}</p>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
