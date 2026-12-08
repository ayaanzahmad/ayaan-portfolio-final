/*
 * A tiny WebGL renderer for the project gallery. No library.
 *
 * Each card is a finely subdivided plane. The vertex shader wraps it around
 * the inside of a cylinder (so cards curve like the reference), stretches it
 * in a travelling wave while the gallery moves, and pushes a soft bulge
 * towards the viewer under the cursor (the "dip"). The fragment shader rounds
 * the corners and dims cards that are off to the side.
 *
 * Geometry is in CSS pixels. The camera matches CSS `perspective: P` with the
 * vanishing point at 50% across and `focusY` down the stage, so DOM overlays
 * (hit areas, the panel animation) can use the same projection in JS.
 */

export type CardDraw = {
  off: number; // position relative to the centre, in cards
  dim: number; // 0..1 darkening for side cards
  hidden: boolean;
  dip: number; // 0..1 strength of the cursor bulge
  mouse: [number, number]; // cursor position on the card, in uv
};

export type Frame = {
  cw: number;
  ch: number;
  R: number;
  spacing: number;
  speed: number; // 0..1, from the gallery's velocity
  phase: number;
  time: number; // seconds, drives the slow S-wave
  cards: CardDraw[];
};

export type Renderer = {
  resize: (w: number, h: number, dpr: number) => void;
  setTexture: (i: number, source: TexImageSource) => void;
  draw: (f: Frame) => void;
  destroy: () => void;
};

export const PERSPECTIVE = 1700;
export const FOCUS_Y = 0.45;

