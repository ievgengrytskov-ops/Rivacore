// The ground is six pre-rendered plates (20 x 21 m each: 15 m of road plus 3 m of overlap at both ends).
// Every plate has a sheet with the relief and height of the same 3D scene, so it can be lit and seen a little from the side.
export const EYE = 30; // height of the camera above the road, metres
export const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const NOISE = `uniform sampler2D tn;
float ns(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);vec4 c=texelFetch(tn,i&255,0);return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);}
uniform sampler2D tf;float fb(vec2 p){return textureLod(tf,p/32.,0.).r;} // four octaves, worked out once
float front(vec2 w,vec2 c){return length(w-c)+(fb(w*.9)-.5)*1.6;}`;

export const GROUND = `#version 300 es
precision highp float;precision highp int;out vec4 o;uniform sampler2D ta,tb,tu,qa,qb;${NOISE}
uniform vec2 res,lens,pad,eye,lamp,hm,hn,trk,grid;uniform float base,hx,travel,time,zoom,cy,scan,reach,draw,lensOn,lampOn,flash,night,haveB,ga,gb,pa,pb,rain,stopl,rev;uniform vec3 back;
vec3 plate(sampler2D t,vec2 w,float s){return pow(texture(t,vec2(w.x/(2.*hx)+.5,1.-(w.y-s*15.+3.)/21.)).rgb,vec3(2.2));}
float sheet(sampler2D g,float n,float k,vec2 w,float s){vec2 u=vec2(w.x/(2.*hx)+.5,clamp(1.-(w.y-s*15.+3.)/21.,.001,.999));return texture(g,vec2(u.x,(u.y+k)/n)).r;}
// where the line of sight meets the relief: from the top down, then a closer look
vec3 meet(sampler2D g,float n,vec2 w,vec2 v,float s,vec2 tb){
 if(n<.5)return vec3(w,0.);
 float d=(tb.x-tb.y)/4.,h=tb.x,hp=h,zp=0.;
 for(int i=0;i<5;i++){float z=sheet(g,n,2.,w+v*h,s)*5.-1.5;if(z>=h){float a=max(hp-zp,1e-3),b=z-h,m=mix(hp,h,a/(a+b+1e-4)),e=sheet(g,n,2.,w+v*m,s)*5.-1.5-m;h=e>0.?m+(hp-m)*e/(e+a):m-(m-h)*-e/(b-e+1e-4);break;}hp=h;zp=z;h-=d;}
 return vec3(w+v*h,h);}
vec3 relief(sampler2D g,float n,vec2 w,float s){if(n<.5)return vec3(0,0,1);vec2 q=vec2(sheet(g,n,0.,w,s),sheet(g,n,1.,w,s))*2.-1.;return vec3(q,sqrt(max(.05,1.-dot(q,q))));}
// light of a lamp compared with what flat ground would get: this is what makes ruts and stones stand out
float graze(vec3 n,vec3 l){l=normalize(l);return clamp(dot(n,l)/max(l.z,.10),0.,4.5);}
void main(){
 float hw=res.x/res.y*zoom*.5;vec2 p=vec2((gl_FragCoord.x/res.x-.5)*2.*hw,(gl_FragCoord.y/res.y-cy)*zoom),w0=vec2(p.x,p.y+travel),v=(eye-p)/${EYE}.;
 float b=(base+1.)*15.,q=w0.y-b;if(abs(q)<2.6)q+=(fb(vec2(w0.x*.5,w0.y*.33))-.47)*3.6+(ns(w0*5.)-.5)*.5+(ns(w0*19.)-.5)*.22;float k=smoothstep(-.35,.35,q)*haveB,s=base+k;
 vec3 c=vec3(0),n=vec3(0,0,1);vec2 w=w0;float hh=0.,wet=0.;
 if(k<1.){vec3 m=meet(qa,pa,w0,v,base,vec2(hm.x,hn.x));w=m.xy;hh=m.z;c=plate(ta,w,base)*ga;n=relief(qa,pa,w,base);if(pa>3.5)wet=sheet(qa,pa,3.,w,base);}
 if(k>0.){vec3 m=meet(qb,pb,w0,v,base+1.,vec2(hm.y,hn.y)),n2=relief(qb,pb,m.xy,base+1.);float t2=pb>3.5?sheet(qb,pb,3.,m.xy,base+1.):0.;c=mix(c,plate(tb,m.xy,base+1.)*gb,k);n=normalize(mix(n,n2,k));w=mix(w,m.xy,k);hh=mix(hh,m.z,k);wet=mix(wet,t2,k);}
 vec3 at=vec3(p+v*hh,hh);
 // rain rings live in the puddles, and the sky moves in them
 if(rain*wet>.02){vec2 r=w*3.2;float g=0.;for(int i=0;i<2;i++){vec2 e=floor(r+float(i)*3.7),f=fract(r+float(i)*3.7)-.5;vec4 h=texelFetch(tn,ivec2(e+float(i)*23.)&255,0);float t=fract(time*(1.1+h.x*.5)+h.x*7.);f-=(h.yz-.5)*.45;g+=(1.-t)*smoothstep(.055,0.,abs(length(f)-t*.36))*step(.35,h.w);}
  float sky=smoothstep(.42,.75,fb(w*.35+vec2(time*.05,travel*.06)));c+=rain*wet*(vec3(.10,.13,.17)*sky*.5+vec3(.45,.52,.6)*g*.34);n=normalize(n+vec3(g*.5,g*.3,0.)*wet);}
 // site 1: layout lines are drawn on the ground, a beam from the instrument sets them out
 if(base<.5&&draw>0.){float yy=w0.y,g=1e3,l=min(draw,1.);for(int i=0;i<3;i++){float a=grid.x+float(i)*grid.y;g=min(g,abs(w0.x-a)+step(l*4.6-float(i)*.35,yy-10.35)*9.+step(yy,10.35)*9.+step(14.45,yy)*9.);}for(int i=0;i<3;i++){float a=10.6+float(i)*1.8;g=min(g,abs(yy-a)+step(l*5.4-float(i)*.5,w0.x-grid.x+.25)*9.+step(w0.x,grid.x-.25)*9.+step(grid.x+2.*grid.y+.25,w0.x)*9.);}
  c+=(vec3(.5,.85,1.)*smoothstep(.030,.006,g)*1.3+vec3(.10,.35,.6)*exp(-g*9.)*.5)*(1.-k);
  if(draw<1.){vec2 st=vec2(3.55,9.55),hd=vec2(grid.x+2.*grid.y*fract(l*2.98),10.6+1.8*floor(l*2.98)),e=hd-st;float u=clamp(dot(w0-st,e)/dot(e,e),0.,1.),bm=length(w0-st-e*u);c+=(vec3(1.,.12,.06)*(smoothstep(.022,.004,bm)*.9+exp(-bm*26.)*.25)+vec3(1.,.3,.2)*exp(-length(w0-hd)*14.)*2.)*(1.-k);}}
 // working lights: beacon, headlights, brake and reversing lamps, a hand lamp at the pointer
 vec3 lb=vec3(trk+vec2(flash>1.?.4:-.4,-1.4),2.)-at;float bl=fract(flash);c+=c*vec3(3.4,1.2,.10)*bl*(.22+night)*1.9*mix(1.,graze(n,lb),.75)/(1.+dot(lb.xy,lb.xy)*.42);
 if(night>.02)for(int i=0;i<2;i++){vec2 o2=trk+vec2(float(i)*1.5-.75,2.72),h=p-o2;float d=max(h.y,0.),cone=smoothstep(.42+d*.42,.08+d*.12,abs(h.x))*smoothstep(-.1,.7,h.y)*exp(-d*.20);c+=(c+.012)*vec3(3.4,2.7,1.8)*cone*night*2.3*mix(1.,graze(n,vec3(o2,.95)-at),.85);}
 if(stopl+rev>.01)for(int i=0;i<2;i++){vec3 lr=vec3(trk+vec2(float(i)*1.84-.92,-3.05),.9)-at;float a=smoothstep(.35,-.1,p.y-trk.y+2.75)/(1.+dot(lr.xy,lr.xy)*3.2);c+=c*(vec3(3.6,.16,.08)*stopl+vec3(2.6,2.5,2.3)*rev)*a*mix(1.,graze(n,lr),.6);}
 if(lampOn>.01){vec3 l=vec3(lamp,.85)-at;c+=c*vec3(3.1,2.6,1.9)*lampOn*mix(1.,graze(n,l),.95)*exp(-dot(l.xy,l.xy)*.32);}
 // blowing snow over the ground
 if(s>2.4&&s<4.2){float a=smoothstep(2.4,3.1,s)*smoothstep(4.2,3.6,s),d=fb(vec2(p.x*.32-time*1.5,w.y*1.5+p.x*.55+time*.2)),d2=fb(vec2(p.x*.8-time*3.1,w.y*3.2+p.x*1.2));vec3 sn=vec3(.52,.64,.90)*(1.+dot(c,vec3(.6)));c=mix(c,sn,a*(.50*smoothstep(.44,.82,d)+.26*smoothstep(.5,.85,d2)));}
 // slow cloud shadows on the bright sites
 if(s<.9||s>4.)c*=mix(1.,.70,smoothstep(.5,.68,fb(w0*.10+vec2(time*.03,0.))));
 // site 5: power lines hang between the camera and the ground
 float al=smoothstep(57.5,60.5,w0.y)*smoothstep(78.,75.,w0.y);
 if(al>0.){vec2 z=p+v*8.;float yw=z.y+travel;for(int i=0;i<4;i++){float x0=(i<2?3.75:6.6)+float(i%2)*.30,d=abs(z.x-x0),tw=.5+.5*sin((yw*7.+(z.x-x0)*46.)*6.283),r=.022;c=mix(c,mix(vec3(.10,.10,.11),vec3(.95,.80,.62),smoothstep(r,-r,z.x-x0)*(.45+.55*tw)),al*smoothstep(r+.012,r-.004,d));}
  vec2 g=vec2(min(abs(z.x-3.9),abs(z.x-6.75)),abs(fract(yw/4.6)-.5)*4.6);c=mix(c,vec3(.12,.12,.13),al*smoothstep(.17,.155,g.x)*smoothstep(.055,.035,g.y));}
 if(lensOn>.01){float R=1.6*lensOn,d=length(p-lens);if(d<R){vec2 z=w0+normalize(p-lens+1e-4)*d*.10*pow(d/R,4.);vec3 u=plate(tu,z+(eye-p)*.02,1.)*1.6;u*=1.-.6*pow(d/R,5.);float sw=fract(time*.45);u+=vec3(.15,.6,.5)*smoothstep(.05,0.,abs(d/R-sw))*(1.-sw)*.6;c=u;}
  c*=1.-.45*smoothstep(.5,0.,d-R)*step(R,d);c=mix(c,vec3(.9,.97,1.),smoothstep(.035,.012,abs(d-R)));float an=atan(p.y-lens.y,p.x-lens.x)*57.2958;c=mix(c,vec3(.9,.97,1.),step(R+.05,d)*step(d,R+.14)*step(abs(fract(an/10.)-.5),.035)*.8);}
 // the drone sweep: behind the front the ground is gone, the point cloud is drawn there
 if(scan>0.){float f=reach-front(w0,pad);vec2 g=abs(fract(w0)-.5);float ln=smoothstep(.488,.5,max(g.x,g.y));vec3 d=back+vec3(.03,.12,.18)*ln*(1.-smoothstep(.75,1.,scan));c=mix(c,d,smoothstep(0.,.10,f));c+=vec3(.20,.70,1.)*(exp(-abs(f)*6.)*1.2+exp(-max(f,0.)*.9)*step(0.,f)*.10);}
 vec2 vg=gl_FragCoord.xy/res-.5;c*=1.-dot(vg,vg)*.62*(1.-smoothstep(.5,1.,scan));
 o=vec4(pow(max(c,0.),vec3(1./2.2)),1.);}`;

