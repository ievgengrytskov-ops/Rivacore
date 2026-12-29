import { stage } from '../../lib/gl';
// The drawing behind the legend: a made-up site as line work. It starts as a flat plan, then the sheet tips up and every service is drawn in turn.
type V3 = [number, number, number];
interface Line { p: V3[]; c?: string; w?: number; d?: number[]; }
interface Part { id: string; at: V3; lines: Line[]; }
const { sin, cos, exp, hypot, PI, floor, min, max, abs } = Math;
const clamp = (x: number, a = 0, b = 1) => min(b, max(a, x)), ease = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const PAINT = { electric: '#ff6168', gas: '#ffd60a', comms: '#ff9f2e', water: '#5cb3f7', sewer: '#3fce80' }; // used only for utilities
const pad = (x: number, y: number) => clamp(1 - max(max(40 - x, x - 74) / 7, max(17 - y, y - 42) / 7));
const land = (x: number, y: number) => 13 * exp(-((x - 7) ** 2) / 300 - (y - 57) ** 2 / 330) + 5 * exp(-((x - 33) ** 2) / 90 - (y - 58) ** 2 / 60) + (1.3 * sin(x * 0.13 + 1) * cos(y * 0.17) + 0.7 * sin(x * 0.31 + y * 0.22)) * (1 - pad(x, y));
const on = (pts: [number, number][], up = 0): V3[] => { const out: V3[] = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i]!, pts[i + 1]!], n = max(1, floor(hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); for (let k = i ? 1 : 0; k <= n; k++) { const x = mix(a[0], b[0], k / n), y = mix(a[1], b[1], k / n); out.push([x, y, land(x, y) + up]); } } return out; };
const ring = (x: number, y: number, z: number, r: number, axis: 'x' | 'y'): V3[] => Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2 * PI; return axis === 'x' ? [x, y + cos(a) * r, z + sin(a) * r] : [x + cos(a) * r, y, z + sin(a) * r]; });

