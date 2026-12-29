import sys; sys.path.insert(0,__file__.replace('\\','/').rsplit('/',1)[0])
from lib import *
kind,ppm,spp=sys.argv[-3],float(sys.argv[-2]),int(sys.argv[-1]); reset(); rng=np.random.default_rng(7); random.seed(7)
W,H=20,21; setup(int(W*ppm),int(H*ppm),spp); cam(0,7.5,21)
R=lambda a,b: a+(b-a)*random.random()
def layered(name,layers,wet=None,bumpk=1.):
    """layers: (texture, metres per tile, rotation, mask attribute, tint, roughness add)"""
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; L=m.node_tree.links; b=n['Principled BSDF']; g=n.new('ShaderNodeTexCoord'); C=RO=NO=None
    def mixn(a,c,f,t='RGBA'):
        x=n.new('ShaderNodeMix'); x.data_type=t; i={'RGBA':(6,7,2),'FLOAT':(2,3,0),'VECTOR':(4,5,1)}[t]; L.new(f,x.inputs[0]); L.new(a,x.inputs[i[0]]); L.new(c,x.inputs[i[1]]); return x.outputs[i[2]]
    for (t,sc,rot,mask,tint,ra) in layers:
        mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/sc,)*3; mp.inputs['Rotation'].default_value=(0,0,rot); L.new(g.outputs['Object'],mp.inputs[0])
        def im(k,cs):
            x=n.new('ShaderNodeTexImage'); x.image=bpy.data.images.load(D+f'tex/{t}_{k}.jpg',check_existing=True); x.image.colorspace_settings.name=cs; L.new(mp.outputs[0],x.inputs[0]); return x.outputs[0]
        c=im('diff','sRGB'); mu=n.new('ShaderNodeMix'); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=1; L.new(c,mu.inputs[6]); mu.inputs[7].default_value=(*tint,1); c=mu.outputs[2]
        r=im('rough','Non-Color'); a=n.new('ShaderNodeMath'); a.inputs[1].default_value=ra; L.new(r,a.inputs[0]); a.use_clamp=True; r=a.outputs[0]; nm=n.new('ShaderNodeNormalMap'); nm.inputs[0].default_value=bumpk; L.new(im('nor','Non-Color'),nm.inputs[1]); nm.space='TANGENT'; no=nm.outputs[0]
        if C is None: C,RO,NO=c,r,no
        else:
            at=n.new('ShaderNodeAttribute'); at.attribute_name=mask; C=mixn(C,c,at.outputs[2]); RO=mixn(RO,r,at.outputs[2],'FLOAT'); NO=mixn(NO,no,at.outputs[2],'VECTOR')
    # large tonal drift hides the tiling
    ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=.35; ns.inputs['Detail'].default_value=6; L.new(g.outputs['Object'],ns.inputs[0]); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.3; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=.72; mr.inputs[4].default_value=1.22; L.new(ns.outputs[0],mr.inputs[0]); mu=n.new('ShaderNodeMix'); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=1; mu.clamp_result=False; L.new(C,mu.inputs[6]); L.new(mr.outputs[0],mu.inputs[7]); C=mu.outputs[2]
    if wet:
        at=n.new('ShaderNodeAttribute'); at.attribute_name='wet'; x=n.new('ShaderNodeMix'); x.data_type='FLOAT'; L.new(at.outputs[2],x.inputs[0]); L.new(RO,x.inputs[2]); x.inputs[3].default_value=.04; RO=x.outputs[0]; y=n.new('ShaderNodeMix'); y.data_type='RGBA'; y.blend_type='MULTIPLY'; L.new(at.outputs[2],y.inputs[0]); L.new(C,y.inputs[6]); y.inputs[7].default_value=(.45,.45,.47,1); C=y.outputs[2]
        gg=n.new('ShaderNodeNewGeometry'); NO=mixn(NO,gg.outputs['Normal'],at.outputs[2],'VECTOR')
    at=n.new('ShaderNodeAttribute'); at.attribute_name='pa'; pc=n.new('ShaderNodeAttribute'); pc.attribute_name='pcol'; 
    if paintcol is not None: C=mixn(C,pc.outputs[0],at.outputs[2])
    L.new(C,b.inputs['Base Color']); L.new(RO,b.inputs['Roughness']); L.new(NO,b.inputs['Normal']); return m
