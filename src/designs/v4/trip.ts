import { scene as sceneFS, STONES, VS, WEATHER } from './ground.glsl';
const L = 15, SCENES = 4, DRIVE = 0.8; // the last fifth of the scroll belongs to the drone scan
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function initTrip(root: HTMLElement) {
  const cv = root.querySelector('canvas')!, truck = root.querySelector<HTMLElement>('[data-truck]')!, drone = root.querySelector<HTMLElement>('[data-drone]')!;
  const titles = [...root.querySelectorAll<HTMLElement>('[data-title]')], dots = [...root.querySelectorAll<HTMLElement>('[data-dot]')];
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  const fail = () => document.documentElement.classList.add('no-gl');
  if (!gl) return fail();
  type Prog = { p: WebGLProgram; loc: Map<string, WebGLUniformLocation | null>; ok: boolean };
  const make = (fs: string): Prog => { const p = gl.createProgram()!; for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as const) { const x = gl.createShader(t)!; gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return { p, loc: new Map(), ok: false }; };
  const scenes: (Prog | undefined)[] = []; let stones: Prog, weather: Prog | undefined, active: Prog; const use = (p: Prog) => { active = p; gl.useProgram(p.p); };
  const u = (n: string, ...v: number[]) => { const m = active.loc; if (!m.has(n)) m.set(n, gl.getUniformLocation(active.p, n)); const l = m.get(n)!; if (v.length === 2) gl.uniform2f(l, v[0]!, v[1]!); else gl.uniform1f(l, v[0]!); };
  const tex = (unit: number, size: number, data: Uint8Array | null, filter: number) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter); return t; };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, small = innerWidth < 760;
  let quality = small ? 0.9 : 1, cur = -1, visible = true, running = false, last = 0, slow = 0, frames = 0;
  let pointer: [number, number] | null = null, lx = 3, ly = 0;
  const start = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // value noise lattice, seeded; each texel carries its four corners
    const N = 256, v = new Uint8Array(N * N), px4 = new Uint8Array(N * N * 4); let seed = 20477; for (let i = 0; i < v.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; v[i] = seed >>> 24; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, x1 = (x + 1) & 255, y1 = ((y + 1) & 255) * N; px4[i] = v[y * N + x]!; px4[i + 1] = v[y * N + x1]!; px4[i + 2] = v[y1 + x]!; px4[i + 3] = v[y1 + x1]!; }
    tex(0, N, px4, gl.NEAREST); const st = tex(1, 512, null, gl.LINEAR), fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, st, 0); gl.viewport(0, 0, 512, 512); use(stones); gl.uniform1i(gl.getUniformLocation(stones.p, 'tn'), 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0.1, 0.1, 0.1, 1);
    const target = () => { if (still) return 0.06; const r = root.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); };
    const frame = (now: number) => {
      const to = target(); if (cur < 0) cur = to; cur += (to - cur) * 0.14; if (Math.abs(to - cur) < 0.0002) cur = to;
      const W = cv.clientWidth, HH = cv.clientHeight, dpr = Math.min(devicePixelRatio, 1.25) * quality, tall = W / HH < 0.8;
      const w = Math.round(W * dpr), h = Math.round(HH * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
      const drive = Math.min(1, cur / DRIVE), scan = ss(0, 1, (cur - DRIVE) / (1 - DRIVE)), travel = L * (0.28 + drive * 3.27);
      const at = travel / L, scene = Math.min(SCENES - 1, Math.floor(at)), zoom = (tall ? 12.6 : 10) * (1 + scan * 0.35), cy = tall ? 0.6 : 0.49, unit = HH / zoom, hw = W / HH * zoom / 2;
      const lensOn = ss(1.02, 1.22, at) * (1 - ss(1.86, 2.02, at)), rain = ss(0.92, 1.2, at) * (1 - ss(1.8, 2.05, at)), snow = ss(1.92, 2.25, at) * (1 - ss(2.75, 3, at));
      const t = now / 1000, auto: [number, number] = tall ? [0.7 + Math.sin(t * 0.5) * 0.4, 3.3] : [Math.min(2.9, hw * 0.72) + Math.sin(t * 0.5) * 0.5, 0.7 + Math.sin(t * 0.33) * 1.5];
      const goal = pointer ? [(pointer[0] / W - 0.5) * 2 * hw, (1 - pointer[1] / HH - cy) * zoom] : auto; lx += (goal[0]! - lx) * 0.16; ly += (goal[1]! - ly) * 0.16;
      const px = tall ? -1.35 : Math.min(3.9, hw * 0.6), py = tall ? 3.75 : 1.7;
      gl.clear(gl.COLOR_BUFFER_BIT);
      const lo = (travel - cy * zoom - 2.6) / L, hi = (travel + (1 - cy) * zoom + 2.6) / L;
      scenes.forEach((p, i) => { if (!p?.ok || (i > 0 && hi < i) || (i < SCENES - 1 && lo > i + 1)) return; use(p); gl.uniform1i(gl.getUniformLocation(p.p, 'ts'), 1); u('res', w, h); u('travel', travel); u('zoom', zoom); u('cy', cy); u('scan', scan); u('draw', still ? 1 : ss(0.36, 0.8, at)); u('lens', lx, ly); u('lensOn', lensOn); u('pad', px, py); u('low', small ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); });
      if (weather?.ok && (rain > 0.01 || snow > 0.01)) { gl.enable(gl.BLEND); use(weather); u('res', w, h); u('time', t % 500); u('rain', rain); u('snow', snow); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); }
      const sway = Math.sin(travel * 1.7) * 0.5;
      truck.style.transform = `translate(${W / 2}px, ${(1 - cy) * HH}px) translate(-50%, -50%) rotate(${sway.toFixed(2)}deg)`; truck.style.height = `${5.7 * unit}px`; truck.style.setProperty('--snow', snow.toFixed(2)); truck.style.setProperty('--dim', (1 - rain * 0.22 - snow * 0.1 - scan * 0.12).toFixed(2));
      const up = ss(0, 0.35, scan); drone.style.opacity = String(ss(2.72, 2.95, at)); drone.toggleAttribute('data-fly', scan > 0); drone.style.height = `${(1.35 + up * (tall ? 0.7 : 1.5)) * unit * (1 + scan * 0.2)}px`; drone.style.setProperty('--up', up.toFixed(2));
      drone.style.transform = `translate(${W / 2 + px * unit}px, ${(1 - cy) * HH - py * unit - up * 14}px) translate(-50%, -50%)`;
      const intro = cur < 0.075; root.toggleAttribute('data-intro', intro); titles.forEach((e, i) => { const on = !intro && i === scene; e.toggleAttribute('data-on', on); e.inert = !on; }); dots.forEach((e, i) => (i === scene ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current')));
      root.dataset.live = '1';
      // keep it smooth on weak graphics: drop the canvas resolution when frames get long
      const dt = now - last; last = now; if (dt < 300 && ++frames > 4) { slow = slow * 0.9 + dt * 0.1; if (slow > 30 && quality > 0.5) { quality *= 0.85; slow = 16; frames = 0; } }
      if (visible && !still && !document.hidden && (cur !== to || lensOn > 0 || rain > 0 || snow > 0)) requestAnimationFrame(frame); else { running = false; frames = 0; }
    };
    const wake = () => { if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
    addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); document.addEventListener('visibilitychange', wake);
    new IntersectionObserver(([e]) => { visible = e!.isIntersecting; root.toggleAttribute('data-off', !visible); wake(); }).observe(root);
    root.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const r = cv.getBoundingClientRect(); pointer = [e.clientX - r.left, e.clientY - r.top]; } }); root.addEventListener('pointerleave', () => (pointer = null));
    dots.forEach((d, i) => d.addEventListener('click', () => { const goal = [0.11, 0.3, 0.52, 0.96][i]!; scrollTo({ top: root.offsetTop + goal * (root.offsetHeight - innerHeight), behavior: 'smooth' }); }));
    wake(); return wake;
  };
  // Start gently: one small job per task, compiled in the background when the browser can. Scenes 2-4 wait for the first sign of interest.
  const ext = gl.getExtension('KHR_parallel_shader_compile'), rest = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms));
  const ready = async (p: Prog) => { while (ext && !gl.getProgramParameter(p.p, ext.COMPLETION_STATUS_KHR)) await rest(40); await rest(); if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) throw new Error((gl.getAttachedShaders(p.p) ?? []).map((x) => gl.getShaderInfoLog(x)).join(' ')); await rest(); p.ok = true; return p; };
  const events = ['scroll', 'pointermove', 'touchstart', 'keydown'], interest = new Promise<void>((r) => { if (scrollY > 0) r(); else events.forEach((e) => addEventListener(e, () => r(), { once: true, passive: true })); });
  (async () => {
    stones = make(STONES); await rest(); scenes[0] = make(sceneFS(0)); await ready(stones); await ready(scenes[0]);
    const wake = start(); if (still) return;
    await interest; const later = [1, 2, 3].map((n) => (scenes[n] = make(sceneFS(n)))); weather = make(WEATHER);
    for (const p of [later[0]!, weather, later[1]!, later[2]!]) { await ready(p); wake(); }
    root.dataset.ready = '1';
  })().catch((e) => { console.error(e); fail(); });
}
