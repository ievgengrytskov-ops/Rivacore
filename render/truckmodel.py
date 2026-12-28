from lib import *
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def build(snow=False,beacon=3.,lights=0.):
    st=.0045; x=np.arange(-1.06,1.06,st); y=np.arange(-3.0,2.99,st); X,Y=np.meshgrid(x,y); A=np.abs(X)
    # plan outline
    w=.985+.022*np.exp(-((Y-1.83)/.42)**4)+.022*np.exp(-((Y+1.80)/.45)**4)-.05*ss(1.9,2.9,Y)-.02*ss(-2.3,-2.9,Y)
    fr=2.84-.27*(A/.95)**2.7; inside=(A<w)&(Y<fr+.10)&(Y>-2.93)
    d=np.minimum(w-A,1.2*(fr-Y))
    base=1.17+.10*ss(2.75,1.3,Y)+.050*ss(.60,.47,A)*ss(1.2,1.5,Y)*ss(2.85,2.2,Y)-.035*(A/.9)**2-.10*ss(2.2,2.85,Y)**2
    base=np.where(Y<1.25,1.275-.03*(A/.98)**6,base)
    base=base-.27*np.clip(1-d/np.where(Y>1.2,.27,.13),0,1)**2.2
    z=np.where(d>0,base,.6)
    # front bumper + grille
    bum=(Y>fr-.02)&(Y<fr+.10)&(A<w); z=np.where(bum,.72,z)
    # cabin
    ye=Y+.16*A**2; roof=1.925-.035*(A/.7)**2.4-.05*((Y+.25)/.85)**4
    side=1.27+(.955-A)*3.05; ws=1.255+(1.36-ye)*.80; rear=1.30+(Y+1.27)*2.6
    c1=smin(roof,side,.055); c2=smin(c1,ws,.05); cab=smin(c2,rear,.05); incab=(cab>base)&(Y<1.36)&(Y>-1.28)&(A<.955); z=np.where(incab,cab,z)
    cowl=(Y>1.17)&(Y<1.47)&(ye<1.50)&~incab&(A<.80); z=np.where(cowl,z-.02,z)
    # roof ribs
    for r0 in (.30,.56): z=z-np.where(incab&(Y<.42)&(Y>-.92),.006*np.exp(-((A-r0)/.012)**2),0)
    # hood lines
    hx=.79-.07*ss(1.4,2.6,Y); gap=np.where((Y>1.45)&(Y<2.60)&(np.abs(A-hx)<.0065),1,0)|np.where((np.abs(Y-(2.60-.10*(A/.8)**2.5))<.0065)&(A<hx),1,0); z=z-gap*.02
    crease=np.exp(-((A-(.46-.05*ss(1.5,2.6,Y)))/.03)**2)*ss(1.45,1.7,Y)*ss(2.6,2.3,Y); z=z+crease*.016
    dg=np.where(~incab&(A>.955)&((np.abs(Y-1.02)<.006)|(np.abs(Y-.02)<.006)|(np.abs(Y+1.02)<.006)|(np.abs(Y+1.30)<.007)),1,0); z=z-dg*.02
    gapcab=(np.abs(Y+1.30)<.014)&(A<.97); z=np.where(gapcab,.9,z)
    # bed
    bed=(A<.785)&(Y>-2.70)&(Y<-1.36); arch=(A>.56)&(np.abs(Y+1.86)<.42); fl=.80+.013*ss(-.25,.25,np.cos(X*2*np.pi/.105)); z=np.where(bed,np.where(arch,1.03,fl),z)
    tg=np.abs(Y+2.735)<.004; z=np.where(tg&(A<.86),z-.03,z)
    rb=(Y<-2.80); z=np.where(rb&inside,.80-.06*ss(-2.86,-2.93,Y)-.05*ss(.8,1.,A),z)
    z=np.where(inside,z,.35)
    # materials: 0 paint 1 glass 2 black 3 headlight 4 liner 5 red 6 chrome 7 gone
    mi=np.zeros(X.shape,int)
    glassW=incab&(ws<c1-.012)&(ws<rear)&(A<.80-.18*ss(1.3,.45,ye))&(ye>.62)&(ye<1.36); mi[glassW]=1
    frame=incab&~glassW&(ws<c1-.005)&(ye>1.28); mi[frame]=2
    sg=incab&(side<roof-.05)&(side<ws-.09)&(side<rear-.10)&(side>1.31)&(Y<.98)&(Y>-1.0); mi[sg]=1; mi[sg&(np.abs(Y-.03)<.05)]=2
    rg=incab&(rear<c1-.03)&(A<.66); mi[rg]=1
    mi[cowl]=2; mi[gap>0]=2; mi[gapcab]=2; mi[dg>0]=2
    hl=(A>.60)&(Y>2.36)&(Y<fr-.01)&(Y>2.36+.30*(.95-A))&~(Y<2.42); mi[hl]=3; z=z-np.where(hl,.012,0); mi[hl&((np.hypot(A-.76,Y-(fr-.13))<.042))]=6; mi[(np.abs(A-.60)<.006)&(Y>2.42)&(Y<fr-.01)]=2
    mi[bum]=2; mi[bum&(A>.66)]=0
    mi[bed]=4; cap=(A>.785)&(A<.875)&(Y>-2.71)&(Y<-1.33); mi[cap]=2; mi[(Y<-2.70)&(Y>-2.745)&(A<.86)]=2; mi[(Y<-1.33)&(Y>-1.36)&(A<.86)]=2; mi[tg&(A<.86)]=2
    tl=(A>.875)&(Y<-2.52)&(Y>-2.79); mi[tl]=5; mi[rb&(A<.62)&(Y>-2.90)&(Y<-2.82)]=2
    brake=incab&(A<.15)&(np.abs(Y+.985)<.02); mi[brake]=5; mi[~inside]=7
    paint=mat('paint',(.70,.71,.72),.28,0,1.); n=paint.node_tree.nodes; L=paint.node_tree.links; b=n['Principled BSDF']
    im=bpy.data.images.load(D+'../src/assets/brand/mark.png'); t=n.new('ShaderNodeTexImage'); t.image=im; t.extension='CLIP'; g=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); S=.82; iw,ih=im.size; mp.inputs['Scale'].default_value=(1/S,1/S*iw/ih,1); mp.inputs['Location'].default_value=(.5,.5+.14/S*iw/ih,0); L.new(g.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],t.inputs[0]); mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(t.outputs[1],mx.inputs[0]); mx.inputs[6].default_value=(.70,.71,.72,1); L.new(t.outputs[0],mx.inputs[7])
    # road dust
    ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=3.; ns.inputs['Detail'].default_value=9; L.new(g.outputs['Object'],ns.inputs[0]); rp=n.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position=.48; rp.color_ramp.elements[1].position=.85; rp.color_ramp.elements[1].color=(.35,.35,.35,1); L.new(ns.outputs[0],rp.inputs[0]); m2=n.new('ShaderNodeMix'); m2.data_type='RGBA'; L.new(rp.outputs[0],m2.inputs[0]); L.new(mx.outputs[2],m2.inputs[6]); m2.inputs[7].default_value=(.42,.36,.29,1); L.new(m2.outputs[2],b.inputs['Base Color'])
    glass=mat('glass',(.012,.018,.022),.03,0,1.,spec=.9); blk=mat('blk',(.022,.023,.025),.5,bump=.15,bscale=220); hlm=mat('hl',(.62,.66,.70),.08,.6,1.); lin=mat('liner',(.060,.060,.060),.62,bump=.25,bscale=160,vary=.35); red=mat('red',(.45,.012,.010),.12,0,1.,emit=(1,.02,.01),ek=lights); chrome=mat('chrome',(.8,.8,.8),.12,1.)
    keep=mi; none=mat('none',(0,0,0)); o=grid('body',X,Y,z,[paint,glass,blk,hlm,lin,red,chrome,none],mi)
    import bmesh
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index==7 or all(v.co.z<.4 for v in f.verts)],context='FACES'); bm.to_mesh(o.data); bm.free()
    box((0,0,.62),(1.9,5.5,.5),blk,.1)
    # tyres peeking out
    rub=mat('rub',(.018,.018,.019),.85,bump=.6,bscale=70)
    for sx in(-1,1):
        for yy in(1.83,-1.80): cyl((sx*.74,yy,.42),(sx*1.02,yy,.42),.42,rub,n=48)
        # mirrors
        box((sx*1.10,.92,1.30),(.26,.17,.24),blk,.06,rz=sx*-.16); box((sx*1.11,.955,1.31),(.25,.11,.20),mat('mw',(.8,.81,.82),.3,0,1.),.05,rz=sx*-.16); box((sx*.985,.92,1.24),(.12,.07,.06),blk,.02)
        for yy in(.18,-.86): box((sx*1.005,yy,1.02),(.035,.19,.035),chrome,.012)
    # wipers
    for px,ang,l in((-.50,-.16,.62),(.12,-.10,.56)):
        a=Vector((px,1.34,1.285)); q=a+Vector((math.cos(ang)*l,-math.sin(-ang)*l*.4+.0,.02)); q=Vector((px+l*.97,1.34-.13-.16*(px+l)**2+.0,1.285+.145)); tube([a,q],.009,blk)
    # shark fin
    ball((0,-.80,1.895),(.032,.085,.045),mat('mw',(.8,.81,.82),.3,0,1.))
    # beacon bar on a headache rack
    al=mat('alu',(.05,.052,.055),.4,.6)
    for sx in(-1,1): cyl((sx*.80,-1.42,1.25),(sx*.74,-1.40,1.80),.028,al); 
    cyl((-.76,-1.40,1.80),(.76,-1.40,1.80),.028,al); cyl((-.80,-1.42,1.42),(.80,-1.42,1.42),.022,al)
    for k in range(-3,4): cyl((k*.2,-1.42,1.42),(k*.19,-1.40,1.80),.010,al)
    box((0,-1.40,1.865),(1.02,.20,.05),blk,.02); amb=mat('amber',(.95,.20,.008),.10,0,1.,emit=(1,.20,.008),ek=beacon*.5); lens=mat('amb2',(.75,.20,.01),.12,0,1.,emit=(1,.30,.02),ek=beacon*.25)
    for k in range(8): box((-.434+k*.124,-1.40,1.905),(.112,.155,.075),amb if k in(1,2,5,6) else lens,.022)
    wm=mat('wm',(.70,.71,.72),.28,0,1.); nn=wm.node_tree.nodes; LL=wm.node_tree.links
    box((0,-2.79,1.02),(1.66,.05,.50),wm,.022,rx=-.06); box((0,-2.80,1.24),(1.70,.09,.05),blk,.02); box((0,-2.825,1.13),(.24,.03,.07),blk,.012); box((0,-2.815,.93),(1.50,.03,.035),wm,.012)
    dec=bpy.data.images.load(D+'../src/assets/brand/wordmark.png'); iw2,ih2=dec.size; dm=bpy.data.materials.new('dec'); dm.use_nodes=True; q=dm.node_tree.nodes; K=dm.node_tree.links; ti=q.new('ShaderNodeTexImage'); ti.image=dec; pb=q['Principled BSDF']; K.new(ti.outputs[0],pb.inputs['Base Color']); K.new(ti.outputs[1],pb.inputs['Alpha']); pb.inputs['Roughness'].default_value=.3
    wd=1.02; hd=wd*ih2/iw2; me=bpy.data.meshes.new('d'); me.from_pydata([(-wd/2,-2.836,1.02-hd/2),(wd/2,-2.836,1.02-hd/2),(wd/2,-2.822,1.02+hd/2),(-wd/2,-2.822,1.02+hd/2)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); [setattr(uv.data[i],'uv',c) for i,c in enumerate(((0,0),(1,0),(1,1),(0,1)))]; me.materials.append(dm); do=bpy.data.objects.new('d',me); bpy.context.collection.objects.link(do); do.location=(0,-.004,-.10)
    for sx in(-1,1): box((sx*.915,-2.76,1.05),(.13,.10,.44),red,.03); box((sx*.915,-2.795,1.02),(.10,.05,.09),mat('rev',(.8,.8,.8),.1,0,1.),.015); box((sx*.78,-2.90,.70),(.42,.16,.20),wm,.05)
    box((0,-2.90,.72),(1.2,.16,.16),blk,.04)
    if True: props()
    if snow: snowcaps(X,Y,z,mi,inside,incab)
def props():
    yel=mat('yel',(.86,.52,.012),.34,0,.5,bump=.05,vary=.2,bscale=30); blk=mat('pb',(.02,.021,.022),.45); org=mat('case',(.90,.16,.018),.42,bump=.12,bscale=300,vary=.12); al=mat('al2',(.62,.63,.65),.3,.9); z0=.82
    # survey tripod lying in the bed
    B=[(-.56,-1.52),(-.36,-2.58)]
    for i,off in enumerate((-.085,0,.085)):
        a=Vector((-.40+off*.7,-1.62,z0+.13)); e=Vector((-.44+off*1.25,-2.60,z0+.07))
        for s in(-.017,.017): cyl(a+Vector((s,0,0)),a.lerp(e,.62)+Vector((s,0,0)),.013,yel,n=14)
        cyl(a.lerp(e,.34),e,.015,al,n=14); box(a.lerp(e,.62),(.066,.075,.055),blk,.01); box(a.lerp(e,.33),(.060,.05,.05),blk,.01); cyl(e,e+Vector((0,-.07,-.01)),.017,blk,r2=.004)
    cyl((-.40,-1.58,z0+.16),(-.40,-1.50,z0+.16),.085,yel,n=40); cyl((-.40,-1.50,z0+.16),(-.40,-1.475,z0+.16),.062,al,n=40); box((-.42,-1.98,z0+.15),(.30,.045,.02),blk,.008); box((-.43,-2.34,z0+.13),(.33,.045,.02),blk,.008)
    # total station case
    c=Vector((.30,-2.22,z0+.17)); r=.05
    def P(dx,dy,dz): v=Vector((dx,dy,0)); v.rotate(Matrix.Rotation(r,3,'Z').to_euler()); return c+Vector((v.x,v.y,dz))
    box(P(0,0,-.03),(.60,.46,.28),org,.045,rz=r); box(P(0,0,.125),(.61,.47,.05),org,.03,rz=r)
    for k in(-.2,-.1,0,.1,.2): box(P(k,0,.155),(.035,.36,.022),org,.008,rz=r)
    for k in(-.17,.17): box(P(k,-.235,.09),(.075,.035,.12),blk,.012,rz=r); box(P(k,.235,.09),(.06,.03,.08),blk,.01,rz=r)
    box(P(0,-.265,.07),(.20,.04,.035),blk,.014,rz=r); box(P(0,0,.172),(.17,.10,.004),mat('lab',(.75,.76,.78),.5),.001,rz=r); 
    for k in(-.262,.262): box(P(k,0,.16),(.03,.47,.02),blk,.008,rz=r)
    # prism pole, coil of rope, extinguisher, cone
    cyl((.02,-1.48,z0+.05),(-.02,-2.62,z0+.05),.016,mat('red2',(.62,.03,.02),.4)); 
    for k in range(5): cyl((.02-.04*(k*.2+.03),-1.48-1.14*(k*.2+.03),z0+.05),(.02-.04*(k*.2+.12),-1.48-1.14*(k*.2+.12),z0+.05),.0168,mat('wh',(.8,.8,.8),.4))
    pts=[(.27+.13*math.cos(t*.42)*(1+.05*math.sin(t*1.7)),-1.62+.115*math.sin(t*.42),z0+.02+.0032*t) for t in range(75)]; tube(pts,.012,mat('rope',(.05,.16,.42),.8,bump=.6,bscale=200))
    red=mat('ext',(.55,.012,.012),.22,0,.8); cyl((.66,-1.50,1.07),(.66,-1.78,1.07),.052,red,n=32); ball((.66,-1.50,1.07),(.052,.03,.052),red); ball((.66,-1.78,1.07),(.052,.03,.052),red); cyl((.66,-1.45,1.08),(.66,-1.50,1.08),.018,blk); box((.66,-1.43,1.10),(.03,.09,.02),blk,.006); box((.66,-1.64,1.115),(.085,.12,.02),mat('wh',(.8,.8,.8),.4),.003)
    # orange flag on a whip
    cyl((.84,-1.50,1.30),(.93,-1.56,2.35),.006,blk); f=mat('flag',(1.,.17,.02),.6); X,Y=np.meshgrid(np.linspace(0,.30,30),np.linspace(-.12,.12,20)); k=1-X/.30; grid('flag',.93+X*.93,-1.58+Y*k-.18*X,2.27+.03*np.sin(X*26)+Y*.45*k,[f])
def snowcaps(X,Y,z,mi,inside,incab):
    # wind-blown snow lying on flat surfaces
    gy,gx=np.gradient(z,.0045); flat=1/(1+(gx**2+gy**2)*10); n=fbm(X*2.3,Y*1.3,6,3)+.25*fbm(X*14,Y*9,4,9)
    k=n*flat; k=np.where(mi==4,k*1.25,k); k=np.where(mi==1,k*.86,k); th=ss(.42,.60,k); logo=ss(.36,.52,np.hypot(X,Y+.14)); th=th*(.35+.65*logo)
    m=mat('snow',(.80,.85,.92),.75,bump=.5,bscale=130); step=3; X,Y,z,th,ins=[a[::step,::step] for a in(X,Y,z,th,inside)]
    Z=z+np.where(ins,.028*th-.012+.004*noise(X*60,Y*60),-1); o=grid('snow',X,Y,Z,[m]); import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if any(v.co.z<.6 for v in f.verts) or max(v.co.z for v in f.verts)-min(v.co.z for v in f.verts)>.07],context='FACES'); bm.to_mesh(o.data); bm.free()
