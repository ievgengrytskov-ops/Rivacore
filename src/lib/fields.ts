import { toolbox, stage, type Vec } from './gl';
// One cloud of points that takes the shape of each area of expertise. The shapes are made up here, point by point: no survey data.
const VS = `#version 300 es
precision highp float;layout(location=0) in vec4 pa;layout(location=1) in vec4 pb;
uniform vec2 res,shift;uniform vec3 ma,mb;uniform float time,k,yaw,pitch,dist,focal,dpr,scana,scanb;uniform vec3 lo,mi,hi,ac,wa;out vec4 c;
mat2 rot(float t){float s=sin(t),q=cos(t);return mat2(q,s,-s,q);}
// tones: 0…1 height, 2 accent, 3 water, 4 soft line; ten more for things that move
vec4 live(vec4 q,vec3 m,float scan){if(q.w>9.){q.xyz+=m;q.w-=10.;}else if(scan>.5&&abs(q.x-m.x)<.75)q.w=2.;if(q.w>2.5&&q.w<3.5)q.z+=.12*sin(q.x*.9+time*1.4)+.1*sin(q.y*1.3+time);return q;}
void main(){
 float d=fract(float(gl_VertexID)*.61803399);vec4 q=live(pa,ma,scana);
 if(k>0.){float e=clamp(k*1.7-d*.7,0.,1.);e=e*e*(3.-2.*e);vec4 r=live(pb,mb,scanb);q=vec4(mix(q.xyz,r.xyz,e)+vec3(0,0,sin(e*3.14159)*(1.+2.6*fract(d*7.))),e<.5?q.w:r.w);}
 float edge=smoothstep(29.,23.,abs(q.x))*smoothstep(20.,15.5,abs(q.y));vec3 v=vec3(rot(yaw)*q.xy,q.z);float cp=cos(pitch),sp=sin(pitch),dp=dist+v.y*cp-v.z*sp;
 vec2 n=vec2(v.x*res.y/res.x,v.z*cp+v.y*sp)*focal/dp+shift;gl_Position=vec4(n,0.,1.);
 gl_PointSize=clamp((q.w>1.5&&q.w<2.5?100.:88.)/dp,1.1,3.6)*dpr;
 float m=clamp(q.w,0.,1.);vec3 ramp=m<.5?mix(lo,mi,m*2.):mix(mi,hi,m*2.-1.);
 c=q.w>3.5?vec4(ac,.42):q.w>2.5?vec4(wa,.34):q.w>1.5?vec4(ac,.95):vec4(ramp,.92);c.a*=edge*smoothstep(dist+27.,dist+4.,dp);}`;
const FS = `#version 300 es
precision mediump float;in vec4 c;out vec4 o;void main(){vec2 p=gl_PointCoord-.5;float a=c.a*smoothstep(.5,.34,length(p));o=vec4(c.rgb*a,a);}`;

