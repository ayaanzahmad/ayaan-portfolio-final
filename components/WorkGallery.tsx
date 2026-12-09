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
import { createStarfield } from "./starfield";
import { animators } from "./cardMotion";
import {
  createRenderer,
  paintArt,
  paintLabel,
  project,
  type Field,
  type Renderer,
} from "./galleryRenderer";

/*
 * The curved gallery.
 *
 * Every card sits on the inside of one big cylinder, so the cards curve. A
 * small physics loop eases the gallery towards its target position; while it
 * moves the cylinder tightens and the cards stretch in a wave, so they bend
 * with speed and settle when they stop. Under the cursor a soft bulge follows
 * the pointer with a little lag (the "dip").
 *
 * Cards are drawn with WebGL (galleryRenderer.ts). Transparent links sit on
 * top of each card for clicks, focus and screen readers. Without WebGL the
 * cards fall back to CSS 3D strips.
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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<Renderer | null>(null);
  const [useGL, setUseGL] = useState(false);
  const stageSize = useRef({ W: 1280, H: 800 });
  const lifted = useRef<number | null>(null);

  const [size, setSize] = useState({ cw: 620, ch: 384 });
  const sizeRef = useRef(size);
  sizeRef.current = size;

  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [view, setView] = useState<"featured" | "full">("featured");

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
    // cursor bulge
    dip: 0,
    dipT: 0,
    dipIdx: -1,
    mx: 0.5,
    my: 0.5,
    mxT: 0.5,
    myT: 0.5,
    bvx: 0,
    bvy: 0,
    // Each card keeps its own ball: where it rests and how far it has sunk,
    // so leaving one card lets it rise while the next one sinks.
    balls: projects.map(() => ({ d: 0, x: 0.5, y: 0.5 })),
    onCard: 0, // 0..1: is the cursor over a card (vs the space behind)
    // the cursor field (stage px, top-left origin), on a spring
    fx: 0,
    fy: 0,
    fvx: 0,
    fvy: 0,
    ftx: 0,
    fty: 0,
    fon: 0,
    fonT: 0,
    energy: 0,
    fine: false, // a mouse or trackpad, not touch
    lastFace: 0,
    timer: 0,
  });

  // The field as the renderer and the starfield see it.
  const fieldRef = useRef<Field>({ x: 0, y: 0, vx: 0, vy: 0, on: 0, energy: 0, radius: 220, time: 0 });

  // Per card: the art layer, the label layer, and the composite we upload.
  type Surface = { art: HTMLCanvasElement; label: HTMLCanvasElement; out: HTMLCanvasElement; live: boolean };
  const surfaces = useRef<(Surface | null)[]>(projects.map(() => null));
  const fontRef = useRef("sans-serif");

  const compose = (i: number, t: number) => {
    const sf = surfaces.current[i];
    const r = glRef.current;
    if (!sf || !r) return;
    const c = sf.out.getContext("2d")!;
    c.drawImage(sf.art, 0, 0);
    const motion = projects[i].motion;
    if (sf.live && motion) {
      c.save();
      c.scale(sf.out.width / 1600, sf.out.height / 1000);
      animators[motion](c, t, fontRef.current);
      c.restore();
    }
    c.drawImage(sf.label, 0, 0);
    r.setTexture(i, sf.out);
  };

  const geometry = () => {
    const { cw, ch } = sizeRef.current;
    const { W, H } = stageSize.current;
    // R and spacing drive the CSS fallback; the rest is the WebGL ribbon.
    return { cw, ch, R: cw * 1.6, spacing: cw * 1.05, W: W / 2, H: H / 2, step: cw * 1.035 };
  };
  const smooth = (a: number, b: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  /* ── Physics loop ─────────────────────────────────────── */

  const frameRef = useRef<() => void>(() => {});
  frameRef.current = () => {
    const s = sim.current;
    const { cw } = sizeRef.current;
    const geo = geometry();

    const ease = s.reduced ? 1 : s.drag ? 0.3 : 0.075;
    s.x += (s.target - s.x) * ease;
    if (Math.abs(s.target - s.x) < 0.0004) s.x = s.target;
    const v = s.x - s.prevX;
    s.prevX = s.x;
    s.v += (v - s.v) * 0.25;
    s.hover += (s.hoverT - s.hover) * 0.14;
    s.dip += (s.dipT - s.dip) * 0.08;
    // The ball has weight but no bounce: it glides after the cursor and
    // settles, like something heavy rolling over cloth.
    s.mx += (s.mxT - s.mx) * 0.1;
    s.my += (s.myT - s.my) * 0.1;
    let ballsMoving = false;
    s.balls.forEach((b, i) => {
      const here = i === s.dipIdx && s.dipT > 0;
      b.d += ((here ? 1 : 0) - b.d) * (here ? 0.07 : 0.05);
      if (here) {
        b.x = s.mx;
        b.y = s.my;
      }
      if (b.d > 0.002 && b.d < 0.998) ballsMoving = true;
    });
    s.onCard += ((s.dipT > 0 ? 1 : 0) - s.onCard) * 0.08;

    // The cursor field rides a spring: it lags, overshoots a touch and
    // settles, which is what makes the surface feel like cloth.
    // The space behind is further away, so it follows more slowly than the
    // card surface, and smoothly, without overshoot.
    const nfx = s.fx + (s.ftx - s.fx) * 0.06;
    const nfy = s.fy + (s.fty - s.fy) * 0.06;
    s.fvx = nfx - s.fx;
    s.fvy = nfy - s.fy;
    s.fx = nfx;
    s.fy = nfy;
    const fspeed = Math.hypot(s.fvx, s.fvy);
    s.energy += (Math.min(1, fspeed / 22) - s.energy) * 0.08;
    s.fon += (s.fonT - s.fon) * 0.06;
    const now = performance.now();
    const fld = fieldRef.current;
    fld.x = s.fx - geo.W;
    fld.y = geo.H - s.fy;
    fld.vx = s.reduced ? 0 : s.fvx;
    fld.vy = s.reduced ? 0 : s.fvy;
    // Only the background answers here: while the cursor is on a card, the
    // card takes it and the space behind stays still.
    fld.on = s.reduced ? 0 : s.fon * (1 - s.onCard);
    fld.energy = s.energy;
    fld.radius = Math.min(190, Math.max(110, geo.W * 0.24));
    fld.time = now / 1000;

    const speed = s.reduced ? 0 : Math.min(Math.abs(s.v) * 16, 1);
    const R = geo.R / (1 + speed * 1.1);
    const nearest = mod(Math.round(s.x));
    const offs = projects.map((_, i) => wrap(i - s.x));
    const dimOf = (off: number) => Math.min(Math.max(Math.abs(off) - 0.5, 0), 1.7) * 0.42;

    const gl = glRef.current;
    if (gl) {
      // Cards slide along the ribbon; the ribbon itself stays put.
      const rib = {
        W: geo.W,
        H: geo.H,
        cw,
        ch: geo.ch,
        vel: speed,
        tilt: s.reduced ? 0 : Math.max(-0.32, Math.min(0.32, -s.v * 5)),
        amt: geo.W < 400 ? 0.45 : 1,
      };
      const xs = offs.map((off) => off * geo.step);

      // Live card faces: about 30 fps on desktop for the cards in view;
      // on phones only the centre card, about 12 fps.
      const fps = s.fine ? 30 : 12;
      const paused = document.hidden || lifted.current !== null;
      if (!s.reduced && !paused && now - s.lastFace > 1000 / fps) {
        s.lastFace = now;
        xs.forEach((x, i) => {
          if (!surfaces.current[i]?.live) return;
          const inView = s.fine ? Math.abs(x) < geo.W * 1.35 : Math.abs(x) < geo.W * 0.5;
          if (inView) compose(i, now / 1000);
        });
      }

      gl.draw({
        ...rib,
        field: fld,
        cards: xs.map((x, i) => ({
          x,
          dim: smooth(geo.W * 0.95, geo.W * 1.75, Math.abs(x)) * 0.6,
          hidden: Math.abs(x) > geo.W * 1.9 || lifted.current === i,
          hover: s.balls[i].d,
          dip: 0,
          mouse: [s.balls[i].x, s.balls[i].y],
        })),
      });
      // Keep each card's invisible link over the card on screen.
      xs.forEach((x, i) => {
        const el = cardEls.current[i];
        if (!el) return;
        if (Math.abs(x) > geo.W * 1.6) {
          el.style.display = "none";
          return;
        }
        let l = Infinity,
          t = Infinity,
          r = -Infinity,
          b = -Infinity;
        for (const uu of [0, 0.25, 0.5, 0.75, 1])
          for (const vv of [0, 1]) {
            const q = project(x, uu, vv, rib);
            l = Math.min(l, q.x);
            r = Math.max(r, q.x);
            t = Math.min(t, q.y);
            b = Math.max(b, q.y);
          }
        el.style.display = "";
        el.style.transform = `translate(${l.toFixed(1)}px, ${t.toFixed(1)}px)`;
        el.style.width = `${(r - l).toFixed(1)}px`;
        el.style.height = `${(b - t).toFixed(1)}px`;
        el.style.zIndex = String(10 - Math.round(Math.abs(offs[i]) * 2));
      });
    } else {
      if (ringRef.current) ringRef.current.style.transform = `translateZ(${R.toFixed(1)}px)`;
      for (let i = 0; i < N; i++) {
        const off = offs[i];
        const visible = Math.abs(off) < 2.45;
        const lift = i === nearest ? s.hover * 26 : 0;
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
          const theta = (off * geo.spacing + u * cw) / R;
          const wave = 1 + speed * 0.065 * Math.cos(u * Math.PI * 2 + s.x * 2.2);
          el.style.transform = `rotateY(${(-theta).toFixed(4)}rad) translateZ(${(-R + lift).toFixed(1)}px) scaleY(${wave.toFixed(4)})`;
          el.style.setProperty("--dim", dimOf(off).toFixed(3));
        }
      }
    }

    if (nearest !== activeRef.current) {
      activeRef.current = nearest;
      setActive(nearest);
    }

    const liveFaces = !!glRef.current && !s.reduced && surfaces.current.some((x) => x?.live);
    const moving =
      (liveFaces && s.fine && !document.hidden) ||
      s.fon > 0.002 ||
      s.energy > 0.002 ||
      !!s.drag ||
      Math.abs(s.target - s.x) > 0.0004 ||
      Math.abs(s.v) > 0.0002 ||
      Math.abs(s.hoverT - s.hover) > 0.002 ||
      Math.abs(s.dipT - s.dip) > 0.002 ||
      Math.abs(s.mxT - s.mx) + Math.abs(s.myT - s.my) > 0.002 ||
      ballsMoving ||
      Math.abs((s.dipT > 0 ? 1 : 0) - s.onCard) > 0.002;
    if (moving) s.raf = requestAnimationFrame(() => frameRef.current());
    else if (liveFaces && !document.hidden) {
      // Phones: nothing else is moving, so just tick the faces gently.
      s.raf = 0;
      s.timer = window.setTimeout(() => {
        s.timer = 0;
        kick();
      }, 1000 / 12);
    } else s.raf = 0;
  };

  const kick = useCallback(() => {
    const s = sim.current;
    if (s.timer) {
      clearTimeout(s.timer);
      s.timer = 0;
    }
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
      // Cards keep the artwork's own shape (16:10) at every size, so the
      // whole image always shows and nothing is cropped.
      const ratio = 0.625;
      let cw = mobile ? vw * 0.62 : Math.min(920, Math.max(360, vw * 0.5));
      let ch = cw * ratio;
      const maxH = sh * (mobile ? 0.36 : 0.58);
      if (ch > maxH) {
        ch = maxH;
        cw = ch / ratio;
      }
      setSize({ cw: Math.round(cw), ch: Math.round(ch) });
      const W = stageRef.current?.clientWidth ?? vw;
      stageSize.current = { W, H: sh };
      glRef.current?.resize(W, sh, Math.min(2, window.devicePixelRatio || 1));
      sim.current.fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    kick();
  }, [size, kick]);

  // Start WebGL if the browser has it; otherwise keep the CSS fallback.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const r = createRenderer(canvas, N);
    if (!r) return;
    glRef.current = r;
    const { W, H } = stageSize.current;
    r.resize(W, H, Math.min(2, window.devicePixelRatio || 1));
    setUseGL(true);
    kick();
    return () => {
      r.destroy();
      glRef.current = null;
    };
  }, [kick]);

  // Twinkling stars behind the cards; they drift slightly as the gallery moves.
  useEffect(() => {
    const c = starsRef.current;
    if (!c) return;
    const sf = createStarfield(c, () => sim.current.x, sim.current.reduced, () => fieldRef.current);
    const fit = () => sf.resize(c.clientWidth, c.clientHeight, Math.min(2, window.devicePixelRatio || 1));
    fit();
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      sf.destroy();
    };
  }, []);

  // Paint each card's layers, then upload. Live cards are recomposed every
  // tick by the physics loop; still ones (the logos) once. Repaint on resize.
  const images = useRef<(HTMLImageElement | null)[]>([]);
  useEffect(() => {
    if (!useGL) return;
    let cancelled = false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const font = getComputedStyle(document.body).fontFamily || "sans-serif";
    fontRef.current = font;
    const reduced = sim.current.reduced;
    const paint = (i: number) => {
      if (!glRef.current || cancelled) return;
      const p = projects[i];
      const live = !!p.motion && !!p.artBase && !reduced;
      // Live cards upload often, so cap their texture size.
      const tw = Math.min(live ? 1400 : 1800, Math.round(size.cw * dpr));
      const th = Math.round((tw * size.ch) / size.cw);
      const opts = {
        width: tw,
        height: th,
        image: images.current[i],
        logo: p.artKind === "logo",
        background: p.artBackground,
        title: p.title,
        role: p.role,
        font,
      };
      const art = document.createElement("canvas");
      const label = document.createElement("canvas");
      const out = document.createElement("canvas");
      paintArt(art, opts);
      paintLabel(label, opts);
      out.width = tw;
      out.height = th;
      surfaces.current[i] = { art, label, out, live };
      compose(i, performance.now() / 1000);
      kick();
    };
    const ready = (document as Document & { fonts?: FontFaceSet }).fonts?.ready ?? Promise.resolve();
    ready.then(() => {
      projects.forEach((p, i) => {
        const src = p.motion && p.artBase && !reduced ? p.artBase : p.art;
        const have = images.current[i];
        if (have && have.complete && have.getAttribute("src") === src) return paint(i);
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          images.current[i] = img;
          paint(i);
        };
        img.onerror = () => paint(i);
        img.src = src;
        images.current[i] = img;
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useGL, size, kick]);

  // Where is the pointer on the cards? Drives the cursor bulge.
  const hitAt = (sx: number, sy: number) => {
    const geo = geometry();
    const s = sim.current;
    const speed = s.reduced ? 0 : Math.min(Math.abs(s.v) * 16, 1);
    const g = {
      W: geo.W,
      H: geo.H,
      cw: geo.cw,
      ch: geo.ch,
      vel: speed,
      tilt: s.reduced ? 0 : Math.max(-0.32, Math.min(0.32, -s.v * 5)),
      amt: geo.W < 400 ? 0.45 : 1,
    };
    const order = projects
      .map((_, i) => ({ i, off: wrap(i - s.x) }))
      .filter((c) => Math.abs(c.off * geo.step) < geo.W * 1.6 && lifted.current !== c.i)
      .sort((a, b) => Math.abs(a.off) - Math.abs(b.off));
    for (const { i, off: o } of order) {
      const off = o * geo.step;
      const x0 = project(off, 0, 0.5, g).x;
      const x1 = project(off, 1, 0.5, g).x;
      if (sx < Math.min(x0, x1) || sx > Math.max(x0, x1)) continue;
      let lo = 0,
        hi = 1;
      for (let k = 0; k < 22; k++) {
        const mid = (lo + hi) / 2;
        if (project(off, mid, 0.5, g).x < sx) lo = mid;
        else hi = mid;
      }
      const u = (lo + hi) / 2;
      const top = project(off, u, 0, g).y;
      const bottom = project(off, u, 1, g).y;
      if (sy < top || sy > bottom) continue;
      return { i, u, v: (sy - top) / (bottom - top) };
    }
    return null;
  };

  const onStageMove = (e: React.PointerEvent) => {
    const s = sim.current;
    if (!glRef.current || s.reduced || e.pointerType !== "mouse") return;
    const rect = stageRef.current!.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    if (s.fonT === 0 && s.fon < 0.05) {
      // Entering: start the spring where the cursor is, not across the screen.
      s.fx = lx;
      s.fy = ly;
      s.fvx = s.fvy = 0;
    }
    s.ftx = lx;
    s.fty = ly;
    s.fonT = 1;
    if (s.drag) {
      kick();
      return;
    }
    const hit = hitAt(e.clientX - rect.left, e.clientY - rect.top);
    if (hit) {
      if (hit.i !== s.dipIdx) {
        s.dipIdx = hit.i;
        s.mx = hit.u;
        s.my = hit.v;
        // A fresh ball lands where the cursor enters, not where it left last time.
        if (s.balls[hit.i].d < 0.05) {
          s.balls[hit.i].x = hit.u;
          s.balls[hit.i].y = hit.v;
        }
      }
      s.mxT = hit.u;
      s.myT = hit.v;
      s.dipT = 1;
    } else {
      s.dipT = 0;
    }
    kick();
  };
  const onStageLeave = () => {
    sim.current.dipT = 0;
    sim.current.fonT = 0;
    kick();
  };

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
      s.target = d.t0 - dx / (sizeRef.current.cw * 1.035);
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
      const fling = Math.max(-2.5, Math.min(2.5, (-d.vel * 260) / (sizeRef.current.cw * 1.035)));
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
      s.target += e.deltaX / (sizeRef.current.cw * 1.035);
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
    if (glRef.current) {
      const geo = geometry();
      const g = { W: geo.W, H: geo.H, cw: geo.cw, ch: geo.ch, vel: 0, tilt: 0, amt: geo.W < 400 ? 0.45 : 1 };
      const off = wrap(i - sim.current.target) * geo.step;
      if (Math.abs(off) > geo.W * 1.6) return null;
      const stage = stageRef.current!.getBoundingClientRect();
      let l = Infinity,
        t = Infinity,
        r = -Infinity,
        b = -Infinity;
      for (const uu of [0, 0.5, 1])
        for (const vv of [0, 1]) {
          const q = project(off, uu, vv, g);
          l = Math.min(l, q.x);
          r = Math.max(r, q.x);
          t = Math.min(t, q.y);
          b = Math.max(b, q.y);
        }
      const rect = new DOMRect(stage.left + l, stage.top + t, r - l, b - t);
      const onScreen = rect.bottom > 0 && rect.top < window.innerHeight;
      return onScreen ? rect : null;
    }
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
    lifted.current = openIdx;
    kick();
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
      lifted.current = null;
      kick();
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
          lifted.current = next;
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
  const open = openIdx !== null ? projects[openIdx] : null;

  return (
    <section
      className={view === "full" ? "stage is-index" : "stage"}
      id="top"
      ref={stageRef}
      tabIndex={0}
      onPointerMove={onStageMove}
      onPointerLeave={onStageLeave}
      aria-roledescription="carousel"
      aria-label="Selected work. Use the left and right arrow keys to browse, Enter to open."
      onKeyDown={(e) => {
        if (view !== "featured") return;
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
      <h1 className="sr-only">Ayaan Ahmad — software, systems and operations. Selected work.</h1>
      <p className="g-intro label" aria-hidden="true">
        Selected work · drag, swipe or use the arrow keys
      </p>

      <div
        className={dragging ? "g-viewport is-dragging" : "g-viewport"}
        ref={viewRef}
        onPointerDown={onPointerDown}
        aria-hidden={view === "full" || undefined}
      >
        <canvas className="g-stars" ref={starsRef} aria-hidden="true" />
        <canvas className="g-canvas" ref={canvasRef} aria-hidden="true" />
        {useGL ? (
          <div className="g-hits">
          {projects.map((p, i) => (
            <a
              key={p.id}
              href={`/projects/${p.id}`}
              className="g-card g-hit"
              ref={(el) => {
                cardEls.current[i] = el;
              }}
              tabIndex={i === active && view === "featured" ? 0 : -1}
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
            </a>
          ))}
          </div>
        ) : (
        <div className="g-ring" ref={ringRef}>
          {projects.map((p, i) => (
            <a
              key={p.id}
              href={`/projects/${p.id}`}
              className="g-card"
              ref={(el) => {
                cardEls.current[i] = el;
              }}
              tabIndex={i === active && view === "featured" ? 0 : -1}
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
                  style={{ width: sw + 2, height: ch, left: -sw / 2 - 1, top: -ch / 2 }}
                >
                  <Face p={p} width={cw} height={ch} left={-j * sw + 1} />
                </div>
              ))}
            </a>
          ))}
        </div>
        )}
      </div>

      {view === "full" && (
        <nav className="g-index" aria-label="All projects">
          <ul>
            {projects.map((p, i) => (
              <li key={p.id} style={{ ["--i" as string]: i }}>
                <button type="button" onClick={() => openPanel(i, false)}>
                  {p.title}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="g-views label" role="group" aria-label="View">
        <button type="button" aria-pressed={view === "featured"} onClick={() => setView("featured")}>
          Featured
        </button>
        <span className="sep" aria-hidden="true">
          /
        </span>
        <button type="button" aria-pressed={view === "full"} onClick={() => setView("full")}>
          Full
        </button>
      </div>

      {view === "featured" && (
        <div className="g-hud">
          <button type="button" className="round" aria-label="Previous project" onClick={() => step(-1)}>
            <ArrowLeft />
          </button>
          <span className="g-count label" aria-live="polite">
            {projects[active].number} / {String(N).padStart(2, "0")}
          </span>
          <button type="button" className="round" aria-label="Next project" onClick={() => step(1)}>
            <ArrowRight />
          </button>
        </div>
      )}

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
                "p-panel" + (phase === "open" ? " is-open" : "") + (swapping ? " is-swapping" : "")
              }
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="panel-title"
            >
              <div className="p-cover" aria-hidden="true">
                <Face p={open} width="100%" height="100%" />
              </div>
              <button
                type="button"
                className="p-close"
                ref={closeRef}
                onClick={requestClose}
                aria-label="Close project (Esc)"
              >
                <Close />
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
                  <div className="pb-back">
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
