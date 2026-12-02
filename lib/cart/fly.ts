/** Remembers where the add-to-cart click came from (call before awaiting the server). */
export function flySource(): DOMRect | null {
  const el = typeof document !== "undefined" ? document.activeElement : null;
  return el instanceof HTMLElement && el !== document.body ? el.getBoundingClientRect() : null;
}

/** A small aqua dot arcs from the clicked button to the header cart icon. Skipped with reduced motion. */
export function flyToCart(from: DOMRect | null) {
  if (!from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const target = [...document.querySelectorAll<HTMLElement>("[data-testid=cart-button]")].find((e) => e.offsetParent !== null);
  if (!target) return;
  const to = target.getBoundingClientRect();
  const dot = document.createElement("div");
  dot.setAttribute("aria-hidden", "true");
  Object.assign(dot.style, { position: "fixed", left: "0", top: "0", width: "14px", height: "14px", borderRadius: "999px", background: "#6fd3c8", boxShadow: "0 0 16px #6fd3c8", zIndex: "9999", pointerEvents: "none" });
  document.body.appendChild(dot);
  const x0 = from.left + from.width / 2 - 7, y0 = from.top + from.height / 2 - 7;
  const x1 = to.left + to.width / 2 - 7, y1 = to.top + to.height / 2 - 7;
  const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 120;
  const anim = dot.animate(
    [
      { transform: `translate(${x0}px, ${y0}px) scale(1)` },
      { transform: `translate(${mx}px, ${my}px) scale(1.3)`, offset: 0.45 },
      { transform: `translate(${x1}px, ${y1}px) scale(0.4)`, opacity: 0.6 },
    ],
    { duration: 650, easing: "cubic-bezier(.5,0,.3,1)" },
  );
  anim.onfinish = anim.oncancel = () => dot.remove();
}
