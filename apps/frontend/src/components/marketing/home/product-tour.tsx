"use client";

import { Play } from "lucide-react";
import { useRef, useState } from "react";
import { site } from "@/config/site";

/**
 * The product tour: a glass frame around a 16:9 charcoal panel. With a configured video it shows
 * a blue play button that plays the video in place; without one it says the tour is coming soon.
 */
export function ProductTour() {
  const videoSrc = site.productTourVideoSrc;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    setPlaying(true);
    void videoRef.current?.play();
  };

  return (
    <section id="tour" className="mx-auto max-w-[1080px] px-5 py-20">
      <div className="text-center">
        <h2 className="heading text-ink" style={{ fontSize: "clamp(30px, 4vw, 44px)", lineHeight: 1.1 }}>
          See Rentara in two minutes
        </h2>
        <p className="mt-3 text-lg text-ink-muted">Fly into a house, check a lease, approve a leave request.</p>
      </div>
      <div className="glass mt-10 rounded-28 p-2.5 sm:p-3">
        <div
          className="relative aspect-video overflow-hidden rounded-24 bg-ink"
          style={{
            backgroundImage: "radial-gradient(rgba(247,245,240,0.08) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        >
          {videoSrc ? (
            <>
              <video
                ref={videoRef}
                src={videoSrc}
                className="absolute inset-0 size-full object-cover"
                controls={playing}
                playsInline
                preload="metadata"
                onEnded={() => setPlaying(false)}
              />
              {playing ? null : (
                <button
                  type="button"
                  onClick={play}
                  className="absolute top-1/2 left-1/2 flex size-[76px] -translate-1/2 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover"
                  aria-label="Play the product tour"
                >
                  <Play aria-hidden="true" className="size-7 translate-x-0.5 fill-current" />
                </button>
              )}
            </>
          ) : (
            <p className="absolute inset-0 flex items-center justify-center text-lg font-medium text-on-dark-muted">
              Product tour coming soon
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
