"use client";

import { useEffect, useRef } from "react";
import Crest from "./Crest";
import { ArrowUpRight } from "./Icons";

export default function Hero() {
  const ref = useRef<HTMLElement>(null);

  // Scroll-linked parallax: the name drifts down and fades as you leave.
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = el.offsetHeight || 1;
      const p = Math.min(Math.max(window.scrollY / (h * 0.85), 0), 1);
      el.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="hero" id="top" ref={ref} aria-label="Introduction">
      <div className="hero-frame" aria-hidden="true" />
      <svg
        className="hero-arch"
        viewBox="0 0 760 900"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path pathLength={1} d="M20 900V380C20 180 180 20 380 20s360 160 360 360v520" />
        <path pathLength={1} d="M52 900V384C52 202 198 52 380 52s328 150 328 332v516" />
      </svg>
      <div className="hero-top" aria-hidden="true">
        <span>Software · Systems · Operations</span>
        <span>Atlanta, Georgia</span>
      </div>

      <div className="hero-content">
        <div className="hero-crest">
          <Crest />
        </div>
        <p className="hero-over">The portfolio of</p>
        <h1 className="hero-name" aria-label="Ayaan Ahmad">
          <span className="line" aria-hidden="true">
            <span className="w" style={{ ["--c" as string]: 0 }}>
              Ayaan
            </span>
          </span>
          <span className="line" aria-hidden="true">
            <span className="w" style={{ ["--c" as string]: 1 }}>
              <em>Ahmad</em>
            </span>
          </span>
        </h1>
        <div className="hero-rest">
          <div className="hero-divider" aria-hidden="true">
            <span />◆<span />
          </div>
          <p className="hero-intro">An engineer’s curiosity. A considered approach.</p>
          <p className="hero-desc">
            Software, infrastructure, and the people behind them.
            <br />
            Computer science at Georgia State, with an interest in technology &amp; IP law.
          </p>
          <div className="hero-actions">
            <a className="button" href="#work">
              Discover the work <ArrowUpRight />
            </a>
            <a className="ulink" href="/resume.pdf" target="_blank" rel="noreferrer">
              View résumé <ArrowUpRight />
            </a>
          </div>
        </div>
      </div>

      <div className="hero-bottom">
        <span className="available">
          <i /> Open to opportunities
        </span>
        <a className="scroll-cue" href="#profile">
          Scroll
          <i aria-hidden="true" />
        </a>
        <span className="edition">Purpose in every detail.</span>
      </div>
    </section>
  );
}