paintcol=None
stp=.03 if ppm>50 else .05
X,Y=np.meshgrid(np.arange(-10.3,10.3,stp),np.arange(-3.3,18.3,stp)); A=np.abs(X)
def rutf(w=.86,k=.17,wob=.10,s=5): c=wob*(noise(Y*.35,Y*0,s)-.5)*2; return np.exp(-((np.abs(X-c)-w)/k)**4),c
def treads(rut,c,pitch=.115): ax=np.abs(X-c)-.86; return rut*(ss(.15,.45,np.abs(np.sin(np.pi*(Y+np.abs(ax)*.55*np.sign(np.sin(ax*40)))/pitch))))
def finish(Z,mats,attrs,col=None):
    o=grid('ground',X,Y,Z,mats,None,attrs)
    if col is not None: at=o.data.color_attributes.new('pcol','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.concatenate([col,np.ones((*X.shape,1))],-1).astype(np.float32).ravel())
    return o
def scatter(src,n,smin,smax,ok,zf,tilt=.5,sink=.25):
    k=0; t=0
    while k<n and t<n*30:
        t+=1; x,y=R(-10,10),R(-3,18)
        if not ok(x,y): continue
        o=random.choice(src); d=max(o.dimensions); s=R(smin,smax)**1.0/max(d,1e-3); 
        i,j=int((y+3.3)/stp),int((x+10.3)/stp); place(o,(x,y,float(zf[min(i,zf.shape[0]-1),min(j,zf.shape[1]-1)])-sink*s*o.dimensions.z*.5),R(0,6.28),s,(R(-tilt,tilt),R(-tilt,tilt))); k+=1
def tint(objs,c):
    for m in {sl.material for o in objs for sl in o.material_slots}:
        n=m.node_tree.nodes; L=m.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); i=b.inputs['Base Color']
        if not i.links: continue
        a=i.links[0].from_socket; x=n.new('ShaderNodeVectorMath'); x.operation='MULTIPLY'; L.new(a,x.inputs[0]); x.inputs[1].default_value=c; L.new(x.outputs[0],i); b.inputs['Metallic'].default_value=0
def rocks():
    o=gltf('rock_moss_set_01')+gltf('namaqualand_boulder_02')
    for x in o:
        me=x.data; c=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',c); c=c.reshape(-1,3); c-=(c.max(0)+c.min(0))/2; me.vertices.foreach_set('co',c.ravel()); x.location=(500,500,0); x.hide_render=True
    tint(o,{'s1':(1.7,1.5,1.3),'under':(1.4,1.3,1.2),'s4':(.8,.85,.95)}.get(kind,(2.0,1.9,1.75))); bpy.context.view_layer.update(); return o
con=lambda: mat('conc',(.42,.40,.37),.85,bump=.35,bscale=22,vary=.35); steel=lambda: mat('rebar',(.16,.075,.04),.7,.5,bump=.5,bscale=120,vary=.5)
wood=lambda k=0: mat(f'wood{k}',[(.46,.30,.16),(.52,.36,.20),(.40,.26,.14)][k%3],.75,bump=.2,bscale=40,vary=.3)
def cone(x,y,z=0,s=1,snow=False,rz=0):
    o=mat('cone',(.95,.13,.01),.38,bump=.05,vary=.15,bscale=30); w=mat('refl',(.86,.87,.88),.25); b=mat('conebase',(.03,.03,.03),.6)
    box((x,y,z+.025*s),(.40*s,.40*s,.05*s),b,.03,rz=rz); r=lambda h:(.155-.125*h)*s
    for a,c,m in((0,.42,o),(.42,.58,w),(.58,.70,o),(.70,.80,w),(.80,1,o)): cyl((x,y,z+(.05+.70*a)*s),(x,y,z+(.05+.70*c)*s),r(a),m,r(c),40)
