/**
 * Draws a city bay at dusk with WebGL: sky, a curved sea front with buildings, lamps and cars, and
 * fireworks. Everything is computed, not filmed, so it is sharp on any screen, 4K included.
 *
 * World units: the camera is 1 above the sea at the origin and looks along +z. The water shows a
 * second, upside-down drawing of the same world, bent by ripples.
 */
export type BayTime = 'night' | 'sunset';

type Vec3 = [number, number, number];
interface Look {
  top: Vec3;
  middle: Vec3;
  low: Vec3;
  wall: Vec3;
  /** Sun or moon: x and y above the horizon, radius */
  disc: Vec3;
  discColor: Vec3;
  night: number;
}
const LOOKS: Record<BayTime, Look> = {
  night: {
    top: [0.012, 0.02, 0.085],
    middle: [0.13, 0.085, 0.27],
    low: [0.72, 0.31, 0.33],
    wall: [0.055, 0.05, 0.11],
    disc: [0.02, 0.36, 0.032],
    discColor: [1, 0.95, 0.84],
    night: 1,
  },
  sunset: {
    top: [0.15, 0.17, 0.41],
    middle: [0.76, 0.34, 0.41],
    low: [1, 0.67, 0.36],
    wall: [0.2, 0.1, 0.2],
    disc: [-0.02, 0.15, 0.072],
    discColor: [1, 0.84, 0.52],
    night: 0.25,
  },
};

const FOCAL = 1.05;
/** Lowers a huge 4K or 5K canvas to about 8.3 million pixels. */
const MAX_PIXELS = 3840 * 2160;

const COMMON = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform vec2 uEye; uniform float uTime, uFlip, uShift, uHorizon, uNight;
uniform vec3 uTop, uMiddle, uLow, uWall, uDisc, uDiscColor;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y); }
/* Screen position: one unit is the canvas height, zero is the horizon at the centre of view. */
vec2 view(vec2 uv){ return vec2((uv.x - .5) * uSize.x / uSize.y - uShift, uv.y - uHorizon); }
`;
const GRAIN = `/* Breaks up the visible bands that smooth gradients get on 8-bit screens. */
vec3 grain(vec3 c){ return c + (hash(gl_FragCoord.xy * .37 + fract(uTime)) - .5) / 160.; }
`;
const PROJECT = `
vec4 project(vec3 p){ p -= vec3(uEye.x, 0, 0); float y = (uFlip * p.y - 1. - uEye.y) * ${FOCAL};
  return vec4((p.x * ${FOCAL} + uShift * p.z) * 2. * uSize.y / uSize.x, (y + (uHorizon - .5) * p.z) * 2., 0, p.z); }
