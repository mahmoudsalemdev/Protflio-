"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import type { ProjectItem } from "@/lib/content-types";

type Props = {
  heading: string;
  items: ProjectItem[];
  cta: { label: string; href: string };
};

const pad = (value: number) => String(value).padStart(2, "0");
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/* Helix tuning. A card's place on the path is
   u = progress * travel - index * SPACING + ENTRY, and from u:
   angle = u * TURN, x = sin(angle) * radius, y = centre - u * RISE, z = (cos(angle) - 1) * DEPTH. */
const SPACING = 0.9; // path units between neighbouring cards
const ENTRY = -4.4; // where the first card waits when the corridor starts (below the screen)
const OVERRUN = 8.8; // extra travel so the last card crosses the centre and leaves at the top
const TURN = 1; // radians per path unit
const RISE = 12; // vh climbed per path unit
const DEPTH = 300; // px: the front of the helix is 0, the far side -2 * DEPTH
const MAX_BLUR = 6; // px at the far side
const FOLLOW = 0.09; // how fast the scene catches up with the scroll position
const VISIBLE_RANGE = 6; // path units above and below the centre that are drawn

/**
 * Selected work as a 3D spiral: while the section is pinned, scrolling winds
 * the project cards up a helix around the centre of the screen. Each card
 * comes in from below, swings to the front (sharp and bright) and recedes
 * (dim and blurred) before leaving at the top. At the end of the corridor the
 * cards dissolve and a call to action takes the stage. A card opens the
 * project in a lightbox.
 */
export function WorkGallery({ heading, items, cta }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastCardRef = useRef<HTMLButtonElement | null>(null);
  const still = useReducedMotion() ?? false;
  const [focus, setFocus] = useState(0);
  const [ended, setEnded] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  const count = items.length;
  const travel = (count - 1) * SPACING + OVERRUN;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || still) return;

    const drift = items.map((_, i) => ({
      amplitude: 3 + ((i * 5) % 4),
      period: 5.5 + ((i * 7) % 5) * 0.8,
      phase: (i * 2.1) % (Math.PI * 2),
    }));
    let current = 0;
    let started = false;
    let atEnd = false;
    let presence = 1;
    let shownFocus = -1;
    let shownEnd = false;
    let raf = 0;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const rect = section.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (rect.bottom < -vh || rect.top > vh * 2) return;

      const span = rect.height - vh;
      const target = span > 0 ? clamp01(-rect.top / span) : 0;
      if (!started) {
        current = target;
        started = true;
      } else {
        current += (target - current) * FOLLOW;
        if (Math.abs(target - current) < 1e-4) current = target;
      }

      // End of the corridor: measured on the real scroll position, with two
      // thresholds so it does not flicker around the edge.
      if (!atEnd && target >= 0.93) atEnd = true;
      else if (atEnd && target < 0.9) atEnd = false;
      const presenceTarget = atEnd ? 0 : 1;
      presence += (presenceTarget - presence) * 0.2;
      if (Math.abs(presenceTarget - presence) < 0.01) presence = presenceTarget;
      const showCta = atEnd && presence < 0.2;
      if (showCta !== shownEnd) {
        shownEnd = showCta;
        setEnded(showCta);
      }

      const radius = ((vw < 700 ? 30 : 26) / 100) * vw;
      const time = now / 1000;
      let nearest = -1;
      let nearestDistance = Infinity;

      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        const u = current * travel - i * SPACING + ENTRY;
        if (Math.abs(u) > VISIBLE_RANGE || presence === 0) {
          card.style.opacity = "0";
          card.style.visibility = "hidden";
          return;
        }
        card.style.visibility = "visible";
        const angle = u * TURN;
        const bob = Math.sin((time / drift[i].period) * Math.PI * 2 + drift[i].phase) * drift[i].amplitude;
        const x = vw / 2 + Math.sin(angle) * radius;
        const y = vh / 2 - u * (RISE / 100) * vh + bob;
        const z = (Math.cos(angle) - 1) * DEPTH;
        const turnY = Math.sin(angle) * -22;
        const tiltX = 7 - Math.cos(angle) * 5;
        const roll = Math.sin(angle + 1) * 5;
        const w = card.offsetWidth;
        const h = card.offsetHeight;
        card.style.transform =
          `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px, ${z.toFixed(1)}px) ` +
          `rotateY(${turnY.toFixed(2)}deg) rotateX(${tiltX.toFixed(2)}deg) rotateZ(${roll.toFixed(2)}deg)`;

        // 1 at the front of the helix, 0 at the far side. The square root keeps
        // the neighbours of the focused card clear and only the far side faint.
        const closeness = (z + 2 * DEPTH) / (2 * DEPTH);
        card.style.opacity = Math.min(1, (0.38 + 0.62 * Math.sqrt(closeness)) * presence).toFixed(3);
        const blur = Math.round((1 - closeness) * MAX_BLUR * 2) / 2;
        card.style.filter = blur > 0 ? `blur(${blur}px)` : "";
        card.style.zIndex = String(1 + Math.round(closeness * 100));

        if (Math.abs(u) < nearestDistance) {
          nearestDistance = Math.abs(u);
          nearest = i;
        }
      });

      if (nearest !== shownFocus && nearestDistance < SPACING / 2) {
        shownFocus = nearest;
        setFocus(nearest);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [items, travel, still]);

  const close = useCallback(() => setOpen(null), []);
  const active = items[focus];

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="work"
      data-still={still ? "" : undefined}
      aria-labelledby="projects-title"
      style={still ? undefined : { height: `calc(100vh + ${Math.round(travel * RISE)}vh)` }}
    >
      <div className="work-pin">
        <header className="shell work-header">
          <h2 id="projects-title">{heading}<span>.</span></h2>
          <p className="work-meta">
            <span>{pad(count)} projects</span>
            {!still && <span className="work-hint" aria-hidden="true">Scroll to explore</span>}
          </p>
        </header>

        <div className="work-stage">
          {items.map((item, index) => (
            <button
              type="button"
              key={`${item.title}-${index}`}
              ref={(node) => { cardRefs.current[index] = node; }}
              className="work-card"
              onClick={(event) => {
                lastCardRef.current = event.currentTarget;
                setOpen(index);
              }}
              aria-label={`${item.title} — ${item.category}`}
            >
              {item.image ? (
                <Image src={item.image} alt="" width={1600} height={1200} sizes="(max-width: 700px) 44vw, 22vw" />
              ) : (
                <span className="work-placeholder">{item.title}</span>
              )}
              <span className="work-badge" aria-hidden="true"><ArrowUpRight size={22} /></span>
              {still && (
                <span className="work-card-caption">
                  <small>{pad(index + 1)} · {item.category}</small>
                  <strong>{item.title}</strong>
                </span>
              )}
            </button>
          ))}
        </div>

        {!still && active && (
          <p className="work-caption" data-hidden={ended ? "" : undefined} aria-hidden="true">
            <span>{pad(focus + 1)} / {pad(count)}</span>
            <strong>{active.title}</strong>
            <em>{active.category}</em>
          </p>
        )}

        {!still && (
          <a
            className="work-cta"
            data-on={ended ? "" : undefined}
            href={cta.href}
            tabIndex={ended ? undefined : -1}
            aria-hidden={ended ? undefined : true}
          >
            {cta.label}
          </a>
        )}
      </div>

      {open !== null && items[open] && (
        <ProjectLightbox
          item={items[open]}
          index={open}
          count={count}
          onClose={close}
          returnFocusRef={lastCardRef}
        />
      )}
    </section>
  );
}

