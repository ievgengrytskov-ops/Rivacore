/** Small WebGL2 toolbox for the scenes on the Construction Survey and Drone pages. */
export type Vec = readonly number[];
export function toolbox(cv: HTMLCanvasElement) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const rest = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms)), ext = gl.getExtension('KHR_parallel_shader_compile');
  let prog: WebGLProgram, loc = new Map<string, WebGLUniformLocation | null>();
  const at = (n: string) => { if (!loc.has(n)) loc.set(n, gl.getUniformLocation(prog, n)); return loc.get(n)!; };
  return {
    gl, rest,
    async program(vs: string, fs: string) {
      const p = gl.createProgram()!, parts = ([[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const).map(([t, src]) => { const x = gl.createShader(t)!; gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(p, x); return x; });
      gl.linkProgram(p);
      while (ext && !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)) await rest(40);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(parts.map((x) => gl.getShaderInfoLog(x)).join(' ') + gl.getProgramInfoLog(p));
      gl.useProgram((prog = p)); loc = new Map(); gl.bindVertexArray(gl.createVertexArray());
    },
    u: (n: string, ...v: number[]) => (v.length === 3 ? gl.uniform3f(at(n), v[0]!, v[1]!, v[2]!) : v.length === 2 ? gl.uniform2f(at(n), v[0]!, v[1]!) : gl.uniform1f(at(n), v[0]!)),
    i: (n: string, v: number) => gl.uniform1i(at(n), v),
    async texture(unit: number, url: string, grey = false) {
      const b = await createImageBitmap(await (await fetch(url)).blob()); await rest();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      if (grey) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, b); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
      b.close(); const w = grey ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, grey ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); if (!grey) gl.generateMipmap(gl.TEXTURE_2D);
      await rest();
    },
    /** Fits the canvas to its box; returns its size in pixels and the scale. */
    fit(max: number, limit: number) { const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(devicePixelRatio, max, Math.max(0.6, Math.sqrt(limit / Math.max(1, W * H)))), w = Math.round(W * d), h = Math.round(H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); return [w, h, d] as const; },
  };
}
/** Runs draw() while the element is on screen and something is going on; rests after 20 s without scroll, pointer or theme change. */
export function stage(el: HTMLElement, draw: (now: number, dt: number) => void, asleep = 20000) {
  let seen = false, on = false, last = 0, touched = 0;
  const frame = (now: number) => { draw(now, Math.min(0.1, Math.max(0.001, (now - last) / 1000))); last = now; if (seen && !document.hidden && now - touched < asleep) requestAnimationFrame(frame); else on = false; };
  const wake = () => { touched = performance.now(); if (!on && seen) { on = true; last = touched - 16; requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { seen = e!.isIntersecting; if (seen) wake(); }).observe(el);
  new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  for (const e of ['scroll', 'resize', 'pointermove'] as const) addEventListener(e, wake, { passive: true });
  document.addEventListener('visibilitychange', wake); return wake;
}
/** Starts a scene when its section comes within a screen of view. Nothing runs when the visitor prefers less motion. */
export function near(sel: string, start: (el: HTMLElement) => Promise<void>) {
  const el = document.querySelector<HTMLElement>(sel); if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(([e]) => { if (!e!.isIntersecting) return; io.disconnect(); start(el).then(() => (el.dataset.live = '1'), (err) => { console.error(err); el.dataset.off = '1'; }); }, { rootMargin: '100% 0px' }); io.observe(el);
}
/** For a scene right under the first screen: waits for the visitor's first move, so that it does not compete with the page itself. */
export function onFirstMove(start: () => void) {
  if (scrollY > 0) return start();
  const ev = ['scroll', 'pointermove', 'pointerdown', 'keydown', 'touchstart'] as const, go = () => { for (const e of ev) removeEventListener(e, go); start(); };
  for (const e of ev) addEventListener(e, go, { passive: true });
}
