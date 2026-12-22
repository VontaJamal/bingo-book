import { createTimeline, onScroll } from "animejs";
import { useEffect, useRef } from "react";
import { calm } from "../board/calm";
import { drawSword, frame, HEIGHT, LAST, loadSword, WIDTH } from "./sword";

/**
 * The page gets cut in two. The katana turns as someone scrolls, and where it stops
 * the black page splits, words and all, and opens onto the next part.
 */
export function Cut() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const section = root.current;
    const sword = canvas.current;
    if (!section || !sword || calm()) return;

    const at = { frame: 0 };
    const draw = () => drawSword(sword, at.frame);
    const half = (name: string) => section.querySelectorAll(`.${name}`);
    const timeline = createTimeline({
      defaults: { ease: "linear" },
      autoplay: onScroll({ target: section, enter: "top top", leave: "bottom bottom", sync: 0.35 }),
      onUpdate: draw,
    })
      .add(at, { frame: LAST, duration: 540, ease: "outQuad" }, 0)
      .add(sword, { scale: [0.72, 1], duration: 540, ease: "outQuad" }, 0)
      .add(half("line"), { scaleX: [0, 1], duration: 50, ease: "inQuad" }, 560)
      .add(half("rim"), { opacity: [0, 1], duration: 10 }, 605)
      .add(half("top"), { x: "-9%", y: "-106%", duration: 380, ease: "inQuad" }, 620)
      .add(half("bottom"), { x: "9%", y: "106%", duration: 380, ease: "inQuad" }, 620)
      .add(half("line"), { opacity: 0, duration: 60 }, 620)
      .add(sword, { x: "80%", y: "-30%", duration: 220, ease: "inQuad" }, 610);

    // The frames are about 600 KB together, so they wait until someone scrolls this way.
    let again: ReturnType<typeof setInterval>;
    const near = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      near.disconnect();
      loadSword();
      // Frames arrive while nobody is scrolling, too.
      again = setInterval(draw, 200);
      setTimeout(() => clearInterval(again), 15_000);
    }, { rootMargin: "80% 0px" });
    near.observe(section);
    return () => {
      near.disconnect();
      clearInterval(again);
      timeline.revert();
    };
  }, []);

  const words = <>Now grade<br />the rest</>;
  return (
    <section ref={root} className="cut" aria-labelledby="grade">
      <div className="stage">
        <div className="half top"><h2 id="grade">{words}</h2><span className="rim" /></div>
        <div className="half bottom" aria-hidden="true"><p>{words}</p><span className="rim" /></div>
        <span className="line" aria-hidden="true" />
        <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-hidden="true" />
        <img src={frame(LAST)} width={WIDTH} height={HEIGHT} alt="" loading="lazy" />
      </div>
    </section>
  );
}
