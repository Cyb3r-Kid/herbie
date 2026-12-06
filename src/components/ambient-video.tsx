"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import Image from "next/image";
export function AmbientVideo({
  src,
  poster,
  className = "",
  label = "Botanical background",
}: {
  src: string;
  poster: string;
  className?: string;
  label?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const manuallyPaused = useRef(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const smallScreen = matchMedia("(max-width: 760px)");
    const v = ref.current;
    if (!v) return;
    let visible = false;
    const sync = () => {
      if (
        mq.matches ||
        !visible ||
        smallScreen.matches ||
        manuallyPaused.current
      ) {
        v.pause();
        setPlaying(false);
      } else
        v.play()
          .then(() => setPlaying(true))
          .catch(() => {});
    };
    mq.addEventListener("change", sync);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    io.observe(v);
    return () => {
      mq.removeEventListener("change", sync);
      io.disconnect();
    };
  }, []);
  return (
    <div className={`ambient-video ${className}`}>
      <Image
        src={poster}
        alt=""
        fill
        sizes={
          className.includes("hero")
            ? "100vw"
            : "(max-width: 760px) 100vw, 50vw"
        }
        preload={className.includes("hero")}
        style={{ objectFit: "cover" }}
      />
      <video
        ref={ref}
        style={{ opacity: playing ? 1 : 0, position: "relative" }}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
      >
        <source src={src} type="video/mp4" />
      </video>
      <button
        className="video-control"
        aria-label={playing ? "Pause animation" : "Play animation"}
        onClick={() => {
          if (playing) {
            manuallyPaused.current = true;
            ref.current?.pause();
            setPlaying(false);
          } else {
            manuallyPaused.current = false;
            ref.current
              ?.play()
              .then(() => setPlaying(true))
              .catch(() => {});
          }
        }}
      >
        {playing ? <Pause size={14} /> : <Play size={14} />}
      </button>
    </div>
  );
}
