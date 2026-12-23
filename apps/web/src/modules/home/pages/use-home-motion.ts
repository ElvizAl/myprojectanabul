import { useEffect, type RefObject } from "react";

export function useHomeMotion(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const page = root.current;
    const hero = page?.querySelector<HTMLElement>(".home-hero");
    if (!page || !hero) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
    const animations = new Set<Animation>();
    let frame = 0;
    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      hero?.style.removeProperty("--aim-x");
      hero?.style.removeProperty("--aim-y");
    }
    function move(event: PointerEvent) {
      if (!hero || reduced.matches || !finePointer.matches || event.pointerType === "touch") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = hero.getBoundingClientRect();
        hero.style.setProperty(
          "--aim-x",
          ((event.clientX - box.left) / box.width - 0.5) * 20 + "px",
        );
        hero.style.setProperty(
          "--aim-y",
          ((event.clientY - box.top) / box.height - 0.5) * 14 + "px",
        );
      });
    }
    // Content stays visible even when animation APIs are unavailable.
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            let delay = 0;
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              observer?.unobserve(entry.target);
              if (reduced.matches || entry.boundingClientRect.top < 0 || !entry.target.animate)
                continue;
              const motion = entry.target.animate(
                [
                  { opacity: 0, translate: "0 15px" },
                  { opacity: 1, translate: "0 0" },
                ],
                {
                  duration: 440,
                  delay: Math.min(delay, 140),
                  fill: "backwards",
                  easing: "cubic-bezier(.2,.75,.25,1)",
                },
              );
              delay += 65;
              animations.add(motion);
              motion.onfinish = () => animations.delete(motion);
            }
          });
    page
      .querySelectorAll(
        ".home-features > div,.home-intro,.home-guide li,.demo-card,.home-faq > div,.home-cta",
      )
      .forEach((el) => observer?.observe(el));
    function stop() {
      reset();
      animations.forEach((motion) => motion.cancel());
      animations.clear();
    }
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", reset);
    hero.addEventListener("pointercancel", reset);
    reduced.addEventListener("change", stop);
    finePointer.addEventListener("change", reset);
    return () => {
      observer?.disconnect();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", reset);
      hero.removeEventListener("pointercancel", reset);
      reduced.removeEventListener("change", stop);
      finePointer.removeEventListener("change", reset);
      stop();
    };
  }, [root]);
}
