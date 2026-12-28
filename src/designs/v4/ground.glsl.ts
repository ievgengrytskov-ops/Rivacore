// Everything on the ground is procedural: no stock or generated photos. Units: the screen is about 10 units high.
export const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
// One small program per scene: a single big one took 40 s to compile on Windows.
export const scene = (n: number) => `#version 300 es
#define SCN ${n}
precision highp float;out vec4 o;uniform sampler2D tn,ts;
uniform vec2 res,lens,pad;uniform float travel,zoom,cy,scan,draw,lensOn,low;
const float L=15.;
float hs(vec2 p){p=fract(p*vec2(.1031,.1030)+.07);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float ns(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);vec4 c=texelFetch(tn,i&255,0);return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
vec2 stone(vec2 p){return textureLod(ts,p/16.,0.).xy;}
float box(vec2 p,vec2 c,vec2 b){vec2 d=abs(p-c)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float rut(float x){float d=abs(x)-.86;return exp(-d*d*30.);}
float tread(vec2 w){float d=abs(w.x)-.86;return smoothstep(.2,.14,abs(d))*smoothstep(.25,.6,abs(sin(w.y*13.+abs(d)*14.)));}
float H(vec2 w){
 if(SCN==0){float h=fb(w*.8)*.7+fb(w*4.3)*.2;if(low<.5)h+=stone(w*3.2).x*.055;return h-rut(w.x)*.13+tread(w)*.028;}
 if(SCN==1)return ns(w*26.)*.018+ns(w*11.)*.012+fb(w*.45)*.12;
 if(SCN==2){float a=fb(vec2(w.x*.75+w.y*.3,w.y*.3-w.x*.12))*.62+fb(vec2(w.x*3.+w.y*1.4,w.y*1.1))*.045+ns(w*22.)*.012;return a-rut(w.x)*.17+tread(w)*.045;}
 float t=smoothstep(2.1,1.35,abs(w.x)+.5*(ns(w*1.6)-.5));float g=fb(w*1.)*.75+fb(w*6.)*.3+ns(w*24.)*.05;float r=fb(w*3.)*.18+(low<.5?stone(w*4.5).x*.045:0.);return mix(g,r,t)-rut(w.x)*.1*t;}
vec3 pipe(float d,float r,vec3 c){float z=sqrt(max(0.,1.-d*d/(r*r)));return c*(.25+.85*z)+pow(max(0.,1.-abs(d/r+.35)*2.2),3.)*.35;}
float util(vec2 w,float X,float y,out vec3 c){ // legend colours: red electric, yellow gas, orange communication, blue water, green sewer
 float b=1e3,d;c=vec3(0);
 d=abs(y-4.1-.35*sin(X*.5));if(d<.21||d<b){b=d;c=vec3(.82,.04,.06);}
 d=abs(y-11.3+X*.12);if(d<.21||d<b){b=d;c=vec3(.16,.56,.88);}
 d=abs(y-7.6-.22*X);if(d<.21||d<b){b=d;c=vec3(.98,.36,.01);}
 d=abs(w.x-2.75-.15*sin(y*.6));if(d<.21||d<b){b=d;c=vec3(1.,.84,.04);}
 d=abs(w.x+2.85+.1*sin(y*.4));if(d<.21||d<b){b=d;c=vec3(.12,.64,.36);}
 return b;}
void main(){
 float hw=res.x/res.y*zoom*.5;vec2 p=vec2((gl_FragCoord.x/res.x-.5)*2.*hw,(gl_FragCoord.y/res.y-cy)*zoom);vec2 w=vec2(p.x,p.y+travel);
 float yb=w.y+(fb(vec2(w.x*.55,w.y*.35))-.47)*3.4+(ns(w*5.)-.5)*.35;if(clamp(int(floor(yb/L)),0,3)!=SCN)discard;float y=w.y-float(SCN)*L;
 float sh=max(0.,5.4-hw)*.62;vec2 q=vec2(w.x+sign(w.x)*sh,y); // objects move inwards on narrow screens
 float e=.022;float h=H(w);vec3 n=normalize(vec3(h-H(w+vec2(e,0)),h-H(w+vec2(0,e)),e*(SCN==1?1.6:.95)));
 vec3 l=normalize(SCN==0?vec3(-.75,.45,.62):SCN==1?vec3(-.4,.6,.75):SCN==2?vec3(-.7,.5,.5):vec3(-.8,.35,.5));
 vec3 sun=SCN==0?vec3(1.25,1.02,.76):SCN==1?vec3(.72,.82,.95):SCN==2?vec3(.86,.95,1.12):vec3(1.35,1.06,.7),amb=SCN==0?vec3(.2,.2,.24):SCN==1?vec3(.2,.24,.3):SCN==2?vec3(.2,.29,.46):vec3(.15,.19,.2);
 vec3 c;float spec=0.;float v=fb(w*2.1);
 if(SCN==0){c=mix(vec3(.36,.27,.19),vec3(.56,.44,.31),v);c=mix(c,vec3(.27,.2,.14),rut(w.x)*.6);if(low<.5){vec2 st=stone(w*3.2);c=mix(c,vec3(.55,.5,.44)*(.7+.5*st.y),step(.05,st.x));}}
 else if(SCN==1){c=vec3(.13,.14,.155)*(.75+.5*ns(w*34.))+v*.03;float wet=smoothstep(.48,.62,fb(w*.45));spec=wet;c*=mix(1.,.55,wet);
  float ln=smoothstep(.07,.05,abs(abs(w.x)-2.1))*step(.45,fract(w.y/3.));c=mix(c,vec3(.72),ln*(.55+.45*ns(w*9.)));}
 else if(SCN==2){c=mix(vec3(.72,.79,.9),vec3(.93,.95,.98),v);c=mix(c,vec3(.5,.56,.66),rut(w.x)*.5);}
 else{float t=smoothstep(2.1,1.35,abs(w.x)+.5*(ns(w*1.6)-.5));vec3 g=mix(vec3(.15,.2,.06),vec3(.42,.38,.14),smoothstep(.3,.72,v));g=mix(g,vec3(.1,.13,.05),smoothstep(.55,.75,ns(w*3.4))*.6);c=mix(g,mix(vec3(.38,.29,.2),vec3(.55,.45,.33),v),t);vec2 st=stone(q*.62+4.);if(st.x>.05&&abs(w.x)>2.2){c=vec3(.42,.41,.38)*(.65+.5*v);n=normalize(n+vec3(0,0,.4));}}
 float dl=max(0.,dot(n,l)),k=1.; // k = cast shadow
 vec2 so=SCN==0?vec2(.42,-.25):SCN==1?vec2(.16,-.2):SCN==2?vec2(.42,-.3):vec2(.55,-.25);
 k*=mix(.32,1.,smoothstep(-.12,.4,box(p,so*1.15,vec2(.92,2.45))-.25)); // truck
 vec3 ob=vec3(0);float om=0.;
 if(SCN==0){
  float f=abs(box(q,vec2(5.4,8.2),vec2(1.7,2.7)))-.27,fs=abs(box(q-so*.8,vec2(5.4,8.2),vec2(1.7,2.7)))-.27;k*=mix(.4,1.,smoothstep(-.05,.18,fs));
  if(f<0.){om=1.;ob=vec3(.62,.6,.56)*(.72+.35*fb(w*5.))*(f>-.05?1.18:1.);float rb=length(vec2(abs(f+.13),fract(q.x*2.+q.y*2.)-.5)*vec2(1.,.5));ob=mix(ob,vec3(.3,.16,.1),smoothstep(.05,.03,rb));}
  float t=box(q,vec2(-4.9,6.4),vec2(1.,1.9));k*=mix(.4,1.,smoothstep(-.05,.2,box(q-so*.6,vec2(-4.9,6.4),vec2(1.,1.9))));if(t<0.){om=1.;float b=fract(q.x*3.2);ob=mix(vec3(.62,.45,.27),vec3(.78,.6,.38),hs(vec2(floor(q.x*3.2),2.)))*(.8+.3*ns(vec2(q.x*30.,q.y*2.)))*smoothstep(0.,.1,b)*smoothstep(1.,.9,b);}
  float g=1e3;for(int i=0;i<3;i++){float a=3.7+float(i)*1.7;g=min(g,abs(q.x-a)+step(draw*13.,q.y-2.)*9.);}for(int i=0;i<3;i++){float a=5.5+float(i)*2.7;g=min(g,abs(q.y-a)+step(draw*9.-float(i),q.x-2.4)*9.+step(q.x,2.4)*9.);}
  float gl=smoothstep(.035,.012,g);if(gl>0.){ob=mix(om>0.?ob:c,vec3(.75,.93,1.),gl*.9);om=max(om,gl);k=max(k,gl);}
  for(int i=0;i<4;i++){vec2 st=vec2(i<2?3.1:7.7,(i&1)==0?4.7:11.7);k*=mix(.5,1.,smoothstep(.02,.08,seg(q,st,st+so*1.7)));if(length(q-st)<.1){om=1.;ob=vec3(1.4,.42,.08);}}
 }else if(SCN==1){
  vec3 uc;float u=util(q,w.x,y,uc);float dash=step(.38,fract((abs(dFdx(u))>abs(dFdy(u))?q.y:q.x)*.75));float pt=smoothstep(.1,.05,u)*dash*smoothstep(.2,.45,ns(w*13.)+.18);c=mix(c,uc*1.5,pt*.92);
  vec2 m=q-vec2(4.3,9.4);float r=length(m);if(r<.62){om=1.;float g=max(step(.8,sin(m.x*26.)),step(.8,sin(m.y*26.)));ob=vec3(.2,.21,.22)*(r>.5?1.5:.8+.8*g);}
  for(int i=0;i<3;i++){vec2 cn=vec2(i==0?-3.9:3.5+float(i),i==0?6.2:3.2+float(i)*1.3);float d=length(q-cn);k*=mix(.45,1.,smoothstep(.0,.16,seg(q,cn,cn+so*2.4)-.1));if(box(q,cn,vec2(.24))<0.){om=1.;ob=vec3(.95,.3,.05)*.75;}if(d<.2){om=1.;ob=(d<.06?vec3(.1):d>.1&&d<.15?vec3(.95):vec3(1.,.33,.06))*(1.-d*1.2+.5*dot(normalize(q-cn+.001),vec2(-.5,.6)));}}
 }else if(SCN==2){
  float x=q.x-4.4,r=.46;k*=mix(.38,1.,smoothstep(-.1,.3,abs(x-so.x*1.7)-r));float sk=fract(y/3.4)-.5;
  if(abs(sk)<.055&&abs(x)<.95){om=1.;ob=vec3(.42,.31,.2)*(.7+.4*ns(q*vec2(3.,20.)));}
  if(abs(x)<r){om=1.;ob=pipe(x,r,vec3(.3,.42,.36));float cap=smoothstep(.16,.02,abs(x+.06)+.12*(ns(vec2(x*4.,y*1.4))-.3));ob=mix(ob,vec3(.93,.96,1.),cap*.85);float wd=abs(fract(y/5.1)-.5)*5.1;ob*=wd<.05?.55:1.;}
  vec2 tw=q-vec2(-4.5,8.6);float T=min(abs(box(tw,vec2(0),vec2(1.15)))-.045,abs(box(tw,vec2(0),vec2(.5)))-.035);T=min(T,min(abs(tw.x-tw.y),abs(tw.x+tw.y))*.7-.035+step(1.15,max(abs(tw.x),abs(tw.y)))*9.);float arm=box(tw,vec2(0),vec2(2.1,.06));T=min(T,arm);
  vec2 t2=tw-so*3.4;float S=min(abs(box(t2,vec2(0),vec2(1.15)))-.06,min(abs(t2.x-t2.y),abs(t2.x+t2.y))*.7-.05+step(1.15,max(abs(t2.x),abs(t2.y)))*9.);k*=mix(.55,1.,smoothstep(0.,.08,S));
  for(int i=-1;i<=1;i++){float a=tw.x-float(i)*1.9;T=min(T,abs(a)-.018);k*=mix(.72,1.,smoothstep(.0,.05,abs(a-so.x*3.4)-.02));}
  if(T<0.){om=1.;ob=vec3(.34,.38,.44);}
 }else{float d=length(w-vec2(pad.x,pad.y+travel));if(d<.78){om=1.;ob=d>.64?vec3(.95,.36,.07):vec3(.11,.12,.13);if(abs(d-.4)<.035)ob=vec3(.8);}}
 vec3 col=c*(amb+sun*dl*k*1.25);if(om>0.)col=mix(col,ob*(amb*1.3+sun*.72*k),om);
 if(SCN==1){vec3 rf=normalize(n+vec3(0,0,2.));col+=spec*(1.-om)*vec3(.2,.24,.3)*pow(max(0.,fb(w*.8+rf.xy*4.)),2.)*1.6*k;}
 if(SCN==1&&lensOn>.01){float R=1.55*lensOn,d=length(p-lens);if(d<R){vec3 uc;float u=util(q,w.x,y,uc);vec3 so2=mix(vec3(.17,.115,.075),vec3(.31,.22,.15),fb(w*2.6))*(.7+.5*ns(w*15.));so2=mix(so2,vec3(.4,.36,.3)*.7,step(.55,stone(w*2.4).x));so2*=mix(.4,1.,smoothstep(.1,.42,u));if(u<.19)so2=pipe(u,.2,uc);col=so2*(1.1-.45*pow(d/R,4.));}
  col=mix(col,vec3(.92,.97,1.),smoothstep(.045,.02,abs(d-R)));}
 if(SCN==3&&scan>0.){float d=length(p-pad)+(fb(w*.9)-.5)*1.5+(ns(w*7.)-.5)*.2;float f=scan*(hw+zoom)*1.15-d;
  if(f>0.){float t=fb(w*.27+2.)*1.6+fb(w*.8)*.16;vec3 r=t<.75?mix(vec3(.02,.06,.11),vec3(.05,.19,.32),t/.75):mix(vec3(.05,.19,.32),vec3(.13,.32,.38),min(1.,(t-.75)*2.5));
   float g=t*13.,a=abs(fract(g-.5)-.5)/fwidth(g),m=t*2.6,b=abs(fract(m-.5)-.5)/fwidth(m);r=mix(r,vec3(.25,.6,.76),(1.-smoothstep(.4,1.5,a))*.75);r=mix(r,vec3(.88,.94,.84),(1.-smoothstep(.9,2.3,b))*.9);
   vec2 i=floor(w*8.),j=fract(w*8.)-.25-.5*vec2(hs(i),hs(i+4.));r+=vec3(.3,.6,.72)*smoothstep(.14,.05,length(j))*(.25+.55*hs(i+8.));col=mix(col,r,smoothstep(0.,.12,f));}
  col+=vec3(.35,.75,.95)*exp(-abs(f)*7.)*.9;}
 vec2 vg=gl_FragCoord.xy/res-.5;col*=1.-dot(vg,vg)*.75;col=col/(1.+col*.28)*1.12;o=vec4(pow(max(col,0.),vec3(.9)),1.);}`;