`;
const FULL = `${COMMON} out vec2 vUv;
void main(){ vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(vUv * 2. - 1., 0, 1); }`;

const SKY = `${COMMON} ${GRAIN} in vec2 vUv; out vec4 color;
void main(){
  vec2 p = view(vUv); p.y = abs(p.y);
  vec3 c = mix(uLow, uMiddle, smoothstep(0., .24, p.y)); c = mix(c, uTop, smoothstep(.14, .6, p.y));
  float d = length(p - uDisc.xy);
  vec2 q = vec2(p.x * 1.6 + uTime * .006, p.y * 7.);
  float cloud = noise(q * 2.) * .5 + noise(q * 4.3 + 7.) * .3 + noise(q * 9. - 3.) * .2;
  cloud = smoothstep(.48, .8, cloud) * smoothstep(.02, .12, p.y) * smoothstep(.62, .25, p.y);
  c += uDiscColor * (exp(-d * 9.) * .34 + exp(-d * 30.) * .3) * mix(1., .6, uNight);
  c = mix(c, mix(uLow, uDiscColor, exp(-d * 5.)) * mix(.95, .42, uNight), cloud * .55);
  vec2 cell = p * 75.; vec2 id = floor(cell); float h = hash(id);
  vec2 at = vec2(hash(id + 3.1), hash(id + 8.7)) * .7 + .15;
  float star = smoothstep(.11, .0, length(fract(cell) - at)) * step(.86, h) * (.6 + .4 * sin(uTime * (1. + h * 2.) + h * 90.));
  c += star * uNight * smoothstep(.12, .4, p.y) * (1. - cloud) * smoothstep(0.,.02,d - uDisc.z);
  float edge = fwidth(d) + .0006;
  float face = 1. - .2 * step(.5, uNight) * smoothstep(.3, .75, noise(mat2(.8, .6, -.6, .8) * (p - uDisc.xy) * 48. + 14.3) * .7 + noise(mat2(.5, -.87, .87, .5) * (p - uDisc.xy) * 110. + 31.7) * .3);
  /* The moon's reflection is drawn as glitter by the water itself. */
  if (uFlip > 0. || uNight < .5) c = mix(c, uDiscColor * face, smoothstep(uDisc.z + edge, uDisc.z - edge, d) * (1. - cloud * .5));
  color = vec4(grain(c), 1);
}`;

/* Solid things: kind 0 = building, 1 = ground, 2 = plain dark. */
const SOLID_V = `${COMMON} ${PROJECT}
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec3 aInfo;
out vec2 vUv; out float vFar; flat out vec3 vInfo;
void main(){ vUv = aUv; vInfo = aInfo; vFar = aPos.z; gl_Position = project(aPos); }`;
const SOLID_F = `${COMMON} ${GRAIN} in vec2 vUv; in float vFar; flat in vec3 vInfo; out vec4 color;
void main(){
  float kind = vInfo.x, seed = vInfo.y, height = vInfo.z; vec3 c = uWall; vec3 lamp = vec3(1., .68, .34);
  float lit = smoothstep(0., 1.5, uTime - 1. - vFar * .06);
  if (kind < .5) {
    c *= .8 + .5 * hash(vec2(seed, 2.)); c += uMiddle * .1 * vUv.y / height;
    c += lamp * exp(-vUv.y * 3.2) * .2 * lit;
    vec2 size = vec2(.13 + .05 * hash(vec2(seed, 5.)), .17); vec2 g = vUv / size; vec2 id = floor(g), f = fract(g);
    vec2 w = fwidth(g) + .001;
    vec2 m = smoothstep(vec2(.2, .28) - w, vec2(.2, .28) + w, f) * smoothstep(vec2(.8, .74) + w, vec2(.8, .74) - w, f);
    float h = hash(id + seed * 17.); float wake = hash(id * 1.7 + floor(uTime * .07 + h * 9.) + seed);
    float on = step(.56, wake) * step(hash(id + seed) * 3.2, uTime);
    vec3 glow = mix(vec3(1., .62, .28), vec3(1., .88, .66), h); glow = mix(glow, vec3(.6, .8, 1.), step(.93, h));
    float fine = smoothstep(1.1, .35, max(w.x, w.y));
    float shown = mix(.14, m.x * m.y * on * (.45 + .55 * h), fine);
    shown *= step(.2, vUv.y) * step(vUv.y, height - .1);
    c += glow * shown * mix(.55, .95, uNight);
    c *= 1. - .35 * smoothstep(height - .05 - w.y * .17, height - .05, vUv.y);
  } else if (kind < 1.5) {
    float d = abs(fract(vUv.x / height) - .5) * height;
    c = c * .75 + lamp * (exp(-d * d * 7. - vUv.y * vUv.y * 5.) * .55 + .05 * exp(-vUv.y * 2.)) * lit;
  } else c *= .35;
  color = vec4(grain(mix(c, uLow * mix(.95, .62, uNight), (1. - exp(-vFar * .016)) * .75)), 1);
}`;

/* Lights: additive soft dots. aSize is in world units, except that small ones stay visible. */
const LIGHT_V = `${COMMON} ${PROJECT}
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aColor; layout(location=2) in float aSize;
out vec4 vColor;
void main(){ gl_Position = project(aPos); vColor = aColor;
  float px = aSize * ${FOCAL} / aPos.z * uSize.y; float least = uSize.y * .015;
  gl_PointSize = max(px, least);
  /* Water stretches lights into long streaks, so its copy gets bigger, brighter ones. */
  if (uFlip < 0.) { gl_PointSize *= 1.7; vColor.a *= 1.3; } }`;
const LIGHT_F = `${COMMON} in vec4 vColor; out vec4 color;
void main(){ float d = length(gl_PointCoord - .5) * 2.; float edge = max(0., 1. - d);
  float core = smoothstep(.115, .05, d);
  color = vec4((vColor.rgb * (edge * edge * edge * .5) + mix(vColor.rgb, vec3(1), .65) * core) * vColor.a, 0); }`;

const WATER = `${COMMON} ${GRAIN} in vec2 vUv; out vec4 color; uniform sampler2D uMirror;
void main(){
  vec2 p = view(vUv); if (p.y > 0.) discard;
  float far = ${FOCAL} / max(-p.y, .002); vec2 w = vec2(p.x * far / ${FOCAL}, far);
  float t = uTime;
  float calm = 1. / (1. + far * .12);
  float a = noise(w * vec2(1.6, 3.2) + vec2(t * .25, -t * .55)) - .5;
  float b = noise(w * vec2(4.5, 9.) + vec2(-t * .5, -t * .9)) - .5;
  float n = noise(w * vec2(11., 24.) + vec2(t * .8, -t * 1.3)) - .5;
  float wave = a * .5 + b * .35 * calm + n * .25 * calm;
  vec3 c = vec3(0); float jitter = hash(gl_FragCoord.xy + fract(t)) ;
  float reach = .012 + .11 * smoothstep(0., .45, -p.y);
  for (int i = 0; i < 12; i++) {
    float k = (float(i) + jitter) / 12. - .5;
    vec2 at = vUv + vec2(wave * .035 * (.3 + k * k) * calm * 2., k * reach * 1.4 + wave * reach * 1.6);
    at.y = min(at.y, uHorizon - .001);
    c += texture(uMirror, abs(at)).rgb;
  }
  c /= 12.;
  float depth = smoothstep(0., .5, -p.y);
  c *= mix(.92, .5, depth) * (1. + wave * .9);
  c += uTop * .25 * depth + uDiscColor * smoothstep(.06, .3, wave + n * .25) * .5 * exp(-abs(p.x - uDisc.x) * (16. - 10. * depth));
  color = vec4(grain(c), 1);
}`;

/** The sea front, from close by on the right, round the bay, to the far left. */
const SHORE: [number, number][] = [
  [0.95, 1.7],
  [5, 12],
  [19, 36],
  [-20, 27],
];

interface Spot {
  x: number;
  z: number;
  /** Points inland */
  nx: number;
  nz: number;
}

/** Evenly walked positions along the shore, by distance. */
function measureShore() {
  const at = (t: number, axis: 0 | 1) => {
    const [a, b, c, d] = SHORE.map((p) => p[axis]) as [number, number, number, number];
    const u = 1 - t;
    return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  };
  const STEPS = 600;
  const points = Array.from({ length: STEPS + 1 }, (_, i) => [at(i / STEPS, 0), at(i / STEPS, 1)]);
  const sums = [0];
  for (let i = 1; i <= STEPS; i++) {
    const [x, z] = points[i]!;
    const [px, pz] = points[i - 1]!;
    sums.push(sums[i - 1]! + Math.hypot(x! - px!, z! - pz!));
  }
  const length = sums[STEPS]!;
  const spot = (distance: number): Spot => {
    const wanted = Math.min(Math.max(distance, 0), length);
    let low = 0;
    let high = STEPS - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (sums[middle]! <= wanted) low = middle;
      else high = middle - 1;
    }
    const [ax, az] = points[low] as [number, number];
    const [bx, bz] = points[low + 1] as [number, number];
    const size = Math.hypot(bx - ax, bz - az);
    const k = (wanted - sums[low]!) / size;
    return {
      x: ax + (bx - ax) * k,
      z: az + (bz - az) * k,
      nx: (bz - az) / size,
      nz: -(bx - ax) / size,
    };
  };
  return { length, spot };
}

const LAMP_GAP = 1.15;
const { length: SHORE_LENGTH, spot } = measureShore();
const inland = (distance: number, by: number, y: number): Vec3 => {
  const s = spot(distance);
  return [s.x + s.nx * by, y, s.z + s.nz * by];
};

/** Repeatable random numbers, so the city looks the same on every visit. */
function dice(seed: number) {
  let n = seed;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}

/** Triangles for everything solid, farthest first. 8 numbers per corner. */
function buildCity(): Float32Array<ArrayBuffer> {
  const roll = dice(2024);
  const pieces: { far: number; data: number[] }[] = [];
  type Corner = [Vec3, number, number];
  const quad = (far: number, [a, b, c, d]: [Corner, Corner, Corner, Corner], info: Vec3) => {
    const data = [a, b, c, b, d, c].flatMap(([p, u, v]) => [...p, u, v, ...info]);
    pieces.push({ far, data });
  };
  const wall = (from: number, to: number, by: number, base: number, top: number, info: Vec3) => {
    const a = inland(from, by, base);
    const b = inland(to, by, base);
    const width = to - from;
    const far = (a[2] + b[2]) / 2 + by;
    quad(
      far,
      [
        [a, 0, base],
        [b, width, base],
        [[a[0], top, a[2]], 0, top],
        [[b[0], top, b[2]], width, top],
      ],
      info,
    );
  };
  // Ground: a strip by the sea that lamps light up, and dark land behind it.
  for (let d = 0; d < SHORE_LENGTH; d += 0.5) {
    const end = Math.min(d + 0.5, SHORE_LENGTH);
    const strip = (near: number, deep: number, far: number) =>
      quad(
        far,
        [
          [inland(d, near, 0.05), d, near],
          [inland(end, near, 0.05), end, near],
          [inland(d, deep, 0.05), d, deep],
          [inland(end, deep, 0.05), end, deep],
        ],
        [1, 0, LAMP_GAP],
      );
    strip(1.1, 7, 900);
    strip(0, 1.1, 800);
    wall(d, end, 0, 0, 0.05, [2, 0, 1]);
  }
  // Two rows of buildings: towers behind, low art-deco blocks along the road.
  const row = (by: number, width: [number, number], height: () => number, gap: number) => {
    for (let d = 0; d < SHORE_LENGTH - 1;) {
      const w = width[0] + roll() * width[1];
      const h = height();
      const seed = Math.floor(roll() * 1000) / 10;
      const set = by + roll() * 0.25;
      wall(d, Math.min(d + w, SHORE_LENGTH), set, 0.05, h, [0, seed, h]);
      if (roll() > 0.45) {
        const inset = w * (0.25 + roll() * 0.15);
        wall(d + inset, d + w - inset, set + 0.05, h - 0.02, h + 0.12 + roll() * 0.25, [2, 0, 1]);
      }
      d += w + roll() * gap;
    }
  };
  row(5.2, [0.9, 1.1], () => 2.2 + roll() ** 3 * 4.2, 2.6);
  row(3, [1, 1.2], () => 1.5 + roll() ** 2 * 1.9, 0.9);
  row(1.25, [1.1, 1], () => 0.8 + roll() * 0.45, 0.16);
  for (let i = 0; i < 26; i++) {
    const d = (i + 0.5) * LAMP_GAP;
    wall(d - 0.008, d + 0.008, 0.06, 0.05, 0.36, [2, 0, 1]);
  }
  pieces.sort((a, b) => b.far - a.far);
  return new Float32Array(pieces.flatMap((piece) => piece.data));
}

const BURST = 110;
const BURST_EVERY = 5.5;
const TINTS: Vec3[] = [
  [1, 0.72, 0.3],
  [1, 0.4, 0.42],
  [0.66, 0.52, 1],
  [0.45, 0.85, 0.9],
];

/** Lamps, cars and fireworks at time `t`. 8 numbers per light. */
function lights(t: number, night: number): Float32Array<ArrayBuffer> {
  const out: number[] = [];
  const add = (p: Vec3, color: Vec3, strength: number, size: number) =>
    out.push(...p, ...color, strength, size);

  const roll = dice(77);
  for (let i = 0; i < 46; i++) {
    const away = i % 2 === 0;
    const speed = 0.75 + roll() * 0.35;
    const d = (roll() * SHORE_LENGTH + t * speed) % SHORE_LENGTH;
    const place = away ? d : SHORE_LENGTH - d;
    const ends = Math.min(1, d / 2, (SHORE_LENGTH - d) / 2);
    const color: Vec3 = away ? [1, 0.16, 0.1] : [1, 0.94, 0.8];
    for (const side of [-0.04, 0.04]) {
      add(inland(place, (away ? 0.75 : 0.45) + side, 0.1), color, ends * 0.6, 0.11);
    }
  }
  // The lamps come on one after another, like a necklace being laid down.
  for (let i = 0, d = LAMP_GAP / 2; d < SHORE_LENGTH; i++, d += LAMP_GAP) {
    const on = Math.min(1, Math.max(0, (t - 0.5 - i * 0.04) * 3));
    const shimmer = 0.94 + 0.06 * Math.sin(t * 2 + i * 5);
    if (on) add(inland(d, 0.06, 0.37), [1, 0.7, 0.36], on * shimmer * 0.95, 0.62);
  }

  // Fireworks over the far side of the bay. Two can overlap.
  for (const back of [0, 1]) {
    const turn = Math.floor((t - 4) / BURST_EVERY) - back;
    if (turn < 0 || t < 4) continue;
    const age = t - 4 - turn * BURST_EVERY;
    const pick = dice(turn * 7919 + 13);
    pick();
    const x = -3 + pick() * 10;
    const y = 8.5 + pick() * 3.5;
    const tint = TINTS[Math.floor(pick() * TINTS.length)]!;
    const RISE = 1.1;
    if (age < RISE) {
      const k = 1 - (1 - age / RISE) ** 2;
      add([x, 1 + (y - 1) * k, 24], [1, 0.8, 0.5], 0.5, 0.3);
      continue;
    }
    const s = age - RISE;
    const fade = Math.max(0, 1 - s / 3.2);
    if (!fade) continue;
    const power = 3 + pick() * 1.1;
    for (let i = 0; i < BURST; i++) {
      const up = 1 - (2 * (i + 0.5)) / BURST;
      const around = i * 2.399963;
      const flat = Math.sqrt(1 - up * up);
      const reach = power * (0.82 + 0.18 * pick()) * (1 - Math.exp(-s * 1.9));
      const twinkle = s > 1.4 ? 0.55 + 0.45 * Math.sin(s * 14 + i * 3) : 1;
      add(
        [x + Math.cos(around) * flat * reach, y + up * reach - 0.32 * s * s, 24],
        tint,
        fade * fade * twinkle * (0.45 + 0.4 * night),
        0.3,
      );
    }
  }
  return new Float32Array(out);
}

function compile(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const logs = gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s));
    console.warn('Bay scene:', gl.getProgramInfoLog(program), logs?.join('\n'));
    return null;
  }
  const places = new Map<string, WebGLUniformLocation | null>();
  const place = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name)!;
  };
  return { program, place };
}

/** Starts drawing. Returns null when the browser cannot do WebGL 2. */
export function startBay(canvas: HTMLCanvasElement, time: BayTime, moving: boolean) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: false });
  if (!gl) return null;
  const sky = compile(gl, FULL, SKY);
  const solid = compile(gl, SOLID_V, SOLID_F);
  const light = compile(gl, LIGHT_V, LIGHT_F);
  const water = compile(gl, FULL, WATER);
  if (!sky || !solid || !light || !water) return null;

  const look = LOOKS[time];
  const mesh = (sizes: number[]) => {
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    let offset = 0;
    sizes.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 32, offset);
      offset += size * 4;
    });
    return { array, buffer };
  };
  const empty = gl.createVertexArray();
  const cityMesh = mesh([3, 2, 3]);
  const city = buildCity();
  gl.bufferData(gl.ARRAY_BUFFER, city, gl.STATIC_DRAW);
  const lightMesh = mesh([3, 4, 1]);

  const mirror = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, mirror);
  for (const [key, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ] as const) {
    gl.texParameteri(gl.TEXTURE_2D, key, value);
  }
  const target = gl.createFramebuffer();

  let clock = moving ? 0 : 60;
  let last = 0;
  let frame = 0;
  let quality = 1;
  let slow = 0;
  let mirrorSize = '';
  const eye = { x: 0, y: 0, toX: 0, toY: 0 };

  const draw = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const pixels = clientWidth * clientHeight * devicePixelRatio ** 2;
    const scale = devicePixelRatio * Math.min(1, Math.sqrt(MAX_PIXELS / pixels)) * quality;
    const width = Math.round(clientWidth * scale);
    const height = Math.round(clientHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const halfWidth = Math.ceil(width / 2);
    const halfHeight = Math.ceil(height / 2);
    gl.bindTexture(gl.TEXTURE_2D, mirror);
    if (mirrorSize !== `${halfWidth}x${halfHeight}`) {
      mirrorSize = `${halfWidth}x${halfHeight}`;
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        halfWidth,
        halfHeight,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
    }
    const wide = clientWidth / clientHeight;
    // On desktop the form covers the left side, so the view sits further right.
    const shift = matchMedia('(min-width: 64rem)').matches ? Math.max(0, wide * 0.5 - 0.62) : 0;

    const use = ({ program, place }: NonNullable<ReturnType<typeof compile>>, flip: number) => {
      gl.useProgram(program);
      gl.uniform2f(place('uSize'), flip < 0 ? halfWidth : width, flip < 0 ? halfHeight : height);
      gl.uniform2f(place('uEye'), eye.x * 0.12 + Math.sin(clock * 0.13) * 0.04, eye.y * 0.06);
      gl.uniform1f(place('uTime'), clock);
      gl.uniform1f(place('uFlip'), flip);
      gl.uniform1f(place('uShift'), shift);
      gl.uniform1f(place('uHorizon'), 0.42);
      gl.uniform1f(place('uNight'), look.night);
      gl.uniform3fv(place('uTop'), look.top);
      gl.uniform3fv(place('uMiddle'), look.middle);
      gl.uniform3fv(place('uLow'), look.low);
      gl.uniform3fv(place('uWall'), look.wall);
      gl.uniform3fv(place('uDisc'), look.disc);
      gl.uniform3fv(place('uDiscColor'), look.discColor);
    };
    const full = (program: NonNullable<ReturnType<typeof compile>>, flip: number) => {
      use(program, flip);
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const dots = lights(clock, look.night);
    gl.bindBuffer(gl.ARRAY_BUFFER, lightMesh.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, dots, gl.DYNAMIC_DRAW);
    const world = (flip: number) => {
      use(solid, flip);
      gl.bindVertexArray(cityMesh.array);
      gl.drawArrays(gl.TRIANGLES, 0, city.length / 8);
      use(light, flip);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(lightMesh.array);
      gl.drawArrays(gl.POINTS, 0, dots.length / 8);
      gl.disable(gl.BLEND);
    };

    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mirror, 0);
    gl.viewport(0, 0, halfWidth, halfHeight);
    full(sky, -1);
    world(-1);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    full(sky, 1);
    gl.bindTexture(gl.TEXTURE_2D, mirror);
    full(water, 1);
    world(1);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const passed = now - last;
    if (passed < 15) return; // 60 pictures a second are enough on faster screens
    last = now;
    // Too slow for this computer: draw fewer pixels. A very long gap is a hidden tab.
    if (passed < 1000) slow = passed > 42 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 25 && quality > 0.6) {
      quality *= 0.8;
      slow = 0;
    }
    clock += Math.min(passed, 250) / 1000;
    eye.x += (eye.toX - eye.x) * 0.04;
    eye.y += (eye.toY - eye.y) * 0.04;
    draw();
  };
  const move = (on: boolean) => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (on) frame = requestAnimationFrame(tick);
  };
  const follow = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    eye.toX = (event.clientX / innerWidth) * 2 - 1;
    eye.toY = 1 - (event.clientY / innerHeight) * 2;
  };
  const resize = new ResizeObserver(() => draw());
  resize.observe(canvas);
  addEventListener('pointermove', follow, { passive: true });
  move(moving);

  return {
    move,
    stop: () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      removeEventListener('pointermove', follow);
      for (const { program } of [sky, solid, light, water]) gl.deleteProgram(program);
      for (const { array, buffer } of [cityMesh, lightMesh]) {
        gl.deleteVertexArray(array);
        gl.deleteBuffer(buffer);
      }
      gl.deleteVertexArray(empty);
      gl.deleteTexture(mirror);
      gl.deleteFramebuffer(target);
    },
  };
}
