/*
 * A small WebGL renderer for the project gallery. No library.
 *
 * The motion model (after studying the reference site):
 *
 *   The bend belongs to the SCREEN, not to the cards. There is one fixed
 *   ribbon running across the stage: an S in depth (the left side swings
 *   towards you, the right side dives away), a lean like a door on its hinge,
 *   a roll that banks the ribbon wherever its slope changes, and a slight
 *   diagonal. Cards are flat planes that slide along that ribbon, so each
 *   card bends, banks and recedes differently as it travels, which is what
 *   makes the strip feel three-dimensional.
 *
 *   Speed adds a "rear-up": the left half lifts and comes nearer, and the
 *   ribbon wrings at its edges. Each card also yaws a little against the
 *   direction of travel. The cursor is a heavy ball resting on the card: the
 *   fabric sinks into a soft, shallow well under it, pinned at the card's
 *   edges, and the well follows the cursor with a little weight.
 *
 *   Shading sells the depth: the troughs of the S darken towards black, and a
 *   tight specular sheen moves across the surface as its normals turn.
 *
 * Units are CSS pixels. The z = 0 plane maps 1:1 to the stage; the camera sits
 * CAM × half-width in front of it (a wide lens, like the reference), so DOM
 * overlays (hit areas, the panel animation) can use `project` in JS.
 */

export type CardDraw = {
  x: number; // centre of the card along the ribbon, px from the middle
  dim: number; // 0..1 darkening far off to the sides
  hidden: boolean;
  hover: number; // 0..1 dome dent
  dip: number; // 0..1 cursor bulge
  mouse: [number, number]; // cursor on the card, in uv
};

export type Ribbon = {
  W: number; // stage half-width, px
  H: number; // stage half-height, px
  cw: number; // card width, px
  ch: number; // card height, px
  vel: number; // 0..1 smoothed speed
  amt?: number; // 0..1 how strong the ribbon's shape is (calmer on phones)
  tilt: number; // signed yaw for every card, radians
};

/** The cursor's field: warps everything on the stage, cards and space alike. */
export type Field = {
  x: number; // spring-follow cursor, stage px from the centre, y up
  y: number;
  vx: number; // its velocity, px per frame
  vy: number;
  on: number; // 0..1 presence
  energy: number; // 0..1 from recent speed
  radius: number; // px
  time: number; // seconds
};

export type Frame = Ribbon & { cards: CardDraw[]; field: Field };

export type Renderer = {
  resize: (w: number, h: number, dpr: number) => void;
  setTexture: (i: number, source: TexImageSource) => void;
  draw: (f: Frame) => void;
  destroy: () => void;
};

// The shape of the ribbon. Depth and lean are fractions of the half-width.
export const RIBBON = {
  CAM: 1.49, // camera distance, × half-width (≈ 53° vertical field of view)
  DEPTH: 0.2, // how far the S swings in and out
  LEAN: -0.12, // the door: right side further away
  BANK: -0.16, // roll, following the slope of the S
  DIAG: 0.03, // the strip rises a touch to the right
  STRETCH: 1.15, // how much of the S fits on screen
  SHIFT: -0.2, // where the S is centred
  TAIL: 1.0, // how fast it flattens off screen
  REAR_Y: 0.1, // speed lifts the left side...
  REAR_Z: 0.2, // ...and brings it nearer
  TWIST: 1.8, // speed wrings the edges
  BALL: 0.1, // how deep the ball sinks the fabric, × card height
  BALL_R: 0.13, // the ball's contact radius, × card height
  SAG: 0.25, // share of the depth in the broad sag around the well
  VEL: 0.3, // how much of the 0..1 speed the ribbon feels
};

const R = RIBBON;

