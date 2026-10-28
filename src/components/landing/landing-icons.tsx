/** A single optical weight for the landing page's custom symbols. */
export function Arrow({ down = false }: { down?: boolean }) {
  return <svg className={`qs-arrow${down ? " is-down" : ""}`} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function Brand() {
  return <span className="qs-brand">Quant<span className="qs-brand-signal">Signal</span></span>;
}

export function MotionIcon({ paused }: { paused: boolean }) {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">{paused ? <path d="m7 4 9 6-9 6V4Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/> : <path d="M7 5v10m6-10v10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>}</svg>;
}
