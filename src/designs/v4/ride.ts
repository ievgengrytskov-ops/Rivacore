import { AIR, CLOUD, CLOUD_VS, EYE, GROUND, NOTHING, SEED, TRUCK, TRUCK_VS, VS, SOFT } from './shaders';
import type { Stop } from '../../data/ride';

const L = 15, N = 6, START = 0.32, RUN = 5.18; // metres per site, sites, first and total distance in sites
const DRIVE = 0.62, SCAN = 0.72, TILT = 0.88, FORM = 0.965; // shares of the scroll: drive, drone scan, look around the cloud, logo
const PADX = 4.2, PADY = 9.4 + 5 * L; // the landing pad on the last plate
const GAIN = [1.12, 1.4, 1.02, 1.0, 1.25, 1.5]; // exposure of each site
const PANELS = [3, 4, 4, 3, 3, 3], TOP = [1.5, 1.1, 1.3, 1.15, 1.5, 1], LOW = [-1.1, -1.5, 0, -0.1, -0.2, -0.3]; // relief sheets: parts per sheet, highest and lowest point
const SKIN = [0, 1, 1, 2, 3, 3]; // day, wet, snow, gold
const DUST: [number, number, number, number][] = [[0.62, 0.47, 0.31, 0.85], [0.5, 0.56, 0.62, 0.55], [0.72, 0.78, 0.88, 0.6], [0.72, 0.82, 1, 1], [0.5, 0.4, 0.27, 0.35], [0.78, 0.6, 0.38, 0.7]];
const AWAKE = 20000; // the scene rests after this many milliseconds without scrolling or pointing
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type V3 = [number, number, number];
interface Cfg { stops: Stop[]; wide: string[]; tall: string[]; geo: string[]; geoTall: string[]; skins: string[]; truck: string; logos: { light: string; dark: string }; under: [string, string]; hints: Record<'point' | 'lens' | 'scan' | 'cloud' | 'lamp', string>; from: string; lines: { id: string; name: string; colour: string }[] }
type Prog = { p: WebGLProgram; loc: Map<string, WebGLUniformLocation | null> };
/** Distance to each buried line on site 2; the same curves were used to render the plate and the view below it. */
const LINES: Record<string, (x: number, y: number) => number> = {
  electric: (x, y) => y - 4.1 - 0.35 * Math.sin(x * 0.5), water: (x, y) => y - 11.3 + x * 0.12, comms: (x, y) => y - 7.6 - 0.22 * x,
  gas: (x, y) => x - 2.75 - 0.15 * Math.sin(y * 0.6), sewer: (x, y) => x + 2.85 + 0.1 * Math.sin(y * 0.4),
};
const dms = (v: number, p: string, n: string) => { const t = Math.round(Math.abs(v) * 36000) / 10, d = Math.floor(t / 3600), m = Math.floor((t - d * 3600) / 60), s = t - d * 3600 - m * 60; return `${d}°${String(m).padStart(2, '0')}′${s.toFixed(1).padStart(4, '0')}″ ${v < 0 ? n : p}`; };

