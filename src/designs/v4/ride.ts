import { GROUND, VS, WEATHER } from './shaders';
import type { Stop } from '../../data/ride';

const L = 15, N = 6, START = 0.32, RUN = 5.18; // metres per site, sites, first and total distance in sites
const DRIVE = 0.8, SCAN = 0.93; // shares of the scroll: drive, drone scan, closing logo
const PAD = 9.4 + 5 * L; // the landing pad on the last plate
const GAIN = [1.12, 1.4, 1.35, 1.12, 1.6, 1.5]; // exposure of each site
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
interface Cfg { stops: Stop[]; wide: string[]; tall: string[]; under: [string, string]; hints: { point: string; lens: string; scan: string }; lines: { id: string; name: string; colour: string }[] }
type Prog = { p: WebGLProgram; loc: Map<string, WebGLUniformLocation | null> };
/** Distance to each buried line on site 2; the same curves were used to render the plate and the view below it. */
const LINES: Record<string, (x: number, y: number) => number> = {
  electric: (x, y) => y - 4.1 - 0.35 * Math.sin(x * 0.5), water: (x, y) => y - 11.3 + x * 0.12, comms: (x, y) => y - 7.6 - 0.22 * x,
  gas: (x, y) => x - 2.75 - 0.15 * Math.sin(y * 0.6), sewer: (x, y) => x + 2.85 + 0.1 * Math.sin(y * 0.4),
};
const dms = (v: number, p: string, n: string) => { const t = Math.round(Math.abs(v) * 36000) / 10, d = Math.floor(t / 3600), m = Math.floor((t - d * 3600) / 60), s = t - d * 3600 - m * 60; return `${d}°${String(m).padStart(2, '0')}′${s.toFixed(1).padStart(4, '0')}″ ${v < 0 ? n : p}`; };