const CHUNK = `
const float PI = 3.141592653589793;
uniform float uW, uH, uCam, uVel, uAmt;

float shape(float q) { return sin(PI * q) * exp(-${R.TAIL.toFixed(3)} * q * q); }
float shapeSlope(float q) {
  float g = exp(-${R.TAIL.toFixed(3)} * q * q);
  return (PI * cos(PI * q) - 2.0 * ${R.TAIL.toFixed(3)} * q * sin(PI * q)) * g;
}
float ramp(float s) { s = clamp(s, -1.0, 1.0); return s * (1.5 - 0.5 * s * s); }
float ribbonQ(float x) { return x / uW * ${R.STRETCH.toFixed(3)} + (${R.SHIFT.toFixed(3)}); }
float ribbonZ(float x) { return -${R.DEPTH.toFixed(3)} * uAmt * uW * shape(ribbonQ(x)); }

// A point on a flat card, laid along the ribbon.
vec3 ribbon(vec3 p) {
  float qw = p.x / uW;
  float v = uVel * ${R.VEL.toFixed(3)};
  float a = ${R.BANK.toFixed(3)} * uAmt * shapeSlope(ribbonQ(p.x)) / PI;
  a += ${R.TWIST.toFixed(3)} * v * smoothstep(0.3, 0.9, abs(qw)) * sign(qw);
  float s = sin(a), c = cos(a);
  p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
  p.z += ribbonZ(p.x);
  p.y += ${R.DIAG.toFixed(3)} * uAmt * p.x;
  float m = 1.0 - smoothstep(-1.0, 0.3, qw);
  p.y += ${R.REAR_Y.toFixed(3)} * uW * v * m;
  p.z += ${R.REAR_Z.toFixed(3)} * uW * v * m;
  p.z += ${R.LEAN.toFixed(3)} * uAmt * uW * ramp(qw);
  return p;
}
`;

// The cursor's field, in screen px from the centre (y up). Shared with the
// starfield, which applies the same function in JS (see warpPoint).
const WARP = `
vec2 warp(vec2 s) {
  if (uField2.x < 0.001) return s;
  vec2 d = s - uField.xy;
  float r = uField2.z;
  float g = exp(-dot(d, d) / (r * r));
  float l = length(d) + 0.0001;
  s += d * g * 0.1 * uField2.x;                        // swell, like a lens
  s += uField.zw * vec2(1.0, -1.0) * g * 2.2 * uField2.x; // dragged along like cloth
  s += d / l * sin(l * 0.045 - uTime * 6.0) * exp(-l / (r * 1.4)) * 6.0 * uField2.y * uField2.x; // ripple
  return s;
}`;

