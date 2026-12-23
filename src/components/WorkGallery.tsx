"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import Image from "next/image";
import {
  AppWindow,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  MessageCircle,
  Smartphone,
  Users,
  Wrench,
  X,
} from "lucide-react";
import type { ProjectItem } from "@/lib/content-types";

type Props = {
  heading: string;
  intro: string;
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
const ANIMATED_GALLERY = "(min-width: 701px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

function subscribeToGalleryMode(onChange: () => void) {
  const media = window.matchMedia(ANIMATED_GALLERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const canAnimateGallery = () => window.matchMedia(ANIMATED_GALLERY).matches;
const staticGallery = () => false;

/**
 * Selected work as a 3D spiral: while the section is pinned, scrolling winds
 * the project cards up a helix around the centre of the screen. Each card
 * comes in from below, swings to the front (sharp and bright) and recedes
 * (dim and blurred) before leaving at the top. At the end of the corridor the
 * cards dissolve and a call to action takes the stage. A card opens the
 * project in a lightbox.
 */
export function WorkGallery({ heading, intro, items, cta }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const detailsRef = useRef<HTMLButtonElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const seekRef = useRef<number | null>(null);
  const contactAfterClose = useRef(false);
  const [focus, setFocus] = useState(0);
  const [ended, setEnded] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  const count = items.length;
  const animated = useSyncExternalStore(subscribeToGalleryMode, canAnimateGallery, staticGallery) && count > 0;
  const travel = (count - 1) * SPACING + OVERRUN;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !animated) return;

    const cards = cardRefs.current.slice();

    const drift = items.map((_, i) => ({
      amplitude: 3 + ((i * 5) % 4),
      period: 5.5 + ((i * 7) % 5) * 0.8,
      phase: (i * 2.1) % (Math.PI * 2),
    }));
    let current = 0;
    let started = false;
    let atEnd = false;
    let presence = 1;
    let shownFocus: number | undefined;
    let shownEnd: boolean | undefined;
    let raf = 0;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const rect = section.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (rect.bottom < -vh || rect.top > vh * 2) return;

      const span = rect.height - vh;
      const target = span > 0 ? clamp01(-rect.top / span) : 0;
      if (!started || seekRef.current !== null) {
        current = seekRef.current ?? target;
        seekRef.current = null;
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

      const radius = 0.26 * vw;
      const time = now / 1000;
      cards.forEach((card, i) => {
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

      });

      const selected = Math.min(count - 1, Math.max(0, Math.round((current * travel + ENTRY) / SPACING)));
      if (selected !== shownFocus) {
        shownFocus = selected;
        setFocus(selected);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      cards.forEach((card) => card?.removeAttribute("style"));
    };
  }, [animated, count, items, travel]);

  const activeIndex = Math.min(focus, count - 1);
  const active = items[activeIndex];

  function selectProject(index: number) {
    const section = sectionRef.current;
    if (!section || index < 0 || index >= count) return;

    const rect = section.getBoundingClientRect();
    const progress = (index * SPACING - ENTRY) / travel;
    seekRef.current = progress;
    window.scrollTo({ top: window.scrollY + rect.top + (rect.height - window.innerHeight) * progress, behavior: "instant" });
    setFocus(index);
  }

  function openProject(index: number, opener: HTMLButtonElement) {
    openerRef.current = opener;
    setOpen(index);
  }

  function closeProject() {
    setOpen(null);
    if (contactAfterClose.current) {
      contactAfterClose.current = false;
      // Wait for the lightbox to unmount and give the page its scroll back.
      setTimeout(() => {
        document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
        history.replaceState(null, "", "#contact");
      }, 50);
      return;
    }
    const opener = openerRef.current;
    opener?.focus({ preventScroll: true });
    if (document.activeElement !== opener) {
      const fallback = ended ? ctaRef.current : detailsRef.current;
      fallback?.focus({ preventScroll: true });
    }
  }

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="work"
      data-animated={animated ? "" : undefined}
      aria-labelledby="projects-title"
      style={animated ? { height: `calc(100vh + ${Math.round(travel * RISE)}vh)` } : undefined}
    >
      <div className="work-pin">
        <header className="shell work-header">
          <div className="work-heading">
            <h2 id="projects-title">{heading}<span>.</span></h2>
            {intro && <p className="work-intro">{intro}</p>}
          </div>
          <p className="work-meta">
            <span>{pad(count)} projects</span>
            {animated && <span>Scroll to explore</span>}
          </p>
        </header>

        <div className="work-stage">
          {items.map((item, index) => (
            <article key={`${item.title}-${index}`} className="work-item">
            <button
              type="button"
              ref={(node) => { cardRefs.current[index] = node; }}
              className="work-card"
              onClick={(event) => openProject(index, event.currentTarget)}
              aria-label={`See what ${item.title} does`}
              aria-haspopup="dialog"
              tabIndex={animated ? -1 : undefined}
            >
              {item.image ? (
                <Image src={item.image} alt="" width={1600} height={1200} sizes="(max-width: 600px) calc(100vw - 48px), (max-width: 900px) 45vw, 360px" />
              ) : (
                <span className="work-placeholder">{item.title}</span>
              )}
              <span className="work-badge" aria-hidden="true"><ArrowUpRight size={22} /></span>
              {!animated && <span className="work-card-tags"><ProjectTags item={item} /></span>}
            </button>
            {!animated && (
              <div className="work-card-info">
                <p className="work-card-kicker">{pad(index + 1)}</p>
                <h3>{item.title}</h3>
                {item.category && <p className="work-card-what">{item.category}</p>}
                {item.description && <p className="work-card-description">{item.description}</p>}
                <button
                  type="button"
                  className="work-card-more"
                  aria-haspopup="dialog"
                  onClick={(event) => openProject(index, event.currentTarget)}
                >
                  See what it does <ArrowUpRight size={17} aria-hidden="true" />
                </button>
              </div>
            )}
            </article>
          ))}
        </div>

        {animated && active && !ended && (
          <div className="work-caption">
            <span>{pad(activeIndex + 1)} / {pad(count)}</span>
            <strong>{active.title}</strong>
            <em>{active.category}</em>
            <span className="work-caption-tags"><ProjectTags item={active} /></span>
            <div className="work-controls">
              {count > 1 && (
                <button type="button" className="work-step" aria-label="Previous project" aria-disabled={activeIndex === 0} onClick={() => selectProject(activeIndex - 1)}>
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
              )}
              <button type="button" className="button work-details" ref={detailsRef} aria-label={`See what ${active.title} does`} aria-haspopup="dialog" onClick={(event) => openProject(activeIndex, event.currentTarget)}>
                See what it does <ArrowUpRight size={18} aria-hidden="true" />
              </button>
              {count > 1 && (
                <button type="button" className="work-step" aria-label="Next project" aria-disabled={activeIndex === count - 1} onClick={() => selectProject(activeIndex + 1)}>
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        <a
          className="work-cta"
          ref={ctaRef}
          data-on={animated && ended ? "" : undefined}
          href={cta.href}
        >
          {cta.label}
        </a>
      </div>

      {open !== null && items[open] && (
        <ProjectLightbox
          item={items[open]}
          index={open}
          count={count}
          onClose={closeProject}
          onContact={() => { contactAfterClose.current = true; }}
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
  onContact,
}: {
  item: ProjectItem;
  index: number;
  count: number;
  onClose: () => void;
  onContact: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const pressedBackdrop = useRef(false);
  const closed = useRef(false);

  // Closes the dialog and tells the gallery once, whether or not the browser fires "close".
  const dismiss = () => {
    if (closed.current) return;
    closed.current = true;
    if (dialogRef.current?.open) dialogRef.current.close();
    onClose();
  };
  const live = isLiveSite(item.href);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });

    return () => {
      root.style.overflow = previousOverflow;
    };
  }, []);

  const askForDemo = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    onContact();
    dismiss();
  };

  return (
    <dialog
      ref={dialogRef}
      className="work-lb"
      aria-labelledby="work-lb-title"
      onClose={dismiss}
      onPointerDown={(event) => { pressedBackdrop.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        if (pressedBackdrop.current && event.target === event.currentTarget) dismiss();
      }}
    >
      <div className="work-lb-panel">
        <button ref={closeRef} type="button" className="work-lb-close" onClick={dismiss} aria-label="Close project details">
          <X size={20} aria-hidden="true" />
        </button>
        <div className="work-lb-content">
          <div className="work-lb-media">
            {item.image ? (
              <Image src={item.image} alt={`Screenshot of ${item.title}`} width={1600} height={1200} sizes="(max-width: 900px) 92vw, 60vw" />
            ) : (
              <span className="work-placeholder">{item.title}</span>
            )}
          </div>
          <div className="work-lb-body">
            <p className="work-index">Project {pad(index + 1)} of {pad(count)}</p>
            <div className="work-lb-title">
              <h3 id="work-lb-title">{item.title}</h3>
              {item.category && <p className="work-lb-what">{item.category}</p>}
            </div>
            <div className="work-tags"><ProjectTags item={item} /></div>
            {item.description && <p className="work-lb-description">{item.description}</p>}

            {(item.audience || item.role) && (
              <dl className="work-facts">
                {item.audience && (
                  <div>
                    <dt><Users size={16} aria-hidden="true" /> Who it’s for</dt>
                    <dd>{item.audience}</dd>
                  </div>
                )}
                {item.role && (
                  <div>
                    <dt><Wrench size={16} aria-hidden="true" /> My part</dt>
                    <dd>{item.role}</dd>
                  </div>
                )}
              </dl>
            )}

            {item.highlights.length > 0 && (
              <section className="work-can" aria-labelledby="work-can-title">
                <h4 id="work-can-title">What you can do with it</h4>
                <ul>
                  {item.highlights.map((line, i) => (
                    <li key={i}><span aria-hidden="true"><Check size={14} strokeWidth={3} /></span>{line}</li>
                  ))}
                </ul>
              </section>
            )}

            <div className="work-lb-actions">
              {live ? (
                <a className="button" href={item.href} target="_blank" rel="noopener">
                  Try it live <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              ) : (
                <a className="button" href="#contact" onClick={askForDemo}>
                  Ask me for a demo <MessageCircle size={18} aria-hidden="true" />
                </a>
              )}
              {live ? (
                <a className="text-link" href="#contact" onClick={askForDemo}>
                  Want something like this? <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              ) : (
                item.href && <ProjectLink href={item.href} className="text-link" />
              )}
            </div>

            {item.stack && (
              <details className="work-tech">
                <summary>For developers: how it’s built <ChevronDown size={16} aria-hidden="true" /></summary>
                <ul>
                  {item.stack.split(/\s*[·,|]\s*/).filter(Boolean).map((tech) => <li key={tech}>{tech}</li>)}
                </ul>
              </details>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}

const isGitHub = (href: string) => {
  try {
    return new URL(href).hostname.replace(/^www\./, "") === "github.com";
  } catch {
    return false;
  }
};

/** A link a visitor can open and use, as opposed to source code. */
const isLiveSite = (href: string) => href.startsWith("http") && !isGitHub(href);

function PlatformIcon({ platform }: { platform: string }) {
  if (/mobile|android|phone|ios/i.test(platform)) return <Smartphone size={14} aria-hidden="true" />;
  if (/app/i.test(platform)) return <AppWindow size={14} aria-hidden="true" />;
  return <Globe size={14} aria-hidden="true" />;
}

/** Plain-language tags: where it runs, and whether it can be tried right now. */
function ProjectTags({ item }: { item: ProjectItem }) {
  return (
    <>
      {item.platform && (
        <span className="work-tag"><PlatformIcon platform={item.platform} />{item.platform}</span>
      )}
      {isLiveSite(item.href) && <span className="work-tag is-live"><i aria-hidden="true" />Live</span>}
    </>
  );
}

/** Says where a project link goes: its source code on GitHub or the live site. */
function projectLinkLabel(href: string): string {
  if (isGitHub(href)) return "Source code on GitHub";
  try {
    return `Visit ${new URL(href).hostname.replace(/^www\./, "")}`;
  } catch {
    return "Open project";
  }
}

function ProjectLink({ href, className }: { href: string; className: string }) {
  const external = href.startsWith("http");
  return (
    <a
      className={className}
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener" : undefined}
    >
      {projectLinkLabel(href)} <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  );
}