export function initRide(root: HTMLElement) {
  const $ = (s: string) => root.querySelector<HTMLElement>(s)!, $$ = (s: string) => [...root.querySelectorAll<HTMLElement>(s)];
  const cfg: Cfg = JSON.parse($('[data-cfg]').textContent!);
  const cv = root.querySelector('canvas')!, truck = $('[data-truck]'), skins = $$('[data-skin]'), drone = $('[data-drone]'), shadow = $('[data-shadow]'), titles = $$('[data-title]'), dots = $$('[data-dot]'), dial = $('[data-dial]'), ticks = $$('[data-tick]'), aim = $('[data-aim]'), hint = $('[data-hint]'), end = $('[data-end]'), store = $('[data-points]');
  const out: Record<string, HTMLElement> = Object.fromEntries($$('[data-o]').map((e) => [e.dataset.o!, e]));
  const fail = () => document.documentElement.classList.add('no-gl');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return fail();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, upright = () => innerWidth / innerHeight < 0.8, strip = upright(), half = strip ? 5 : 10, urls = strip ? cfg.tall : cfg.wide; // half: metres of ground each side of the road centre
  let tall = strip;

  /* small WebGL helpers */
  const make = (fs: string): Prog => {
    const p = gl.createProgram()!;
    for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as const) { const x = gl.createShader(t)!; gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(p, x); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return { p, loc: new Map() };
  };
  let active: Prog;
  const use = (p: Prog) => { active = p; gl.useProgram(p.p); };
  const at = (n: string) => { const m = active.loc; if (!m.has(n)) m.set(n, gl.getUniformLocation(active.p, n)); return m.get(n)!; };
  const u = (n: string, ...v: number[]) => (v.length === 2 ? gl.uniform2f(at(n), v[0]!, v[1]!) : gl.uniform1f(at(n), v[0]!));
  const rest = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms)), ext = gl.getExtension('KHR_parallel_shader_compile');
  const ready = async (p: Prog) => {
    while (ext && !gl.getProgramParameter(p.p, ext.COMPLETION_STATUS_KHR)) await rest(40);
    await rest();
    if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) throw new Error((gl.getAttachedShaders(p.p) ?? []).map((x) => gl.getShaderInfoLog(x)).join(' '));
    await rest();
  };
  const load = async (url: string) => {
    const bmp = await createImageBitmap(await (await fetch(url)).blob()); await rest();
    const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp); bmp.close(); await rest();
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); /* until the next site has loaded, the last one goes on */ gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };

  const plates: (WebGLTexture | undefined)[] = [];
  let under: WebGLTexture | undefined, ground: Prog | undefined, weather: Prog | undefined;
  let quality = 1, cur = -1, visible = true, running = false, last = 0, slow = 0, frames = 0, moved = false, written = 0, count = 0;
  let pointer: [number, number] | null = null, lx = 3, ly = 0, unit = 90, cyPx = 0, travel = 0;
  const points: { el: HTMLElement; x: number; y: number }[] = [];
  const set = (k: string, v: string) => { const e = out[k]!; if (e.textContent !== v) e.textContent = v; };

  let lift = '';
  const frame = (now: number) => {
    if (!ground) return;
    const r = root.getBoundingClientRect(), to = still ? 0 : Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    const low = `${Math.max(0, Math.round(r.top))}px`; if (low !== lift) pin.style.setProperty('--lift', (lift = low)); // the strip above the preview pushes the scene down
    if (cur < 0) cur = to;
    cur += (to - cur) * 0.13; if (Math.abs(to - cur) < 0.0001) cur = to;
    tall = upright();
    const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(devicePixelRatio, tall ? 1.6 : 1.5) * quality, w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    const drive = Math.min(1, cur / DRIVE), scan = ss(0, 1, (cur - DRIVE) / (SCAN - DRIVE)), white = ss(0, 1, (cur - SCAN - 0.005) / 0.045);
    const zoom = (tall ? 12.6 : Math.min(10, (19.6 * H) / W)) * (1 + scan * (tall || W / H < 1.9 ? 0.2 : 0)), cy = tall ? 0.6 : 0.5, hw = ((W / H) * zoom) / 2;
    travel = L * (START + drive * RUN); unit = H / zoom; cyPx = (1 - cy) * H;
    const pos = travel / L, stop = Math.min(N - 1, Math.floor(pos)), t = now / 1000;
    const near = (i: number) => (i ? ss(i - 0.12, i + 0.12, pos) : 1) * (i === N - 1 ? 1 : 1 - ss(i + 0.88, i + 1.12, pos));
    const rain = near(1), storm = near(3), flurry = near(2) * 0.4, night = near(2) * 0.55 + storm * 0.8 + rain * 0.25, lensOn = under ? ss(1.1, 1.24, pos) * (1 - ss(1.8, 1.95, pos)) : 0;
    const blink = still ? 0 : Math.max(0, Math.sin(t * 7.5)) ** 3;
    const auto = tall ? [1.75 + Math.sin(t * 0.5) * 0.25, 1.7 + Math.sin(t * 0.33) * 0.5] : [Math.min(3.1, hw * 0.66) + Math.sin(t * 0.5) * 0.6, 0.5 + Math.sin(t * 0.33) * 1.6];
    const goal = pointer && !tall ? [(pointer[0] / W - 0.5) * 2 * hw, (1 - pointer[1] / H - cy) * zoom] : auto; lx += (goal[0]! - lx) * 0.2; ly += (goal[1]! - ly) * 0.2;

    /* ground */
    const up = ss(0, 0.3, scan), px = tall ? -1.4 : 4.2, padY = PAD - travel, py = lerp(padY, padY + (tall ? 0 : 0.6), up);
    let lo = Math.max(0, Math.min(N - 1, Math.floor((travel - cy * zoom - 2.4) / L))); while (lo > 0 && !plates[lo]) lo--;
    const hi = Math.min(N - 1, lo + 1), a1 = plates[lo]!, b1 = plates[hi];
    use(ground);
    [a1, b1 ?? a1, under ?? a1].forEach((x, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
    gl.uniform1i(at('tn'), 0); gl.uniform1i(at('ta'), 1); gl.uniform1i(at('tb'), 2); gl.uniform1i(at('tu'), 3);
    u('haveB', hi > lo && b1 ? 1 : 0); u('base', lo); u('ga', GAIN[lo]!); u('gb', GAIN[hi]!); u('hx', half); u('res', w, h); u('travel', travel); u('time', t % 600); u('zoom', zoom); u('cy', cy); u('scan', scan); u('draw', still ? 1 : ss(0.36, 0.72, pos)); u('lens', lx, ly); u('lensOn', lensOn); u('pad', px, py); u('beacon', blink); u('night', night); u('white', white);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (weather && rain + storm + flurry > 0.01 && white < 0.5) { gl.enable(gl.BLEND); use(weather); gl.uniform1i(at('tn'), 0); u('res', w, h); u('time', t % 600); u('rain', rain); u('snow', Math.max(storm, flurry)); u('ty', travel / zoom); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); }

    /* pickup: four renders of the same model in different light */
    const sway = Math.sin(travel * 1.3) * 0.35 + (cur !== to ? Math.sin(t * 23) * 0.05 : 0), gone = ss(0.55, 1, scan);
    truck.style.transform = `translate(${W / 2}px, ${cyPx}px) scale(${(1 - gone * 0.28).toFixed(3)}) rotate(${sway.toFixed(3)}deg)`; truck.style.opacity = String(1 - gone);
    truck.style.setProperty('--u', `${unit}px`); truck.style.setProperty('--b', blink.toFixed(2)); truck.style.setProperty('--n', (0.25 + night).toFixed(2));
    const light = [1, Math.max(rain, near(2)), storm, Math.max(near(4), near(5))]; skins.forEach((e, i) => (e.style.opacity = light[i]!.toFixed(3)));

    /* drone and its shadow */
    const size = (1.25 + up * (tall ? 0.7 : 1.7)) * unit, dx = W / 2 + px * unit, dy = cyPx - py * unit, seen = 1 - white, hov = up * Math.sin(t * 1.4) * 5;
    drone.style.opacity = String(seen); shadow.style.opacity = String(seen * 0.45); drone.style.width = `${size}px`; shadow.style.width = `${size * 0.96}px`; drone.toggleAttribute('data-fly', scan > 0.002);
    drone.style.transform = `translate(${dx}px, ${dy + hov}px) translate(-50%, -50%) rotate(${(up * Math.sin(t * 0.8) * 2).toFixed(2)}deg)`; shadow.style.transform = `translate(${dx + 5 + up * unit * 0.95}px, ${dy + 4 + up * unit * 0.6}px) translate(-50%, -50%)`;

    /* instruments */
    const intro = cur < 0.03, closing = white > 0.35;
    root.toggleAttribute('data-intro', intro || still); root.toggleAttribute('data-closing', closing); end.inert = !closing;
    titles.forEach((e) => { const on = !intro && !still && scan < 0.8 && e.dataset.title!.split(',').includes(String(stop)); e.toggleAttribute('data-on', on); e.inert = !on; });
    dots.forEach((e, i) => (i === stop ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current')));
    const f = Math.min(0.999, pos - stop), s0 = cfg.stops[stop]!, s1 = cfg.stops[Math.min(N - 1, stop + 1)]!, mixed = ss(0.8, 1, f), turn = ((s1.heading - s0.heading + 540) % 360) - 180, hd = (s0.heading + turn * mixed + sway * 3 + 360) % 360;
    dial.setAttribute('transform', `rotate(${(-hd).toFixed(2)})`);
    if (now - written > 60) {
      written = now; const m = (pos % 1) * L, tp = Math.round(lerp(s0.temp, s1.temp, mixed)), rad = (hd * Math.PI) / 180;
      set('lat', dms(s0.lat + (m * Math.cos(rad)) / 111320, 'N', 'S')); set('lon', dms(s0.lon + (m * Math.sin(rad)) / 71500, 'E', 'W')); set('elev', `${(s0.elev + Math.sin(travel * 0.7) * 0.42 + Math.sin(travel * 0.23) * 0.6).toFixed(2)} m`); set('area', s0.area);
      set('temp', `${tp > 0 ? '+' : tp < 0 ? '−' : ''}${Math.abs(tp)}°`); set('sky', s0.sky); set('wind', String(Math.max(0, Math.round(lerp(s0.wind, s1.wind, mixed) + Math.sin(t * 0.9) * 2)))); set('head', `${String(Math.round(hd) % 360).padStart(3, '0')}°`);
      const h1 = stop === 1 ? cfg.hints.lens : stop === N - 1 ? cfg.hints.scan : cfg.hints.point; if (hint.textContent !== h1) hint.textContent = h1;
    }
    const first = Math.ceil((travel - cy * zoom) / 2) * 2;
    if (!tall) ticks.forEach((e, i) => { const m = first + i * 2, y = cyPx - (m - travel) * unit, l = `0+${String(m).padStart(3, '0')}`; e.style.transform = `translate(${W / 2 - 2.3 * unit}px, ${y}px)`; if (e.textContent !== l) e.textContent = l; e.style.opacity = String((1 - ss(0, 0.2, scan)) * ss(60, 130, y) * ss(H - 60, H - 140, y)); });
    for (const q of points) q.el.style.transform = `translate(${W / 2 + q.x * unit}px, ${cyPx - (q.y - travel) * unit}px)`;
    if (pointer && !tall) {
      aim.style.transform = `translate(${pointer[0]}px, ${pointer[1]}px)`; const inLens = lensOn > 0.6; aim.toggleAttribute('data-lens', inLens);
      if (inLens) { const best = cfg.lines.map((l) => ({ l, d: Math.abs(LINES[l.id]!(lx, ly + travel - L)) })).sort((p, q) => p.d - q.d)[0]!; set('near', best.l.name); aim.style.setProperty('--near', best.l.colour); set('off', `${best.d.toFixed(2)} m`); }
    }
    root.dataset.live = '1';

    /* keep it smooth on weak graphics: drop the canvas resolution when frames get long */
    const dt = now - last; last = now;
    if (dt < 300 && ++frames > 4) { slow = slow * 0.9 + dt * 0.1; if (slow > 28 && quality > 0.55) { quality *= 0.86; slow = 16; frames = 0; } }
    const busy = cur !== to || moved || (white < 1 && rain + storm + flurry + scan + night > 0.01) || (lensOn > 0 && white < 1); moved = false;
    if (visible && !still && !document.hidden && busy) requestAnimationFrame(frame); else { running = false; frames = 0; }
  };
  const wake = () => { if (!running && visible && plates[0] && ground) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); document.addEventListener('visibilitychange', wake);
  new IntersectionObserver(([e]) => { visible = e!.isIntersecting; root.toggleAttribute('data-off', !visible); wake(); }).observe(root);
  const pin = cv.parentElement!, control = (e: Event) => !!(e.target as Element).closest('a,button');
  pin.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = cv.getBoundingClientRect(); pointer = [e.clientX - r.left, e.clientY - r.top]; aim.toggleAttribute('data-on', !control(e) && !still); moved = true; wake(); });
  pin.addEventListener('pointerleave', () => { pointer = null; aim.removeAttribute('data-on'); });
  pin.addEventListener('click', (e) => {
    if (still || !root.dataset.live || root.hasAttribute('data-closing') || control(e)) return;
    const r = cv.getBoundingClientRect(), el = document.createElement('div'); el.className = 'shot-pt'; el.append(document.createElement('i'), `P${++count}`); store.append(el);
    points.push({ el, x: (e.clientX - r.left - r.width / 2) / unit, y: (cyPx - (e.clientY - r.top)) / unit + travel }); if (points.length > 14) points.shift()!.el.remove(); moved = true; wake();
  });
  dots.forEach((d, i) => d.addEventListener('click', () => { const p = i ? (([0, 1.45, 2.45, 3.45, 4.45, 5.4][i]! - START) / RUN) * DRIVE : 0.05; scrollTo({ top: root.getBoundingClientRect().top + scrollY + p * (root.offsetHeight - innerHeight), behavior: 'smooth' }); }));

  // Start gently: one small job per task. Everything after the first site waits for the first sign of interest.
  const interest = new Promise<void>((r) => { if (scrollY > 0) r(); else for (const e of ['scroll', 'pointermove', 'touchstart', 'keydown']) addEventListener(e, () => r(), { once: true, passive: true }); });
  (async () => {
    const g = make(GROUND); await ready(g);
    // value noise lattice, seeded; each texel carries its four corners
    const S = 256, v = new Uint8Array(S * S), q = new Uint8Array(S * S * 4); let seed = 20477;
    for (let i = 0; i < v.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; v[i] = seed >>> 24; }
    for (let y = 0; y < S; y++) {
      const y1 = ((y + 1) & 255) * S;
      for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, x1 = (x + 1) & 255; q[i] = v[y * S + x]!; q[i + 1] = v[y * S + x1]!; q[i + 2] = v[y1 + x]!; q[i + 3] = v[y1 + x1]!; }
      if (y % 64 === 63) await rest();
    }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, q); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    plates[0] = await load(urls[0]!); ground = g; wake();
    if (still) return;
    await interest; $$('.pin img[loading=lazy]').forEach((i) => ((i as HTMLImageElement).loading = 'eager'));
    const wp = make(WEATHER), left = new Set([1, 2, 3, 4, 5]);
    while (left.size) { // the site on screen first, then its neighbours
      const i = [...left].sort((p, q) => Math.abs(p + 0.5 - travel / L) - Math.abs(q + 0.5 - travel / L))[0]!; left.delete(i);
      plates[i] = await load(urls[i]!); moved = true; wake();
      if (!weather) { await ready(wp); weather = wp; moved = true; wake(); }
      if (i === 1) { under = await load(cfg.under[strip ? 1 : 0]); moved = true; wake(); }
    }
    root.dataset.ready = '1';
  })().catch((e) => { console.error(e); fail(); });
}