/** The pickup: a picture with its own height and relief, so it leans, catches the lamps and mirrors the sky. */
export const TRUCK_VS = `#version 300 es
in vec2 a;out vec2 q;uniform vec2 res,trk;uniform float zoom,cy,turn;void main(){vec2 c=vec2(a.x>.5?3.3:-1.9,a.y>.5?3.45:-3.95);q=vec2((c.x+1.9)/5.2,(3.45-c.y)/7.4);float s=sin(turn),k=cos(turn);c=vec2(c.x*k-c.y*s,c.x*s+c.y*k)+trk;gl_Position=vec4(c.x/(res.x/res.y*zoom*.5),(c.y/zoom+cy)*2.-1.,0.,1.);}`;
export const TRUCK = `#version 300 es
precision highp float;precision highp int;in vec2 q;out vec4 o;uniform sampler2D sa,sb,sg;${NOISE}
uniform vec2 eye,lamp,trk,pad;uniform float mixs,night,flash,stopl,rev,lampOn,reach,scan,travel,time,rain;
float g(float k,vec2 u){u=clamp(u,vec2(.002),vec2(.998));return texture(sg,vec2((mod(k,2.)+u.x)*.5,(floor(k*.5)+u.y)*.25)).r;}
void main(){
 vec2 l=vec2(eye.x/5.2,-eye.y/7.4)/${EYE}.,u=q;float h=2.4,hp=2.4;
 vec2 p0=vec2(q.x*5.2-1.9,3.45-q.y*7.4);if(abs(p0.x)>1.75||p0.y>3.3||p0.y<-3.5)h=0.;else for(int i=0;i<24;i++){if(g(2.,q+l*h)*2.6>=h){for(int j=0;j<3;j++){float m=.5*(h+hp);if(g(2.,q+l*m)*2.6>=m)h=m;else hp=m;}break;}hp=h;h=max(0.,h-.105);}
 u=q+l*h;vec4 c=mix(texture(sa,u),texture(sb,u),mixs);float body=g(7.,u),gl=g(3.,u),red=g(4.,u),wh=g(5.,u),am=g(6.,u);
 vec3 n=vec3(vec2(g(0.,u),g(1.,u))*2.-1.,0.);n.z=sqrt(max(.03,1.-dot(n.xy,n.xy)));vec2 p=vec2(u.x*5.2-1.9,3.45-u.y*7.4);
 vec3 k=pow(max(c.rgb,0.),vec3(2.2));float glass=smoothstep(.62,.9,gl),paint=smoothstep(.2,.4,gl)*(1.-glass);
 // the sky and passing trees in the glass and, faintly, in the paint
 vec2 r=n.xy*2.4+vec2(p.x*.22,p.y*.16-travel*.16);float sk=smoothstep(.40,.72,fb(r*1.5)),edge=smoothstep(.45,.5,ns(r*2.6+4.));k+=glass*body*(vec3(.34,.44,.56)*sk*(.50+.35*edge))*(1.-.62*night)+paint*body*k*(sk-.45)*.34;
 // lamps
 float sd=flash>1.?1.:-1.,bl=fract(flash);vec3 lb=vec3(sd*.4,-1.4,2.15)-vec3(p,h);k+=k*body*vec3(3.2,1.15,.12)*bl*(.25+night)*clamp(dot(n,normalize(lb))+.15,0.,1.)/(1.+dot(lb,lb)*.9)*2.2;
 k+=body*am*vec3(1.6,.62,.06)*bl*step(0.,p.x*sd)*1.9;k+=body*red*vec3(1.5,.05,.03)*(stopl*1.5+night*.35);k+=body*wh*(p.y<0.?vec3(1.5,1.45,1.3)*rev*1.6:vec3(1.6,1.45,1.15)*night*1.5);
 if(lampOn>.01){vec3 ll=vec3(lamp-trk,2.6)-vec3(p,h);k+=k*body*vec3(2.6,2.2,1.7)*lampOn*max(dot(n,normalize(ll)),0.)*exp(-dot(ll.xy,ll.xy)*.45)*1.4;}
 // drops running over the roof
 if(rain>.02){vec2 e=floor(p*26.),f=fract(p*26.)-.5;vec4 t=texelFetch(tn,ivec2(e)&255,0);float d=step(.72,t.w)*smoothstep(.34*t.z+.02,.1*t.z,length(f-(t.xy-.5)*.5));k+=body*rain*d*(.05+.10*step(0.,f.x-f.y))*(.6+.8*sk);}
 o=vec4(pow(max(k,0.),vec3(1./2.2)),c.a);
 if(scan>0.){float f=reach-front(p+trk+vec2(0.,travel),pad);o*=smoothstep(.12,-.06,f);o.rgb+=c.a*vec3(.2,.7,1.)*exp(-abs(f)*7.)*.8;}}`;

