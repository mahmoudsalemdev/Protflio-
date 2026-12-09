"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

type Props = { words: string[]; children: ReactNode };

type Point = { x: number; y: number };
type Segment = { t0: number; t1: number; at: (u: number) => Point; fade?: boolean };
type Glyph = { el: SVGTextElement; t0: number };
type LogoStroke = { path: SVGPathElement; length: number; t0: number; t1: number };
type Trace = { x: number; y: number; t: number };
type Mote = { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number };

const NS = "http://www.w3.org/2000/svg";
const ACCENT = "#e9cb86";
const INK = "#f5f3ec";
const INTRO_SPEED = 1.15;
const OUTLINE_LAG = 0.04;

/* Runs while the HTML is parsed, before the first paint: it hides the hero copy
   so the intro can write it in. Without JavaScript or with reduced motion the
   copy simply stays visible, and if the bundle never arrives it shows anyway. */
const INTRO_SCRIPT =
  "(function(){var s=document.currentScript,h=s&&s.parentElement;" +
  "if(!h||matchMedia('(prefers-reduced-motion: reduce)').matches)return;" +
  "h.setAttribute('data-intro','play');" +
  "setTimeout(function(){if(h.getAttribute('data-intro')==='play')h.setAttribute('data-intro','done')},9000)})()";

function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const writeDelay = (seconds: number) => `${(seconds / INTRO_SPEED).toFixed(3)}s`;
const easeInOutSine = (u: number) => -(Math.cos(Math.PI * u) - 1) / 2;
const easeOutCubic = (u: number) => 1 - Math.pow(1 - u, 3);
const lerp = (a: Point, b: Point, u: number): Point => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
const cubic = (a: Point, b: Point, c: Point, d: Point, u: number): Point => {
  const v = 1 - u;
  return {
    x: v * v * v * a.x + 3 * v * v * u * b.x + 3 * v * u * u * c.x + u * u * u * d.x,
    y: v * v * v * a.y + 3 * v * v * u * b.y + 3 * v * u * u * c.y + u * u * u * d.y,
  };
};

type Box = { left: number; right: number; top: number; bottom: number };
type PillTrace = { box: Box; t0: number; t1: number; length: number };
function groupRows<T extends Box>(items: T[]): T[][] {
  const rows: T[][] = [];
  items.forEach((item) => {
    const middle = (item.top + item.bottom) / 2;
    const row = rows.find((r) => middle > r[0].top && middle < r[0].bottom);
    if (row) row.push(item); else rows.push([item]);
  });
  rows.forEach((row) => row.sort((a, b) => a.left - b.left));
  return rows.sort((a, b) => a[0].top - b[0].top);
}

