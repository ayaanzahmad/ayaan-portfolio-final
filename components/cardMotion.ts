/*
 * Live motion for the designed cards. Each animator draws only the moving
 * parts, onto a base image that has those parts removed, in the artwork's own
 * 1600 × 1000 coordinate space (the caller scales the context).
 *
 * Positions come from the HTML each card was designed in, so the live parts
 * land exactly where the still versions show them.
 */

export type Motion = "cisco" | "dynamo" | "jarvis" | "home";
type Draw = (c: CanvasRenderingContext2D, t: number, font: string) => void;

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "DejaVu Sans Mono", monospace';

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/* ── The Cisco lab: live gauges, a scrolling CPU graph, VMs heartbeating ── */

const cisco: Draw = (c, t, font) => {
  const gauges = [
    { x: 453, y: 354, color: "#38bdf8", base: 0.31, amp: 0.09, f: 0.9, tx: 521 },
    { x: 852, y: 354, color: "#a78bfa", base: 0.62, amp: 0.05, f: 0.45, tx: 920 },
    { x: 1250, y: 354, color: "#34d399", base: 0.47, amp: 0.015, f: 0.2, tx: 1318 },
  ];
  c.lineCap = "round";
  for (const [k, g] of gauges.entries()) {
    const v = g.base + g.amp * (Math.sin(t * g.f + k) * 0.7 + Math.sin(t * g.f * 2.7 + k * 2) * 0.3);
    c.lineWidth = 10;
    c.strokeStyle = "#1e3a5f";
    c.beginPath();
    c.arc(g.x, g.y, 38, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = g.color;
    c.beginPath();
    c.arc(g.x, g.y, 38, -Math.PI / 2, -Math.PI / 2 + v * Math.PI * 2);
    c.stroke();
    c.fillStyle = "#7dd3fc";
    c.font = `16px ${font}`;
    c.textBaseline = "alphabetic";
    c.fillText(`${Math.round(v * 100)}% in use`, g.tx, 395);
  }

  // CPU, last 24 h: a line that scrolls left as new samples arrive.
  const X = 407, Y = 493, W = 582, H = 230;
  const sx = W / 600, sy = H / 230;
  c.strokeStyle = "rgba(148,197,255,.08)";
  c.lineWidth = 1;
  for (const gy of [57, 115, 172]) {
    c.beginPath();
    c.moveTo(X, Y + gy * sy);
    c.lineTo(X + W, Y + gy * sy);
    c.stroke();
  }
  const sample = (u: number) => {
    const s = u * 0.02 + t * 0.9;
    return 120 - 38 * Math.sin(s * 1.3) - 22 * Math.sin(s * 3.1 + 1) - 12 * Math.sin(s * 7.3 + 2);
  };
  const pts: [number, number][] = [];
  for (let u = 0; u <= 600; u += 12) pts.push([X + u * sx, Y + Math.min(200, Math.max(40, sample(u))) * sy]);
  const grad = c.createLinearGradient(0, Y, 0, Y + H);
  grad.addColorStop(0, "rgba(56,189,248,.45)");
  grad.addColorStop(1, "rgba(56,189,248,0)");
  c.fillStyle = grad;
  c.beginPath();
  c.moveTo(X, Y + H);
  for (const [px, py] of pts) c.lineTo(px, py);
  c.lineTo(X + W, Y + H);
  c.closePath();
  c.fill();
  c.strokeStyle = "#38bdf8";
  c.lineWidth = 3;
  c.lineJoin = "round";
  c.beginPath();
  pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
  c.stroke();
  const [ex, ey] = pts[pts.length - 1];
  c.fillStyle = `rgba(255,255,255,${0.25 + 0.2 * Math.sin(t * 4)})`;
  c.beginPath();
  c.arc(ex, ey, 12, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#fff";
  c.beginPath();
  c.arc(ex, ey, 6, 0, Math.PI * 2);
  c.fill();

  // Running VMs: each status dot pulses on its own beat.
  c.font = `17px ${font}`;
  c.textAlign = "right";
  for (let i = 0; i < 5; i++) {
    const y = 503 + i * 38.8 + 25;
    c.fillStyle = "#6ee7b7";
    c.fillText("on", 1523, y);
    const a = 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.2 + i * 1.3));
    c.globalAlpha = a;
    c.fillText("●", 1523 - c.measureText("on ").width, y);
    c.globalAlpha = 1;
  }
  c.textAlign = "left";
};

/* ── AI evaluation: the verification run types out, test by test, on a loop ── */

const tests = [
  ["follows_specification", ""],
  ["resolves_dependency_order", ""],
  ["recovers_partial_state", ""],
  ["rejects_invalid_input", ""],
  ["runs_under_2s", " (1.41s)"],
];