const { sin, cos, abs, floor, max, min, sqrt, exp, PI } = Math;
const clamp = (x: number, a = 0, b = 1) => min(b, max(a, x)), ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const GRID = new Float32Array(65536); { let s = 7; for (let i = 0; i < 65536; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; GRID[i] = s / 4294967296; } }
const cell = (x: number, y: number) => GRID[((y & 255) << 8) | (x & 255)]!;
const ns = (x: number, y: number) => { const i = floor(x), j = floor(y); let f = x - i, g = y - j; f *= f * (3 - 2 * f); g *= g * (3 - 2 * g); return mix(mix(cell(i, j), cell(i + 1, j), f), mix(cell(i, j + 1), cell(i + 1, j + 1), f), g); };
const fb = (x: number, y: number) => ns(x, y) * 0.55 + ns(x * 2.1 + 7, y * 2.1 + 7) * 0.28 + ns(x * 4.3 + 19, y * 4.3 + 19) * 0.17;
const hill = (x: number, y: number) => fb(x * 0.075 + 3, y * 0.075 + 3) * 15 - 6.6, tone = (z: number) => clamp((z + 5) / 11);
const river = (x: number) => 4.2 * sin(x * 0.1 + 0.6), bed = (r: number) => -7.2 * (1 - r * r * r);
type P = [number, number, number, number];
// h, i, j, w: random numbers; st: whether the point belongs to the built part; e: 0…1 within that part; x, y: its place on the ground
type Shape = (x: number, y: number, st: boolean, e: number, h: number, i: number, j: number, w: number) => P;
const plain = (x: number, y: number) => fb(x * 0.1, y * 0.1) * 2.4 - 1.2;
const swell = (x: number, y: number) => fb(x * 0.07, y * 0.07) * 5 - 2.6, land = (x: number, y: number) => fb(x * 0.085, y * 0.085) * 7 - 4.4;
const SHAPES: Shape[] = [
  // Construction: a frame on its pad
  (x, y, st, e, h, i, j, w) => {
    if (!st) { const z = mix(-2.6, plain(x, y) * 0.6, ss(0, 2.4, max(abs(x) - 12.4, abs(y) - 8.6))); return [x, y, z, tone(z)]; }
    const gx = floor(h * 6) * 4.4 - 11, gy = floor(i * 4) * 4.8 - 7.2, l = w < 0.5 ? 2.6 : 7.6;
    if (e < 0.36) return [gx + (j - 0.5) * 0.35, gy + (w - 0.5) * 0.35, mix(-2.6, 7.6, (e / 0.36)), 2];
    if (e < 0.62) return [((e - 0.36) / 0.26) * 22 - 11, gy + (h - 0.5) * 0.3, l + (j - 0.5) * 0.3, 2];
    if (e < 0.86) return [gx + (j - 0.5) * 0.3, ((e - 0.62) / 0.24) * 14.4 - 7.2, l + (i - 0.5) * 0.3, 2];
    return w < 0.5 ? [h * 24.8 - 12.4, w < 0.25 ? -8.6 : 8.6, -2.55, 4] : [w < 0.75 ? -12.4 : 12.4, i * 17.2 - 8.6, -2.55, 4];
  },
  // Bathymetric: a river bed, water above it, a boat sounding the bottom
  (x, y, st, e, h, i, j, w) => {
    if (!st) { if (abs(y - river(x)) < 9.4) x = floor(x / 1.45 + 0.5) * 1.45 + (j - 0.5) * 0.1; const r = abs(y - river(x)) / 9.4, z = r < 1 ? bed(r) + fb(x * 0.22, y * 0.22) * 3.4 * (1 - r) : 1.1 * ss(1, 1.25, r) + plain(x, y) * 0.5 + 0.4; return [x, y, z, r < 1 ? clamp((z + 7) / 9) : tone(z)]; }
    if (e < 0.5) return e < 0.16 ? [x, river(x) + (i < 0.5 ? -9.4 : 9.4), 0.05, 4] : [x, river(x) + (floor(i * 40) / 40 - 0.5) * 18.4, 0, 3];
    if (e < 0.86) { const o = (floor(i * 34) / 33 - 0.5) * 15; return [0, o * j, mix(0.2, bed(abs(o) / 9.4) + 0.6, j), j > 0.965 ? 12 : 14]; }
    const a = h * 2 - 1, cab = w < 0.35; return cab ? [a * 0.6 - 0.6, (i * 5 % 1 - 0.5) * 0.9, 0.8 + j * 1.1, 12] : [a * 2.4, (w < 0.68 ? -0.85 : 0.85) * (1 - max(0, a) ** 2), j * 0.8, 12];
  },
  // Heavy Civil: benches and stockpiles
  (x, y, st, e, h, i, j, w) => {
    const o = 3.2 * sin(y * 0.16), n = floor(w * 5) + 1;
    if (st && e < 0.62) return [(n / 5) * 27 - 15 - o + (h - 0.5) * 0.16, y, n * 2.3 - 5.2 + (j - 0.5) * 0.1, n > 4 ? 4 : 2];
    const g = clamp((x + 15 + o) / 27, 0, 0.9999) * 5; let z = (floor(g) + ss(0.74, 1, g - floor(g))) * 2.3 - 5.2 + fb(x * 0.5, y * 0.5) * 0.35;
    z = max(z, -5.2 + 5.4 * (1 - Math.hypot(x + 20, y - 8) / 6.4), -5.2 + 4 * (1 - Math.hypot(x + 20, y + 5) / 5.2)); return [x, y, z, tone(z)];
  },
  // Topographic: hills with contour lines
  (x, y, st) => {
    if (st) for (let n = 0; n < 2; n++) { const a = (hill(x + 0.12, y) - hill(x - 0.12, y)) / 0.24, b = (hill(x, y + 0.12) - hill(x, y - 0.12)) / 0.24, z = hill(x, y), d = (z - floor(z / 1.1 + 0.5) * 1.1) / max(a * a + b * b, 0.02); x -= clamp(a * d, -1.2, 1.2); y -= clamp(b * d, -1.2, 1.2); }
    const z = hill(x, y), l = floor(z / 1.1 + 0.5); return [x, y, z + (st ? 0.04 : 0), st && abs(z - l * 1.1) < 0.12 ? (l % 4 === 0 ? 2 : 4) : clamp((z + 5) / 12)];
  },
  // Transmission Line: three towers and their wires
  (x, y, st, e, h, i, j, w) => {
    if (!st) { const z = swell(x, y); return [x, y, z, tone(z)]; }
    const D = [42, -14] as const, q = Math.hypot(...D), m = [D[0] / q, D[1] / q] as const, n = [m[1], -m[0]] as const, put = (t: number, a: number, b: number, z: number, c: number): P => [D[0] * t + m[0] * a + n[0] * b, 0.5 + D[1] * t + m[1] * a + n[1] * b, z, c];
    const base = (t: number) => swell(D[0] * t, 0.5 + D[1] * t);
    if (e < 0.62) {
      const t = (floor(h * 3) - 1) * 0.48, b0 = base(t), v = (e / 0.62), leg = (z: number) => mix(1.9, 0.32, z ** 0.7);
      if (v < 0.34) return put(t, (i < 0.5 ? -1 : 1) * leg(j), (w < 0.5 ? -1 : 1) * leg(j), b0 + j * 14, 2);
      if (v < 0.74) { const s = floor(i * 8), z = ((s + j) / 8) * 0.92, r = leg(z), sd = w < 0.5 ? -r : r, cr = mix(-1, 1, j) * (s % 2 ? -1 : 1) * r; return (w * 8) % 1 < 0.5 ? put(t, cr, sd, b0 + z * 14, 2) : put(t, sd, cr, b0 + z * 14, 2); }
      const s = floor(i * 3), a = j * 2 - 1; return put(t, (w - 0.5) * 0.4, a * (4.6 - s * 0.8), b0 + 9.4 + s * 2.1 + (1 - abs(a)) * 0.5 * v, 2);
    }
    const s = floor(i * 3), u = h * 2 - 1, t0 = floor(u), r = u - t0; return put(u * 0.48, 0, (w < 0.5 ? -1 : 1) * (4.4 - s * 0.8), mix(base(t0 * 0.48), base((t0 + 1) * 0.48), r) + 8.9 + s * 2.1 - r * (1 - r) * 9, 4);
  },
  // Pipeline: strung beside the trench, then lowered in
  (x, y, st, e, h, i, j, w) => {
    const mid = (a: number) => 2.6 * sin(a * 0.09); if (!st) { const g = y - mid(x), z = plain(x, y) * 0.5 + mix(-3, 0, ss(1.7, 3.4, abs(g))) + 2.9 * max(0, 1 - abs(g - 7.4) / 2.9); return [x, y, z, tone(z)]; }
    const weld = e < 0.16, prop = e > 0.93, a = prop ? 5 + floor(w * 4) * 7 : weld ? (floor(h * 9) + 0.5) * 6.4 - 29 + (j - 0.5) * 0.35 : x, u = ss(-6, 17, a), cy = mid(a) - 6.2 * u, cz = mix(-1.8, 1.9, u), t = i * 2 * PI, r = weld ? 1.3 : 1.2;
    return prop ? [a + (h - 0.5) * 0.9, cy + (i - 0.5) * 3.2, j * (cz - 0.9), 4] : [a, cy + cos(t) * r, cz + sin(t) * r, weld ? 2 : 4];
  },
  // Rail Line: embankment, sleepers, rails
  (x, y, st, e, h, i, j, w) => {
    const mid = (a: number) => 5.5 * sin(a * 0.075 + 0.4); if (!st) { const g = abs(y - mid(x)), z = mix(1.7, plain(x, y) * 0.7 - 0.7 * exp(-((g - 7) ** 2) * 0.6), ss(2.9, 5.4, g)); return [x, y, z, tone(z)]; }
    const rail = e < 0.42, a = rail ? x : ((floor(h * 46) + 0.5) / 46) * 58 - 29, sl = cos(a * 0.075 + 0.4) * 0.41, q = 1 / sqrt(1 + sl * sl), o = rail ? (i < 0.5 ? -1.25 : 1.25) : (i - 0.5) * 4.6;
    return [a - sl * o * q + (rail ? 0 : (w - 0.5) * 0.42), mid(a) + o * q, rail ? 2.15 + j * 0.25 : 1.95, rail ? 2 : 4];
  },
  // Drone & LiDAR Mapping: woodland under a scanning drone
  (x, y, st, e, h, i, j, w) => {
    if (!st) { const z = land(x, y); return [x, y, z, tone(z)]; }
    if (e < 0.6) { const n = floor(h * 74), a = cell(n, 1) * 56 - 28, b = cell(n, 2) * 38 - 19, H = 2.6 + 3.6 * cell(n, 3), v = 1 - sqrt(j), r = (1 - v) * H * 0.23 * (0.75 + 0.25 * sin(v * 26)), t = i * 2 * PI, z = land(a, b) + v * H + 0.3; return [a + cos(t) * r, b + sin(t) * r, z, tone(z)]; }
    if (e < 0.82) return [0, (floor(i * 46) / 45 - 0.5) * 32 * j, -12.6 * j, j > 0.97 ? 12 : 14];
    const t = (floor(h * 4) + 0.5) * 1.5708, u = w; return i < 0.45 ? [cos(t) * 2 * u, sin(t) * 2 * u, 0, 12] : i < 0.85 ? [cos(t) * 2 + cos(j * 2 * PI) * 0.95, sin(t) * 2 + sin(j * 2 * PI) * 0.95, 0.22, 12] : [(j - 0.5) * 1.3, (u - 0.5) * 0.8, (((i * 57) % 1) - 0.6) * 0.8, 12];
  },
];
const LEAN = [0.52, 0.92, 0.62, 0.8, 0.42, 0.66, 0.66, 0.5]; // how steeply each shape is seen from above
const TONES: Record<'dark' | 'light', Record<'lo' | 'mi' | 'hi' | 'ac' | 'wa' | 'bg', Vec>> = {
  dark: { lo: [0.14, 0.36, 0.55], mi: [0.30, 0.70, 0.84], hi: [0.78, 0.93, 0.96], ac: [0.91, 0.96, 0.85], wa: [0.30, 0.66, 0.90], bg: [9 / 255, 16 / 255, 23 / 255] },
  light: { lo: [0.45, 0.60, 0.70], mi: [0.20, 0.45, 0.60], hi: [0.07, 0.25, 0.38], ac: [0.05, 0.14, 0.20], wa: [0.16, 0.50, 0.78], bg: [243 / 255, 246 / 255, 247 / 255] },
};
export async function initFields(root: HTMLElement) {
  const cv = root.querySelector('canvas')!, rows = [...root.querySelectorAll<HTMLElement>('[data-row]')], g = toolbox(cv); if (!g) throw new Error('no WebGL2');
  const { gl, u } = g; await g.program(VS, FS); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const many = innerWidth / innerHeight < 0.9 ? 70000 : 170000, bufs: WebGLBuffer[] = [];
  const build = async (n: number) => { // in slices, so scrolling stays smooth
    const d = new Float32Array(many * 4), shape = SHAPES[n]!; let s = 12345; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < many; i++) { const h = rnd(), a = rnd(), b = rnd(), w = rnd(), t = rnd(), st = t < 0.34; d.set(shape(h * 58 - 29, ((floor(a * 200) + 0.5 + (b - 0.5) * 0.4) / 200) * 40 - 20, st, t / 0.34, h, a, b, w), i * 4); if (i % 6000 === 5999) await g.rest(); }
    const x = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, x); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); bufs[n] = x; };
  await build(0);
  gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
  const feed = (slot: number, n: number) => { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[n]!); gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 0, 0); };
  const mover = (n: number, t: number): Vec => { if (n === 1) { const x = ((t * 1.6 + 20) % 46) - 23; return [x, river(x), 0]; } return n === 7 ? [17 * sin(t * 0.32), 1.5 * cos(t * 0.5), 12 + 0.3 * sin(t * 1.3)] : [0, 0, 0]; };
  let from = 0, to = 0, k = 0, cur = -1, mx = 0, my = 0, px = 0, py = 0, slow = 16, share = 1, spin = 0, lean = LEAN[0]!;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; } }, { passive: true });
  const wake = stage(root, (_, dt) => {
    const r = root.getBoundingClientRect(), run = min(0.9999, max(0, -r.top / max(1, r.height - cv.clientHeight))), at = floor(run * rows.length);
    if (at !== cur) { cur = at; rows.forEach((e, n) => e.toggleAttribute('data-on', n === at)); }
    if (k === 0 && to !== at && bufs[at]) to = at;
    if (to !== from) { k = min(1, k + dt / (to === at ? 1.05 : 0.4)); if (k >= 1) { from = to; k = 0; } }
    const [w, h, dpr] = g.fit(1.6, 2.6e6), tall = w / h < 0.9, tone = TONES[document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'];
    slow = slow * 0.95 + dt * 50; if (slow > 24 && share > 0.35) { share *= 0.8; slow = 16; } // fewer points when frames get long
    mx += (px - mx) * 0.05; my += (py - my) * 0.05; spin += dt; feed(0, from); feed(1, to);
    u('ma', ...mover(from, spin)); u('mb', ...mover(to, spin)); u('scana', from === 7 ? 1 : 0); u('scanb', to === 7 ? 1 : 0);
    u('res', w, h); u('time', spin); u('k', k); u('yaw', -0.42 + sin(spin * 0.13) * 0.22 + (run - 0.5) * 0.5 + mx * 0.6); lean += (LEAN[to]! - lean) * min(1, dt * 2.5); u('pitch', lean - my * 0.22); u('dist', tall ? 62 : 47); u('focal', 1.9); u('shift', tall ? 0 : 0.3, tall ? 0.4 : 0.02); u('dpr', dpr);
    for (const n of ['lo', 'mi', 'hi', 'ac', 'wa'] as const) u(n, ...tone[n]);
    gl.clearColor(tone.bg[0]!, tone.bg[1]!, tone.bg[2]!, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, floor(many * share));
  });
  void (async () => { for (let n = 1; n < SHAPES.length; n++) await build(n); wake(); })();
}
