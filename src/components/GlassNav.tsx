"use client";

import { useEffect, useRef, type CSSProperties, type Ref } from "react";
import Image from "next/image";
import type { NavItem } from "@/lib/content-types";
import { bendProfile, refractsBackdrop } from "@/lib/liquid-glass";

type Props = { name: string; brandMark: string; links: NavItem[] };

type Optics = {
  refraction: number; // strongest bend, right at the rim, in CSS px
  bezel: number; // curved rim width as a share of the half height (1 = a full dome)
  curvature: number; // rim profile exponent: 2 = round, 3–4 = squircle, higher = steeper
  ior: number; // index of refraction
  chroma: number; // colour fringe: blue bends (1 + chroma) times as far as red
  frost: number; // blur, CSS px
  specular: number; // rim highlight strength, 0–1
  rimWidth: number; // crisp part of the rim highlight, CSS px
  lightAngle: number; // degrees; 0 = from the right, -90 = from the top
};

/* Optics measured against Apple-style references (liquidglass.dev navbar tuning). */
const BAR: Optics = { refraction: 42, bezel: 0.9, curvature: 4, ior: 1.5, chroma: 0.15, frost: 0, specular: 0.5, rimWidth: 2, lightAngle: -120 };
const LENS: Optics = { refraction: 8, bezel: 0.6, curvature: 3, ior: 1.5, chroma: 0, frost: 0, specular: 0.7, rimWidth: 1.5, lightAngle: -120 };

const STIFFNESS = 380;
const DAMPING = 30;


/**
 * Paints a pill's optics: a displacement map (red = x, green = y, 128 = still,
 * alpha = coverage) that pulls the backdrop towards the centre along the rim,
 * and a highlight image: a crisp line on the rim with a softer glow inside it,
 * brightest where the rim faces the light and dimly reflected on the far side.
 */
function paintOptics(width: number, height: number, optics: Optics, scale: number) {
  const w = Math.max(2, Math.round(width * scale));
  const h = Math.max(2, Math.round(height * scale));
  const hw = width / 2;
  const hh = height / 2;
  const radius = Math.min(hw, hh);
  const bezel = Math.max(0.5, optics.bezel * Math.min(hw, hh));
  const table = bendProfile(optics.curvature, optics.ior);
  const steps = table.length - 1;
  const lx = Math.cos((optics.lightAngle * Math.PI) / 180);
  const ly = Math.sin((optics.lightAngle * Math.PI) / 180);
  const pixel = 1 / scale;

  const mapCanvas = document.createElement("canvas");
  const litCanvas = document.createElement("canvas");
  mapCanvas.width = litCanvas.width = w;
  mapCanvas.height = litCanvas.height = h;
  const mapContext = mapCanvas.getContext("2d")!;
  const litContext = litCanvas.getContext("2d")!;
  const map = mapContext.createImageData(w, h);
  const lit = litContext.createImageData(w, h);

  for (let j = 0; j < h; j++) {
    const y = (j + 0.5) / scale - hh;
    for (let i = 0; i < w; i++) {
      const x = (i + 0.5) / scale - hw;
      const qx = Math.abs(x) - (hw - radius);
      const qy = Math.abs(y) - (hh - radius);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const corner = Math.hypot(ox, oy);
      const distance = corner + Math.min(Math.max(qx, qy), 0) - radius; // < 0 inside
      const coverage = Math.min(1, Math.max(0, 0.5 - distance / pixel));
      if (coverage <= 0) continue;
      let nx: number;
      let ny: number;
      if (qx > 0 && qy > 0) {
        nx = ox / corner;
        ny = oy / corner;
      } else if (qx > qy) {
        nx = 1;
        ny = 0;
      } else {
        nx = 0;
        ny = 1;
      }
      nx *= Math.sign(x) || 1;
      ny *= Math.sign(y) || 1;

      const inset = Math.max(0, -distance);
      const s = inset / bezel;
      const bend = s >= 1 ? 0 : table[Math.min(steps, Math.round(s * steps))];
      const o = (j * w + i) * 4;
      map.data[o] = 128 - Math.round(127 * bend * nx);
      map.data[o + 1] = 128 - Math.round(127 * bend * ny);
      map.data[o + 2] = 128;
      map.data[o + 3] = Math.round(coverage * 255);

      const crisp = Math.max(0, 1 - inset / optics.rimWidth);
      const glow = Math.max(0, 1 - inset / (optics.rimWidth * 5));
      const facing = nx * lx + ny * ly;
      const shade = 0.12 + 0.88 * (facing > 0 ? facing : -0.4 * facing);
      const highlight = Math.min(1, optics.specular * (crisp * crisp + 0.3 * glow * glow) * shade);
      lit.data[o] = 255;
      lit.data[o + 1] = 255;
      lit.data[o + 2] = 255;
      lit.data[o + 3] = Math.round(highlight * coverage * 255);
    }
  }
  mapContext.putImageData(map, 0, 0);
  litContext.putImageData(lit, 0, 0);
  return { map: mapCanvas.toDataURL(), lit: litCanvas.toDataURL() };
}