def drum(x,y,snow=True):
    o=mat('cone',(.95,.13,.01),.38,bump=.05,vary=.15,bscale=30); w=mat('refl',(.86,.87,.88),.25); cyl((x,y,0),(x,y,.09),.36,mat('conebase',(.03,.03,.03),.6),n=48)
    for k in range(5): cyl((x,y,.09+k*.19),(x,y,.09+(k+1)*.19),.29-k*.012,[o,w][k%2],.28-k*.012,48)
    ball((x,y,1.04),(.235,.235,.05),o)
    if snow: ball((x-.02,y,1.07),(.20,.21,.05),mat('sn',(.80,.85,.92),.8,bump=.4,bscale=40)); ball((x+.05,y,.07),(.40,.38,.06),mat('sn',(.80,.85,.92),.8))
def stake(x,y,z=0,h=.75,rib=True):
    a=R(-.08,.08); b=R(-.08,.08); box((x,y,z+h/2),(.045,.02,h),wood(1),.004,rx=a,ry=b); box((x+b*h*.45,y-a*h*.45,z+h*.92),(.052,.027,.16),mat('stk',(1,.14,.02),.55),.004,rx=a,ry=b)
def tripod(x,y,z=0,gnss=False,az=.4):
    yl=mat('yel',(.86,.52,.012),.34,0,.5,bump=.05,vary=.2,bscale=30); bk=mat('tb',(.025,.026,.028),.45); al=mat('al2',(.62,.63,.65),.3,.9); top=Vector((x,y,z+1.42))
    for k in range(3):
        t=az+k*2.0944; f=Vector((x+math.cos(t)*.60,y+math.sin(t)*.60,z)); q=top+Vector((math.cos(t)*.08,math.sin(t)*.08,0)); sd=Vector((-math.sin(t),math.cos(t),0))*.028
        for s in(-1,1): cyl(q+sd*s,q.lerp(f,.62)+sd*s,.016,yl,n=12)
        cyl(q.lerp(f,.4),f,.018,yl,n=12); box(q.lerp(f,.60),(.08,.08,.06),bk,.01,rz=t)
    cyl(top-Vector((0,0,.03)),top+Vector((0,0,.03)),.10,yl,n=40); cyl(top+Vector((0,0,.03)),top+Vector((0,0,.08)),.065,bk,n=32)
    if gnss: cyl(top+Vector((0,0,.08)),top+Vector((0,0,.24)),.02,bk); cyl(top+Vector((0,0,.24)),top+Vector((0,0,.30)),.105,mat('mw',(.8,.8,.8),.3,0,.6),n=48); ball(top+Vector((0,0,.30)),(.104,.104,.06),mat('mw',(.8,.8,.8),.3,0,.6))
    else:
        r=az+.9; box(top+Vector((0,0,.12)),(.17,.15,.07),yl,.02,rz=r); 
        for s in(-1,1): box(top+Vector((math.cos(r)*s*.085,math.sin(r)*s*.085,.25)),(.045,.12,.22),yl,.018,rz=r)
        box(top+Vector((0,0,.27)),(.11,.20,.11),bk,.03,rz=r); cyl(top+Vector((-math.sin(r)*.08,math.cos(r)*.08,.27)),top+Vector((-math.sin(r)*.16,math.cos(r)*.16,.27)),.034,bk,n=24); box(top+Vector((0,0,.375)),(.19,.045,.03),bk,.01,rz=r)
