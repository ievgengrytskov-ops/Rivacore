import { toolbox, stage } from './gl';
// One rendered place seen through three sensors: photo, laser points, surface temperature. Scrolling wipes from one to the next.
const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;
const FS = `#version 300 es
precision highp float;precision highp int;out vec4 o;uniform sampler2D plate,geo,skin,rig;uniform vec2 res,mid,tilt;uniform float span,time,wipe,dpr;uniform vec3 back;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float sh(float k,vec2 w){vec2 u=vec2(w.x/20.+.5,clamp(1.-(w.y+3.)/21.,.002,.998));return texture(geo,vec2(u.x,(u.y+k)/3.)).r;}
vec2 tq(vec2 w){return vec2((w.x+1.9)/5.2,(3.45-(w.y-7.5))/7.4);}
float tr(float k,vec2 q){q=clamp(q,vec2(.002),vec2(.998));return texture(rig,vec2((mod(k,2.)+q.x)*.5,(floor(k*.5)+q.y)*.25)).r;}
float body(vec2 w){vec2 q=tq(w);return q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.?smoothstep(.4,.6,tr(7.,q)):0.;}
float high(vec2 w){return mix(sh(2.,w)*5.-1.5,tr(2.,tq(w))*2.6,body(w));}
vec3 heat(float t){return t<.4?mix(vec3(.02,.03,.05),vec3(.42,.07,.05),t/.4):t<.72?mix(vec3(.42,.07,.05),vec3(.95,.45,.08),(t-.4)/.32):mix(vec3(.95,.45,.08),vec3(1.,.97,.82),(t-.72)/.28);}
vec3 ramp(float t){return t<.5?mix(vec3(.10,.30,.46),vec3(.25,.66,.78),t*2.):mix(vec3(.25,.66,.78),vec3(.93,.97,.86),t*2.-1.);}
void main(){
 vec2 f=gl_FragCoord.xy,p=(f/res-.5)*vec2(span*res.x/res.y,span);vec2 w=p+mid;for(int i=0;i<4;i++)w=p+mid+tilt*high(w);
 float x=f.x/res.x+(f.y/res.y-.5)*.12,s1=wipe*1.24-.12,s2=(wipe-1.)*1.24-.12;int m=x<s2?2:x<s1?1:0;vec3 c;
 vec2 q=tq(w);float b=body(w);
 if(m==0){c=texture(plate,vec2(w.x/20.+.5,1.-(w.y+3.)/21.)).rgb*1.12;vec4 t=texture(skin,q);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)c=mix(c,t.rgb/max(t.a,.01),t.a);
  float n=mod(floor(time*.9),12.),r=floor(n/4.),k=mod(n,4.);if(mod(r,2.)>.5)k=3.-k;vec2 fc=vec2((k-1.5)*3.6,7.5+(r-1.)*4.6),d=abs(w-fc)-vec2(3.1,3.3);float e=max(d.x,d.y),px=span/res.y*dpr;
  for(int i=0;i<12;i++){vec2 g=vec2((float(i%4)-1.5)*3.6,7.5+(float(i/4)-1.)*4.6),a=abs(w-g);float cr=min(max(a.x-.22,a.y),max(a.x,a.y-.22));c=mix(c,vec3(1),smoothstep(px*1.3,px*.4,cr)*.75);}
  c*=mix(1.,.72,smoothstep(0.,.05,e));c=mix(c,vec3(1),smoothstep(px*1.6,px*.6,abs(e))*.9);c+=.35*exp(-fract(time*.9)*9.)*step(e,0.);}
 else if(m==1){float g=.085;vec2 id=floor(w/g),j=vec2(hs(id),hs(id+37.)),z=(id+.25+j*.5)*g;float h=high(z),bb=body(z);vec2 nn=mix(vec2(sh(0.,z),sh(1.,z)),vec2(tr(0.,tq(z)),tr(1.,tq(z))),bb)*2.-1.;
  float l=clamp(.62+dot(nn,vec2(-.5,.55))*1.1,.16,1.5),d=length(w-z);vec3 k=ramp(clamp((h+.75)/2.5,0.,1.))*l*1.45;c=mix(vec3(.020,.045,.07),k,smoothstep(.046,.022,d)*step(.06,hs(id+91.)));
  c+=ramp(.6)*.5*exp(-abs(fract(w.y/14.-time*.22)-.5)*60.)*smoothstep(.052,.026,d);}
 else{vec3 a=texture(plate,vec2(w.x/20.+.5,1.-(w.y+3.)/21.)).rgb;float h=high(w),t=.06+dot(a,vec3(.3,.5,.2))*.62-max(0.,h-.4)*.10;
  float ln=abs(w.y-4.1-.6*sin(w.x*.35));t+=.26*exp(-ln*ln*3.2);// something warm below the surface
  if(b>0.){vec2 v=q*vec2(5.2,7.4);v=vec2(v.x-1.9,3.45-v.y);float e=exp(-dot((v-vec2(0.,2.1))*vec2(.9,.75),(v-vec2(0.,2.1))*vec2(.9,.75))*1.1),n1=tr(1.,q)-.5;t=mix(t,.36+n1*.16+e*.62-tr(3.,q)*.14,b);}
  c=heat(clamp(t+(hs(floor(f/dpr/1.5)+floor(time*8.))-.5)*.025,0.,1.));}
 float line=min(abs(x-s1),abs(x-s2))*res.x/dpr;c+=vec3(.55,.85,1.)*(smoothstep(2.,.8,line)+.32*exp(-line*.045));
 o=vec4(c,1.);}`;