function contours(): Line[] { // marching squares, joined level by level so that they appear from the bottom up
  const S = 1.25, nx = 80, ny = 50, out: Line[] = [];
  for (let l = -2; l <= 13.5; l += 0.9) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a! * S, min(62, b! * S), land(a! * S, min(62, b! * S))] as V3), hit: V3[] = [];
    for (let e = 0; e < 4; e++) { const a = q[e]!, b = q[(e + 1) % 4]!; if (a[2] < l !== b[2] < l) { const t = (l - a[2]) / (b[2] - a[2]); hit.push([mix(a[0], b[0], t), mix(a[1], b[1], t), l]); } }
    if (hit.length >= 2) out.push({ p: [hit[0]!, hit[1]!], w: Math.round((l + 2) / 0.9) % 5 === 0 ? 2 : 1 });
  }
  return out;
}
function build(): { base: Line[]; parts: Part[]; wires: Line[] } {
  const base: Line[] = [], C = contours();
  for (let x = 0; x <= 100; x += 10) base.push({ p: on([[x, 0], [x, 62]]) }); for (let y = 0; y <= 60; y += 10) base.push({ p: on([[0, y], [100, y]]) });
  base.push({ p: on([[0, 0], [100, 0], [100, 62], [0, 62], [0, 0]]), w: 1.6 });
  // construction: an L-shaped frame of three floors with its axes
  const xs = [45, 52, 59, 66], ys = [21, 28, 35], con: Line[] = [], inL = (x: number, y: number) => x <= 59 || y <= 28;
  for (const x of xs) con.push({ p: [[x, 15, 0], [x, 40, 0]], d: [14, 4, 2, 4] }); for (const y of ys) con.push({ p: [[39, y, 0], [72, y, 0]], d: [14, 4, 2, 4] });
  for (const x of xs) for (const y of ys) { con.push({ p: [[x - 1, y, 0], [x + 1, y, 0]], w: 2 }, { p: [[x, y - 1, 0], [x, y + 1, 0]], w: 2 }); }
  for (let f = 0; f < 3; f++) { for (const x of xs) for (const y of ys) if (inL(x, y) && f < 3) con.push({ p: [[x, y, f * 4], [x, y, f * 4 + 4]], w: 2 }); const z = f * 4 + 4; con.push({ p: [[45, 21, z], [66, 21, z], [66, 28, z], [59, 28, z], [59, 35, z], [45, 35, z], [45, 21, z]], w: 2 }); con.push({ p: [[52, 21, z], [52, 35, z]] }, { p: [[59, 21, z], [59, 28, z]] }, { p: [[45, 28, z], [59, 28, z]] }); }
  // buried lines and the paint above them
  const runs: [keyof typeof PAINT, [number, number][], number, number][] = [['water', [[0, 13], [39, 13], [39, 25], [45, 25]], -3.4, 0.55], ['gas', [[0, 10], [75, 10], [75, 48]], -2.4, 0.35], ['comms', [[8, 7.4], [66, 7.4], [66, 21]], -1.6, 0.25], ['sewer', [[0, 4.6], [60, 4.6], [70, 0]], -5, 0.8]];
  const mark: Line[] = [], sub: Line[] = [];
  for (const [u, pts, z, r] of runs) {
    mark.push({ p: on(pts, 0.05), c: PAINT[u], w: 3, d: [16, 9] });
    pts.slice(0, -1).forEach((a, i) => { const b = pts[i + 1]!, L = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
      for (let s = 4; s < L; s += 9) { const x = a[0] + dx * s, y = a[1] + dy * s, g = land(x, y); mark.push({ p: [[x, y, g], [x, y, g + 2.6], [x + 1.5, y, g + 2.2], [x, y, g + 1.7]], c: PAINT[u], w: 2 }); sub.push({ p: [[x, y, g], [x, y, z + r]], d: [2, 5] }); }
      for (const k of [-1, 1]) { sub.push({ p: [[a[0] - dy * r * k, a[1] + dx * r * k, z], [b[0] - dy * r * k, b[1] + dx * r * k, z]], c: PAINT[u], w: 2 }); } sub.push({ p: [[a[0], a[1], z + r], [b[0], b[1], z + r]], c: PAINT[u] });
      for (let s = 0; s < L; s += 3) sub.push({ p: ring(a[0] + dx * s, a[1] + dy * s, z, r, abs(dx) > abs(dy) ? 'x' : 'y'), c: PAINT[u], w: 1.6 }); });
  }
  // radar: a search grid on the ground and what each pass sees below it
  const gpr: Line[] = []; for (let y = 19; y <= 35; y += 2) gpr.push({ p: on([[14, y], [34, y]], 0.06), w: 1.4 }); for (let x = 14; x <= 34; x += 4) gpr.push({ p: on([[x, 19], [x, 35]], 0.06) });
  for (const [y, x0, x1] of [[19, 20, 29], [27, 21, 28.5], [35, 22, 28]] as const) { gpr.push({ p: [[14, y, land(14, y)], [14, y, -7], [34, y, -7], [34, y, land(34, y)]], d: [6, 5] }); for (const c of [x0, x1]) for (let k = 0; k < 4; k++) gpr.push({ p: Array.from({ length: 17 }, (_, i) => { const x = c + (i - 8) * 0.55; return [x, y, -hypot(2.4 + (c === x1 ? 1.2 : 0), (x - c) * 0.95) - k * 0.75] as V3; }).filter((q) => q[2] > -7 && q[0] > 14 && q[0] < 34), w: k ? 1.2 : 2.4 }); }
  // pipeline and transmission line
  const pip: Line[] = [], wires: Line[] = [], tw = [58, 32, 6];
  for (const k of [-0.6, 0.6]) pip.push({ p: Array.from({ length: 32 }, (_, i) => [80 + k, i * 2, land(80, i * 2) + 1.7]), w: 2 }); pip.push({ p: Array.from({ length: 32 }, (_, i) => [80, i * 2, land(80, i * 2) + 2.3]) });
  for (let y = 1; y < 62; y += 4) { const g = land(80, y); pip.push({ p: ring(80, y, g + 1.7, 0.62, 'y'), w: 1.4 }, { p: [[78.7, y, g], [79.5, y, g + 1.1], [80.5, y, g + 1.1], [81.3, y, g]] }); }
  for (const y of tw) { const g = land(90, y), leg = (z: number) => mix(2, 0.35, (z / 17) ** 0.7), lv = [0, 4, 7.5, 10.5, 13, 15, 17];
    for (const a of [-1, 1]) for (const b of [-1, 1]) pip.push({ p: lv.map((z) => [90 + a * leg(z), y + b * leg(z), g + z]), w: 1.8 });
    for (let i = 0; i < 6; i++) { const z = lv[i]!, z2 = lv[i + 1]!, r = leg(z), r2 = leg(z2); for (const a of [-1, 1]) { pip.push({ p: [[90 - r, y + a * r, g + z], [90 + r2, y + a * r2, g + z2]] }, { p: [[90 + r, y + a * r, g + z], [90 - r2, y + a * r2, g + z2]] }, { p: [[90 + a * r, y - r, g + z], [90 + a * r2, y + r2, g + z2]] }); } }
    for (const [z, L] of [[11, 5], [13.6, 4.2], [16.2, 3.4]] as const) pip.push({ p: [[90 - L, y, g + z], [90, y, g + z + 0.9], [90 + L, y, g + z], [90 - L, y, g + z]], w: 1.8 }); }
  for (const [z, L] of [[11, 5], [13.6, 4.2], [16.2, 3.4]] as const) for (const k of [-L, L]) { const at = (y: number) => land(90, y) + z - 0.8; for (const [a, b] of [[62, 58], [58, 32], [32, 6], [6, 0]] as const) pip.push({ p: Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [90 + k, mix(a, b, t), mix(at(a), at(b), t) - t * (1 - t) * 4 * abs(a - b) * 0.09] as V3; }) }); }
  // drone: parallel passes
  const fly: V3[] = []; for (let i = 0, y = 6; y <= 56; y += 10, i++) fly.push(i % 2 ? [94, y, 19] : [6, y, 19], i % 2 ? [6, y, 19] : [94, y, 19]);
  // depth of cover: a pipe under rolling ground, measured from the ground to its crown at every step
  const gis: Line[] = []; for (const [z, d] of [[-7.5, []], [-11, [8, 6]]] as const) gis.push({ p: Array.from({ length: 51 }, (_, i) => [i * 2, 0, z + 0.7 * sin(i * 0.31 + z)]), d: [...d] }); gis.push({ p: [[0, 0, land(0, 0)], [0, 0, -13], [100, 0, -13], [100, 0, land(100, 0)]], w: 1.6 }, { p: on([[0, 0], [100, 0]]), w: 3 });
  for (const k of [-0.7, 0.7]) gis.push({ p: [[0, 0, -4 + k], [100, 0, -4 + k]], w: 2.2 }); for (let x = 4; x < 100; x += 6) { const g = land(x, 0); gis.push({ p: [[x, 0, g], [x, 0, -3.3]], w: 1.4 }, { p: [[x - 0.7, 0, g - 0.9], [x, 0, g], [x + 0.7, 0, g - 0.9]], w: 1.4 }, { p: [[x - 0.7, 0, -2.4], [x, 0, -3.3], [x + 0.7, 0, -2.4]], w: 1.4 }); }
  return { base, wires, parts: [{ id: 'construction', at: [59, 21, 13], lines: con }, { id: 'marking', at: [30, 10, 5], lines: mark }, { id: 'subsurface', at: [20, 4.6, -7.5], lines: sub }, { id: 'gpr', at: [24, 35, 3], lines: gpr }, { id: 'topo', at: [8, 56, 15], lines: C }, { id: 'pipeline', at: [90, 32, 20], lines: pip }, { id: 'drone', at: [50, 46, 21], lines: [{ p: fly, d: [3, 7], w: 1.6 }] }, { id: 'gis', at: [84, 0, -8], lines: gis }] };
}
// target x, y, z · turn · height of the eye (90° = plan) · metres across the picture
const CAM: number[][] = [[50, 31, 0, 0, 90, 104], [56, 28, 4, -32, 27, 44], [36, 10, 1, 24, 30, 50], [30, 8, -1, 27, 17, 40], [24, 27, -2, -38, 20, 36], [24, 42, 3, 30, 29, 68], [84, 32, 7, 52, 15, 66], [50, 31, 6, -24, 30, 122], [60, 0, -2, 20, 13, 54]];
export function initModel(root: HTMLElement) {
  const cv = root.querySelector('canvas')!, g = cv.getContext('2d'), rows = [...root.querySelectorAll<HTMLElement>('[data-i]')]; if (!g) return;
  const { base, parts } = build(), cam = [...CAM[0]!], shown = parts.map(() => 0); let cur = -2, hover = -1, mx = 0, my = 0, px = 0, py = 0, t = 0, first = true;
  root.classList.add('live');
  const near = (e: Event) => { const li = (e.target as Element).closest<HTMLElement>('[data-i]'); hover = li ? Number(li.dataset.i) : -1; };
  const list = root.querySelector('ol')!; for (const e of ['pointerover', 'focusin']) list.addEventListener(e, near); for (const e of ['pointerleave', 'focusout']) list.addEventListener(e, () => (hover = -1));
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; } }, { passive: true });
  stage(root, (_, dt) => {
    const r = root.getBoundingClientRect(), pin = cv.parentElement!.parentElement!, off = parseFloat(getComputedStyle(pin).top) || 0, run = clamp((off - r.top) / max(1, r.height - pin.clientHeight)), at = min(8, floor(run * 9.3)) - 1, act = hover >= 0 ? hover : at;
    if (act !== cur) { cur = act; rows.forEach((e, i) => e.toggleAttribute('data-on', i === act)); }
    const to = CAM[act + 1]!, k = first ? 1 : 1 - exp(-dt * 3.4); first = false; for (let i = 0; i < 6; i++) cam[i] = mix(cam[i]!, to[i]!, k); t += dt; mx += (px - mx) * 0.06; my += (py - my) * 0.06;
    parts.forEach((p, i) => { const goal = i <= max(at, act) ? 1 : 0; shown[i] = goal > shown[i]! ? min(1, shown[i]! + dt / 1.5) : max(0, shown[i]! - dt / 0.35); });
    const W = cv.clientWidth, H = cv.clientHeight, dpr = min(devicePixelRatio, 1.6), pw = Math.round(W * dpr), ph = Math.round(H * dpr); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const tip = 1 - clamp((cam[4]! - 60) / 30), yaw = (cam[3]! + (mx * 14 + sin(t * 0.25) * 2.5) * tip) * PI / 180, pit = (cam[4]! - my * 7 * tip) * PI / 180, s = min(W, H * 1.5) / cam[5]!, D = cam[5]! * 1.7, cy = cos(yaw), sy = sin(yaw), cp = cos(pit), sp = sin(pit);
    const to2 = (q: V3): [number, number] => { const x = q[0] - cam[0]!, y = q[1] - cam[1]!, z = q[2] - cam[2]!, u = x * cy - y * sy, v = x * sy + y * cy, dep = D + v * cp - z * sp, f = (D * s) / max(6, dep); return [W / 2 + u * f, H * 0.52 - (v * sp + z * cp) * f]; };
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round';
    // lines of one look are drawn as one path
    const draw = (lines: Line[], share: number, bright: number) => { const n = lines.length * share, sets = new Map<string, Line[]>(); for (let i = 0; i < n; i++) { const l = lines[i]!, key = `${l.c ?? ''}|${l.w ?? 1}|${l.d ?? ''}`; let a = sets.get(key); if (!a) sets.set(key, (a = [])); a.push(l); }
      for (const a of sets.values()) { const l0 = a[0]!; g.beginPath(); for (const l of a) { const part = a.length < 4 && share < 1 && l.p.length > 2 ? max(2, Math.ceil(l.p.length * share)) : l.p.length; for (let i = 0; i < part; i++) { const [x, y] = to2(l.p[i]!); if (i) g.lineTo(x, y); else g.moveTo(x, y); } } g.setLineDash(l0.d ?? []); g.globalAlpha = l0.c ? 0.45 + 0.55 * bright : 0.3 + 0.7 * bright; g.strokeStyle = l0.c ?? (bright > 0.5 ? '#fff' : '#b9d2e2'); g.lineWidth = (l0.w ?? 1) * (0.8 + 0.35 * bright); g.stroke(); } g.setLineDash([]); };
    const flat = 1 - tip; draw(base, 1, -0.2 + flat * 0.3);
    draw(parts[4]!.lines, 1, -0.18 + flat * 0.75); // the ground is always there, faintly
    parts.forEach((p, i) => { if (shown[i]! > 0) draw(p.lines, ease(shown[i]!), i === act ? 1 : 0.12); });
    if (shown[6]! > 0.4) { // the drone at work
      const f = parts[6]!.lines[0]!.p, u = (t * 0.16) % 1 * (f.length - 1), i = floor(u), a = f[i]!, b = f[min(i + 1, f.length - 1)]!, q: V3 = [mix(a[0], b[0], u - i), mix(a[1], b[1], u - i), 19], on6 = act === 6; g.globalAlpha = on6 ? 1 : 0.4; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath();
      for (const [dx, dy] of [[1.6, 1.6], [-1.6, 1.6], [-1.6, -1.6], [1.6, -1.6]] as const) { const o = to2(q), e = to2([q[0] + dx, q[1] + dy, 19]); g.moveTo(...o); g.lineTo(...e); for (let n = 0; n <= 10; n++) { const c = to2([q[0] + dx + cos(n * 0.63) * 1.1, q[1] + dy + sin(n * 0.63) * 1.1, 19.3]); if (n) g.lineTo(...c); else g.moveTo(...c); } } g.stroke();
      const fan: V3[] = []; for (let n = -6; n <= 6; n++) { const y = q[1] + n * 0.9; fan.push([q[0], y, land(q[0], clamp(y, 0, 62))]); } g.fillStyle = '#ffffff1f'; g.beginPath(); g.moveTo(...to2(q)); for (const e of fan) g.lineTo(...to2(e)); g.fill(); g.beginPath(); fan.forEach((e, n) => (n ? g.lineTo(...to2(e)) : g.moveTo(...to2(e)))); g.lineWidth = 3; g.stroke(); }
    if (shown[3]! > 0.6 && act === 3) { const x = 14 + ((t * 5) % 20), y = 27, z = land(x, y), a = to2([x, y, z]), b = to2([x, y, -7]); g.globalAlpha = 0.9; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(a[0], a[1], 5, 0, 7); g.fill(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; // numbers of the legend
    parts.forEach((p, i) => { if (shown[i]! < 0.5) return; const [x, y] = to2(p.at), o = i === act, R = o ? 19 : 13; g.globalAlpha = o ? 1 : 0.75; g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = o ? '#fff' : getComputedStyle(root).backgroundColor; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = o ? '#12304a' : '#fff'; g.font = `600 ${o ? 17 : 12}px 'Spline Sans Mono Variable', monospace`; g.fillText(String(i + 1), x, y + 1); });
    g.globalAlpha = 1;
  });
}