export function initRide(root: HTMLElement) {
  const $ = (s: string) => root.querySelector<HTMLElement>(s)!, $$ = (s: string) => [...root.querySelectorAll<HTMLElement>(s)];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // the first site stays as a picture
  const cfg: Cfg = JSON.parse($('[data-cfg]').textContent!);
  const cv = root.querySelector('canvas')!, pin = cv.parentElement!, mark = $('[data-mark]'), drone = $('[data-drone]'), shadow = $('[data-shadow]'), titles = $$('[data-title]'), dots = $$('[data-dot]'), dial = $('[data-dial]'), ticks = $$('[data-tick]'), aim = $('[data-aim]'), hint = $('[data-hint]'), end = $('[data-end]'), store = $('[data-points]');
  const grid = (): [number, number] => (tall ? [1.45, 0.6] : [3.1, 1.9]); // site 1 layout: first line, spacing; closer to the pickup on a phone
  const marks = $$('[data-w]').map((el) => ({ el, w: el.dataset.w!.split(',').map(Number) as [number, number, number, number] })); // things fixed to the ground: x, y, from site, to site
  const out: Record<string, HTMLElement> = Object.fromEntries($$('[data-o]').map((e) => [e.dataset.o!, e]));
  const fail = () => document.documentElement.classList.add('no-gl');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return fail();
  const upright = () => innerWidth / innerHeight < 0.8, strip = upright(), half = strip ? 5 : 10, urls = strip ? cfg.tall : cfg.wide, geos = strip ? cfg.geoTall : cfg.geo; // half: metres of ground each side of the road centre
  let tall = strip;

  /* small WebGL helpers */
  const make = (fs: string, vs = VS, attrs = ['a'], tf?: string[]): Prog => {
    const p = gl.createProgram()!;
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const x = gl.createShader(t)!; gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(p, x); }
    attrs.forEach((n, i) => gl.bindAttribLocation(p, i, n)); if (tf) gl.transformFeedbackVaryings(p, tf, gl.SEPARATE_ATTRIBS);
    gl.linkProgram(p); return { p, loc: new Map() };
  };
  let active: Prog;
  const use = (p: Prog) => { active = p; gl.useProgram(p.p); };
  const at = (n: string) => { const m = active.loc; if (!m.has(n)) m.set(n, gl.getUniformLocation(active.p, n)); return m.get(n)!; };
  const u = (n: string, ...v: number[]) => (v.length === 3 ? gl.uniform3f(at(n), v[0]!, v[1]!, v[2]!) : v.length === 2 ? gl.uniform2f(at(n), v[0]!, v[1]!) : gl.uniform1f(at(n), v[0]!));
  const blank = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  const tex = (n: string, unit: number, t: WebGLTexture | null | undefined) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t ?? blank); gl.uniform1i(at(n), unit); };
  const rest = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms)), ext = gl.getExtension('KHR_parallel_shader_compile');
  const ready = async (p: Prog) => {
    while (ext && !gl.getProgramParameter(p.p, ext.COMPLETION_STATUS_KHR)) await rest(40);
    await rest();
    if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) throw new Error((gl.getAttachedShaders(p.p) ?? []).map((x) => gl.getShaderInfoLog(x)).join(' ') + gl.getProgramInfoLog(p.p));
    await rest(); return p;
  };
  const picture = async (url: string) => createImageBitmap(await (await fetch(url)).blob());
  const sheetOf = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true })!; };
  const load = async (url: string, grey = false, peek?: (b: ImageBitmap) => void) => {
    const bmp = await picture(url); await rest(); peek?.(bmp);
    const t = gl.createTexture()!, W = grey ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT; // until the next site has loaded, the last one goes on
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
    if (grey) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, bmp); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    bmp.close(); await rest(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, W); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, W); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, grey ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); if (!grey) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };

  const plates: (WebGLTexture | undefined)[] = [], sheets: (WebGLTexture | undefined)[] = [], levels: (Uint8ClampedArray | undefined)[] = [], skins: (WebGLTexture | undefined)[] = [];
  let noise: WebGLTexture, soft: WebGLTexture, under: WebGLTexture | undefined, body: WebGLTexture | undefined, ground: Prog | undefined, air: Prog | undefined, pickup: Prog | undefined, cloud: Prog | undefined;
  let quad: WebGLVertexArrayObject, corners: WebGLVertexArrayObject, dotsArray: WebGLVertexArrayObject | undefined, many = 0, logoFor = '';
  let quality = 1, top = 1, raised = false, cur = -1, visible = true, running = false, last = 0, slow = 16, frames = 0, written = 0, count = 0, touched = 0;
  let pointer: [number, number] | null = null, lx = 3, ly = 0, ex = 0, ey = 0, mx = 0, my = 0, unit = 90, cyPx = 0, travel = 0, speed = 0, settle = 0, lampK = 0;
  const points: { el: HTMLElement; seg?: HTMLElement; x: number; y: number; z: number }[] = [];
  const set = (k: string, v: string) => { const e = out[k]!; if (e.textContent !== v) e.textContent = v; };
  const siteAt = (y: number) => clamp(Math.floor(y / L), 0, N - 1);
  /** Height of the ground at a world position, from the relief sheet. */
  const level = (x: number, y: number) => { const i = siteAt(y), g = levels[i]; if (!g) return 0; const c = clamp(Math.round((x / (2 * half) + 0.5) * 239), 0, 239), r = clamp(Math.round((1 - (y - i * L + 3) / 21) * 251), 0, 251); return (g[(r * 240 + c) * 4]! / 255) * 5 - 1.5; };
  const pinned = (el: HTMLElement, x: number, y: number, W: number, extra = '') => { el.style.transform = `translate(${W / 2 + x * unit}px, ${cyPx - (y - travel) * unit}px)${extra}`; };

  const shade = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  let lift = '';
  const frame = (now: number) => {
    if (!ground) return;
    const r = root.getBoundingClientRect(), to = clamp(-r.top / Math.max(1, r.height - innerHeight));
    const low = `${Math.max(0, Math.round(r.top))}px`; if (low !== lift) pin.style.setProperty('--lift', (lift = low)); // the strip above the preview pushes the scene down
    if (cur < 0) cur = to;
    cur += (to - cur) * 0.13; if (Math.abs(to - cur) < 0.00008) cur = to;
    tall = upright();
    const dt = clamp((now - last) / 1000, 0.001, 0.1), W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(devicePixelRatio, tall ? 1.6 : 1.5, Math.max(1, Math.sqrt(2.3e6 / (W * H)))) * quality, w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    const drive = Math.min(1, cur / DRIVE), scan = ss(0, 1, (cur - DRIVE) / (SCAN - DRIVE)), tilt = ss(0, 1, ((cur - SCAN) / (TILT - SCAN)) * 1.25), orbit = clamp((cur - SCAN) / (FORM - SCAN)), form = clamp((cur - TILT) / (FORM - TILT)), done = ss(0.93, 1, form);
    const zoom = tall ? 12 : Math.min(9, (19.6 * H) / W), cy = tall ? 0.6 : 0.45, hw = ((W / H) * zoom) / 2, before = travel;
    travel = L * (START + drive * RUN); unit = H / zoom; cyPx = (1 - cy) * H;
    speed += ((before ? (travel - before) / dt : 0) - speed) * 0.16; if (Math.abs(speed) < 0.005) speed = 0;
    settle = Math.abs(speed) > 0.12 ? 1 : Math.max(0, settle - dt * 0.8);
    const pos = travel / L, stop = Math.min(N - 1, Math.floor(pos)), t = now / 1000, turnAt = Math.round(pos), blend = ss(-0.12, 0.12, pos - turnAt), was = Math.max(0, turnAt - 1), next = Math.min(N - 1, turnAt);
    const near = (i: number) => (i ? ss(i - 0.12, i + 0.12, pos) : 1) * (i === N - 1 ? 1 : 1 - ss(i + 0.88, i + 1.12, pos));
    const rain = near(1), storm = near(3), flurry = near(2) * 0.4, night = near(2) * 0.95 + storm * 0.8 + rain * 0.35, lensOn = under ? ss(1.1, 1.24, pos) * (1 - ss(1.8, 1.95, pos)) : 0;
    // beacon: two double flashes, left then right (0…1 left, 1…2 right)
    const ph = (t * 1.15) % 1, beat = (a: number) => Math.exp(-((ph - a) ** 2) * 900), flash = ph < 0.5 ? Math.min(0.97, beat(0.1) + beat(0.22)) : 1 + Math.min(0.97, beat(0.6) + beat(0.72));

    // the camera leans after the pointer and lags a little behind the drive
    const hand = pointer && !tall ? pointer : null, gx = hand ? (hand[0] / W - 0.5) * 9 : 0, gy = (hand ? (0.5 - hand[1] / H) * 5.5 : 0) - clamp(speed * 0.55, -3, 3);
    ex += (gx - ex) * 0.07; ey += (gy - ey) * 0.07; mx += ((hand ? hand[0] / W - 0.5 : 0) - mx) * 0.05; my += ((hand ? hand[1] / H - 0.5 : 0) - my) * 0.05;
    const px = hand ? (hand[0] / W - 0.5) * 2 * hw : 0, py = hand ? (1 - hand[1] / H - cy) * zoom : 0;
    const goal = hand ? [px, py] : tall ? [1.75 + Math.sin(t * 0.5) * 0.25, 1.7 + Math.sin(t * 0.33) * 0.5] : [Math.min(3.1, hw * 0.66) + Math.sin(t * 0.5) * 0.6, 0.5 + Math.sin(t * 0.33) * 1.6];
    lx += (goal[0]! - lx) * 0.2; ly += (goal[1]! - ly) * 0.2; lampK += ((hand ? Math.max(near(2), storm * 0.7) : 0) - lampK) * 0.1;
    // the pickup moves on its springs
    const bump = Math.min(1, Math.abs(speed) * 0.4), tx = Math.sin(t * 17) * 0.006 * bump, ty = clamp(speed * 0.07, -0.35, 0.45) + Math.sin(t * 23) * 0.006 * bump, sway = (Math.sin(travel * 1.3) * 0.35 + Math.sin(t * 13) * 0.1 * bump) * (Math.PI / 180);
    const brake = ss(0.9, 0.1, Math.abs(speed)) * settle * 0.9 + (1 - settle) * 0.12, reverse = ss(-0.15, -0.8, speed), padX = tall ? -1.4 : PADX, reach = scan ? scan * (Math.hypot(hw, zoom) + 5.6) - 0.6 : -99;
    const theme = shade(), deep: V3 = [0.0003, 0.003, 0.0078], paper: V3 = theme === 'light' ? [0.8995, 0.924, 0.932] : [0.00064, 0.00227, 0.00503] /* --bg */, wash = ss(0.05, 0.6, form), back = deep.map((d, i) => lerp(d, paper[i]!, wash)) as V3;
    const showCloud = scan > 0 && cloud && dotsArray, showGround = scan < 1 || !showCloud;

    gl.bindVertexArray(quad); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    if (showGround) {
      let lo = clamp(Math.floor((travel - cy * zoom - 2.4) / L), 0, N - 1); while (lo > 0 && !plates[lo]) lo--;
      const hi = Math.min(N - 1, lo + 1), a1 = plates[lo]!, b1 = plates[hi];
      use(ground); tex('tn', 0, noise); tex('tf', 10, soft); tex('ta', 1, a1); tex('tb', 2, b1 ?? a1); tex('tu', 3, under); tex('qa', 4, sheets[lo]); tex('qb', 5, sheets[hi]);
      u('haveB', hi > lo && b1 ? 1 : 0); u('base', lo); u('ga', GAIN[lo]!); u('gb', GAIN[hi]!); u('pa', sheets[lo] ? PANELS[lo]! : 0); u('pb', sheets[hi] ? PANELS[hi]! : 0); u('hm', TOP[lo]!, TOP[hi]!); u('hn', LOW[lo]!, LOW[hi]!); u('hx', half); u('grid', ...grid()); u('res', w, h); u('travel', travel); u('time', t % 600); u('zoom', zoom); u('cy', cy); u('scan', scan); u('reach', reach); u('draw', ss(0.42, 0.8, pos));
      u('lens', lx, ly); u('lensOn', lensOn); u('pad', padX, PADY); u('flash', pickup ? flash : 0); u('night', night); u('eye', ex, ey); u('lamp', px, py); u('lampOn', lampK); u('rain', rain); u('trk', tx, ty); u('stopl', brake * (0.35 + night)); u('rev', reverse * (0.25 + night)); u('back', ...back);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (pickup) {
        const a = SKIN[was]!, b = SKIN[next]!;
        gl.bindVertexArray(corners); use(pickup); tex('tn', 0, noise); tex('tf', 10, soft); tex('sa', 6, skins[a] ?? skins[0]); tex('sb', 8, skins[b] ?? skins[a] ?? skins[0]); tex('sg', 9, body);
        u('mixs', a === b ? 0 : blend); u('res', w, h); u('zoom', zoom); u('cy', cy); u('trk', tx, ty); u('turn', sway); u('eye', ex, ey); u('lamp', px, py); u('lampOn', lampK); u('night', night); u('flash', flash); u('stopl', brake); u('rev', reverse); u('rain', rain); u('travel', travel); u('time', t % 600); u('scan', scan); u('reach', reach); u('pad', padX, PADY);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(quad); if (!root.dataset.pickup) root.dataset.pickup = '1';
      }
      if (air && scan < 0.5) {
        const a = DUST[was]!, b = DUST[next]!, d = a.map((q, j) => lerp(q, b[j]!, blend)), out = 1 - ss(0, 0.4, scan);
        use(air); tex('tn', 0, noise); tex('tf', 10, soft); u('res', w, h); u('time', t % 600); u('rain', rain); u('snow', Math.max(storm, flurry)); u('ty', travel / zoom); u('zoom', zoom); u('cy', cy); u('travel', travel); u('trk', tx, ty); u('eye', ex, ey); u('dust', clamp(speed * 0.4) * d[3]! * out); u('dcol', d[0]!, d[1]!, d[2]!); u('flash', scan > 0.3 ? 0 : flash); u('night', night); u('beam', night * out);
        const clear = rain + storm + flurry < 0.01; // on a clear day only the air around the pickup is drawn
        if (clear) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.round((W / 2 - 3.4 * unit) * (w / W)), 0, Math.round(6.8 * unit * (w / W)), Math.round((cy * H + 1 * unit) * (h / H))); }
        gl.drawArrays(gl.TRIANGLES, 0, 3); if (clear) gl.disable(gl.SCISSOR_TEST);
      }
    } else { const c = back.map((q) => q ** (1 / 2.2)); gl.clearColor(c[0]!, c[1]!, c[2]!, 1); gl.clear(gl.COLOR_BUFFER_BIT); }

    if (showCloud) {
      // a real camera: straight above at first, then down behind the pickup and around it
      const yaw = lerp(0, 0.62, ss(0, 1, orbit)) * (tall ? 0.6 : 1) + mx * 0.9 * tilt + Math.sin(t * 0.22) * 0.05 * tilt, pitch = Math.PI / 2 - tilt * (1.32 - my * 0.3 - Math.sin(orbit * 3.1) * 0.06), dist = lerp(EYE, tall ? 21 : 13.5, tilt), fy = lerp(zoom / 2 / EYE, 0.47, tilt), org = 5 * L;
      const hx = -Math.sin(yaw), hy = Math.cos(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), T: V3 = [tall ? 0 : tilt * -1.7, travel - org + tilt * 1.2, tilt * (tall ? 1.8 : 2.5)];
      const F: V3 = [hx * cp, hy * cp, -sp], U: V3 = [hx * sp, hy * sp, cp], R: V3 = [hy, -hx, 0], C: V3 = [T[0] - F[0] * dist, T[1] - F[1] * dist, T[2] - F[2] * dist];
      if (logoFor !== theme) { logoFor = theme; void target(theme); }
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(dotsArray!);
      use(cloud!); tex('tn', 0, noise); tex('tf', 10, soft); u('C', ...C); u('R', ...R); u('U', ...U); u('F', ...F); u('back', ...back); u('pad', padX, PADY); u('eye', ex, ey); u('tan2', (fy * W) / H, fy); u('oy', (2 * cy - 1) * (1 - tilt * 0.6)); u('flatk', 1 - tilt); u('reach', scan >= 1 ? 999 : reach); u('org', org); u('elev', ss(0.12, 0.75, tilt)); u('form', form); u('wave', ((t * 11) % 95) - 8); u('pxm', h / 2 / fy); u('dpr', dpr); u('time', t % 600); u('alpha', 1 - done);
      if (form > 0) { const b = mark.getBoundingClientRect(), c = cv.getBoundingClientRect(); u('at', ((b.left + b.width / 2 - c.left) / W) * 2 - 1, 1 - ((b.top + b.height / 2 - c.top) / H) * 2); u('half2', b.width / W, b.height / H); }
      gl.drawArrays(gl.POINTS, 0, Math.round(many * clamp(quality * quality, 0.4, 1))); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad);
    }

    /* drone and its shadow: it climbs past the camera when the view tips over */
    const rise = ss(0, 0.28, scan), away = ss(0.02, 0.42, tilt), size = (1.25 + rise * (tall ? 0.7 : 1.5) + away * 7) * unit, dx = W / 2 + padX * unit, dy = cyPx - (PADY - travel) * unit;
    drone.style.opacity = String(1 - ss(0.55, 1, away)); shadow.style.opacity = String((1 - scan) * 0.45); drone.style.width = `${size}px`; shadow.style.width = `${(1.2 + rise * 1.4) * unit}px`; drone.toggleAttribute('data-fly', scan > 0.002);
    drone.style.transform = `translate(${dx + away * W * 0.22}px, ${dy - rise * (tall ? 0 : 0.6) * unit - away * H * 0.75 + rise * Math.sin(t * 1.4) * 5}px) translate(-50%, -50%) rotate(${(rise * Math.sin(t * 0.8) * 2 + away * 14).toFixed(2)}deg)`; shadow.style.transform = `translate(${dx + 5 + rise * unit * 0.95}px, ${dy + 4 + rise * unit * 0.6}px) translate(-50%, -50%)`;

    /* instruments */
    const intro = cur < 0.022, closing = form > 0.72;
    root.toggleAttribute('data-intro', intro); root.toggleAttribute('data-form', form > 0.12); root.toggleAttribute('data-closing', closing); mark.style.opacity = String(done); end.inert = !closing;
    titles.forEach((e) => { const on = !intro && form < 0.1 && e.dataset.title!.split(',').includes(String(stop)); e.toggleAttribute('data-on', on); e.inert = !on; });
    dots.forEach((e, i) => (i === stop ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current')));
    const f = Math.min(0.999, pos - stop), s0 = cfg.stops[stop]!, s1 = cfg.stops[Math.min(N - 1, stop + 1)]!, mixed = ss(0.8, 1, f), turn = ((s1.heading - s0.heading + 540) % 360) - 180, hd = (s0.heading + turn * mixed + sway * 170 - tilt * orbit * 35 + 720) % 360;
    dial.style.transform = `rotate(${(-hd).toFixed(2)}deg)`; // its own layer: turning it costs no repaint
    if (now - written > 60) {
      written = now; const m = (pos % 1) * L, tp = Math.round(lerp(s0.temp, s1.temp, mixed)), rad = (s0.heading * Math.PI) / 180;
      set('lat', dms(s0.lat + (m * Math.cos(rad)) / 111320, 'N', 'S')); set('lon', dms(s0.lon + (m * Math.sin(rad)) / 71500, 'E', 'W')); set('elev', `${(s0.elev + level(0.9, travel) + Math.sin(travel * 0.23) * 0.6).toFixed(2)} m`); set('area', s0.area);
      set('temp', `${tp > 0 ? '+' : tp < 0 ? '−' : ''}${Math.abs(tp)}°`); set('sky', s0.sky); set('wind', String(Math.max(0, Math.round(lerp(s0.wind, s1.wind, mixed) + Math.sin(t * 0.9) * 2)))); set('head', `${String(Math.round(hd) % 360).padStart(3, '0')}°`);
      const h1 = cfg.hints[tilt > 0.2 ? 'cloud' : scan > 0 || stop === N - 1 ? 'scan' : stop === 1 ? 'lens' : lampK > 0.3 ? 'lamp' : 'point']; if (hint.textContent !== h1) hint.textContent = h1;
    }
    const first = Math.ceil((travel - cy * zoom) / 2) * 2, flat = 1 - ss(0, 0.2, scan);
    if (!tall) ticks.forEach((e, i) => { const m = first + i * 2, y = cyPx - (m - travel) * unit, l = `0+${String(m).padStart(3, '0')}`; e.style.transform = `translate(${W / 2 - 2.3 * unit}px, ${y}px)`; if (e.textContent !== l) e.textContent = l; e.style.opacity = String(flat * ss(60, 130, y) * ss(H - 60, H - 140, y)); });
    store.style.opacity = String(flat);
    points.forEach((q, i) => { const o = points[i - 1]; pinned(q.el, q.x, q.y, W); if (q.seg && o) pinned(q.seg, o.x, o.y, W, ` rotate(${(-Math.atan2(q.y - o.y, q.x - o.x) * 180) / Math.PI}deg) scaleX(${(Math.hypot(q.x - o.x, q.y - o.y) * unit) / 100})`); });
    for (const q of marks) { const on = pos > q.w[2] && pos < q.w[3]; q.el.toggleAttribute('data-on', on); if (on) pinned(q.el, tall ? grid()[0] + ((q.w[0] - 3.1) / 1.9) * grid()[1] : q.w[0], q.w[1], W); }
    if (hand) {
      aim.style.transform = `translate(${hand[0]}px, ${hand[1]}px)`; const inLens = lensOn > 0.6, tail = points[points.length - 1]; aim.toggleAttribute('data-lens', inLens); aim.toggleAttribute('data-read', !inLens && !scan && !!levels[stop]); aim.toggleAttribute('data-from', !!tail); aim.toggleAttribute('data-away', scan > 0);
      if (inLens) { const best = cfg.lines.map((l) => ({ l, d: Math.abs(LINES[l.id]!(lx, ly + travel - L)) })).sort((p, q) => p.d - q.d)[0]!; set('near', best.l.name); aim.style.setProperty('--near', best.l.colour); set('off', `${best.d.toFixed(2)} m`); }
      else if (!scan) { const y = py + travel; set('z', `${(cfg.stops[siteAt(y)]!.elev + level(px, y)).toFixed(2)} m`); if (tail) { set('fromn', `${cfg.from} ${tail.el.dataset.n}`); set('from', `${Math.hypot(px - tail.x, y - tail.y).toFixed(2)} m`); } }
    }
    if (!root.dataset.live) root.dataset.live = '1';

    /* keep it smooth on weak graphics: a softer canvas when frames get long, a sharper one again when there is room. Loading does not count. */
    const gap = now - last; last = now;
    if (gap < 300 && root.dataset.ready && ++frames > 4) {
      slow = slow * 0.95 + gap * 0.05;
      if (slow > 24 && quality > 0.55) { if (raised) top = quality * 0.87; quality *= 0.86; slow = 16; frames = 0; raised = false; }
      else if (slow < 18 && frames > 240 && quality < top) { quality = Math.min(top, quality / 0.86); slow = 16; frames = 0; raised = true; } // tried once per level: if it does not hold, that level is given up
    }
    const busy = cur !== to || speed !== 0 || settle > 0 || now - touched < 1200 || (pickup && done < 1 && now - touched < AWAKE);
    if (visible && !document.hidden && busy) requestAnimationFrame(frame); else { running = false; frames = 0; }
  };
  const wake = () => { touched = performance.now(); if (!running && visible && plates[0] && ground) { running = true; last = touched - 16; requestAnimationFrame(frame); } };

  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); document.addEventListener('visibilitychange', wake);
  new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new IntersectionObserver(([e]) => { visible = e!.isIntersecting; root.toggleAttribute('data-off', !visible); wake(); }).observe(root);
  const control = (e: Event) => !!(e.target as Element).closest('a,button');
  pin.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = cv.getBoundingClientRect(); pointer = [e.clientX - r.left, e.clientY - r.top]; aim.toggleAttribute('data-on', !control(e)); wake(); });
  pin.addEventListener('pointerleave', () => { pointer = null; aim.removeAttribute('data-on'); wake(); });
  pin.addEventListener('click', (e) => {
    if (!root.dataset.live || cur > DRIVE || control(e)) return;
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / unit, y = (cyPx - (e.clientY - r.top)) / unit + travel, z = level(x, y), el = document.createElement('div'), prev = points[points.length - 1], n = `P${++count}`, note = document.createElement('small'); let seg: HTMLElement | undefined;
    note.textContent = `${(cfg.stops[siteAt(y)]!.elev + z).toFixed(2)} m`; el.className = 'shot-pt'; el.dataset.n = n; el.append(document.createElement('i'), n, note);
    if (prev && Math.hypot(prev.x - x, prev.y - y) < 16) { seg = document.createElement('div'); seg.className = 'shot-ln'; store.append(seg); const d = document.createElement('b'); d.textContent = `${Math.hypot(x - prev.x, y - prev.y, z - prev.z).toFixed(2)} m`; el.append(d); }
    store.append(el); points.push({ el, seg, x, y, z }); if (points.length > 14) { points.shift()!.el.remove(); points[0]!.seg?.remove(); points[0]!.seg = undefined; } wake();
  });
  dots.forEach((d, i) => d.addEventListener('click', () => { const p = i ? (([0, 1.45, 2.45, 3.45, 4.45, 5.4][i]! - START) / RUN) * DRIVE : 0.04; scrollTo({ top: root.getBoundingClientRect().top + scrollY + p * (root.offsetHeight - innerHeight), behavior: 'smooth' }); }));

  /* the logo file, as places for the points to fly to */
  const spots = gl.createBuffer()!, paints = gl.createBuffer()!;
  const target = async (theme: 'light' | 'dark') => {
    const bmp = await picture(cfg.logos[theme]), g = sheetOf(bmp.width, bmp.height); g.drawImage(bmp, 0, 0); const { data, width, height } = g.getImageData(0, 0, bmp.width, bmp.height); await rest();
    const on: number[] = []; for (let i = 3; i < data.length; i += 4) if (data[i]! > 110) on.push(i - 3);
    await rest();
    const xy = new Float32Array(many * 2), rgb = new Uint8Array(many * 4); let s = 91;
    for (let i = 0; i < many; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const o = on[(s >>> 4) % on.length]!, k = o / 4; s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      xy[i * 2] = (((k % width) + (s >>> 24) / 255) / width) * 2 - 1; xy[i * 2 + 1] = 1 - ((Math.floor(k / width) + ((s >>> 16) & 255) / 255) / height) * 2;
      rgb[i * 4] = data[o]!; rgb[i * 4 + 1] = data[o + 1]!; rgb[i * 4 + 2] = data[o + 2]!; rgb[i * 4 + 3] = 255; if (i % 60000 === 59999) await rest();
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, spots); gl.bufferData(gl.ARRAY_BUFFER, xy, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, paints); gl.bufferData(gl.ARRAY_BUFFER, rgb, gl.STATIC_DRAW); wake();
  };
  /* every point gets its place, colour and kind once, on the graphics card */
  const seed = async () => {
    many = strip ? 160000 : 480000;
    const s = await ready(make(NOTHING, SEED, [], ['oP', 'oC'])), draw = await ready(make(CLOUD, CLOUD_VS, ['aP', 'aC', 'aT', 'aL'])), bufs = [gl.createBuffer()!, gl.createBuffer()!], fb = gl.createTransformFeedback()!, none = gl.createVertexArray()!;
    const room = (b: WebGLBuffer, bytes: number) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, many * bytes, gl.STATIC_DRAW); };
    room(bufs[0]!, 16); room(bufs[1]!, 16); room(spots, 8); room(paints, 4); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.bindVertexArray(none); use(s); tex('tn', 0, noise); tex('tf', 10, soft); tex('tp', 1, plates[5]); tex('tq', 4, sheets[5]); tex('sa', 6, skins[3]); tex('sg', 9, body); u('hx', half); u('wy', (START + RUN - 5) * L);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, fb); bufs.forEach((b, i) => gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, i, b));
    gl.enable(gl.RASTERIZER_DISCARD); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, many); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD);
    bufs.forEach((_, i) => gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, i, null)); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    const all = gl.createVertexArray()!; gl.bindVertexArray(all);
    ([[bufs[0]!, 4, gl.FLOAT, false], [bufs[1]!, 4, gl.FLOAT, false], [spots, 2, gl.FLOAT, false], [paints, 4, gl.UNSIGNED_BYTE, true]] as const).forEach(([b, n, t, norm], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, norm, 0, 0); });
    use(draw); tex('tn', 0, noise); tex('tf', 10, soft); for (const k of [gl.SCISSOR_TEST, gl.DEPTH_TEST, gl.BLEND]) gl.enable(k); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.scissor(0, 0, 1, 1); gl.drawArrays(gl.POINTS, 0, many); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); // the first draw is the slow one: have it now, not in the middle of the scan
    gl.bindVertexArray(quad); await Promise.all(($$('[data-drone] img') as HTMLImageElement[]).map((i) => i.decode().catch(() => {}))); logoFor = shade(); await target(logoFor as 'light' | 'dark'); dotsArray = all; cloud = draw; root.dataset.points = String(many); wake();
  };

  // Start gently: one small job per task. Everything after the first site waits for the first sign of interest.
  const interest = new Promise<void>((r) => { if (scrollY > 0) r(); else for (const e of ['scroll', 'pointermove', 'touchstart', 'keydown']) addEventListener(e, () => r(), { once: true, passive: true }); });
  const relief = async (i: number) => { sheets[i] = await load(geos[i]!, true, (b) => { const g = sheetOf(240, 252), k = b.height / PANELS[i]!; g.drawImage(b, 0, 2 * k, b.width, k, 0, 0, 240, 252); levels[i] = g.getImageData(0, 0, 240, 252).data; }); wake(); };
  (async () => {
    const g = make(GROUND), sm = make(SOFT); await ready(g);
    // value noise lattice, seeded; each texel carries its four corners
    const S = 256, v = new Uint8Array(S * S), q = new Uint8Array(S * S * 4); let sd = 20477;
    for (let i = 0; i < v.length; i++) { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; v[i] = sd >>> 24; }
    for (let y = 0; y < S; y++) {
      const y1 = ((y + 1) & 255) * S;
      for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, x1 = (x + 1) & 255; q[i] = v[y * S + x]!; q[i + 1] = v[y * S + x1]!; q[i + 2] = v[y1 + x]!; q[i + 3] = v[y1 + x1]!; }
      if (y % 64 === 63) await rest();
    }
    noise = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, noise); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, q); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    const shape = (d: number[]) => { const a = gl.createVertexArray()!; gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return a; };
    quad = shape([-1, -1, 3, -1, -1, 3]); corners = shape([0, 0, 1, 0, 0, 1, 1, 1]);
    // the same noise in four octaves, 32 units across, repeats without a seam: drawn once into a texture
    await ready(sm); soft = gl.createTexture()!; gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, soft); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, 512, 512); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    const to = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, soft, 0); gl.viewport(0, 0, 512, 512); gl.bindVertexArray(quad); use(sm); tex('tn', 0, noise); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(to);
    plates[0] = await load(urls[0]!); ground = g; wake();
    await interest; $$('.pin img[loading=lazy]').forEach((i) => ((i as HTMLImageElement).loading = 'eager'));
    const pk = make(TRUCK, TRUCK_VS), wp = make(AIR); skins[0] = await load(cfg.skins[0]!); body = await load(cfg.truck, true); pickup = await ready(pk); wake();
    await relief(0); air = await ready(wp); wake();
    const left = new Set([1, 2, 3, 4, 5]);
    while (left.size) { // the site on screen first, then its neighbours
      const i = [...left].sort((p, q) => Math.abs(p + 0.5 - travel / L) - Math.abs(q + 0.5 - travel / L))[0]!, k = SKIN[i]!; left.delete(i);
      plates[i] = await load(urls[i]!); wake(); if (!skins[k]) skins[k] = await load(cfg.skins[k]!); await relief(i);
      if (i === 1) under = await load(cfg.under[strip ? 1 : 0]);
      if (i === 5) await seed();
      wake();
    }
    root.dataset.ready = '1';
  })().catch((e) => { console.error(e); fail(); });
}
