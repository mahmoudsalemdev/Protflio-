/* Shared optics for the liquid glass pieces (GlassNav, NameGlass). */

const profiles = new Map<string, Float32Array>();

/** Bend across the rim by Snell's law on a superellipse profile, normalised so the strongest bend is 1. */
export function bendProfile(curvature: number, ior: number) {
  const key = `${curvature}|${ior}`;
  const cached = profiles.get(key);
  if (cached) return cached;
  const steps = 512;
  const table = new Float32Array(steps + 1);
  let max = 0;
  for (let i = 0; i <= steps; i++) {
    const s = Math.min(i / steps, 1 - 1e-6);
    const height = Math.pow(1 - s, curvature);
    const slope = Math.pow(1 - s, curvature - 1) * Math.pow(Math.max(1 - height, 1e-9), 1 / curvature - 1);
    const incidence = Math.atan(slope);
    const bend = Math.tan(incidence - Math.asin(Math.sin(incidence) / ior));
    table[i] = bend;
    max = Math.max(max, bend);
  }
  for (let i = 0; i <= steps; i++) table[i] /= max || 1;
  table[steps] = 0;
  profiles.set(key, table);
  return table;
}

/** Whether this engine renders SVG filters inside backdrop-filter (only Chromium does). */
export const refractsBackdrop = () => /\bChrome\/\d+/.test(navigator.userAgent);

