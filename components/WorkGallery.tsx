"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { projects, type Project } from "@/app/data";
import { caseStudies } from "@/app/case-studies";
import ProjectBody from "./ProjectBody";
import { ArrowLeft, ArrowRight, ArrowUpRight, Close } from "./Icons";
import { getScroller } from "@/lib/smooth";

/*
 * The curved gallery.
 *
 * Every card sits on the inside of one big cylinder. Each card is cut into
 * K vertical strips, and every strip is placed on the cylinder on its own, so
 * the card itself curves. A small physics loop eases the gallery towards its
 * target position; while it moves, the cylinder tightens and the strips
 * stretch in a wave, so the cards bend with speed and settle when they stop.
 *
 * Clicking the centre card grows it into a panel (a FLIP animation from the
 * card's on-screen box). Close it with the × button, Escape, a click outside,
 * or the browser's Back button, and it shrinks back into the same card.
 */

const N = projects.length;
const K = 22;
const mod = (a: number) => ((a % N) + N) % N;
const wrap = (d: number) => mod(d + N / 2) - N / 2;

type Drag = { x0: number; t0: number; lastX: number; lastT: number; vel: number; moved: boolean };
type Phase = "idle" | "opening" | "open" | "closing";

function Face({
  p,
  width,
  height,
  left = 0,
}: {
  p: Project;
  width: number | string;
  height: number | string;
  left?: number;
}) {
  return (
    <div
      className={p.artKind === "logo" ? "face face--logo" : "face"}
      style={{ width, height, left, background: p.artBackground }}
    >
      <img src={p.art} alt="" draggable={false} />
      <div className="face-label">
        <div>
          <strong>{p.title}</strong>
          <small>{p.role}</small>
        </div>
        <span className="face-go">
          <ArrowUpRight />
        </span>
      </div>
    </div>
  );
}