const dynamo: Draw = (c, t) => {
  const loop = 8;
  const k = t % loop;
  const fade = k > loop - 0.6 ? (loop - k) / 0.6 : 1;
  c.globalAlpha = fade;
  c.font = `18.5px ${MONO}`;
  c.textBaseline = "alphabetic";
  let passed = 0;
  tests.forEach(([name, note], i) => {
    const start = 0.5 + i * 0.75;
    if (k < start) return;
    const done = k > start + 0.45;
    const y = 301 + i * 35 + 24;
    if (done) passed++;
    const spin = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"[Math.floor(k * 14) % 10];
    c.fillStyle = done ? "#86efac" : "#fcd34d";
    c.fillText(done ? "✓" : spin, 860, y);
    c.fillStyle = "#d8d3ee";
    c.fillText(" " + name, 860 + c.measureText("✓").width, y);
    if (note && done) {
      c.fillStyle = "#8b84a8";
      c.fillText(note, 860 + c.measureText("✓ " + name).width, y);
    }
  });
  // Blinking cursor under the last line drawn.
  const nextLine = Math.min(5, Math.floor(Math.max(0, k - 0.5) / 0.75) + 1);
  if (Math.floor(k * 2) % 2 === 0 && k < 0.5 + 5 * 0.75) {
    c.fillStyle = "#c4b5fd";
    c.fillRect(860, 301 + nextLine * 35 + 6, 11, 22);
  }
  if (passed > 0) {
    const a = Math.min(1, (k - 0.95) / 0.4);
    c.globalAlpha = fade * Math.max(0, a);
    roundRect(c, 860, 502, 634, 171, 16);
    c.fillStyle = "rgba(134,239,172,.08)";
    c.fill();
    c.strokeStyle = "rgba(134,239,172,.25)";
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = "#86efac";
    c.font = `700 44px "Inter Display", Inter, sans-serif`;
    c.fillText(`${passed} / 5 passed`, 884, 582);
    c.fillStyle = "#fff";
    c.font = `22px Inter, sans-serif`;
    c.fillText("Python · C · Docker · Linux", 884, 630);
  }
  c.globalAlpha = 1;
};

/* ── Mini Jarvis: the voice bars talk, the orb breathes, sound rings out ── */

const jarvis: Draw = (c, t) => {
  const cx = 430;
  const cy = 450;
  // A speaking rhythm: phrases and short pauses.
  const talk = 0.45 + 0.55 * Math.max(0, Math.sin(t * 1.1)) ** 0.5 * (0.65 + 0.35 * Math.sin(t * 3.7));
  // The orb swells with the voice.
  c.save();
  c.globalCompositeOperation = "lighter";
  const glow = c.createRadialGradient(cx, cy, 0, cx, cy, 300);
  glow.addColorStop(0, `rgba(255,200,90,${0.1 + 0.18 * talk})`);
  glow.addColorStop(1, "rgba(255,170,40,0)");
  c.fillStyle = glow;
  c.beginPath();
  c.arc(cx, cy, 300, 0, Math.PI * 2);
  c.fill();
  c.restore();
  // Rings travelling out from the orb.
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.35 + i / 3) % 1;
    c.strokeStyle = `rgba(251,191,36,${(1 - p) * 0.28 * (0.4 + talk)})`;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(cx, cy, 290 + p * 160, 0, Math.PI * 2);
    c.stroke();
  }
  // The waveform: 16 bars, centred on the orb.
  c.fillStyle = "#1b1208";
  for (let i = 0; i < 16; i++) {
    const n =
      Math.abs(Math.sin(t * (5.1 + (i % 5) * 0.9) + i * 1.7)) * 0.6 +
      Math.abs(Math.sin(t * 9.3 + i * 0.6)) * 0.4;
    const centre = 1 - Math.abs(i - 7.5) / 9;
    const h = 12 + 84 * n * talk * (0.5 + 0.5 * centre);
    roundRect(c, 250 + i * 22, cy - h / 2, 12, h, 6);
    c.fill();
  }
};

/* ── The personal site: its own little gallery glides past ── */

const minis = [
  { name: "Cenvi", a: "#3810a7", b: "#5b2bd6" },
  { name: "The Cisco lab", a: "#123050", b: "#070c16" },
  { name: "AI evaluation", a: "#dcd6ff", b: "#a78bfa", dark: true },
  { name: "Meticulous", a: "#f3f7fb", b: "#dbe7f3", dark: true },
  { name: "Mini Jarvis", a: "#f59e0b", b: "#3a2608" },
];

const home: Draw = (c, t, font) => {
  const cx = 1220;
  const cy = 680;
  const step = 340;
  const n = minis.length;
  const pos = t * 0.22;
  c.save();
  c.beginPath();
  c.rect(700, 420, 900, 520);
  c.clip();
  const items = minis
    .map((m, i) => {
      let o = ((i - pos) % n + n) % n;
      if (o > n / 2) o -= n;
      return { m, o };
    })
    .filter(({ o }) => o > -1.9 && o < 2.2)
    .sort((a, b) => Math.abs(b.o) - Math.abs(a.o));
  for (const { m, o } of items) {
    const ang = o * 0.5;
    const scale = 1 - Math.min(Math.abs(o), 2) * 0.12;
    const x = cx + Math.sin(ang) * step * 1.9;
    const w = 330 * scale * Math.cos(ang * 0.8);
    const h = 210 * scale;
    const skew = -Math.sin(ang) * 0.12;
    c.save();
    c.translate(x, cy);
    c.transform(1, skew, 0, 1, 0, 0);
    c.globalAlpha = Math.max(0, Math.min(1, 2.1 - Math.abs(o)));
    c.shadowColor = "rgba(0,0,0,.45)";
    c.shadowBlur = 30;
    c.shadowOffsetY = 18;
    const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, m.a);
    g.addColorStop(1, m.b);
    c.fillStyle = g;
    roundRect(c, -w / 2, -h / 2, w, h, 16);
    c.fill();
    c.shadowColor = "transparent";
    c.fillStyle = m.dark ? "#1b1830" : "#fff";
    c.font = `500 17px ${font}`;
    c.fillText(m.name, -w / 2 + 16, h / 2 - 14);
    c.restore();
  }
  c.restore();
};

export const animators: Record<Motion, Draw> = { cisco, dynamo, jarvis, home };