export async function initSensors(root: HTMLElement) {
  const cv = root.querySelector('canvas')!, box = cv.parentElement!, drone = root.querySelector<HTMLElement>('[data-drone]')!, parts = [...root.querySelectorAll<HTMLElement>('[data-mode]')], g = toolbox(cv);
  if (!g) throw new Error('no WebGL2');
  const { gl, u, i } = g, { plate, geo, skin, rig } = box.dataset as Record<string, string>;
  await g.program(VS, FS);
  await Promise.all([g.texture(0, plate!), g.texture(1, geo!, true), g.texture(2, skin!), g.texture(3, rig!, true)]);
  i('plate', 0); i('geo', 1); i('skin', 2); i('rig', 3);
  let mx = 0, my = 0, px = 0, py = 0, wipe = -1, t = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; } }, { passive: true });
  stage(root, (_, dt) => {
    const top = innerWidth <= 900 ? cv.clientHeight : 0, view = innerHeight - 64 - top; let aim = 0; // each text brings its own sensor while it comes up
    for (const e of parts.slice(1)) { const y = (e.getBoundingClientRect().top - top) / view; aim += Math.min(1, Math.max(0, (0.95 - y) / 0.6)); }
    wipe = wipe < 0 ? aim : wipe + (aim - wipe) * Math.min(1, dt * 9); if (Math.abs(aim - wipe) < 0.001) wipe = aim;
    const [w, h, dpr] = g.fit(1.5, 1.8e6), span = Math.min(17, (19 * h) / w); t += dt; mx += (px - mx) * 0.06; my += (py - my) * 0.06;
    u('res', w, h); u('mid', 0, 7.5 + (wipe - 1) * 0.6); u('tilt', -mx * 0.22, my * 0.22); u('span', span); u('time', t); u('wipe', wipe); u('dpr', dpr); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const k = wipe % 1, on = k > 0.02 && k < 0.98, x = k * 1.24 - 0.12; // the drone rides on the edge between two sensors
    drone.style.opacity = on ? '1' : '0'; drone.style.transform = `translate(${x * box.clientWidth}px, ${box.clientHeight * (0.5 + Math.sin(t * 1.7) * 0.008)}px) translate(-50%, -50%) rotate(${(1 - k) * 4}deg)`;
  });
}