export const AIR = `#version 300 es
precision highp float;precision highp int;out vec4 o;uniform vec2 res,trk,eye;uniform float time,rain,snow,ty,zoom,cy,travel,dust,flash,night,beam;uniform vec3 dcol;${NOISE}
vec4 rn(vec2 i){return texelFetch(tn,ivec2(i)&255,0);}
void main(){vec2 uv=gl_FragCoord.xy/res.y;float a=0.;vec3 col=vec3(.86,.92,1.);
 vec2 p=vec2((gl_FragCoord.x/res.x-.5)*res.x/res.y*zoom,(gl_FragCoord.y/res.y-cy)*zoom),w=vec2(p.x,p.y+travel),h=p-trk;vec4 z=vec4(0);
 // dust, spray or snow thrown up by the wheels hangs over the road where the pickup has been
 float dy=-2.1-h.y;
 if(dust>.01&&dy>0.){float g=0.;for(int i=0;i<2;i++){float x=h.x-(float(i)*1.72-.86)*(1.+dy*.10);g+=exp(-x*x/(.05+.10*dy+.03*dy*dy));}
  float f=fb(w*1.25+vec2(time*.35,-time*.15))*.65+fb(w*3.4+time*.4)*.45,d=clamp(g*smoothstep(0.,.55,dy)*exp(-dy*.30)*smoothstep(.34,.80,f)*dust*1.5,0.,.86);z=vec4(dcol*(.72+.5*f)*d,d);}
 // light in the air around the lamps
 float bl=fract(flash);vec2 e=h-vec2(flash>1.?.36:-.36,-1.36)-eye*.063;z.rgb+=vec3(1.,.50,.08)*bl*(.16+night*.42)*(exp(-dot(e,e)*1.6)*.8+exp(-dot(e,e)*18.)*.6);
 if(beam>.01)for(int i=0;i<2;i++){vec2 q=h-vec2(float(i)*1.5-.75,2.7);float d=max(q.y,0.);z.rgb+=vec3(.95,.85,.66)*beam*.30*smoothstep(.30+d*.40,0.,abs(q.x))*smoothstep(-.05,.3,q.y)*exp(-d*.42)*(.6+.8*fb(p*1.1+vec2(-time*1.6,time*.3)));}
 if(rain>.01)for(int i=0;i<3;i++){float k=8.+float(i)*6.;vec2 r=vec2(uv.x*k*2.8+uv.y*1.3,uv.y*k*.26+time*(3.1-float(i)*.6)),g=floor(r),f=fract(r);float q=rn(g+float(i)*17.).x;a+=rain*(.24-.05*float(i))*step(.55,q)*smoothstep(.055,0.,abs(f.x-.2-.6*fract(q*9.)))*smoothstep(0.,.35,f.y)*smoothstep(.8,.35,f.y);}
 // five depths of snow; the nearest flakes are large, soft and rush past
 if(snow>.01)for(int i=0;i<5;i++){float k=2.6+float(i)*4.4;vec2 r=uv*k+vec2(-time*(3.6-float(i)*.55),time*(1.3+float(i)*.15)+sin(time*.6+float(i))*.2+ty*k*.35)-eye*(.05-float(i)*.01);vec4 q=rn(floor(r)+float(i)*31.);vec2 f=fract(r)-.2-.6*q.xy;f=vec2(f.x*.86+f.y*.34,f.y*.94-f.x*.34);float sz=.035+.05*q.z;a+=snow*(i==0?.40:.95-.12*float(i))*step(i==0?.70:.52,q.w)*smoothstep(sz,sz*(i==0?.02:.2),length(f*vec2(.38,1.)));}
 a=min(a,.92);o=vec4(col*a,a)+z*(1.-a);}`;