/** Points a filter's images at freshly painted optics and sets its bend strength. */
function loadOptics(filter: SVGFilterElement, optics: Optics, painted: { map: string; lit: string }) {
  filter.querySelectorAll<SVGFEImageElement>("feImage").forEach((image) => {
    image.setAttribute("href", image.dataset.role === "lit" ? painted.lit : painted.map);
  });
  filter.querySelectorAll<SVGFEDisplacementMapElement>("feDisplacementMap").forEach((displace) => {
    const channel = Number(displace.dataset.channel ?? 0); // -1 red, 0 green, 1 blue
    displace.setAttribute("scale", String(optics.refraction * 2 * (1 + (channel * optics.chroma) / 2)));
  });
}

/** Places a filter's optics on a rectangle of the element it filters. */
function placeOptics(filter: SVGFilterElement, x: number, y: number, width: number, height: number) {
  filter.querySelectorAll("feImage").forEach((image) => {
    image.setAttribute("x", x.toFixed(2));
    image.setAttribute("y", y.toFixed(2));
    image.setAttribute("width", width.toFixed(2));
    image.setAttribute("height", height.toFixed(2));
  });
}

/** One SVG filter: bend (split by colour when there is chroma), frost, saturate, then light the rim. */
function GlassFilter({ id, optics, filterRef }: { id: string; optics: Optics; filterRef: Ref<SVGFilterElement> }) {
  const split = optics.chroma > 0;
  return (
    <filter ref={filterRef} id={id} x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
      <feFlood floodColor="rgb(128,128,128)" result="still" />
      <feImage data-role="map" preserveAspectRatio="none" result="shape" />
      <feComposite in="shape" in2="still" operator="over" result="map" />
      {split ? (
        <>
          <feDisplacementMap data-channel={-1} in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" result="bent-r" />
          <feColorMatrix in="bent-r" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feDisplacementMap data-channel={0} in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" result="bent-g" />
          <feColorMatrix in="bent-g" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
          <feDisplacementMap data-channel={1} in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" result="bent-b" />
          <feColorMatrix in="bent-b" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
          <feBlend in="r" in2="g" mode="screen" result="rg" />
          <feBlend in="rg" in2="b" mode="screen" result="bent" />
        </>
      ) : (
        <feDisplacementMap data-channel={0} in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" result="bent" />
      )}
      <feGaussianBlur in="bent" stdDeviation={optics.frost} edgeMode="duplicate" result="frost" />
      <feColorMatrix in="frost" type="saturate" values={optics.frost > 0 ? "1.6" : "1"} result="vivid" />
      <feImage data-role="lit" preserveAspectRatio="none" result="lit" />
      <feComposite in="lit" in2="vivid" operator="over" />
    </filter>
  );
}

const chromium = refractsBackdrop;
const plainGlass = () => window.matchMedia("(prefers-reduced-transparency: reduce)").matches;

/**
 * The site header as a floating pill of liquid glass. On Chromium the backdrop
 * goes through an SVG filter built for the pill's real shape: bent along the
 * rim, split slightly by colour, barely frosted and lit on the rim. Other
 * browsers get a frosted fallback. A smaller drop of glass slides between the
 * links on a spring, stretching with its speed; under it the labels turn dark
 * and bend at its edge. The tint follows what is behind the bar: dark by
 * default, light over anything marked data-glass-tone="light".
 */