def person(x,y,z,face,helmet=(.86,.86,.84)):
    """seen from above: hard hat, vest, arms reaching forward"""
    org=mat('vest',(.95,.14,.015),.75,bump=.5,bscale=35); lime=mat('band',(.80,.85,.20),.4); jean=mat('jean',(.05,.07,.12),.9,bump=.5,bscale=60); skin=mat('skin',(.50,.29,.20),.5); hat=mat('hat',helmet,.25,0,.6); boot=mat('boot',(.10,.06,.03),.7); sl=mat('sleeve',(.10,.12,.16),.9,bump=.5,bscale=50)
    M=Matrix.Translation((x,y,z))@Matrix.Rotation(face,4,'Z'); P=lambda a,b,c: M@Vector((a,b,c))
    def el(c,s,m): o=ball(P(*c),s,m); o.rotation_euler=(0,0,face); return o
    for s in(-1,1):
        el((s*.13,.04+s*.10,.05),(.055,.15,.05),boot); cyl(P(s*.12,s*.08,.08),P(s*.10,0,.92),.075,jean,.10); cyl(P(s*.23,0,1.38),P(s*.27,.20,1.18),.062,sl,.052); cyl(P(s*.27,.20,1.18),P(s*.09,.44,1.30),.05,sl,.038); el((s*.08,.46,1.31),(.045,.055,.035),skin); el((s*.21,-.01,1.38),(.095,.10,.09),org)
    el((0,-.01,1.12),(.215,.145,.36),org); el((0,0,1.33),(.23,.135,.14),org); 
    for s in(-1,1): cyl(P(s*.105,-.12,1.40),P(s*.105,.11,1.40),.026,lime)
    el((0,.02,1.54),(.075,.085,.09),skin); el((0,.03,1.62),(.125,.155,.115),hat); o=ball(P(0,.055,1.605),(.150,.195,.018),hat); o.rotation_euler=(0,0,face); cyl(P(0,-.10,1.70),P(0,.15,1.70),.016,hat)
def excavator(x,y,rz,house=.5):
    ye=mud('catm',(.74,.36,.016)); st=mud('bkt',(.10,.085,.07),.7,.38); bk=mat('exb',(.025,.025,.026),.6,bump=.3,bscale=50); tr=mat('trk',(.10,.075,.055),.75,.4,bump=.5,bscale=40,vary=.5); gl=mat('glass2',(.015,.02,.025),.04,0,1.)
    M=Matrix.Translation((x,y,0))@Matrix.Rotation(rz,4,'Z')
    def b(c,s,m,bev=.03,r=0,N=M,rx=0): v=N@Vector(c); q=N.to_euler().z+r; return box(v,s,m,bev,rz=q) if not rx else rot(v,s,m,bev,q,rx)
    def rot(v,s,m,bev,q,rx): o=box((0,0,0),s,m,bev); o.matrix_world=Matrix.Translation(v)@Matrix.Rotation(q,4,'Z')@Matrix.Rotation(rx,4,'X'); return o
    for s in(-1,1):
        for k in range(26): b((s*1.12,-1.85+k*.148,.80),(.60,.118,.05),tr,.012); b((s*1.12,-1.85+k*.148,.835),(.58,.022,.03),tr,.006)
        b((s*1.12,0,.42),(.42,3.7,.66),bk,.2)
    b((0,0,.6),(1.7,1.6,.4),bk,.1)
    N=M@Matrix.Rotation(house,4,'Z'); b((0,-.55,1.40),(2.55,3.0,.95),ye,.12,N=N); b((0,-1.95,1.45),(2.5,.75,1.0),ye,.30,N=N); b((.55,-.95,1.92),(1.25,1.7,.12),ye,.05,N=N); 
    for k in range(7): b((.55,-1.55+k*.12,1.985),(.9,.05,.012),bk,.004,N=N)
    cyl(N@Vector((.95,-.35,1.95)),N@Vector((.95,-.35,2.35)),.06,bk); b((-.80,.42,2.05),(.92,1.62,1.35),bk,.10,N=N); b((-.80,.42,2.74),(.84,1.50,.05),ye,.05,N=N); b((-.80,.62,2.775),(.56,.62,.02),gl,.02,N=N); b((-.80,1.22,2.15),(.82,.10,1.0),gl,.04,N=N)
    for s in(-1,1): b((s*1.18,-.4,1.93),(.04,2.2,.04),bk,.01,N=N)
    b((.10,1.95,2.75),(.42,3.4,.55),ye,.08,N=N,rx=.42); b((.10,4.55,2.55),(.34,2.7,.42),ye,.07,N=N,rx=-.62); cyl(N@Vector((.10,1.0,2.7)),N@Vector((.10,2.6,3.65)),.07,mat('al2',(.62,.63,.65),.3,.9)); cyl(N@Vector((.10,3.0,3.72)),N@Vector((.10,4.2,3.35)),.065,mat('al2',(.62,.63,.65),.3,.9))
    # bucket: a curled shell with side plates and teeth, half in the ground
    B=N@Matrix.Translation((.10,5.72,.72)); t=np.linspace(-.5,2.55,18); U,T=np.meshgrid(np.linspace(-.52,.52,12),t); grid('shell',U,.46*np.cos(T),.46*np.sin(T),[st]).matrix_world=B
    for sx in(-1,1):
        old=set(bpy.data.objects); cyl((sx*.52,0,0),(sx*.56,0,0),.46,st,n=40)
        for o in set(bpy.data.objects)-old: o.matrix_world=B
    for k in range(6): b((-.42+k*.208,6.24,.46),(.085,.30,.10),tr,.02,N=N,rx=-.35)
    b((.10,5.40,1.45),(.36,.62,.18),st,.03,N=N,rx=-.5); cyl(N@Vector((.10,4.0,3.35)),N@Vector((.10,5.35,1.75)),.05,mat('al2',(.62,.63,.65),.3,.9))
    for sx in(-.13,-.05,.05,.13): tube([N@Vector((.10+sx,.6,2.3)),N@Vector((.10+sx,1.4,3.05)),N@Vector((.10+sx,3.05,3.80)),N@Vector((.10+sx*1.2,3.7,3.62)),N@Vector((.10+sx,4.6,2.95))],.018,bk)
    for sx in(-1,1): cyl(N@Vector((.10+sx*.32,.4,1.75)),N@Vector((.10+sx*.26,2.2,3.0)),.06,mat('al2',(.62,.63,.65),.3,.9)); tube([N@Vector((1.22*sx,-1.9,1.95)),N@Vector((1.22*sx,-1.9,2.35)),N@Vector((1.22*sx,.4,2.35)),N@Vector((1.22*sx,.4,1.95))],.018,bk)
    b((-.05,-1.95,1.97),(1.5,.55,.05),bk,.02,N=N); b((.62,-2.0,1.98),(.5,.42,.08),st,.03,N=N); cyl(N@Vector((.8,-1.6,1.95)),N@Vector((.8,-1.6,2.45)),.075,st)
