// The ground is six pre-rendered plates (20 x 21 m each: 15 m of road plus 3 m of overlap at both ends).
export const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const NOISE = `uniform sampler2D tn;
float ns(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);vec4 c=texelFetch(tn,i&255,0);return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}`;
export const GROUND = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D ta,tb,tu;${NOISE}
uniform vec2 res,lens,pad;uniform float base,hx,travel,time,zoom,cy,scan,draw,lensOn,beacon,night,white,haveB,ga,gb;
vec3 plate(sampler2D t,vec2 w,float s){vec2 uv=vec2(w.x/(2.*hx)+.5,(w.y-s*15.+3.)/21.);return pow(texture(t,vec2(uv.x,1.-uv.y)).rgb,vec3(2.2));}
float iso(float a){return 1.-smoothstep(.5,1.6,abs(fract(a-.5)-.5)/fwidth(a));}
void main(){
 float hw=res.x/res.y*zoom*.5;vec2 p=vec2((gl_FragCoord.x/res.x-.5)*2.*hw,(gl_FragCoord.y/res.y-cy)*zoom);vec2 w=vec2(p.x,p.y+travel);
 float b=(base+1.)*15.,q=w.y-b+(fb(vec2(w.x*.5,w.y*.33))-.47)*3.6+(ns(w*5.)-.5)*.5+(ns(w*19.)-.5)*.22,k=smoothstep(-.35,.35,q)*haveB;
 vec3 c=mix(plate(ta,w,base)*ga,plate(tb,w,base+1.)*gb,k);
 float s=base+k;
 // site 1: layout lines are drawn on the ground
 if(base<.5&&draw>0.){float yy=w.y,g=1e3;for(int i=0;i<3;i++){float a=3.+float(i)*1.8;g=min(g,abs(w.x-a)+step(draw*10.8,yy-4.6)*9.+step(yy,4.6)*9.+step(12.4,yy)*9.);}for(int i=0;i<4;i++){float a=4.6+float(i)*2.6;g=min(g,abs(yy-a)+step(draw*4.4-float(i)*.2,w.x-3.)*9.+step(w.x,3.)*9.+step(6.6,w.x)*9.);}
  c+=(vec3(.5,.85,1.)*smoothstep(.030,.006,g)*1.3+vec3(.10,.35,.6)*exp(-g*9.)*.5)*(1.-k);}
 // working lights: amber beacon, headlights in the dark
 vec2 e=p-vec2(0.,-1.4);c+=c*vec3(3.2,1.15,.12)*beacon*(.35+night)*1.7/(1.+dot(e,e)*.55);
 for(int i=0;i<2;i++){vec2 h=p-vec2(float(i)*1.5-.75,2.7);float d=max(h.y,0.),cone=smoothstep(.42+d*.38,.10+d*.10,abs(h.x))*smoothstep(-.1,.7,h.y)*exp(-d*.33);c+=c*vec3(3.4,2.7,1.8)*cone*night*1.25;}
 // blowing snow over the ground
 if(s>2.4&&s<4.2){float a=smoothstep(2.4,3.1,s)*smoothstep(4.2,3.6,s),d=fb(vec2(p.x*.32-time*1.5,w.y*1.5+p.x*.55+time*.2)),d2=fb(vec2(p.x*.8-time*3.1,w.y*3.2+p.x*1.2));c=mix(c,vec3(.52,.64,.90),a*(.62*smoothstep(.42,.80,d)+.30*smoothstep(.5,.85,d2)));}
 // slow cloud shadows on the bright sites
 if(s<.9||s>4.)c*=mix(1.,.72,smoothstep(.5,.68,fb(w*.10+vec2(time*.03,0.))));
 if(lensOn>.01){float R=1.6*lensOn,d=length(p-lens);if(d<R){vec3 u=plate(tu,w,1.)*1.55;u*=1.-.6*pow(d/R,5.);float sw=fract(time*.45);u+=vec3(.15,.6,.5)*smoothstep(.05,0.,abs(d/R-sw))*(1.-sw)*.6;c=u;}
  c=mix(c,vec3(.9,.97,1.),smoothstep(.035,.012,abs(d-R)));float an=atan(p.y-lens.y,p.x-lens.x)*57.2958;c=mix(c,vec3(.9,.97,1.),step(R+.05,d)*step(d,R+.14)*step(abs(fract(an/10.)-.5),.035)*.8);}
 // the drone sweep: ground becomes points, mesh and contours
 if(scan>0.){float d=length(p-pad)+(fb(w*.9)-.5)*1.6+(ns(w*7.)-.5)*.2,f=scan*(hw+zoom)*1.1-d;
  float t=fb(w*.21+2.6)*1.75+fb(w*.7)*.13,m=clamp((t-.35)/1.05,0.,1.);vec3 r=m<.55?mix(vec3(.012,.07,.17),vec3(.02,.20,.42),m/.55):mix(vec3(.02,.20,.42),vec3(.23,.12,.07),smoothstep(.55,.72,m));
  float late=smoothstep(3.,9.,f),lu=dot(c,vec3(.3,.6,.1));
  vec2 gf=fract(w*1.15);float di=abs(gf.x-gf.y)*.7071,ed=min(min(min(gf.x,1.-gf.x),min(gf.y,1.-gf.y)),di)/1.15;r+=vec3(.05,.24,.36)*smoothstep(.022,.0,ed)*(1.-late*.75);
  vec2 h=floor(w*11.),j=fract(w*11.)-.5-.45*(vec2(ns(h+.5),ns(h+40.5))-.5);r+=vec3(.30,.75,1.)*smoothstep(.26,.10,length(j))*(.10+1.5*lu)*(1.-late*.55);
  float l1=iso(t*17.),l2=iso(t*3.4);r=mix(r,r*1.7+vec3(.03,.12,.2),l1*.55);r=mix(r,vec3(.80,.90,.95),l2*.85);c=mix(c,r,smoothstep(0.,.10,f));
  c+=vec3(.20,.70,1.)*exp(-abs(f)*6.)*1.1*(1.-white);
  vec2 vg=gl_FragCoord.xy/res-.5;c*=1.-dot(vg,vg)*.85*(1.-white);c=pow(max(c,0.),vec3(1./2.2));
  vec3 pa=mix(vec3(1.),vec3(.55,.68,.78),l1*.35*(1.-white));pa=mix(pa,vec3(.133,.341,.506),l2*(1.-.86*smoothstep(.55,1.,white)));c=mix(c,pa,smoothstep(0.,.55,white));}
 else{vec2 vg=gl_FragCoord.xy/res-.5;c*=1.-dot(vg,vg)*.6;c=pow(max(c,0.),vec3(1./2.2));}
 o=vec4(c,1.);}`;
export const WEATHER = `#version 300 es
precision highp float;out vec4 o;uniform vec2 res;uniform float time,rain,snow,ty;${NOISE}
vec4 rn(vec2 i){return texelFetch(tn,ivec2(i)&255,0);}
void main(){vec2 uv=gl_FragCoord.xy/res.y;float a=0.;
 if(rain>.01){for(int i=0;i<3;i++){float z=8.+float(i)*6.;vec2 r=vec2(uv.x*z*2.8+uv.y*1.3,uv.y*z*.26+time*(3.1-float(i)*.6));vec2 g=floor(r),f=fract(r);float h=rn(g+float(i)*17.).x;a+=rain*(.26-.05*float(i))*step(.55,h)*smoothstep(.055,0.,abs(f.x-.2-.6*fract(h*9.)))*smoothstep(0.,.35,f.y)*smoothstep(.8,.35,f.y);}
  vec2 w=vec2(uv.x,uv.y+ty)*15.;for(int i=0;i<2;i++){vec2 g=floor(w+float(i)*3.7),f=fract(w+float(i)*3.7)-.5;vec4 h=rn(g+float(i)*23.);float t=fract(time*1.4+h.x*7.);f-=(h.yz-.5)*.5;a+=rain*.34*(1.-t)*step(.45,h.w)*smoothstep(.045,0.,abs(length(f)-t*.26));}}
 if(snow>.01)for(int i=0;i<4;i++){float z=5.+float(i)*5.;vec2 r=uv*z+vec2(-time*(3.6-float(i)*.6),time*(1.3+float(i)*.15)+sin(time*.6+float(i))*.2);vec2 g=floor(r);vec4 h=rn(g+float(i)*31.);vec2 f=fract(r)-.2-.6*h.xy;f=vec2(f.x*.86+f.y*.34,f.y*.94-f.x*.34);float sz=.035+.05*h.z;a+=snow*(.9-.12*float(i))*step(.52,h.w)*smoothstep(sz,sz*.2,length(f*vec2(.38,1.)));}
 a=min(a,.92);o=vec4(vec3(.86,.92,1.)*a,a);}`;