export const WEATHER = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D tn;uniform vec2 res;uniform float time,rain,snow;
vec4 rn(vec2 i){return texelFetch(tn,ivec2(i)&255,0);}
void main(){vec2 uv=gl_FragCoord.xy/res.y;float a=0.;
 if(rain>.01)for(int i=0;i<2;i++){float z=9.+float(i)*7.;vec2 r=vec2(uv.x*z*2.6+uv.y*1.5,uv.y*z*.32+time*(2.6-float(i)*.5));vec2 g=floor(r),f=fract(r);float h=rn(g+float(i)*17.).x;a+=rain*.3*step(.6,h)*smoothstep(.07,0.,abs(f.x-.2-.6*fract(h*9.)))*smoothstep(0.,.3,f.y)*smoothstep(.75,.3,f.y);}
 if(snow>.01)for(int i=0;i<3;i++){float z=7.+float(i)*6.;vec2 r=uv*z+vec2(-time*(3.2-float(i)*.7),time*(1.1+float(i)*.2));vec2 g=floor(r);vec4 h=rn(g+float(i)*31.);vec2 f=fract(r)-.2-.6*h.xy;f=vec2(f.x*.8+f.y*.35,f.y-f.x*.35);a+=snow*.8*step(.5,h.w)*smoothstep(.07,.01,length(f*vec2(.45,1.)));}
 a=min(a,.9);o=vec4(vec3(.82,.9,1.)*a,a);}`;
// Stones, baked once into a tile of 16 x 16 cells: r = height, g = tint
export const STONES = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D tn;
void main(){vec2 p=gl_FragCoord.xy/32.,i=floor(p),f=p-i;float b=0.,id=.5;
 for(int k=0;k<9;k++){vec2 g=vec2(k%3-1,k/3-1);ivec2 c=ivec2(i+g+16.)&15;vec4 r=texelFetch(tn,c*3+40,0),t=texelFetch(tn,c*3+ivec2(90,7),0);if(r.x>.42)continue;vec2 q=g+.2+.6*r.yz-f;q.x*=.75+.5*r.w;float a=atan(q.y,q.x);float R=(.16+.28*t.x)*(1.+.1*sin(a*3.+t.y*6.)+.06*sin(a*5.+t.z*6.));float h=1.-dot(q,q)/(R*R);if(h>b){b=h;id=t.w;}}
 o=vec4(sqrt(b),id,0.,1.);}`;