function ProjectLightbox({
  item,
  index,
  count,
  onClose,
  returnFocusRef,
}: {
  item: ProjectItem;
  index: number;
  count: number;
  onClose: () => void;
  returnFocusRef: RefObject<HTMLElement | null>;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  const external = item.href.startsWith("http");

  useEffect(() => {
    const returnTo = returnFocusRef.current;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    closeRef.current?.focus();
    const frame = requestAnimationFrame(() => setShown(true));

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>("a[href], button");
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      root.style.overflow = previousOverflow;
      returnTo?.focus({ preventScroll: true });
    };
  }, [onClose, returnFocusRef]);

  return (
    <div className="work-lb" data-open={shown ? "" : undefined} onClick={onClose}>
      <div
        ref={dialogRef}
        className="work-lb-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="work-lb-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button ref={closeRef} type="button" className="work-lb-close" onClick={onClose} aria-label="Close">
          <X size={20} aria-hidden="true" />
        </button>
        <div className="work-lb-media">
          {item.image ? (
            <Image src={item.image} alt={`${item.title} — ${item.category}`} width={1600} height={1200} sizes="(max-width: 900px) 92vw, 60vw" />
          ) : (
            <span className="work-placeholder">{item.title}</span>
          )}
        </div>
        <div className="work-lb-body">
          <p className="work-index"><span>{pad(index + 1)} / {pad(count)}</span>{item.category}</p>
          <h3 id="work-lb-title">{item.title}</h3>
          <p className="work-lb-description">{item.description}</p>
          {item.stack && <p className="work-lb-stack">{item.stack}</p>}
          {item.href && (
            <a
              className="button"
              href={item.href}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener" : undefined}
            >
              Open project <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
