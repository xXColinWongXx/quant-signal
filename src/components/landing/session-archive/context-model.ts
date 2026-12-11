import { zScore } from "../../../lib/anomalies/z-scores.ts";

export const CYCLE = 48;
export const SECURITIES = 48;
export const SESSIONS = 64;
export const FOCAL_SECURITY = 22;
export const FOCAL_SESSION = 31;
export const ease = (a: number, b: number, t: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
export function phase(seconds: number) {
  const t = ((seconds % CYCLE) + CYCLE) % CYCLE;
  return { t, organized: ease(4, 12, t) * (1 - ease(42, 48, t)), history: ease(17, 26, t),
    structure: ease(9, 15, t) * (1 - ease(39, 42, t)), color: ease(26, 29, t) * (1 - ease(39, 43, t)),
    inspection: ease(27, 30, t)*(1-ease(40, 48, t)),
    trace: ease(30, 33, t)*1.03, stem: ease(33.5, 36.5, t), marker: ease(36.5, 37.5, t),
    focus: ease(29, 32, t) * (1 - ease(39, 42, t)),
    camera: ease(17, 27, t) * (1 - ease(40, 48, t)), release: ease(40, 44, t) * (1 - ease(44, 48, t)) };
}
// Synthetic security-session observations. No symbols, dates or real-market claims.
// Prior-only 60-return sample deviation is the same function used by analytics.
export function createObservations() {
  let seed = 19790427;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed + 1) / 4294967297; };
  const observations = [];
  for (let security = 0; security < SECURITIES; security++) {
    const returns: number[] = [];
    for (let session = -60; session < SESSIONS; session++) {
      const ordinary = .006 * (Math.sin(session * .31 + security * .13) + .6 * Math.cos(session * .63 - security * .21)) + (random() - .5) * .004;
      const exceptional = session >= 0 && (security * 67 + session * 31) % 487 === 0;
      const value = exceptional ? (security % 2 ? -.025 : .025) : ordinary;
      if (session >= 0) {
        const z = zScore(value, returns.slice(-60)).value!;
        observations.push({ id: security * SESSIONS + session, security, session, value, z,
          // Four additional existing outliers; retain the same data and statistical qualification.
          highlight: Math.abs(z) >= 2 && (exceptional || (security === 13 && session === 29) || (security === 33 && session === 31) || (security === 21 && session === 17) || (security === 30 && session === 44)) ? Math.sign(value) : 0,
          raw: [(random() - .5) * 15, (random() - .5) * 5, (random() - .5) * 8] });
      }
      returns.push(value);
    }
  }
  return observations;
}
export type Observation = ReturnType<typeof createObservations>[number];
// Shared final camera projection for the server-rendered, no-WebGL fallback.
export function projectFinal(o: Observation) {
  const x = (o.security / (SECURITIES - 1) - .5) * 13;
  const y = o.z * .38;
  const z = (o.session / (SESSIONS - 1) - .5) * 9;
  const yaw = -.92, pitch = .75;
  const rx = Math.cos(yaw) * x + Math.sin(yaw) * z;
  const rz = -Math.sin(yaw) * x + Math.cos(yaw) * z;
  const ry = Math.cos(pitch) * y - Math.sin(pitch) * rz;
  const depth = 20 - (Math.sin(pitch) * y + Math.cos(pitch) * rz);
  return [600 + rx / depth * 1050, 295 - ry / depth * 1050].map(value => Number(value.toFixed(3)));
}