def mud(name,color,rough=.42,metal=0.):
    """paint that has worked for a season: scratches, dried mud, dust in the hollows"""
    m=mat(name,color,rough,metal,.15 if not metal else 0,bump=.10,bscale=26); n=m.node_tree.nodes; L=m.node_tree.links; b=n['Principled BSDF']; g=n.new('ShaderNodeNewGeometry')
    a=n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value=2.6; a.inputs['Detail'].default_value=12; a.inputs['Roughness'].default_value=.68; L.new(g.outputs['Position'],a.inputs[0]); r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.46; r.color_ramp.elements[1].position=.66; L.new(a.outputs[0],r.inputs[0])
    x=n.new('ShaderNodeMix'); x.data_type='RGBA'; L.new(r.outputs[0],x.inputs[0]); x.inputs[6].default_value=(*color,1); x.inputs[7].default_value=(.26,.17,.10,1)
    s2=n.new('ShaderNodeTexNoise'); s2.inputs['Scale'].default_value=34; s2.inputs['Detail'].default_value=6; L.new(g.outputs['Position'],s2.inputs[0]); r2=n.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position=.63; r2.color_ramp.elements[1].position=.68; L.new(s2.outputs[0],r2.inputs[0]); y=n.new('ShaderNodeMix'); y.data_type='RGBA'; L.new(r2.outputs[0],y.inputs[0]); L.new(x.outputs[2],y.inputs[6]); y.inputs[7].default_value=(.13,.10,.08,1); L.new(y.outputs[2],b.inputs['Base Color'])
    q=n.new('ShaderNodeMix'); q.data_type='FLOAT'; L.new(r.outputs[0],q.inputs[0]); q.inputs[2].default_value=rough; q.inputs[3].default_value=.9; L.new(q.outputs[0],b.inputs['Roughness']); return m
