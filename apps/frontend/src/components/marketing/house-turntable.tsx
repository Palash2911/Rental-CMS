// Interim: this CSS 3D house is replaced by the React Three Fiber model after the 3D spike.
// Keep the public API ({ scale, className }) so the swap does not touch the pages.
"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

const SECONDS_PER_TURN = 30;
const RESTING_ANGLE = -32;
const TILT = -14;

// House geometry in px, before `scale`.
const W = 220; // width (x)
const D = 170; // depth (z)
const H = 120; // wall height
const R = 72; // roof rise above the walls
const ROOF_SLOPE = Math.hypot(W / 2, R) + 14; // with a small overhang
const ROOF_ANGLE = (Math.atan2(R, W / 2) * 180) / Math.PI;
const ROOF_DEPTH = D + 20;

type HouseTurntableProps = {
  /** Size multiplier; 1 is about 220px wide. */
  scale?: number;
  className?: string;
};

/**
 * A white gabled house turning slowly on the spot (one turn every 30 seconds). It pauses while
 * off-screen and stays still under reduced motion. Decorative: callers hide it from assistive
 * technology.
 */
export function HouseTurntable({ scale = 1, className }: HouseTurntableProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    const spin = spinRef.current;
    if (!container || !spin) return;

    const place = (angle: number) => {
      spin.style.transform = `rotateX(${TILT}deg) rotateY(${angle}deg)`;
    };

    if (reducedMotion) {
      place(RESTING_ANGLE);
      return;
    }

    let frame = 0;
    let angle = RESTING_ANGLE;
    let last: number | null = null;
    let visible = false;

    const tick = (now: number) => {
      if (last !== null) {
        angle = (angle + ((now - last) / 1000) * (360 / SECONDS_PER_TURN)) % 360;
      }
      last = now;
      place(angle);
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (frame) return;
      last = null;
      frame = requestAnimationFrame(tick);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible && !document.hidden) start();
      else stop();
    });

    const onVisibility = () => {
      if (visible && !document.hidden) start();
      else stop();
    };

    place(angle);
    observer.observe(container);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reducedMotion]);

  return (
    <div ref={containerRef} className={cn("relative flex items-center justify-center overflow-hidden", className)}>
      <div className="relative" style={{ transform: `scale(${scale})` }}>
        <div
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 rounded-[50%]"
          style={{
            top: H + 70,
            width: W * 1.7,
            height: 70,
            background: "radial-gradient(closest-side, rgba(31,35,40,0.18), rgba(31,35,40,0.06) 60%, transparent)",
          }}
        />
        <div style={{ perspective: 1100, width: W * 1.6, height: H + R + 140 }} className="flex items-end justify-center pb-16">
          <div
            ref={spinRef}
            className="relative"
            style={{
              width: W,
              height: H,
              transformStyle: "preserve-3d",
              transform: `rotateX(${TILT}deg) rotateY(${RESTING_ANGLE}deg)`,
            }}
          >
            <Wall style={{ width: W, transform: `translateZ(${D / 2}px)` }} tone="#ffffff">
              <FrontDetails />
            </Wall>
            <Wall style={{ width: W, transform: `rotateY(180deg) translateZ(${D / 2}px)` }} tone="#f4f2ee">
              <WindowPair />
            </Wall>
            <Wall
              style={{ width: D, left: (W - D) / 2, transform: `rotateY(-90deg) translateZ(${W / 2}px)` }}
              tone="#eceae4"
            >
              <SideWindow />
            </Wall>
            <Wall
              style={{ width: D, left: (W - D) / 2, transform: `rotateY(90deg) translateZ(${W / 2}px)` }}
              tone="#eceae4"
            >
              <SideWindow />
            </Wall>
            <Gable style={{ transform: `translateZ(${D / 2}px)` }} tone="#ffffff" />
            <Gable style={{ transform: `rotateY(180deg) translateZ(${D / 2}px)` }} tone="#f4f2ee" />
            <RoofPlane side="left" />
            <RoofPlane side="right" />
          </div>
        </div>
      </div>
    </div>
  );
}

const FACE: CSSProperties = {
  position: "absolute",
  top: 0,
  height: H,
  backfaceVisibility: "hidden",
};

function Wall({ style, tone, children }: { style: CSSProperties; tone: string; children?: React.ReactNode }) {
  return (
    <div style={{ ...FACE, ...style, background: tone, boxShadow: "inset 0 0 0 1px rgba(31,35,40,0.08)" }}>
      {children}
    </div>
  );
}

function Gable({ style, tone }: { style: CSSProperties; tone: string }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: -R,
        width: W,
        height: R,
        background: tone,
        clipPath: "polygon(50% 0, 100% 100%, 0 100%)",
        backfaceVisibility: "hidden",
        ...style,
      }}
    />
  );
}

function RoofPlane({ side }: { side: "left" | "right" }) {
  const centreX = side === "left" ? W / 4 : (W * 3) / 4;
  const angle = side === "left" ? -ROOF_ANGLE : ROOF_ANGLE;
  return (
    <div
      style={{
        position: "absolute",
        left: centreX - ROOF_SLOPE / 2,
        top: -R / 2 - ROOF_DEPTH / 2,
        width: ROOF_SLOPE,
        height: ROOF_DEPTH,
        background: side === "left" ? "#2a2f35" : "#1f2328",
        borderRadius: 3,
        transform: `rotateZ(${angle}deg) rotateX(90deg)`,
      }}
    />
  );
}

function FrontDetails() {
  return (
    <>
      <div className="absolute bottom-0 left-1/2 h-[64px] w-[38px] -translate-x-1/2 rounded-t-[6px] bg-ink">
        <span className="absolute top-1/2 right-[7px] size-[4px] rounded-full bg-on-dark-muted" />
      </div>
      <Window className="top-[30px] left-[26px]" />
      <Window className="top-[30px] right-[26px]" />
    </>
  );
}

function WindowPair() {
  return (
    <>
      <Window className="top-[34px] left-[44px]" />
      <Window className="top-[34px] right-[44px]" />
    </>
  );
}

function SideWindow() {
  return <Window className="top-[34px] left-1/2 -translate-x-1/2" wide />;
}

function Window({ className, wide = false }: { className: string; wide?: boolean }) {
  return (
    <div
      className={cn("absolute grid grid-cols-2 gap-[3px] rounded-[4px] border-[3px] border-ink-soft bg-ink-soft", className)}
      style={{ width: wide ? 64 : 44, height: 40 }}
    >
      <span className="bg-line" />
      <span className="bg-line" />
    </div>
  );
}
