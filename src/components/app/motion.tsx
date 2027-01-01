"use client";

import { useEffect, useRef, type ComponentProps } from "react";

/**
 * Rejoue les animations CSS du bloc quand il entre à l'écran.
 * Sans JavaScript, ou en mouvement réduit, le contenu reste simplement affiché.
 */
export function OnView(props: ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const block = ref.current!;
    const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (quiet || block.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    const animations = block.getAnimations({ subtree: true });
    for (const animation of animations) {
      animation.pause();
      animation.currentTime = 0;
    }
    const play = () => animations.forEach((animation) => animation.play());
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        play();
        observer.disconnect();
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(block);
    return () => {
      observer.disconnect();
      play();
    };
  }, []);
  return <div ref={ref} {...props} />;
}