def pipes3(x,y,rz):
    """three concrete drain pipes on timber"""
    c=con(); M=Matrix.Translation((x,y,0))@Matrix.Rotation(rz,4,'Z')
    for k in range(3):
        px=-1.0+k*1.0; t=np.linspace(0,2*np.pi,64); V=np.array([-1.5,-1.5,-1.5,1.32,1.32,1.5,1.5,1.5]); Rr=np.array([.33,.33,.44,.44,.40,.40,.33,.33]); U,T=np.meshgrid(np.arange(8),t); jy=.12*(k%2); o=grid('pipe',px+Rr[U]*np.cos(T),V[U]+jy,.54+Rr[U]*np.sin(T),[c]); o.matrix_world=M
        t2,l2=np.meshgrid(t,np.linspace(-1.5,1.5,8)); grid('pipein',px+.33*np.cos(t2),l2+jy,.54+.33*np.sin(t2),[c]).matrix_world=M
    for v in(-1.0,1.0): o=box((0,0,0),(3.3,.12,.10),wood(1),.01); o.matrix_world=M@Matrix.Translation((0,v,.06))
def lumber(x,y,rz,nx=6,l=3.6,layers=3):
    for z in range(layers):
        for k in range(nx):
            if z==layers-1 and k in(0,4): continue
            j=R(-.10,.10); c,s=math.cos(rz),math.sin(rz); dx=(k-nx/2+.5)*.195; box((x+dx*c-j*s,y+dx*s+j*c,.12+z*.065),(.18,l+R(-.05,.05),.055),wood(random.randrange(3)),.006,rz=rz+R(-.012,.012))
    for k in(-1.2,1.2): box((x-k*math.sin(rz),y+k*math.cos(rz),.045),(nx*.21,.09,.09),wood(2),.006,rz=rz)
def bars(x,y,rz,n=16,l=4.2,r=.013,z0=.09):
    for k in range(n): dx=(k-n/2)*.034+R(-.01,.01); a=rz+R(-.012,.012); c,s=math.cos(rz),math.sin(rz); p=Vector((x+dx*c,y+dx*s,z0+R(0,.06))); d=Vector((-math.sin(a),math.cos(a),0))*l/2; o=R(-.15,.15)*d/l*2; cyl(p-d+o,p+d+o,r,steel(),n=8)
def leaves(n,ok,z=.012):
    cols=[(.55,.10,.015),(.72,.22,.02),(.62,.33,.03),(.40,.06,.02),(.70,.42,.05)]; V=[];F=[[] for _ in cols]; out=[(0,-.5),(.10,-.20),(.36,-.30),(.30,-.12),(.55,.05),(.34,.10),(.40,.30),(.18,.24),(.0,.62),(-.18,.24),(-.40,.30),(-.34,.10),(-.55,.05),(-.30,-.12),(-.36,-.30),(-.10,-.20)]
    for _ in range(n):
        x,y=R(-10,10),R(-3,18)
        if not ok(x,y): continue
        s=R(.08,.19); t=R(0,6.28); c,q=math.cos(t),math.sin(t); b=len(V); curl=R(.0,.35); V.append((x,y,z+R(0,.012))); 
        for (a,e) in out: V.append((x+(a*c-e*q)*s,y+(a*q+e*c)*s,z+curl*s*(a*a+e*e)+R(0,.006)))
        F[random.randrange(len(cols))]+=[(b,b+1+i,b+1+(i+1)%16) for i in range(16)]
    for c,f in zip(cols,F): obj('lv',V,f,mat('leaf%.2f'%c[0],c,.35,vary=.4,bscale=20))
import importlib; exec(open(D+'kinds.py').read())

if os.environ.get('LIST'):
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        if o.type in('MESH','CURVE') and not o.hide_render:
            c=[o.matrix_world@Vector(v) for v in o.bound_box]; x=[v.x for v in c]; y=[v.y for v in c]
            if max(x)<.6 and min(x)>-.6 and max(y)<.6 and min(y)>-3.4: print('INFO: at origin',o.name,[round(v,2) for v in(min(x),max(x),min(y),max(y),max(v.z for v in c))],o.data.materials[0].name if o.data.materials else '')
else: render(f'plate-{kind}.png')
