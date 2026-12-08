"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { setScroller } from "@/lib/smooth";

/**
 * Page-wide motion: smooth scrolling, scroll-triggered reveals,
 * the header that tucks away on scroll, and smooth in-page links.
 */
export default function MotionRoot() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lenis: Lenis | null = null;
    let raf = 0;

    if (!reduced) {
      try {
        lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
        const loop = (t: number) => {
          lenis?.raf(t);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        setScroller({
          scrollTo: (target, options) => lenis?.scrollTo(target, options),
          stop: () => lenis?.stop(),
          start: () => lenis?.start(),
        });
      } catch {
        lenis = null;
      }
    }
    if (!lenis) {
      setScroller({
        scrollTo: (target, options) => {
          const y =
            typeof target === "number"
              ? target
              : target.getBoundingClientRect().top + window.scrollY + (options?.offset ?? 0);
          window.scrollTo({ top: y, behavior: reduced || options?.immediate ? "auto" : "smooth" });
        },
        stop: () => {},
        start: () => {},
      });
    }

    // Reveal on scroll.
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
    );
    const watch = () =>
      document
        .querySelectorAll("[data-reveal]:not(.is-in), [data-fade]:not(.is-in)")
        .forEach((el) => io.observe(el));
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(document.body, { childList: true, subtree: true });

    // Header: solid once scrolled, tucks away going down, returns going up.
    const header = document.getElementById("site-header");
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (header) {
        header.classList.toggle("is-scrolled", y > 12);
        const menuOpen = header.querySelector(".nav.is-open");
        if (y > lastY + 2 && y > 260 && !menuOpen) header.classList.add("is-hidden");
        if (y < lastY - 2) header.classList.remove("is-hidden");
      }
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // In-page links glide instead of jumping.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const m = (a.getAttribute("href") || "").match(/^#([\w-]+)$/);
      if (!m) return;
      const el = document.getElementById(m[1]);
      if (!el) return;
      e.preventDefault();
      const offset = m[1] === "top" ? 0 : -70;
      if (lenis) lenis.scrollTo(el, { offset });
      else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    };
    document.addEventListener("click", onClick);

    return () => {
      cancelAnimationFrame(raf);
      lenis?.destroy();
      setScroller(null);
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return null;
}
