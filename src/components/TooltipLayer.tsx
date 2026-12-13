import { useEffect, useLayoutEffect, useRef, useState } from "react";

interface AnchorRect {
  top: number;
  bottom: number;
  left: number;
  width: number;
}

interface TipState {
  text: string;
  rect: AnchorRect;
}

// Consistent, snappy delay — the native `title` tooltip is controlled by the
// browser/webview and fires at unpredictable and often slow intervals.
const SHOW_DELAY = 160;
const EDGE_MARGIN = 8;
const GAP = 8;

/**
 * Global tooltip layer.
 *
 * Instead of relying on the browser's native `title` tooltips (which show at
 * inconsistent, uncontrollable delays), this intercepts any element that has a
 * `title`, temporarily swaps it to a data attribute while hovered, and renders
 * a styled tooltip with a fixed delay. It works for every element in the app
 * with zero per-element changes and restores `title` on leave so the
 * accessible name is preserved.
 */
export function TooltipLayer() {
  const [tip, setTip] = useState<TipState | null>(null);
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | null>(null);

  // Position the tooltip in exact viewport coordinates once its size is known,
  // choosing top or bottom based on actual available space so it never covers the trigger.
  useLayoutEffect(() => {
    const node = nodeRef.current;
    if (!node || !tip) return;

    const tipWidth = node.offsetWidth;
    const tipHeight = node.offsetHeight;
    const { rect } = tip;

    const anchorCenterX = rect.left + rect.width / 2;
    let left = Math.round(anchorCenterX - tipWidth / 2);
    left = Math.max(EDGE_MARGIN, Math.min(left, window.innerWidth - tipWidth - EDGE_MARGIN));

    const spaceAbove = rect.top - EDGE_MARGIN;
    const spaceBelow = window.innerHeight - rect.bottom - EDGE_MARGIN;
    const fitsAbove = spaceAbove >= tipHeight + GAP;
    const fitsBelow = spaceBelow >= tipHeight + GAP;

    const placement = fitsAbove
      ? "top"
      : fitsBelow
        ? "bottom"
        : spaceBelow > spaceAbove
          ? "bottom"
          : "top";

    let top =
      placement === "top"
        ? Math.round(rect.top - GAP - tipHeight)
        : Math.round(rect.bottom + GAP);

    top = Math.max(
      EDGE_MARGIN,
      Math.min(top, Math.max(EDGE_MARGIN, window.innerHeight - tipHeight - EDGE_MARGIN)),
    );

    node.style.left = `${left}px`;
    node.style.top = `${top}px`;
    node.style.transformOrigin = placement === "top" ? "bottom center" : "top center";
  }, [tip]);

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const restore = () => {
      const el = activeRef.current;
      if (!el) return;
      const text = el.getAttribute("data-tooltip-text");
      if (text !== null) {
        if (!el.hasAttribute("title")) el.setAttribute("title", text);
        el.removeAttribute("data-tooltip-text");
      }
      activeRef.current = null;
    };

    const hide = () => {
      clearTimer();
      restore();
      setTip(null);
    };

    const show = (el: HTMLElement, text: string) => {
      if (!el.isConnected) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      setTip({
        text,
        rect: {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          width: rect.width,
        },
      });
    };

    const onOver = (e: Event) => {
      const target = e.target as HTMLElement | null;
      const el = target?.closest?.("[title], [data-tooltip-text]") as HTMLElement | null;
      if (!el || el === activeRef.current) return;

      clearTimer();
      restore();
      setTip(null);

      const text = el.getAttribute("title")?.trim();
      if (!text) return;

      // Move the native title aside so the browser's tooltip never appears;
      // the value is restored on mouse-out.
      el.setAttribute("data-tooltip-text", text);
      el.removeAttribute("title");
      activeRef.current = el;
      timerRef.current = window.setTimeout(() => show(el, text), SHOW_DELAY);
    };

    const onOut = (e: Event) => {
      const el = activeRef.current;
      if (!el) return;
      const related = (e as MouseEvent).relatedTarget as Node | null;
      if (related && el.contains(related)) return;
      hide();
    };

    const onKeyDown = () => hide();

    document.addEventListener("pointerover", onOver, true);
    document.addEventListener("pointerout", onOut, true);
    document.addEventListener("pointerdown", hide, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    window.addEventListener("blur", hide);

    return () => {
      document.removeEventListener("pointerover", onOver, true);
      document.removeEventListener("pointerout", onOut, true);
      document.removeEventListener("pointerdown", hide, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
      window.removeEventListener("blur", hide);
      clearTimer();
      restore();
    };
  }, []);

  if (!tip) return null;

  return (
    <div
      ref={nodeRef}
      style={{ animationDuration: "150ms" }}
      className="fixed z-[9999] max-w-[280px] px-2.5 py-1.5 rounded-lg bg-neutral-900/95 text-neutral-100 text-[11px] leading-snug text-center border border-white/10 shadow-xl backdrop-blur-md pointer-events-none whitespace-normal animate-in fade-in zoom-in-95"
      role="tooltip"
    >
      {tip.text}
    </div>
  );
}
