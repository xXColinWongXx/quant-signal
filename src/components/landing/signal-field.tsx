"use client";

import { useEffect, useRef } from "react";

/** Generative artwork, deliberately independent of market data. */
export function SignalField({ paused }: { paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, time = 0, last = 0;
    let visible = true;
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    function draw() {
      if (!context) return;
      context.clearRect(0, 0, width, height);
      pointer.x += (pointer.targetX - pointer.x) * .035;
      pointer.y += (pointer.targetY - pointer.y) * .035;
      const scale = Math.min(width / 1440, 1.4);
      const cx = width * .81 + pointer.x * 14;
      const cy = height * .52 + pointer.y * 10;
      // Contour artwork is decorative: it never encodes market observations.
      for (let line = 0; line < 70; line++) {
        context.beginPath();
        for (let step = 0; step <= 200; step++) {
          const angle = step / 200 * Math.PI * 2;
          const radius = (35 + line * 6.2) * scale * (1 + .11 * Math.sin(angle * 3 + time * .10) + .055 * Math.cos(angle * 5 - time * .08));
          const x = cx + Math.cos(angle) * radius * 1.13;
          const y = cy + Math.sin(angle) * radius * .73 + Math.sin(angle * 2 + line * .042) * 28 * scale;
          if (step === 0) context.moveTo(x, y); else context.lineTo(x, y);
        }
        context.closePath();
        context.strokeStyle = line % 7 === 0 ? "#49654670" : "#49654636";
        context.lineWidth = line % 7 === 0 ? 1 : .7;
        context.stroke();
      }
      context.beginPath(); context.arc(cx, cy, 3.5, 0, Math.PI * 2);
      context.fillStyle = "#b65d3e"; context.fill();
    }
    function tick(stamp: number) {
      if (stamp - last > 32) { time += .032; draw(); last = stamp; }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      draw();
      if (!paused && !media.matches && visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function resize() {
      if (!canvas || !context) return;
      width = canvas.clientWidth; height = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr; canvas.height = height * dpr;
      context.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
    }
    function move(event: PointerEvent) {
      if (!canvas) return;
      const bounds = canvas.getBoundingClientRect();
      pointer.targetX = (event.clientX - bounds.left) / width - .5;
      pointer.targetY = (event.clientY - bounds.top) / height - .5;
    }
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(canvas);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", sync);
    media.addEventListener("change", sync);
    resize(); sync();
    return () => {
      cancelAnimationFrame(frame); resizeObserver.disconnect(); observer.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", sync); media.removeEventListener("change", sync);
    };
  }, [paused]);
  return <canvas ref={canvasRef} className="signal-field" aria-hidden="true" />;
}
