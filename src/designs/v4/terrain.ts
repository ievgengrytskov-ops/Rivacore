// Decorative point terrain. Draws only when something changes, never in a loop.
const VS = `attribute vec4 a;uniform mat4 m;uniform float scan,dpr,k;varying vec4 c;
void main(){vec4 p=m*vec4(a.xyz,1.);gl_Position=p;float h=clamp(a.y/1.5+.32,0.,1.);
vec3 lo=vec3(.16,.40,.60),mi=vec3(.24,.62,.73),hi=vec3(.88,.93,.80);
vec3 col=h<.5?mix(lo,mi,h*2.):mix(mi,hi,h*2.-1.);float d=scan-a.x;float done=smoothstep(-.02,.1,d);
float edge=exp(-abs(d)*9.);col=mix(vec3(.24,.33,.40),col,done);col=mix(col,vec3(1.),edge*.8);
float fog=clamp(1.75-p.w*.17,.12,1.);c=vec4(col,(mix(.30,.95,done)+edge)*fog);
gl_PointSize=(1.1+a.w*.8+edge*1.6+done*.5)*dpr*k*clamp(5.2/p.w,.55,2.6);}`;
const FS = `precision mediump float;varying vec4 c;void main(){vec2 q=gl_PointCoord-.5;if(dot(q,q)>.25)discard;gl_FragColor=vec4(c.rgb*c.a,c.a);}`;

const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const height = (x: number, z: number) => { let h = 0, f = 0.55, a = 1; for (let o = 0; o < 5; o++) { h += (noise(x * f + 40, z * f + 17) - 0.5) * a; f *= 2.05; a *= 0.47; }
  const river = Math.abs(z - 0.4 - Math.sin(x * 0.8) * 0.75); return h * 1.55 - 0.42 * Math.exp(-river * river * 9) ; };
type M = number[];
const mul = (a: M, b: M): M => { const o: M = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r]! * b[c * 4 + k]!; o.push(s); } return o; };
const look = (e: M, t: M): M => { const n = (v: M) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, X = (a: M, b: M) => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!], d = (a: M, b: M) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  const z = n([e[0]! - t[0]!, e[1]! - t[1]!, e[2]! - t[2]!]), x = n(X([0, 1, 0], z)), y = X(z, x); return [x[0]!, y[0]!, z[0]!, 0, x[1]!, y[1]!, z[1]!, 0, x[2]!, y[2]!, z[2]!, 0, -d(x, e), -d(y, e), -d(z, e), 1]; };
const persp = (f: number, a: number): M => { const t = 1 / Math.tan(f / 2), n = 0.1, r = 40; return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0]; };

export function initTerrain(stage: HTMLElement) {
  const cv = stage.querySelector('canvas')!, drone = stage.querySelector<HTMLElement>('[data-drone]')!, fan = stage.querySelector<SVGPolygonElement>('[data-fan]')!;
  const gl = cv.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) { document.documentElement.classList.add('no-gl'); return; }
  const small = innerWidth < 760, nx = small ? 210 : 340, nz = small ? 130 : 190, W = 11, D = 6.4;
  const data = new Float32Array(nx * nz * 4); let o = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (i / nx - 0.5) * W + (hash(i, j) - 0.5) * 0.04, z = (j / nz - 0.5) * D + (hash(j, i + 9) - 0.5) * 0.04; data[o++] = x; data[o++] = height(x, z); data[o++] = z; data[o++] = hash(i + 3, j + 5); }
  const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(pr, n); const um = u('m'), us = u('scan'), ud = u('dpr'), uk = u('k');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let queued = false;
  const draw = () => {
    queued = false;
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio, small ? 1.5 : 2);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    gl.viewport(0, 0, cv.width, cv.height);
    const r = stage.getBoundingClientRect(), t = still ? 0.45 : Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    const tall = w / h < 0.8, scan = (tall ? -0.2 : 1.75) + t * (tall ? 1.8 : 1.9), ang = -0.34 + t * 0.62, dist = (tall ? 6.4 : 5.1) - t * 0.8;
    const cx = tall ? -0.3 + t * 1.5 : t * 1.9;
    const mvp = mul(persp(0.82, w / h), look([cx + Math.sin(ang) * dist, 2.1 + t * 1.7, Math.cos(ang) * dist], [cx, tall ? 1.15 : 0.1, 0]));
    gl.uniformMatrix4fv(um, false, mvp); gl.uniform1f(us, scan); gl.uniform1f(ud, dpr); gl.uniform1f(uk, small ? 1.15 : 1);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, nx * nz);
    const P = (x: number, y: number, z: number) => { const v = [0, 1, 2, 3].map((i) => mvp[i]! * x + mvp[4 + i]! * y + mvp[8 + i]! * z + mvp[12 + i]!); return [(v[0]! / v[3]! * 0.5 + 0.5) * w, (0.5 - v[1]! / v[3]! * 0.5) * h] as const; };
    const top = P(scan, 1.55, -0.3), a = P(scan, height(scan, -1.7), -1.7), b = P(scan, height(scan, 1.3), 1.3);
    drone.style.transform = `translate(${top[0].toFixed(1)}px, ${top[1].toFixed(1)}px) translate(-50%, -62%)`;
    fan.setAttribute('points', `${top.map((n) => n.toFixed(1))} ${a.map((n) => n.toFixed(1))} ${b.map((n) => n.toFixed(1))}`);
    stage.dataset.live = '1';
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', () => { if (stage.getBoundingClientRect().bottom > -50) ask(); }, { passive: true }); addEventListener('resize', ask); draw();
}
