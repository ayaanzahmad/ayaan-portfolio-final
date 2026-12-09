/*
 * The space behind the cards: twinkling stars and a perspective floor grid,
 * drawn on one 2D canvas. Both bend in the cursor's field (the same warp the
 * cards take, see warpPoint), and stars near the cursor twinkle rapidly.
 * Stars sit in three depth layers that drift a little as the gallery moves.
 * With reduced motion everything is drawn once and stays still.
 */

import { warpPoint, type Field } from "./galleryRenderer";

type Star = {
  x: number;
  y: number;
  r: number;
  base: number;
  speed: number;
  ph: number;
  layer: number;
  warm: boolean;
};

export function createStarfield(
  canvas: HTMLCanvasElement,
  offset: () => number,
  still: boolean,
  field: () => Field
) {
  const ctx = canvas.getContext("2d");
  let W = 1;
  let H = 1;
  let dpr = 1;
  let stars: Star[] = [];
  let raf = 0;
  let last = 0;
  let prevT = 0;
  let small = false;

  // A small seeded random, so the sky is the same on every visit.
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const build = () => {
    seed = 7;
    const count = Math.round((W * H) / (small ? 7000 : 4600));
    stars = Array.from({ length: count }, () => {
      const layer = rand() < 0.65 ? 0 : rand() < 0.75 ? 1 : 2;
      return {
        x: rand() * W,
        y: rand() * H * 0.74, // keep the floor clear
        r: [0.55, 0.9, 1.35][layer] * (0.7 + rand() * 0.6),
        base: 0.25 + rand() * 0.55,
        speed: 0.6 + rand() * 1.8,
        ph: rand() * Math.PI * 2,
        layer,
        warm: rand() < 0.12,
      };
    });
  };

  // Screen (top-left, y down) ⇄ field space (centre, y up).
  const warp = (x: number, y: number, f: Field): [number, number] => {
    if (f.on < 0.001) return [x, y];
    const [wx, wy] = warpPoint(x - W / 2, H / 2 - y, f);
    return [wx + W / 2, H / 2 - wy];
  };

  // The floor: a ground plane seen from just above, vanishing at the horizon.
  const HORIZON = 0.6;
  const drawFloor = (c: CanvasRenderingContext2D, f: Field, shift: number) => {
    const hy = H * HORIZON;
    const focal = W * 0.9;
    const camH = ((H - hy) * 0.9) / focal; // nearest line sits just below the frame
    const zNear = 0.9;
    const zFar = 9;
    // About 110 px squares at the near edge, whatever the screen width.
    const spacing = Math.max(0.05, 110 / W);
    const proj = (X: number, Z: number): [number, number] => [W / 2 + (focal * X) / Z, hy + (focal * camH) / Z];
    const line = (pts: [number, number][], alpha: number) => {
      if (alpha < 0.004) return;
      c.strokeStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      c.beginPath();
      pts.forEach(([x, y], i) => {
        const [wx, wy] = warp(x, y, f);
        if (i) c.lineTo(wx, wy);
        else c.moveTo(wx, wy);
      });
      c.stroke();
    };
    const fadeAt = (Z: number) => Math.max(0, 1 - (Z - zNear) / (zFar - zNear)) ** 1.6 * 0.24;
    c.lineWidth = 1;
    // Across: lines at even depths.
    for (let Z = zNear; Z < zFar; Z += spacing * (1 + (Z - zNear) * 0.35)) {
      const pts: [number, number][] = [];
      for (let k = 0; k <= 24; k++) {
        const X = (k / 24 - 0.5) * Z * 2.6 * (W / focal);
        pts.push(proj(X, Z));
      }
      line(pts, fadeAt(Z));
    }
    // Along: lines running into the distance, drifting with the gallery.
    const sx = (((shift * 0.35) % spacing) + spacing) % spacing;
    const kMax = Math.ceil(((W * 0.75) / focal) * zFar / spacing);
    for (let k = -kMax; k <= kMax; k++) {
      const X = k * spacing - sx;
      const pts: [number, number][] = [];
      for (let j = 0; j <= 18; j++) {
        const Z = zNear + (zFar - zNear) * (j / 18) ** 1.6;
        pts.push(proj(X, Z));
      }
      // fade per line by its nearest visible depth
      line(pts, 0.1);
    }
    // Mask the far end into the dark, so the grid melts into the horizon.
    const g = c.createLinearGradient(0, hy, 0, hy + (H - hy) * 0.55);
    g.addColorStop(0, "rgba(5,5,5,1)");
    g.addColorStop(1, "rgba(5,5,5,0)");
    c.fillStyle = g;
    c.fillRect(0, hy - 2, W, (H - hy) * 0.55 + 2);
  };

  const draw = (t: number) => {
    if (!ctx) return;
    const dt = Math.min(0.1, Math.max(0, t - prevT));
    prevT = t;
    const f = field();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const shift = offset();

    drawFloor(ctx, f, shift);

    // Cursor position in screen space, for the twinkle boost.
    const cx = f.x + W / 2;
    const cy = H / 2 - f.y;
    const reach = f.radius * 1.25;

    for (const s of stars) {
      const drift = -shift * [6, 14, 26][s.layer];
      let x = (s.x + drift) % W;
      if (x < 0) x += W;
      const near = f.on > 0.001 ? Math.exp(-((x - cx) ** 2 + (s.y - cy) ** 2) / (reach * reach)) * f.on : 0;
      // Twinkle speeds up sharply near the cursor (phase accumulates, so
      // changing speed never makes a star jump).
      if (!still) s.ph += dt * s.speed * (1 + near * 11);
      const tw = still ? 1 : 0.55 + 0.45 * Math.sin(s.ph);
      const a = Math.min(1, s.base * tw + near * 0.45 * (0.5 + 0.5 * Math.sin(s.ph * 1.7)));
      const [wx, wy] = warp(x, s.y, f);
      ctx.globalAlpha = a;
      ctx.fillStyle = s.warm ? "#ffe9c4" : "#ffffff";
      ctx.beginPath();
      ctx.arc(wx, wy, s.r * (1 + near * 0.6), 0, Math.PI * 2);
      ctx.fill();
      if ((s.layer === 2 && a > 0.45) || near > 0.35) {
        // A soft glint on the brightest stars, and on any the cursor stirs.
        const len = s.r * (3 + near * 4);
        ctx.globalAlpha = Math.max(0, a - 0.35) * 0.6;
        ctx.fillRect(wx - len, wy - 0.4, len * 2, 0.8);
        ctx.fillRect(wx - 0.4, wy - len, 0.8, len * 2);
      }
    }
    ctx.globalAlpha = 1;
  };

  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    const f = field();
    // Smooth while the cursor is in play, ~30 fps otherwise, ~20 on phones.
    const minGap = f.on > 0.01 ? 15 : small ? 50 : 33;
    if (now - last < minGap) return;
    last = now;
    draw(now / 1000);
  };

  return {
    resize(w: number, h: number, ratio: number) {
      W = Math.max(1, w);
      H = Math.max(1, h);
      small = W < 760;
      dpr = ratio;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      build();
      prevT = performance.now() / 1000;
      draw(prevT);
      if (!still && !raf) raf = requestAnimationFrame(loop);
    },
    destroy() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