export default function WorkGallery() {
  const stageRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const cardEls = useRef<(HTMLAnchorElement | null)[]>([]);
  const strips = useRef<(HTMLDivElement | null)[][]>(projects.map(() => []));

  const [size, setSize] = useState({ cw: 620, ch: 384 });
  const sizeRef = useRef(size);
  sizeRef.current = size;

  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const [dragging, setDragging] = useState(false);

  const sim = useRef({
    x: 0,
    target: 0,
    prevX: 0,
    v: 0,
    hover: 0,
    hoverT: 0,
    raf: 0,
    reduced: false,
    drag: null as Drag | null,
    lastMoved: false,
    wheelTimer: 0 as ReturnType<typeof setTimeout> | 0,
  });

  /* ── Physics loop ─────────────────────────────────────── */

  const frameRef = useRef<() => void>(() => {});
  frameRef.current = () => {
    const s = sim.current;
    const { cw } = sizeRef.current;
    const spacing = cw * 1.07;
    const R0 = cw * 2.1;

    const ease = s.reduced ? 1 : s.drag ? 0.3 : 0.075;
    s.x += (s.target - s.x) * ease;
    if (Math.abs(s.target - s.x) < 0.0004) s.x = s.target;
    const v = s.x - s.prevX;
    s.prevX = s.x;
    s.v += (v - s.v) * 0.25;
    s.hover += (s.hoverT - s.hover) * 0.14;

    const speed = s.reduced ? 0 : Math.min(Math.abs(s.v) * 16, 1);
    const R = R0 / (1 + speed * 1.15);
    if (ringRef.current) ringRef.current.style.transform = `translateZ(${R.toFixed(1)}px)`;

    const nearest = mod(Math.round(s.x));
    for (let i = 0; i < N; i++) {
      const off = wrap(i - s.x);
      const visible = Math.abs(off) < 2.45;
      const lift = i === nearest ? s.hover * 26 : 0;
      const dim = Math.min(Math.max(Math.abs(off) - 0.5, 0), 1.7);
      const row = strips.current[i];
      for (let j = 0; j < K; j++) {
        const el = row[j];
        if (!el) continue;
        if (!visible) {
          el.style.visibility = "hidden";
          continue;
        }
        el.style.visibility = "";
        const u = (j + 0.5) / K - 0.5;
        const theta = (off * spacing + u * cw) / R;
        const wave = 1 + speed * 0.065 * Math.cos(u * Math.PI * 2 + s.x * 2.2);
        el.style.transform = `rotateY(${(-theta).toFixed(4)}rad) translateZ(${(-R + lift).toFixed(1)}px) scaleY(${wave.toFixed(4)})`;
        el.style.opacity = (1 - dim * 0.4).toFixed(3);
      }
    }

    if (nearest !== activeRef.current) {
      activeRef.current = nearest;
      setActive(nearest);
    }

    const moving =
      !!s.drag ||
      Math.abs(s.target - s.x) > 0.0004 ||
      Math.abs(s.v) > 0.0002 ||
      Math.abs(s.hoverT - s.hover) > 0.002;
    s.raf = moving ? requestAnimationFrame(() => frameRef.current()) : 0;
  };

  const kick = useCallback(() => {
    const s = sim.current;
    if (!s.raf) s.raf = requestAnimationFrame(() => frameRef.current());
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const s = sim.current;
      const base = Math.round(s.target);
      s.target = base + wrap(i - base);
      kick();
    },
    [kick]
  );
  const step = useCallback(
    (dir: number) => {
      const s = sim.current;
      s.target = Math.round(s.target) + dir;
      kick();
    },
    [kick]
  );

  /* ── Sizing, intro, input ─────────────────────────────── */

  useEffect(() => {
    sim.current.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const measure = () => {
      const vw = window.innerWidth;
      const sh = stageRef.current?.clientHeight ?? 700;
      const mobile = vw < 760;
      const ratio = mobile ? 1.1 : 0.62;
      let cw = mobile ? vw * 0.74 : Math.min(660, Math.max(380, vw * 0.44));
      let ch = cw * ratio;
      const maxH = sh * (mobile ? 0.62 : 0.6);
      if (ch > maxH) {
        ch = maxH;
        cw = ch / ratio;
      }
      setSize({ cw: Math.round(cw), ch: Math.round(ch) });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    kick();
  }, [size, kick]);

  // The gallery sweeps in the first time it comes into view.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const s = sim.current;
        if (s.reduced || s.target !== 0) return;
        s.x = s.prevX = -2.4;
        kick();
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [kick]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const s = sim.current;
      const d = s.drag;
      if (!d) return;
      const dx = e.clientX - d.x0;
      if (Math.abs(dx) > 6) d.moved = true;
      s.target = d.t0 - dx / (sizeRef.current.cw * 1.07);
      const now = performance.now();
      const dt = Math.max(1, now - d.lastT);
      d.vel = d.vel * 0.6 + ((e.clientX - d.lastX) / dt) * 0.4;
      d.lastX = e.clientX;
      d.lastT = now;
      kick();
    };
    const up = () => {
      const s = sim.current;
      const d = s.drag;
      if (!d) return;
      const fling = Math.max(-2.5, Math.min(2.5, (-d.vel * 260) / (sizeRef.current.cw * 1.07)));
      s.target = Math.round(s.target + fling);
      s.lastMoved = d.moved;
      s.drag = null;
      setDragging(false);
      kick();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [kick]);

  // Sideways trackpad swipes (and shift + wheel) move the gallery;
  // ordinary vertical scrolling still scrolls the page.
  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const s = sim.current;
      s.target += e.deltaX / (sizeRef.current.cw * 1.07);
      kick();
      if (s.wheelTimer) clearTimeout(s.wheelTimer);
      s.wheelTimer = setTimeout(() => {
        s.target = Math.round(s.target);
        kick();
      }, 160);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [kick]);

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const s = sim.current;
    s.lastMoved = false;
    s.drag = { x0: e.clientX, t0: s.target, lastX: e.clientX, lastT: performance.now(), vel: 0, moved: false };
    setDragging(true);
    kick();
  };

  /* ── Panel: open, swap, close ─────────────────────────── */

  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [swapping, setSwapping] = useState(false);
  const openRef = useRef<number | null>(null);
  openRef.current = openIdx;
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const fromRect = useRef<DOMRect | null>(null);
  const pushed = useRef(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const duration = () => (sim.current.reduced ? 1 : 850);

  const cardRect = (i: number): DOMRect | null => {
    const row = strips.current[i];
    let l = Infinity,
      t = Infinity,
      r = -Infinity,
      b = -Infinity;
    for (const el of row) {
      if (!el) continue;
      const q = el.getBoundingClientRect();
      if (!q.width) continue;
      l = Math.min(l, q.left);
      t = Math.min(t, q.top);
      r = Math.max(r, q.right);
      b = Math.max(b, q.bottom);
    }
    if (!isFinite(l)) return null;
    const rect = new DOMRect(l, t, r - l, b - t);
    const onScreen = rect.bottom > 0 && rect.top < window.innerHeight;
    return onScreen ? rect : null;
  };

  const fallbackRect = () => {
    const w = window.innerWidth * 0.4;
    const h = window.innerHeight * 0.4;
    return new DOMRect((window.innerWidth - w) / 2, (window.innerHeight - h) / 2, w, h);
  };

  const lock = (on: boolean) => {
    const page = document.getElementById("page");
    if (on) {
      getScroller()?.stop();
      document.body.classList.add("is-locked");
      page?.setAttribute("inert", "");
    } else {
      getScroller()?.start();
      document.body.classList.remove("is-locked");
      page?.removeAttribute("inert");
    }
  };

  const setHash = (id: string | null, push: boolean) => {
    try {
      const url = window.location.pathname + window.location.search + (id ? `#project-${id}` : "");
      if (push) {
        window.history.pushState({ project: id }, "", url);
        pushed.current = true;
      } else {
        window.history.replaceState(window.history.state, "", url);
      }
    } catch {
      pushed.current = false;
    }
  };

  const openPanel = useCallback(
    (i: number, fromCard = true, push = true) => {
      if (openRef.current !== null) return;
      fromRect.current = fromCard ? cardRect(i) : null;
      goTo(i);
      setOpenIdx(i);
      setPhase("opening");
      lock(true);
      if (push) setHash(projects[i].id, true);
      else pushed.current = false;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [goTo]
  );

  // Grow the panel out of the card.
  useLayoutEffect(() => {
    if (phase !== "opening" || openIdx === null) return;
    const el = panelRef.current;
    if (!el) return;
    const to = el.getBoundingClientRect();
    const fr = fromRect.current ?? fallbackRect();
    const sx = fr.width / to.width;
    const sy = fr.height / to.height;
    el.style.transition = "none";
    el.style.opacity = fromRect.current ? "1" : "0";
    el.style.transform = `translate(${fr.left - to.left}px, ${fr.top - to.top}px) scale(${sx}, ${sy})`;
    el.style.borderRadius = `${18 / sx}px / ${18 / sy}px`;
    cardEls.current[openIdx]?.classList.add("is-lifted");
    el.getBoundingClientRect();
    const d = duration();
    requestAnimationFrame(() => {
      el.style.transition = `transform ${d}ms var(--ease-io), border-radius ${d}ms var(--ease-io), opacity ${d * 0.5}ms var(--ease)`;
      el.style.transform = "none";
      el.style.borderRadius = "";
      el.style.opacity = "1";
      setPhase("open");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, openIdx]);

  // Once open, put keyboard focus on Close.
  useEffect(() => {
    if (phase !== "open") return;
    const t = setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 420);
    return () => clearTimeout(t);
  }, [phase]);

  const animateClose = useCallback(() => {
    const i = openRef.current;
    const el = panelRef.current;
    if (i === null || !el || phaseRef.current === "closing") return;
    setPhase("closing");
    const from = el.getBoundingClientRect();
    const target = cardRect(i);
    const to = target ?? fallbackRect();
    const sx = to.width / from.width;
    const sy = to.height / from.height;
    const d = duration();
    el.style.transition = `transform ${d}ms var(--ease-io), border-radius ${d}ms var(--ease-io), opacity ${d * 0.6}ms var(--ease)`;
    el.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${sx}, ${sy})`;
    el.style.borderRadius = `${18 / sx}px / ${18 / sy}px`;
    if (!target) el.style.opacity = "0";
    setTimeout(() => {
      cardEls.current[i]?.classList.remove("is-lifted");
      setOpenIdx(null);
      setPhase("idle");
      lock(false);
      const card = cardEls.current[i];
      if (card && target) card.focus({ preventScroll: true });
    }, d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const requestClose = useCallback(() => {
    if (phaseRef.current !== "open") return;
    if (pushed.current) {
      pushed.current = false;
      window.history.back(); // popstate below runs the animation
    } else {
      setHash(null, false);
      animateClose();
    }
  }, [animateClose]);

  const swapTo = useCallback(
    (dir: number) => {
      const i = openRef.current;
      if (i === null || phaseRef.current !== "open") return;
      const next = mod(i + dir);
      setSwapping(true);
      setTimeout(
        () => {
          cardEls.current[i]?.classList.remove("is-lifted");
          cardEls.current[next]?.classList.add("is-lifted");
          setOpenIdx(next);
          goTo(next);
          setHash(projects[next].id, false);
          panelRef.current?.querySelector(".p-scroll")?.scrollTo({ top: 0 });
          requestAnimationFrame(() => setSwapping(false));
        },
        sim.current.reduced ? 0 : 260
      );
    },
    [goTo]
  );

  // Back button closes; a link to #project-… opens.
  useEffect(() => {
    const fromHash = () => {
      const m = window.location.hash.match(/^#project-([\w-]+)$/);
      return m ? projects.findIndex((p) => p.id === m[1]) : -1;
    };
    const onPop = () => {
      const idx = fromHash();
      if (openRef.current !== null && idx < 0) {
        pushed.current = false;
        animateClose();
      } else if (openRef.current === null && idx >= 0) {
        openPanel(idx, false, false);
      }
    };
    window.addEventListener("popstate", onPop);
    const initial = fromHash();
    if (initial >= 0) {
      setTimeout(() => openPanel(initial, false, false), 300);
    }
    return () => window.removeEventListener("popstate", onPop);
  }, [animateClose, openPanel]);

  // "View project" links elsewhere on the page (Experience) open the panel.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      const idx = projects.findIndex((p) => p.id === id);
      if (idx >= 0) openPanel(idx, false);
    };
    window.addEventListener("open-project", onOpen);
    return () => window.removeEventListener("open-project", onOpen);
  }, [openPanel]);

  useEffect(() => {
    if (openIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        requestClose();
      } else if (e.key === "ArrowRight") swapTo(1);
      else if (e.key === "ArrowLeft") swapTo(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openIdx, requestClose, swapTo]);

  /* ── Render ───────────────────────────────────────────── */

  const { cw, ch } = size;
  const sw = cw / K;
  const current = projects[active];
  const open = openIdx !== null ? projects[openIdx] : null;

  return (
    <section className="work" id="work" aria-labelledby="work-title">
      <div className="wrap">
        <div className="section-head">
          <p className="eyebrow" data-fade>
            02 / Selected work
          </p>
          <h2 className="display" id="work-title" data-reveal>
            <span className="line">
              <span style={{ ["--i" as string]: 0 }}>Built with intention.</span>
            </span>
            <span className="line">
              <span style={{ ["--i" as string]: 1 }}>
                <em>Grounded in practice.</em>
              </span>
            </span>
          </h2>
          <p className="lede" data-fade style={{ ["--i" as string]: 2 }}>
            Professional work and personal projects, from event platforms to the server in my lab.
            Drag, swipe, or use the arrows. Open a card to see what I did.
          </p>
        </div>
      </div>

      <div
        className="g-stage"
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Selected work. Use the left and right arrow keys to browse, Enter to open."
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget && !(e.target as Element).classList.contains("g-card")) return;
          if (e.key === "ArrowRight") {
            e.preventDefault();
            step(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            step(-1);
          } else if (e.key === "Enter" && e.target === e.currentTarget) {
            openPanel(activeRef.current);
          }
        }}
      >
        <div
          className={dragging ? "g-viewport is-dragging" : "g-viewport"}
          ref={viewRef}
          onPointerDown={onPointerDown}
        >
          <div className="g-floor" aria-hidden="true" />
          <div className="g-ring" ref={ringRef}>
            {projects.map((p, i) => (
              <a
                key={p.id}
                href={`/projects/${p.id}`}
                className="g-card"
                ref={(el) => {
                  cardEls.current[i] = el;
                }}
                tabIndex={i === active ? 0 : -1}
                aria-label={`${p.title}, ${p.role}. Open project.`}
                draggable={false}
                onPointerEnter={() => {
                  if (i === activeRef.current) {
                    sim.current.hoverT = 1;
                    kick();
                  }
                }}
                onPointerLeave={() => {
                  sim.current.hoverT = 0;
                  kick();
                }}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  if (sim.current.lastMoved) return;
                  if (i !== activeRef.current) goTo(i);
                  else openPanel(i);
                }}
              >
                {Array.from({ length: K }, (_, j) => (
                  <div
                    key={j}
                    className="g-strip"
                    aria-hidden="true"
                    ref={(el) => {
                      strips.current[i][j] = el;
                    }}
                    style={{
                      width: sw + 0.8,
                      height: ch,
                      left: -sw / 2,
                      top: -ch / 2,
                    }}
                  >
                    <Face p={p} width={cw} height={ch} left={-j * sw} />
                  </div>
                ))}
              </a>
            ))}
          </div>
        </div>

        <div className="g-caption wrap">
          <div className="g-now swap" key={current.id} aria-live="polite">
            <span className="count">
              {current.number} / {String(N).padStart(2, "0")}
            </span>
            <strong>{current.title}</strong>
            <span>{current.description}</span>
          </div>
          <div className="g-dots" role="group" aria-label="Choose a project">
            {projects.map((p, i) => (
              <button
                key={p.id}
                type="button"
                aria-label={p.title}
                aria-current={i === active}
                onClick={() => goTo(i)}
              >
                <i />
              </button>
            ))}
          </div>
          <div className="g-controls">
            <span className="g-hint">Drag to explore</span>
            <button type="button" className="round" aria-label="Previous project" onClick={() => step(-1)}>
              <ArrowLeft />
            </button>
            <button type="button" className="round" aria-label="Next project" onClick={() => step(1)}>
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>

      {mounted &&
        open &&
        createPortal(
          <>
            <div
              className={phase === "open" ? "p-backdrop is-on" : "p-backdrop"}
              onClick={requestClose}
              aria-hidden="true"
            />
            <div
              className={
                "p-panel" +
                (phase === "open" ? " is-open" : "") +
                (swapping ? " is-swapping" : "")
              }
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="panel-title"
            >
              <div className="p-cover" aria-hidden="true">
                <Face p={open} width="100%" height="100%" />
              </div>
              <button type="button" className="p-close" ref={closeRef} onClick={requestClose}>
                Close <kbd>Esc</kbd>
                <i>
                  <Close />
                </i>
              </button>
              <div className="p-scroll" data-lenis-prevent>
                <div className="p-inner">
                  <ProjectBody
                    project={open}
                    study={caseStudies[open.id]}
                    titleId="panel-title"
                    nav={
                      <div className="pb-next">
                        <button type="button" onClick={() => swapTo(-1)}>
                          <small>← Previous</small>
                          <strong>{projects[mod(openIdx! - 1)].title}</strong>
                        </button>
                        <button type="button" className="r" onClick={() => swapTo(1)}>
                          <small>Next →</small>
                          <strong>{projects[mod(openIdx! + 1)].title}</strong>
                        </button>
                      </div>
                    }
                  />
                  <div style={{ padding: "0 clamp(28px, 4vw, 56px) 48px" }}>
                    <button type="button" className="button" onClick={requestClose}>
                      <ArrowLeft /> Back to all work
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>,
          document.body
        )}
    </section>
  );
}