export function GlassNav({ name, brandMark, links }: Props) {
  const headerRef = useRef<HTMLElement>(null);
  const glassRef = useRef<HTMLDivElement>(null);
  const barFilterRef = useRef<SVGFilterElement>(null);
  const lensFilterRef = useRef<SVGFilterElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const lensRef = useRef<HTMLSpanElement>(null);
  const inkRef = useRef<HTMLSpanElement>(null);

  // The bar: rebuild its optics whenever it changes size.
  useEffect(() => {
    const glass = glassRef.current;
    const filter = barFilterRef.current;
    if (!glass || !filter || !chromium() || plainGlass()) return;
    let size = "";
    let raf = 0;
    const build = () => {
      const width = glass.offsetWidth;
      const height = glass.offsetHeight;
      if (!width || !height || `${width}x${height}` === size) return;
      size = `${width}x${height}`;
      filter.setAttribute("width", String(width));
      filter.setAttribute("height", String(height));
      loadOptics(filter, BAR, paintOptics(width, height, BAR, Math.min(window.devicePixelRatio || 1, 2)));
      placeOptics(filter, 0, 0, width, height);
      glass.setAttribute("data-refract", "");
    };
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(build);
    });
    observer.observe(glass);
    build();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      glass.removeAttribute("data-refract");
    };
  }, []);

  // Light under the pointer, and the tint following what is behind the bar.
  useEffect(() => {
    const header = headerRef.current;
    const glass = glassRef.current;
    if (!header || !glass) return;
    const move = (event: PointerEvent) => {
      const box = glass.getBoundingClientRect();
      glass.style.setProperty("--lg-x", `${(event.clientX - box.left).toFixed(1)}px`);
      glass.style.setProperty("--lg-y", `${(event.clientY - box.top).toFixed(1)}px`);
    };
    const enter = (event: PointerEvent) => {
      move(event);
      glass.setAttribute("data-lit", "");
    };
    const leave = () => glass.removeAttribute("data-lit");

    let raf = 0;
    const sampleTone = () => {
      raf = 0;
      const box = glass.getBoundingClientRect();
      const y = box.top + box.height / 2;
      let tone = "dark";
      for (const x of [box.left + box.width * 0.25, box.left + box.width * 0.75]) {
        const under = document.elementsFromPoint(x, y).find((element) => !header.contains(element));
        const marked = under?.closest<HTMLElement>("[data-glass-tone]");
        if (marked?.dataset.glassTone === "light") tone = "light";
      }
      if (header.dataset.tone !== tone) header.dataset.tone = tone;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sampleTone);
    };
    glass.addEventListener("pointermove", move);
    glass.addEventListener("pointerenter", enter);
    glass.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", onScroll, { passive: true });
    sampleTone();
    return () => {
      glass.removeEventListener("pointermove", move);
      glass.removeEventListener("pointerenter", enter);
      glass.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // The lens: a spring carries it to the hovered link, or to the section in view.
  useEffect(() => {
    const nav = navRef.current;
    const lens = lensRef.current;
    const ink = inkRef.current;
    const filter = lensFilterRef.current;
    if (!nav || !lens || !ink || !filter) return;
    const anchors = [...nav.querySelectorAll<HTMLAnchorElement>("a[href^='#']")];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scale = Math.min(window.devicePixelRatio || 1, 2);

    let current: HTMLAnchorElement | null = null; // the section in view
    let hovered: HTMLAnchorElement | null = null;
    let shown = false;
    let x = 0; // centre
    let w = 0;
    let vx = 0;
    let vw = 0;
    let tx = 0;
    let tw = 0;
    let top = 0;
    let height = 0;
    let painted = "";
    let raf = 0;
    let last = 0;

    const paint = (width: number) => {
      const key = `${Math.round(width)}x${Math.round(height)}`;
      if (key === painted || !height) return;
      painted = key;
      loadOptics(filter, LENS, paintOptics(Math.round(width), Math.round(height), LENS, scale));
      ink.setAttribute("data-refract", "");
    };
    const draw = () => {
      const stretch = Math.min(18, Math.abs(vx) * 0.03);
      const width = w + stretch;
      const squash = stretch * 0.3;
      const left = x - width / 2;
      const y = top + squash / 2;
      const h = height - squash;
      lens.style.transform = `translate3d(${left.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      lens.style.width = `${width.toFixed(2)}px`;
      lens.style.height = `${h.toFixed(2)}px`;
      const right = nav.clientWidth - left - width;
      const bottom = nav.clientHeight - y - h;
      ink.style.clipPath = `inset(${y.toFixed(2)}px ${right.toFixed(2)}px ${bottom.toFixed(2)}px ${left.toFixed(2)}px round ${(h / 2).toFixed(2)}px)`;
      placeOptics(filter, left, y, width, h);
    };
    const step = (now: number) => {
      const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
      last = now;
      for (let i = 0; i < 4; i++) {
        const h = dt / 4;
        vx += (STIFFNESS * (tx - x) - DAMPING * vx) * h;
        vw += (STIFFNESS * (tw - w) - DAMPING * vw) * h;
        x += vx * h;
        w += vw * h;
      }
      draw();
      if (Math.abs(tx - x) + Math.abs(tw - w) < 0.05 && Math.abs(vx) + Math.abs(vw) < 0.05) {
        x = tx;
        w = tw;
        vx = vw = 0;
        paint(w);
        draw();
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(step);
    };
    const update = () => {
      const target = hovered ?? current;
      anchors.forEach((anchor) => {
        if (anchor === current) anchor.setAttribute("aria-current", "location");
        else anchor.removeAttribute("aria-current");
      });
      if (!target) {
        shown = false;
        nav.removeAttribute("data-lens");
        return;
      }
      tx = target.offsetLeft + target.offsetWidth / 2;
      tw = target.offsetWidth;
      top = target.offsetTop;
      height = target.offsetHeight;
      if (!shown || still) {
        // Appear in place rather than flying in from wherever it last was.
        x = tx;
        w = tw;
        vx = vw = 0;
        paint(w);
        draw();
        shown = true;
        nav.setAttribute("data-lens", "");
        return;
      }
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };

    filter.setAttribute("width", String(nav.clientWidth));
    filter.setAttribute("height", String(nav.clientHeight));

    const sections = anchors
      .map((anchor) => ({ anchor, section: document.getElementById(anchor.hash.slice(1)) }))
      .filter((entry): entry is { anchor: HTMLAnchorElement; section: HTMLElement } => entry.section !== null);
    const inView = new Set<HTMLElement>();
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) inView.add(entry.target as HTMLElement);
          else inView.delete(entry.target as HTMLElement);
        });
        current = sections.find(({ section }) => inView.has(section))?.anchor ?? null;
        update();
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    sections.forEach(({ section }) => spy.observe(section));

    const enter = (event: Event) => {
      hovered = event.currentTarget as HTMLAnchorElement;
      update();
    };
    const leave = () => {
      hovered = null;
      update();
    };
    anchors.forEach((anchor) => {
      anchor.addEventListener("pointerenter", enter);
      anchor.addEventListener("focus", enter);
      anchor.addEventListener("blur", leave);
    });
    nav.addEventListener("pointerleave", leave);
    const relayout = () => {
      filter.setAttribute("width", String(nav.clientWidth));
      filter.setAttribute("height", String(nav.clientHeight));
      shown = false;
      update();
    };
    window.addEventListener("resize", relayout);

    return () => {
      spy.disconnect();
      cancelAnimationFrame(raf);
      anchors.forEach((anchor) => {
        anchor.removeEventListener("pointerenter", enter);
        anchor.removeEventListener("focus", enter);
        anchor.removeEventListener("blur", leave);
      });
      nav.removeEventListener("pointerleave", leave);
      window.removeEventListener("resize", relayout);
    };
  }, [links]);

  return (
    <header ref={headerRef} className="site-header" data-tone="dark">
      <svg className="glass-defs" aria-hidden="true" focusable="false">
        <GlassFilter id="liquid-glass" optics={BAR} filterRef={barFilterRef} />
        <GlassFilter id="liquid-lens" optics={LENS} filterRef={lensFilterRef} />
      </svg>

      {/* After the hero intro, a drop of glass appears and stretches into the bar (CSS only). */}
      <span className="nav-drop" aria-hidden="true" />

      <div ref={glassRef} className="shell header-inner">
        <a className="wordmark" href="#home" aria-label={`${name} — back to top`} style={{ "--i": 0 } as CSSProperties}>
          <span className="brand-mark" aria-hidden="true">
            <Image src={brandMark} alt="" width={40} height={24} preload />
          </span>
          <span className="wordmark-text">{name}</span>
        </a>
        <nav ref={navRef} aria-label="Main navigation">
          <span ref={lensRef} className="nav-lens" aria-hidden="true" />
          {links.map(({ label, href }, index) => (
            <a key={href} href={href} style={{ "--i": index + 1 } as CSSProperties}>{label}</a>
          ))}
          {/* The labels again, dark, shown only inside the lens. */}
          <span ref={inkRef} className="nav-ink" aria-hidden="true">
            {links.map(({ label, href }) => <span key={href}>{label}</span>)}
          </span>
        </nav>
      </div>
    </header>
  );
}