/** A point on the outline of a pill, clockwise from the middle of its left end. */
function pillPoint(box: Box, s: number): Point {
  const h = box.bottom - box.top;
  const r = h / 2;
  const straight = Math.max(0, box.right - box.left - h);
  const arc = Math.PI * r;
  const cy = box.top + r;
  const lx = box.left + r;
  const rx = box.right - r;
  const quarter = arc / 2;
  if (s < quarter) {
    const a = Math.PI + (s / r);
    return { x: lx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  }
  s -= quarter;
  if (s < straight) return { x: lx + s, y: box.top };
  s -= straight;
  if (s < arc) {
    const a = -Math.PI / 2 + s / r;
    return { x: rx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  }
  s -= arc;
  if (s < straight) return { x: rx - s, y: box.bottom };
  s -= straight;
  const a = Math.PI / 2 + Math.min(s, quarter) / r;
  return { x: lx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
}

/**
 * Hero stage. On first load a golden pen traces the logo, writes every letter
 * of the name (outline, then a soft fill), then glides
 * under the role and the description so their letters rise out of its line,
 * draws the main button, writes the links, and traces the navigation bar.
 * Afterwards the background words fade in and scrolling drifts them sideways.
 */
export function HeroStage({ words, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const forward = useTransform(scrollYProgress, [0, 1], ["0%", "-22%"]);
  const backward = useTransform(scrollYProgress, [0, 1], ["-22%", "0%"]);
  const lift = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : -90]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, reduced ? 1 : 0]);
  const glow = useTransform(scrollYProgress, [0, 1], [1, 1.5]);

  useEffect(() => {
    const section = ref.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!section || !canvas || !context || section.dataset.intro !== "play") return;
    const host: HTMLElement = section;
    const cvs: HTMLCanvasElement = canvas;
    const ctx: CanvasRenderingContext2D = context;

    let raf = 0;
    let cancelled = false;
    let finished = false;
    let ink: SVGSVGElement | null = null;
    const touched: HTMLElement[] = [];
    const logo = host.querySelector<HTMLElement>('[data-intro-part="logo"]');
    const logoStrokes: LogoStroke[] = [];

    function showLogo() {
      logo?.removeAttribute("data-logo-drawing");
      logoStrokes.forEach(({ path }) => {
        path.style.removeProperty("stroke-dasharray");
        path.style.removeProperty("stroke-dashoffset");
      });
      logoStrokes.length = 0;
    }

    function finish() {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", finish);
      showLogo();
      host.querySelector<HTMLElement>('[data-intro-part="row"]')?.setAttribute("data-filled", "");
      host.dataset.intro = "done";
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      const svg = ink;
      if (svg) {
        svg.style.opacity = "0";
        window.setTimeout(() => svg.remove(), 800);
      }
    }

    function start() {
      if (cancelled || host.dataset.intro !== "play") return;
      if (window.scrollY !== 0) return finish();
      const name = host.querySelector<HTMLElement>('[data-intro-part="name"]');
      if (!name) return finish();

      const hostRect = host.getBoundingClientRect();
      const W = host.clientWidth;
      const H = host.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cvs.width = Math.round(W * dpr);
      cvs.height = Math.round(H * dpr);
      const local = (r: DOMRect): Box => ({
        left: r.left - hostRect.left,
        right: r.right - hostRect.left,
        top: r.top - hostRect.top,
        bottom: r.bottom - hostRect.top,
      });

      /* ── The name: one SVG <text> per letter, laid exactly over the real heading ── */
      const nameStyle = getComputedStyle(name);
      const fontSize = parseFloat(nameStyle.fontSize);
      const nameBox = local(name.getBoundingClientRect());
      const letters: (Box & { ch: string; accent: boolean })[] = [];
      const range = document.createRange();
      const walker = document.createTreeWalker(name, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent ?? "";
        for (let i = 0; i < text.length; i++) {
          if (!text[i].trim()) continue;
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const r = range.getBoundingClientRect();
          if (r.width < 1) continue;
          letters.push({ ...local(r), ch: text[i], accent: node.parentElement !== name });
        }
      }
      if (!letters.length) return finish();
      const probe = document.createElement("span");
      probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
      name.appendChild(probe);
      const baselineOfLast = local(probe.getBoundingClientRect()).top;
      probe.remove();
      const ascent = baselineOfLast - letters[letters.length - 1].top;
      const capHeight = fontSize * 0.73;

      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "hero-ink");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("width", String(nameBox.right - nameBox.left));
      svg.setAttribute("height", String(nameBox.bottom - nameBox.top));
      const dash = fontSize * 9;
      const glyphs: Glyph[] = letters.map((letter) => {
        const t = document.createElementNS(NS, "text");
        t.textContent = letter.ch;
        t.setAttribute("x", (letter.left - nameBox.left).toFixed(2));
        t.setAttribute("y", (letter.top + ascent - nameBox.top).toFixed(2));
        t.style.font = `${nameStyle.fontWeight} ${fontSize}px ${nameStyle.fontFamily}`;
        t.style.fill = letter.accent ? ACCENT : INK;
        t.style.fillOpacity = "0";
        t.style.stroke = ACCENT;
        t.style.strokeWidth = String(Math.max(1, fontSize / 120));
        t.style.strokeLinejoin = "round";
        t.style.strokeDasharray = `${dash} ${dash}`;
        t.style.strokeDashoffset = String(dash);
        svg.appendChild(t);
        return { el: t, t0: 0 };
      });
      name.appendChild(svg);
      ink = svg;

      /* ── The pen's timeline ── */
      const segments: Segment[] = [];
      let clock = 0;
      let pen: Point = { x: -W * 0.06, y: -H * 0.12 };
      let heading: Point = { x: 0.6, y: 0.8 };
      const add = (duration: number, at: (u: number) => Point, fadeOut = false) => {
        segments.push({ t0: clock, t1: clock + duration, at, fade: fadeOut });
        clock += duration;
      };
      // Glide to a point, leaving along the current heading and arriving along `arrive`.
      const glide = (to: Point, arrive: Point, speed: number, fadeOut = false, minReach = 40) => {
        const from = pen;
        const distance = Math.hypot(to.x - from.x, to.y - from.y);
        const reach = Math.max(minReach, distance * 0.45);
        const c1 = { x: from.x + heading.x * reach, y: from.y + heading.y * reach };
        const c2 = { x: to.x - arrive.x * reach, y: to.y - arrive.y * reach };
        add(Math.max(0.22, distance / speed), (u) => cubic(from, c1, c2, to, u), fadeOut);
        pen = to;
        heading = arrive;
      };

      const sweepSpeed = Math.max(900, W * 0.95);
      const tracePill = (box: Box, duration: (length: number) => number, ease = (u: number) => u): PillTrace => {
        const height = box.bottom - box.top;
        const length = 2 * Math.max(0, box.right - box.left - height) + Math.PI * height;
        glide(pillPoint(box, 0), { x: 0, y: -1 }, sweepSpeed);
        const t0 = clock;
        add(duration(length), (u) => pillPoint(box, ease(u) * length));
        pen = pillPoint(box, length);
        heading = { x: 0, y: -1 };
        return { box, t0, t1: clock, length };
      };
      const stagger = Math.min(0.15, Math.max(0.1, 1.6 / letters.length));
      const draw = 0.95;

      // Follow the exact paths displayed in the mark, in canvas coordinates.
      logo?.querySelectorAll<SVGPathElement>("[data-brand-stroke]").forEach((path) => {
        const matrix = path.getScreenCTM();
        const length = path.getTotalLength();
        if (!matrix || !length) return;
        const pointAt = (distance: number): Point => {
          const point = path.getPointAtLength(distance).matrixTransform(matrix);
          return { x: point.x - hostRect.left, y: point.y - hostRect.top };
        };
        const direction = (from: Point, to: Point): Point => {
          const magnitude = Math.hypot(to.x - from.x, to.y - from.y) || 1;
          return { x: (to.x - from.x) / magnitude, y: (to.y - from.y) / magnitude };
        };
        const first = pointAt(0);
        glide(first, direction(first, pointAt(2)), sweepSpeed * 1.25, false, 8);
        const t0 = clock;
        add(Math.max(0.26, length / 520), (u) => pointAt(easeInOutSine(u) * length));
        pen = pointAt(length);
        heading = direction(pointAt(length - 2), pen);
        path.style.strokeDasharray = String(length);
        path.style.strokeDashoffset = String(length);
        logoStrokes.push({ path, length, t0, t1: clock });
      });
      if (logoStrokes.length) logo?.setAttribute("data-logo-drawing", "");
      const logoDone = clock + OUTLINE_LAG;

      // Name: a cursive loop over each letter while its outline is traced.
      const nameRows = groupRows(letters.map((letter, index) => ({ ...letter, index })));
      nameRows.forEach((row) => {
        const centres = row.map((l) => ({ x: (l.left + l.right) / 2, y: l.top + ascent - capHeight / 2 }));
        const advance = row.length > 1 ? centres[1].x - centres[0].x : fontSize * 0.6;
        const rx = advance * 0.34;
        const ry = capHeight * 0.44;
        glide({ x: centres[0].x, y: centres[0].y - ry }, { x: 1, y: 0 }, sweepSpeed * 1.2);
        row.forEach((letter, k) => {
          const from = centres[k];
          const to = centres[k + 1] ?? { x: from.x + advance, y: from.y };
          glyphs[letter.index].t0 = clock;
          add(stagger, (f) => {
            const base = lerp(from, to, f);
            return { x: base.x + Math.sin(f * Math.PI * 2) * rx, y: base.y - Math.cos(f * Math.PI * 2) * ry };
          });
          pen = { x: to.x, y: to.y - ry };
        });
        heading = { x: 1, y: 0 };
      });
      const nameDone = glyphs[glyphs.length - 1].t0 + draw * 0.55 + 0.7;

      // Role, description and link labels: letters rise out of the pen's line.
      const writeRows = (part: HTMLElement) => {
        const chars = [...part.querySelectorAll<HTMLElement>(".ch")].map((el) => ({ el, ...local(el.getBoundingClientRect()) }));
        groupRows(chars).forEach((row) => {
          const left = row[0].left;
          const right = row[row.length - 1].right;
          const height = row[0].bottom - row[0].top;
          const y = row[0].bottom + height * 0.08;
          const pad = Math.min(28, height * 0.9);
          glide({ x: left - pad, y }, { x: 1, y: 0 }, sweepSpeed);
          const span = right - left + pad * 2;
          const duration = span / sweepSpeed;
          const t0 = clock;
          row.forEach((c) => {
            const delay = t0 + (((c.left + c.right) / 2 - (left - pad)) / span) * duration - 0.04;
            c.el.style.setProperty("--d", writeDelay(Math.max(0, delay)));
          });
          add(duration, (u) => ({ x: left - pad + span * u, y: y + Math.sin(u * Math.PI * 2) * height * 0.12 }));
          pen = { x: right + pad, y };
          heading = { x: 1, y: 0 };
        });
        touched.push(part);
      };

      host.querySelectorAll<HTMLElement>('[data-intro-part="line"]').forEach(writeRows);

      // Actions: trace the main button's outline, then write the links.
      const actions = host.querySelector<HTMLElement>('[data-intro-part="row"]');
      let pill: PillTrace | null = null;
      if (actions) {
        const button = actions.querySelector<HTMLElement>(".button");
        if (button) {
          pill = tracePill(local(button.getBoundingClientRect()), (length) => length / (sweepSpeed * 0.9));
          const { t0, t1 } = pill;
          [...button.querySelectorAll<HTMLElement>(".ch")].forEach((c, i, all) => {
            const delay = t0 + ((i + 1) / (all.length + 1)) * (t1 - t0) * 0.8;
            c.style.setProperty("--d", writeDelay(delay));
          });
        }
        const links = [...actions.querySelectorAll<HTMLElement>(".text-link")];
        const linkChars = links.flatMap((link) => [...link.querySelectorAll<HTMLElement>(".ch")]);
        if (linkChars.length) {
          const chars = linkChars.map((el) => ({ el, ...local(el.getBoundingClientRect()) }));
          groupRows(chars).forEach((row) => {
            const left = row[0].left;
            const right = row[row.length - 1].right;
            const height = row[0].bottom - row[0].top;
            const y = row[0].bottom + height * 0.08;
            glide({ x: left - 14, y }, { x: 1, y: 0 }, sweepSpeed);
            const span = right - left + 28;
            const duration = span / sweepSpeed;
            const t0 = clock;
            row.forEach((c) => {
              const delay = t0 + (((c.left + c.right) / 2 - left + 14) / span) * duration - 0.04;
              c.el.style.setProperty("--d", writeDelay(delay));
            });
            add(duration, (u) => ({ x: left - 14 + span * u, y }));
            pen = { x: right + 14, y };
            heading = { x: 1, y: 0 };
          });
        }
        touched.push(actions);
      }

      // The same pen follows the measured outline of the fixed header.
      const nav = document.querySelector<HTMLElement>("[data-intro-nav]");
      const navBox = nav && local(nav.getBoundingClientRect());
      const navTrace = navBox && navBox.top >= 0 && navBox.bottom <= H && navBox.bottom > navBox.top
        ? tracePill(navBox, (length) => Math.min(0.95, Math.max(0.66, length / 2200)), easeInOutSine)
        : null;
      if (!navTrace) {
        glide({ x: Math.min(W + 40, pen.x + W * 0.25), y: Math.max(-40, pen.y - H * 0.3) }, { x: 0.8, y: -0.6 }, sweepSpeed * 1.3, true);
      }
      // Match the outline to the small lag of the smoothed pen tip.
      const outlineLag = navTrace ? OUTLINE_LAG : 0;
      const penDone = clock + outlineLag;
      const revealAt = Math.max(penDone, nameDone);

      const drawOutline = ({ box, length }: PillTrace, progress: number, opacity: number) => {
        if (progress <= 0 || opacity <= 0) return;
        const drawn = length * progress;
        const first = pillPoint(box, 0);
        ctx.beginPath();
        ctx.moveTo(first.x, first.y);
        for (let distance = 4; distance < drawn; distance += 4) {
          const point = pillPoint(box, distance);
          ctx.lineTo(point.x, point.y);
        }
        const end = pillPoint(box, drawn);
        ctx.lineTo(end.x, end.y);
        ctx.strokeStyle = `rgba(233, 203, 134, ${opacity})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      };

      const penAt = (time: number): { p: Point; alpha: number } => {
        if (time <= 0) return { p: segments[0].at(0), alpha: 1 };
        const seg = segments.find((s) => time < s.t1) ?? segments[segments.length - 1];
        const u = clamp01((time - seg.t0) / (seg.t1 - seg.t0));
        return { p: seg.at(u), alpha: seg.fade ? 1 - easeOutCubic(u) : 1 };
      };

      host.dataset.intro = "run";
      // Commit the hidden letters first, so that switching on writing animates
      // each one in after its own delay instead of showing them all at once.
      void getComputedStyle(touched[0]?.querySelector(".ch") ?? host).opacity;
      touched.forEach((part) => part.setAttribute("data-writing", ""));
      window.addEventListener("resize", finish);

      const trail: Trace[] = [];
      const motes: Mote[] = [];
      let head = penAt(0).p;
      let begin = 0;
      let previous = 0;
      let revealedAt: number | null = null;
      let filled = false;
      let bloomAt = -1;

      const frame = (now: number) => {
        if (!begin) {
          begin = now;
          previous = now;
        }
        const time = ((now - begin) / 1000) * INTRO_SPEED;
        const before = ((previous - begin) / 1000) * INTRO_SPEED;
        const dt = Math.min(0.05, time - before);
        previous = now;
        if (time >= revealAt && revealedAt === null) {
          revealedAt = now;
          host.dataset.intro = "done";
        }

        if (logoStrokes.length) {
          if (time >= logoDone) showLogo();
          else logoStrokes.forEach(({ path, length, t0, t1 }) => {
            const progress = clamp01((time - OUTLINE_LAG - t0) / (t1 - t0));
            path.style.strokeDashoffset = String(length * (1 - easeInOutSine(progress)));
          });
        }

        // Letters of the name: outline first, then the fill settles in.
        if (before < nameDone) {
          glyphs.forEach((g) => {
            const p = clamp01((time - g.t0) / draw);
            g.el.style.strokeDashoffset = (dash * (1 - easeInOutSine(p))).toFixed(1);
            const q = clamp01((time - g.t0 - draw * 0.55) / 0.7);
            g.el.style.fillOpacity = easeOutCubic(q).toFixed(3);
            g.el.style.strokeOpacity = (1 - 0.8 * q).toFixed(3);
          });
        }
        if (bloomAt < 0 && time >= nameDone - 0.4) bloomAt = time;
        if (!filled && pill && time >= pill.t1) {
          filled = true;
          actions?.setAttribute("data-filled", "");
        }

        // Pen: sub-stepped and eased toward its path so the line stays silky.
        const steps = 4;
        let alpha = 1;
        for (let k = 1; k <= steps; k++) {
          const tk = before + (time - before) * (k / steps);
          const target = penAt(tk);
          alpha = target.alpha;
          const follow = 1 - Math.exp(-(dt / steps) * 26);
          head = { x: head.x + (target.p.x - head.x) * follow, y: head.y + (target.p.y - head.y) * follow };
          if (tk <= penDone + 0.05) trail.push({ x: head.x, y: head.y, t: tk });
        }
        while (trail.length && trail[0].t < time - 0.5) trail.shift();

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Soft bloom behind the name once it is written.
        if (bloomAt >= 0) {
          const age = time - bloomAt;
          const k = age < 0.4 ? age / 0.4 : Math.max(0, 1 - (age - 0.4) / 1.4);
          if (k > 0) {
            const cx = (nameBox.left + nameBox.right) / 2;
            const cy = (nameBox.top + nameBox.bottom) / 2;
            const r = (nameBox.right - nameBox.left) * 0.7;
            const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
            g.addColorStop(0, `rgba(233, 203, 134, ${(0.16 * k).toFixed(3)})`);
            g.addColorStop(1, "rgba(233, 203, 134, 0)");
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
          }
        }

        // The pen leaves the button and nav outlines behind as it moves.
        if (pill && time >= pill.t0) {
          const progress = clamp01((time - pill.t0) / (pill.t1 - pill.t0));
          const fadeOut = 1 - clamp01((time - pill.t1 - 0.2) / 0.8);
          drawOutline(pill, progress, 0.9 * fadeOut);
        }
        if (navTrace && time >= navTrace.t0) {
          const progress = clamp01((time - outlineLag - navTrace.t0) / (navTrace.t1 - navTrace.t0));
          drawOutline(navTrace, easeInOutSine(progress), 0.9);
        }

        // The thread: a tapered ribbon with a soft glow, brightest at the pen.
        ctx.globalCompositeOperation = "lighter";
        const n = trail.length;
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 1; i < n; i++) {
            const a = trail[i - 1];
            const b = trail[i];
            const f = clamp01(1 - (time - b.t) / 0.5);
            const strength = Math.pow(f, 1.7) * alpha;
            if (strength < 0.01) continue;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            if (pass === 0) {
              ctx.strokeStyle = `rgba(233, 190, 110, ${(0.16 * strength).toFixed(3)})`;
              ctx.lineWidth = 3 + 9 * f;
            } else {
              ctx.strokeStyle = `rgba(${Math.round(215 + 40 * f)}, ${Math.round(170 + 78 * f)}, ${Math.round(95 + 135 * f)}, ${strength.toFixed(3)})`;
              ctx.lineWidth = 0.5 + 2.1 * f;
            }
            ctx.stroke();
          }
        }

        if (time <= penDone && alpha > 0.02) {
          const halo = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 18);
          halo.addColorStop(0, `rgba(255, 250, 232, ${0.95 * alpha})`);
          halo.addColorStop(0.35, `rgba(240, 205, 140, ${0.32 * alpha})`);
          halo.addColorStop(1, "rgba(233, 203, 134, 0)");
          ctx.fillStyle = halo;
          ctx.fillRect(head.x - 18, head.y - 18, 36, 36);
          if (Math.random() < 0.7) {
            motes.push({
              x: head.x,
              y: head.y,
              vx: (Math.random() - 0.5) * 26,
              vy: 8 + Math.random() * 22,
              life: 0.6 + Math.random() * 0.6,
              age: 0,
              size: 0.6 + Math.random() * 1.1,
            });
          }
        }

        for (let i = motes.length - 1; i >= 0; i--) {
          const m = motes[i];
          m.age += dt;
          if (m.age >= m.life) {
            motes.splice(i, 1);
            continue;
          }
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          ctx.fillStyle = `rgba(246, 223, 170, ${(0.7 * (1 - m.age / m.life)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";

        if (revealedAt !== null && now - revealedAt >= 360) {
          finish();
          return;
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }

    const ready = document.fonts?.ready ?? Promise.resolve();
    ready.then(() => {
      if (!cancelled) window.setTimeout(start, 200);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", finish);
      showLogo();
      if (!finished && host.dataset.intro === "run") {
        // Unmounted mid-intro (e.g. a development double render): reset so it can replay.
        ink?.remove();
        touched.forEach((part) => {
          part.removeAttribute("data-writing");
          part.removeAttribute("data-filled");
        });
        host.dataset.intro = "play";
      }
    };
  }, []);

  return (
    <section ref={ref} id="home" className="hero" aria-labelledby="hero-title" suppressHydrationWarning>
      <InlineScript html={INTRO_SCRIPT} />
      <motion.div className="hero-glow" style={{ scale: reduced ? 1 : glow }} aria-hidden="true" />
      <div className="hero-ghosts intro-late" aria-hidden="true">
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
      <canvas ref={canvasRef} className="hero-thread" aria-hidden="true" />
    </section>
  );
}