/** Fills the point cloud once: the last site, land around it, spruces and the pickup. */
export const SEED = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D tp,tq,sa,sg;${NOISE}
uniform float hx,wy;out vec4 oP;out vec4 oC;
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 rnd(uint i,uint s){return vec3(pcg(uvec3(i,s,7u)))/4294967295.;}
vec2 fold(vec2 p){vec2 m=vec2(2.*hx,21.),u=vec2(p.x+hx,p.y+3.);u=abs(mod(u,2.*m)-m);return 1.-u/m;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float hill(vec2 p){float x=abs(p.x);return ss(6.5,30.,x)*(1.+15.*pow(fb(p*.05+3.1)*1.25,1.6)*(p.x<0.?1.1:.8))+ss(34.,90.,p.y)*15.*fb(p*.03+9.)*ss(0.,30.,x+8.);}
vec3 land(vec2 p,out vec3 c){vec2 u=fold(p);c=pow(textureLod(tp,vec2(u.x,1.-u.y),1.).rgb,vec3(2.2));return vec3(p,textureLod(tq,vec2(u.x,(3.-u.y)/3.),0.).r*5.-1.5+hill(p));}
float g(float k,vec2 u){return textureLod(sg,vec2((mod(k,2.)+u.x)*.5,(floor(k*.5)+u.y)*.25),0.).r;}
void main(){uint i=uint(gl_VertexID);float f=rnd(i,3u).x,kind=0.;vec3 r=rnd(i,1u),r2=rnd(i,2u),c=vec3(0),P=vec3(0,0,-999.);
 if(f<.55){float q=1.-r.x*.905,d=9.*sqrt(1./(q*q)-1.),t=r.y*6.2832;P=land(vec2(cos(t)*d,7.5+sin(t)*d),c);} // dense near the pickup, thinner far away, no visible edge
 else if(f<.79){ // spruces
  uint j=uint(r.x*430.);vec3 h=rnd(j,11u),h2=rnd(j,12u);float an=h.x*6.2832,d=4.+66.*pow(h.y,.85);vec2 b=vec2(cos(an),sin(an))*d;b.x+=(b.x<0.?-1.:1.)*6.8;b.y+=9.;float H=(3.4+5.6*h.z)*(h2.x>.8?.55:1.),y=1.-sqrt(1.-r2.x),R=H*.19*(1.-y)*(.58+.62*fract(-y*(4.+H*.9)))*sqrt(r2.y*.6+.4)+.03,a2=r2.z*6.2832;
  P=land(b,c);P=vec3(b+vec2(cos(a2),sin(a2))*R,P.z+.25+y*H);c=mix(vec3(.018,.050,.022),vec3(.09,.16,.05),r.z*(.4+.6*y));kind=1.;}
 else{vec2 u=vec2(.10+r.x*.54,.03+r.y*.88);if(g(7.,u)>.6){float h=g(2.,u)*2.6,lo=min(min(g(2.,u+vec2(.016,0)),g(2.,u-vec2(.016,0))),min(g(2.,u+vec2(0,.012)),g(2.,u-vec2(0,.012))))*2.6;if(lo<h-.35)h=mix(max(lo,.30),h,r2.x);
  // the picture was taken by a camera tilted by 15 degrees: follow its line of sight back to the point
  float s=.258819,k=.965926;vec3 C=vec3(.7,-.25-s*26.,.9+k*26.),D=vec3((u.x-.5)*.2,s+k*(.5-u.y)*.284615,-k+s*(.5-u.y)*.284615);P=C+D*((h-C.z)/D.z);P.y+=wy;c=pow(textureLod(sa,u,0.).rgb,vec3(2.2))*.85;kind=2.;}}
 oP=vec4(P,r2.z);oC=vec4(c,kind);gl_Position=vec4(0);gl_PointSize=1.;}`;
export const NOTHING = `#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(0);}`;
/** Draws the cloud from any side and, at the end, flies every point to its place in the logo. */
export const CLOUD_VS = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;in vec4 aP;in vec4 aC;in vec2 aT;in vec4 aL;${NOISE}
uniform vec3 C,R,U,F,back;uniform vec2 pad,eye,tan2,at,half2;uniform float oy,flatk,reach,elev,form,wave,pxm,dpr,time,org;out vec3 col;
void main(){vec3 P=aP.xyz;P.xy-=eye*P.z/${EYE}.*flatk;float up=aP.z;vec3 v=P-C;float w=dot(v,F);vec4 q=vec4(dot(v,R)/tan2.x,dot(v,U)/tan2.y+oy*w,1.005*w-1.0025,w);
 float d=reach-front(aP.xy+vec2(0.,org),pad);bool on=up>-100.&&d>0.&&w>3.5;
 float t=clamp(up/12.,0.,1.);vec3 ramp=t<.08?mix(vec3(.03,.17,.40),vec3(.05,.36,.72),max(t,0.)/.08):t<.35?mix(vec3(.05,.36,.72),vec3(.22,.72,.88),(t-.08)/.27):t<.65?mix(vec3(.22,.72,.88),vec3(.80,.86,.62),(t-.35)/.30):mix(vec3(.80,.86,.62),vec3(1.,.42,.10),(t-.65)/.35);
 vec3 nat=aC.rgb*(aC.a>1.5?1.25:2.3)+vec3(.012,.035,.05);if(aC.a>1.5)ramp=mix(ramp,nat*1.15+vec3(.02,.06,.09),.86);
 float gl=dot(aC.rgb,vec3(.5));vec3 k=mix(nat,aC.a>1.5?ramp:aC.a>.5?ramp*(1.05+.9*aP.w):ramp*(.34+min(1.7,gl*5.2)+.5*smoothstep(1.,5.,up)),elev);
 if(aC.a<.5)k=mix(k,vec3(.75,.93,1.),smoothstep(.075,0.,abs(fract(up+.02)-.5))*smoothstep(.35,1.4,up)*elev*.85); // contour every metre
 float rg=length(aP.xy-vec2(0.,7.5)),wv=(rg-wave)*.55;k+=vec3(.25,.75,1.)*(exp(-wv*wv)*.9*elev+exp(-max(d,0.)*1.5)*.8*(1.-elev));
 k=mix(back,k,1.-smoothstep(58.,96.,w));
 float s=clamp((aC.a>1.5?.034:aC.a>.5?.050:.040)*pxm/max(w,.5),(aC.a>1.5?1.2:1.6)*dpr,(aC.a>1.5?3.6:7.)*dpr);
 if(form>0.){float e=clamp(form*1.7-aP.w*.7,0.,1.);e=e*e*(3.-2.*e);vec2 a=on?q.xy/q.w:(vec2(fract(aP.w*937.1),fract(aP.w*3571.7))-.5)*2.9,b=at+aT*half2,n=b-a;float sw=sin(e*3.14159);
  vec2 z=mix(a,b,e)+vec2(-n.y,n.x)*sw*(.30*(aP.w-.5)+.18)+vec2(sin(aP.w*40.+time),cos(aP.w*63.+time))*sw*.05;gl_Position=!on&&e<.02?vec4(9.,9.,9.,1.):vec4(z,mix(on?q.z/q.w:.5,0.,e),1.);k=mix(k,pow(aL.rgb,vec3(2.2)),smoothstep(.25,.85,e));s=mix(min(s,3.4*dpr),1.5*dpr,e);}
 else gl_Position=on?q:vec4(9.,9.,9.,1.);
 col=k;gl_PointSize=s;}`;
export const CLOUD = `#version 300 es
precision highp float;in vec3 col;out vec4 o;uniform float alpha;void main(){vec2 p=gl_PointCoord-.5;if(dot(p,p)>.25)discard;o=vec4(pow(max(col,0.),vec3(1./2.2)),1.)*alpha;}`;
/** Smooth noise, four octaves, tiles every 32 units: 512 × 512, one pass. */
export const SOFT = `#version 300 es
precision highp float;precision highp int;uniform sampler2D tn;out vec4 o;
float v(ivec2 c,int p){return texelFetch(tn,ivec2(c.x%p,(c.y%p+37)&255),0).r;}
void main(){vec2 q=(gl_FragCoord.xy-.5)/16.;float s=0.,a=.5;int p=32;
 for(int i=0;i<4;i++){ivec2 c=ivec2(floor(q));vec2 f=fract(q);f*=f*(3.-2.*f);s+=a*mix(mix(v(c,p),v(c+ivec2(1,0),p),f.x),mix(v(c+ivec2(0,1),p),v(c+1,p),f.x),f.y);q*=2.;a*=.5;p*=2;}
 o=vec4(s);}`;
