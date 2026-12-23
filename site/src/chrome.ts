// The links of the header. The element helpers, the theme button and the radio groups come from `@mark1russell7/site-pages/chrome`.

/** The link of the header for the section on the screen gets `aria-current`. */
export function setupNav(nav: HTMLElement): void {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
  const sections = links.map((a) => document.getElementById(a.hash.slice(1))).filter((s): s is HTMLElement => s !== null);
  if (!("IntersectionObserver" in window) || sections.length === 0) return;
  const visible = new Map<string, number>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
      const top = sections.find((s) => (visible.get(s.id) ?? 0) > 0);
      if (top === undefined) return;
      for (const a of links) {
        if (a.hash === `#${top.id}`) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      }
    },
    { rootMargin: "-20% 0px -55% 0px", threshold: [0, 0.01] },
  );
  for (const s of sections) observer.observe(s);
}
