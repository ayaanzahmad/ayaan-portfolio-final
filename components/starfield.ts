/*
 * Twinkling stars for the stage background. Plain 2D canvas, no library.
 * Stars sit in three depth layers; nearer layers drift a little more as the
 * gallery moves. With reduced motion the sky is drawn once and stays still.
 */

type Star = { x: number; y: number; r: number; base: number; speed: number; phase: number; layer: number; warm: boolean };

export function createStarfield(canvas: HTMLCanvasElement, offset: () => number, still: boolean) {
  const ctx = canvas.getContext("2d");
  let W = 1;
  let H = 1;
  let dpr = 1;
  let stars: Star[] = [];
  let raf = 0;
  let last = 0;

  // A small seeded random, so the sky is the same on every visit.
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const build = () => {
    seed = 7;
    const count = Math.round((W * H) / 5200);
    stars = Array.from({ length: count }, () => {
      const layer = rand() < 0.65 ? 0 : rand() < 0.75 ? 1 : 2;
      return {
        x: rand() * W,
        y: rand() * H * 0.78, // keep the floor clear
        r: [0.55, 0.9, 1.35][layer] * (0.7 + rand() * 0.6),
        base: 0.25 + rand() * 0.55,
        speed: 0.6 + rand() * 1.8,
        phase: rand() * Math.PI * 2,
        layer,
        warm: rand() < 0.12,
      };
    });
  };

  const draw = (t: number) => {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const shift = offset();
    for (const s of stars) {
      const drift = -shift * [6, 14, 26][s.layer];
      let x = (s.x + drift) % W;
      if (x < 0) x += W;
      const tw = still ? 1 : 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
      const a = s.base * tw;
      ctx.globalAlpha = a;
      ctx.fillStyle = s.warm ? "#ffe9c4" : "#ffffff";
      ctx.beginPath();
      ctx.arc(x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.layer === 2 && a > 0.45) {
        // A soft glint on the brightest stars.
        ctx.globalAlpha = (a - 0.45) * 0.5;
        ctx.fillRect(x - s.r * 3, s.y - 0.4, s.r * 6, 0.8);
        ctx.fillRect(x - 0.4, s.y - s.r * 3, 0.8, s.r * 6);
      }
    }
    ctx.globalAlpha = 1;
  };

  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 33) return; // ~30 fps is plenty for twinkling
    last = now;
    draw(now / 1000);
  };

  return {
    resize(w: number, h: number, ratio: number) {
      W = Math.max(1, w);
      H = Math.max(1, h);
      dpr = ratio;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      build();
      draw(performance.now() / 1000);
      if (!still && !raf) raf = requestAnimationFrame(loop);
    },
    destroy() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