const VERT = `
attribute vec2 aUv;
uniform float uX, uCw, uCh, uTilt, uHover, uDip, uRadius, uTime;
uniform vec2 uMouse;
uniform vec4 uField;  // cursor x, y (px from centre, y up), velocity x, y
uniform vec3 uField2; // presence, energy, radius
varying vec2 vUv;
varying float vTrough;
varying float vBulge;
varying vec3 vNormal;
varying vec3 vView;
${CHUNK}
${WARP}

// A ball resting on fabric: a soft round well under it, plus a broad, shallow
// sag where the cloth is pulled towards it. Pinned at the edges, as a card's
// frame would hold it. 0 everywhere when the cursor is off the card.
float well(vec2 uv) {
  if (uHover < 0.001) return 0.0;
  vec2 d = (uv - uMouse) * vec2(uCw / uCh, 1.0);
  float r2 = dot(d, d);
  float rb = ${R.BALL_R.toFixed(3)};
  float w = (1.0 - ${R.SAG.toFixed(3)}) * exp(-r2 / (rb * rb)) + ${R.SAG.toFixed(3)} * exp(-r2 / (9.0 * rb * rb));
  vec2 q = uv * 2.0 - 1.0;
  float pin = sqrt(max((1.0 - q.x * q.x) * (1.0 - q.y * q.y), 0.0));
  return w * pin * uHover;
}

vec3 place(vec2 uv) {
  vec3 p = vec3((uv.x - 0.5) * uCw, (0.5 - uv.y) * uCh, 0.0);
  p.z -= well(uv) * ${R.BALL.toFixed(3)} * uCh;
  // A yaw against the direction of travel.
  float s = sin(uTilt), c = cos(uTilt);
  p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
  p.x += uX;
  return ribbon(p);
}

void main() {
  vUv = aUv;
  vec3 p = place(aUv);
  vec3 px = place(aUv + vec2(0.004, 0.0));
  vec3 py = place(aUv + vec2(0.0, 0.004));
  vNormal = normalize(cross(px - p, p - py));
  vView = normalize(vec3(0.0, 0.0, uCam) - p);

  vBulge = well(aUv);
  float D = max(${R.DEPTH.toFixed(3)} * uAmt * uW, 1.0);
  float trough = clamp((D - ribbonZ(uX + (aUv.x - 0.5) * uCw)) / (2.0 * D), 0.0, 1.0);
  vTrough = clamp(trough, 0.0, 1.0);

  float w = uCam - p.z;
  vec2 sp = warp(p.xy * uCam / w);
  gl_Position = vec4(sp.x / uW * w, sp.y / uH * w, 0.0, w);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform float uDim, uCorner, uHasTex;
uniform vec2 uSize, uLens;
varying vec2 vUv;
varying float vTrough;
varying float vBulge;
varying vec3 vNormal;
varying vec3 vView;

const vec3 LIGHT = vec3(-0.3487, 0.4359, 0.8305); // up-left, towards the viewer

void main() {
  vec2 p = (vUv - 0.5) * uSize;
  vec2 q = abs(p) - (uSize * 0.5 - uCorner);
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uCorner;
  float alpha = clamp(0.5 - dist, 0.0, 1.0);

  // The cloth stretches into the well a touch, and the well sits in shade.
  vec2 tuv = vUv + (vUv - uLens) * vBulge * 0.05;
  vec3 c = uHasTex > 0.5 ? texture2D(uTex, tuv).rgb : vec3(0.1);

  // The troughs fall into shadow.
  c = mix(c, vec3(0.059), 0.62 * pow(vTrough, 1.6));

  // Soft diffuse and a tight sheen.
  vec3 n = normalize(vNormal);
  if (n.z < 0.0) n = -n;
  float d = dot(n, LIGHT) * 0.5 + 0.5;
  c *= 1.0 - 0.14 * (1.0 - d);
  vec3 h = normalize(LIGHT + normalize(vView));
  c += pow(max(dot(n, h), 0.0), 48.0) * 0.32;

  c *= 1.0 - 0.26 * vBulge;
  c *= 1.0 - uDim;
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

  // A 64 × 32 grid: smooth bends, a round dent and bulge.
  const SX = 64;
  const SY = 32;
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

  const names = [
    "uW", "uH", "uCam", "uVel", "uAmt", "uX", "uCw", "uCh", "uTilt", "uHover", "uDip", "uRadius", "uTime", "uField", "uField2",
    "uMouse", "uLens", "uDim", "uCorner", "uHasTex", "uSize",
  ] as const;
  const u = Object.fromEntries(names.map((n) => [n, gl!.getUniformLocation(program, n)])) as Record<
    (typeof names)[number],
    WebGLUniformLocation | null
  >;

  const textures: (WebGLTexture | null)[] = Array.from({ length: count }, () => null);
  const sizes: ([number, number] | null)[] = Array.from({ length: count }, () => null);
  let W = 1;
  let H = 1;

  gl.disable(gl.DEPTH_TEST);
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
      const sw = (source as HTMLCanvasElement).width;
      const sh = (source as HTMLCanvasElement).height;
      if (textures[i] && sizes[i] && sizes[i]![0] === sw && sizes[i]![1] === sh) {
        // Same size: update in place (cheap enough for live cards).
        g.bindTexture(g.TEXTURE_2D, textures[i]);
        g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, source);
        return;
      }
      if (!textures[i]) textures[i] = g.createTexture();
      sizes[i] = [sw, sh];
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
      g.uniform1f(u.uW, f.W || W / 2);
      g.uniform1f(u.uH, f.H || H / 2);
      g.uniform1f(u.uCam, R.CAM * (f.W || W / 2));
      g.uniform1f(u.uVel, f.vel);
      g.uniform1f(u.uAmt, f.amt ?? 1);
      g.uniform1f(u.uTime, f.field.time);
      g.uniform4f(u.uField, f.field.x, f.field.y, f.field.vx, f.field.vy);
      g.uniform3f(u.uField2, f.field.on, f.field.energy, f.field.radius);
      g.uniform1f(u.uCw, f.cw);
      g.uniform1f(u.uCh, f.ch);
      g.uniform1f(u.uTilt, f.tilt);
      g.uniform1f(u.uRadius, 0.36);
      g.uniform1f(u.uCorner, 14);
      g.uniform2f(u.uSize, f.cw, f.ch);
      // Far cards first, so nearer ones paint over them.
      const order = f.cards
        .map((c, i) => [c, i] as const)
        .filter(([c]) => !c.hidden)
        .sort((a, b) => Math.abs(b[0].x) - Math.abs(a[0].x));
      for (const [c, i] of order) {
        g.uniform1f(u.uX, c.x);
        g.uniform1f(u.uDim, c.dim);
        g.uniform1f(u.uHover, c.hover);
        g.uniform1f(u.uDip, c.dip);
        g.uniform2f(u.uMouse, c.mouse[0], c.mouse[1]);
        g.uniform2f(u.uLens, c.mouse[0], c.mouse[1]);
        g.uniform1f(u.uHasTex, textures[i] ? 1 : 0);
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

/* ── The same ribbon in JS, for hit areas and the panel animation ─────── */

const shape = (q: number) => Math.sin(Math.PI * q) * Math.exp(-R.TAIL * q * q);
const shapeSlope = (q: number) =>
  (Math.PI * Math.cos(Math.PI * q) - 2 * R.TAIL * q * Math.sin(Math.PI * q)) * Math.exp(-R.TAIL * q * q);
const ramp = (s: number) => {
  const c = Math.max(-1, Math.min(1, s));
  return c * (1.5 - 0.5 * c * c);
};
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Screen position (stage px, y down) of point (u, v) on the card centred at x. */
export function project(x: number, u: number, v: number, g: Ribbon) {
  let px = (u - 0.5) * g.cw;
  const py0 = (0.5 - v) * g.ch;
  let pz = 0;
  // yaw
  const s0 = Math.sin(g.tilt);
  const c0 = Math.cos(g.tilt);
  const yx = px * c0 + pz * s0;
  pz = -px * s0 + pz * c0;
  px = yx + x;
  // ribbon
  const qw = px / g.W;
  const vel = g.vel * R.VEL;
  const amt = g.amt ?? 1;
  const q = (px / g.W) * R.STRETCH + R.SHIFT;
  let a = (R.BANK * amt * shapeSlope(q)) / Math.PI;
  a += R.TWIST * vel * smooth(0.3, 0.9, Math.abs(qw)) * Math.sign(qw);
  const sa = Math.sin(a);
  const ca = Math.cos(a);
  let py = py0 * ca - pz * sa;
  pz = py0 * sa + pz * ca;
  pz += -R.DEPTH * amt * g.W * shape(q);
  py += R.DIAG * amt * px;
  const m = 1 - smooth(-1, 0.3, qw);
  py += R.REAR_Y * g.W * vel * m;
  pz += R.REAR_Z * g.W * vel * m;
  pz += R.LEAN * amt * g.W * ramp(qw);
  const cam = R.CAM * g.W;
  const k = cam / (cam - pz);
  return { x: g.W + px * k, y: g.H - py * k };
}

/** The cursor field in JS, for the starfield and floor (same maths as WARP). */
export function warpPoint(x: number, y: number, f: Field): [number, number] {
  if (f.on < 0.001) return [x, y];
  const dx = x - f.x;
  const dy = y - f.y;
  const r = f.radius;
  const g = Math.exp(-(dx * dx + dy * dy) / (r * r));
  const l = Math.hypot(dx, dy) + 0.0001;
  const rip = Math.sin(l * 0.045 - f.time * 6) * Math.exp(-l / (r * 1.4)) * 6 * f.energy * f.on;
  return [
    x + dx * g * 0.1 * f.on + f.vx * g * 2.2 * f.on + (dx / l) * rip,
    y + dy * g * 0.1 * f.on - f.vy * g * 2.2 * f.on + (dy / l) * rip,
  ];
}

type CardOpts = {
  width: number;
  height: number;
  image: HTMLImageElement | null;
  logo: boolean;
  background?: string;
  title: string;
  role: string;
  font: string;
};

/** The artwork layer: background colour and the image (logos are contained). */
export function paintArt(canvas: HTMLCanvasElement, o: CardOpts) {
  const { width: w, height: h } = o;
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  c.fillStyle = o.background || "#1a1a1a";
  c.fillRect(0, 0, w, h);
  const img = o.image;
  if (img && img.naturalWidth) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (o.logo) {
      const bw = w * 0.66;
      const bh = h * 0.62;
      const s = Math.min(bw / iw, bh / ih);
      const dw = iw * s;
      const dh = ih * s;
      c.drawImage(img, (w - dw) / 2, h * 0.08 + (h * 0.78 - dh) / 2, dw, dh);
    } else {
      const s = Math.max(w / iw, h / ih);
      const dw = iw * s;
      const dh = ih * s;
      c.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }
  }
}

/** The label layer, transparent: bottom shade, title, role and the ↗ button. */
export function paintLabel(canvas: HTMLCanvasElement, o: CardOpts) {
  const { width: w, height: h } = o;
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  c.clearRect(0, 0, w, h);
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
  c.font = `500 ${titleSize}px ${o.font}`;
  c.fillText(o.title, pad, h - pad - roleSize - 6 * k);
  c.globalAlpha = 0.82;
  c.font = `400 ${roleSize}px ${o.font}`;
  c.fillText(o.role, pad, h - pad);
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