const VERT = `
attribute vec2 aUv;
uniform vec2 uView;
uniform float uP, uYShift;
uniform float uCw, uCh, uR, uSpacing, uOff, uSpeed, uPhase, uDip, uRadius, uTime;
uniform vec2 uMouse;
varying vec2 vUv;
varying float vBulge;
void main() {
  vUv = aUv;
  float u = aUv.x - 0.5;
  float lx = u * uCw;
  float ly = (0.5 - aUv.y) * uCh;
  // A gentle S along each card that slowly travels, stronger in motion.
  float sw = sin(u * 5.3 + uOff * 1.7 + uTime * 0.35);
  ly *= 1.0 + (0.035 + uSpeed * 0.075) * cos(u * 6.2831853 + uPhase + uTime * 0.25);
  float theta = (uOff * uSpacing + lx) / uR;
  vec3 radial = vec3(sin(theta), 0.0, -cos(theta));
  vec3 pos = vec3(uR * sin(theta), ly, uR * (1.0 - cos(theta)));
  vec2 d = (aUv - uMouse) * vec2(uCw / uCh, 1.0);
  float g = exp(-dot(d, d) / (uRadius * uRadius)) * uDip;
  pos -= radial * (g * uCh * 0.34 + sw * uCh * (0.1 + uSpeed * 0.1));
  vBulge = g;
  float w = uP - pos.z;
  gl_Position = vec4(pos.x * 2.0 / uView.x * uP, pos.y * 2.0 / uView.y * uP + uYShift * w, 0.0, w);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform float uDim, uCorner, uHasTex;
uniform vec2 uSize, uLens;
varying vec2 vUv;
varying float vBulge;
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  vec2 q = abs(p) - (uSize * 0.5 - uCorner);
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uCorner;
  float alpha = clamp(0.5 - dist, 0.0, 1.0);
  // A little lens magnification under the bulge.
  vec2 tuv = vUv - (vUv - uLens) * vBulge * 0.18;
  vec3 c = uHasTex > 0.5 ? texture2D(uTex, tuv).rgb : vec3(0.1);
  c *= 1.0 - uDim;
  c += vBulge * 0.06;
  gl_FragColor = vec4(c * alpha, alpha);
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(log || "shader");
  }
  return s;
}

export function createRenderer(canvas: HTMLCanvasElement, count: number): Renderer | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true }) as WebGLRenderingContext | null;
  } catch {
    gl = null;
  }
  if (!gl) return null;

  let program: WebGLProgram;
  try {
    program = gl.createProgram()!;
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  } catch {
    return null;
  }
  gl.useProgram(program);

  // A 72 × 28 grid: enough for smooth bends and a round bulge.
  const SX = 72;
  const SY = 28;
  const uvs: number[] = [];
  for (let y = 0; y <= SY; y++) for (let x = 0; x <= SX; x++) uvs.push(x / SX, y / SY);
  const idx: number[] = [];
  for (let y = 0; y < SY; y++)
    for (let x = 0; x < SX; x++) {
      const a = y * (SX + 1) + x;
      const b = a + 1;
      const c = a + SX + 1;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const aUv = gl.getAttribLocation(program, "aUv");
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

  const U = (name: string) => gl!.getUniformLocation(program, name);
  const u = {
    view: U("uView"),
    p: U("uP"),
    yShift: U("uYShift"),
    cw: U("uCw"),
    ch: U("uCh"),
    r: U("uR"),
    spacing: U("uSpacing"),
    off: U("uOff"),
    speed: U("uSpeed"),
    phase: U("uPhase"),
    dip: U("uDip"),
    radius: U("uRadius"),
    time: U("uTime"),
    mouse: U("uMouse"),
    lens: U("uLens"),
    dim: U("uDim"),
    corner: U("uCorner"),
    size: U("uSize"),
    hasTex: U("uHasTex"),
  };

  const textures: (WebGLTexture | null)[] = Array.from({ length: count }, () => null);
  let W = 1;
  let H = 1;

  gl.disable(gl.DEPTH_TEST);
  // Cards that curve past the edge would show their back (mirrored); skip it.
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);
  gl.frontFace(gl.CCW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  return {
    resize(w, h, dpr) {
      W = w;
      H = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl!.viewport(0, 0, canvas.width, canvas.height);
    },
    setTexture(i, source) {
      const g = gl!;
      if (!textures[i]) textures[i] = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, textures[i]);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, source);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    },
    draw(f) {
      const g = gl!;
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
      g.uniform2f(u.view, W, H);
      g.uniform1f(u.p, PERSPECTIVE);
      g.uniform1f(u.yShift, 1 - 2 * FOCUS_Y);
      g.uniform1f(u.cw, f.cw);
      g.uniform1f(u.ch, f.ch);
      g.uniform1f(u.r, f.R);
      g.uniform1f(u.spacing, f.spacing);
      g.uniform1f(u.speed, f.speed);
      g.uniform1f(u.phase, f.phase);
      g.uniform1f(u.time, f.time);
      g.uniform1f(u.radius, 0.36);
      g.uniform1f(u.corner, 16);
      g.uniform2f(u.size, f.cw, f.ch);
      // Far cards first, so nearer ones paint over them.
      const order = f.cards
        .map((c, i) => [c, i] as const)
        .filter(([c]) => !c.hidden)
        .sort((a, b) => Math.abs(b[0].off) - Math.abs(a[0].off));
      for (const [c, i] of order) {
        g.uniform1f(u.off, c.off);
        g.uniform1f(u.dim, c.dim);
        g.uniform1f(u.dip, c.dip);
        g.uniform2f(u.mouse, c.mouse[0], c.mouse[1]);
        g.uniform2f(u.lens, c.mouse[0], c.mouse[1]);
        g.uniform1f(u.hasTex, textures[i] ? 1 : 0);
        if (textures[i]) {
          g.activeTexture(g.TEXTURE0);
          g.bindTexture(g.TEXTURE_2D, textures[i]);
        }
        g.drawElements(g.TRIANGLES, idx.length, g.UNSIGNED_SHORT, 0);
      }
    },
    destroy() {
      textures.forEach((t) => t && gl!.deleteTexture(t));
      gl!.deleteBuffer(vbo);
      gl!.deleteBuffer(ibo);
      gl!.deleteProgram(program);
    },
  };
}

/** The same projection as the shader (without the bulge), in stage pixels. */
export function project(
  off: number,
  u: number,
  v: number,
  f: { cw: number; ch: number; R: number; spacing: number; W: number; H: number }
) {
  const lx = (u - 0.5) * f.cw;
  const ly = (0.5 - v) * f.ch;
  const theta = (off * f.spacing + lx) / f.R;
  const x = f.R * Math.sin(theta);
  const z = f.R * (1 - Math.cos(theta));
  const s = PERSPECTIVE / (PERSPECTIVE - z);
  return { x: f.W / 2 + x * s, y: f.H * FOCUS_Y - ly * s };
}

/** Draws a card's artwork and label into a canvas, ready to become a texture. */
export function paintCard(
  canvas: HTMLCanvasElement,
  opts: {
    width: number;
    height: number;
    image: HTMLImageElement | null;
    logo: boolean;
    background?: string;
    title: string;
    role: string;
    font: string;
  }
) {
  const { width: w, height: h } = opts;
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  c.fillStyle = opts.background || "#1a1a1a";
  c.fillRect(0, 0, w, h);
  const img = opts.image;
  if (img && img.naturalWidth) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (opts.logo) {
      const bw = w * (1 - 0.44);
      const bh = h * (1 - 0.34);
      const s = Math.min(bw / iw, bh / ih);
      const dw = iw * s;
      const dh = ih * s;
      c.drawImage(img, (w - dw) / 2, h * 0.14 + (bh - dh) / 2, dw, dh);
    } else {
      const s = Math.max(w / iw, h / ih);
      const dw = iw * s;
      const dh = ih * s;
      c.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }
  }
  const grad = c.createLinearGradient(0, h, 0, h * 0.68);
  grad.addColorStop(0, "rgba(0,0,0,0.6)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = grad;
  c.fillRect(0, h * 0.6, w, h * 0.4);

  const k = w / 880; // label scale relative to a large desktop card
  const pad = Math.round(24 * k);
  const titleSize = Math.max(15, Math.round(21 * k));
  const roleSize = Math.max(11, Math.round(13 * k));
  c.fillStyle = "#fff";
  c.textBaseline = "alphabetic";
  c.font = `500 ${titleSize}px ${opts.font}`;
  c.fillText(opts.title, pad, h - pad - roleSize - 6 * k);
  c.globalAlpha = 0.82;
  c.font = `400 ${roleSize}px ${opts.font}`;
  c.fillText(opts.role, pad, h - pad);
  c.globalAlpha = 1;

  const r = Math.round(17 * k);
  const cx = w - pad - r;
  const cy = h - pad - r + 4 * k;
  c.fillStyle = "#111";
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#fff";
  c.lineWidth = Math.max(1.4, 1.6 * k);
  c.lineCap = "round";
  const a = r * 0.36;
  c.beginPath();
  c.moveTo(cx - a, cy + a);
  c.lineTo(cx + a, cy - a);
  c.moveTo(cx - a * 0.4, cy - a);
  c.lineTo(cx + a, cy - a);
  c.lineTo(cx + a, cy + a * 0.4);
  c.stroke();
}
