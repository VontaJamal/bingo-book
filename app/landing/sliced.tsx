import { type ReactNode, useEffect, useRef, useState } from "react";

/** A heading that gets cut in two, once, when it comes on screen. It never holds up scrolling. */
export function Sliced({ id, children }: { id: string; children: ReactNode }) {
  const root = useRef<HTMLHeadingElement>(null);
  const [isCut, setIsCut] = useState(false);

  useEffect(() => {
    const heading = root.current;
    if (!heading) return;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      seen.disconnect();
      setIsCut(true);
    }, { threshold: 1, rootMargin: "0px 0px -12% 0px" });
    seen.observe(heading);
    return () => seen.disconnect();
  }, []);

  return (
    <h2 ref={root} id={id} className="sliced" data-cut={isCut || undefined}>
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </h2>
  );
}
