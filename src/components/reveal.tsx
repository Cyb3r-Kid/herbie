"use client";
import { useEffect, useRef, type ReactNode } from "react";
import type { AnimationPlaybackControls } from "framer-motion";
export function Reveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = matchMedia("(min-width: 761px)");
    let disposed = false;
    let controls: AnimationPlaybackControls | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (reduced.matches || !desktop.matches) return;
        // The content stays visible; motion downloads only when a desktop section comes into view.
        void import("framer-motion").then(({ animate }) => {
          if (disposed || reduced.matches) return;
          controls = animate(
            element,
            { opacity: [0.75, 1], y: [12, 0] },
            { duration: 0.5 },
          );
        });
      },
      { rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(element);
    const stop = () => {
      if (reduced.matches) {
        controls?.stop();
        element.style.opacity = "1";
        element.style.transform = "none";
      }
    };
    reduced.addEventListener("change", stop);
    return () => {
      disposed = true;
      observer.disconnect();
      controls?.stop();
      reduced.removeEventListener("change", stop);
    };
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
