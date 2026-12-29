FL=(.10,.11,.10)
if kind=='s1':   # construction, summer afternoon
    rut,c=rutf(); lane=ss(2.5,1.7,np.abs(X-c)+.8*(fbm(X*.7,Y*.7,4,2)-.45)); Z=fbm(X*.45,Y*.45,5,1)*.35+fbm(X*3,Y*3,4,4)*.05; Z=Z*(1-lane*.6)-.10*rut+.022*treads(rut,c)+.05*np.exp(-((np.abs(X-c)-1.18)/.13)**2)*(.5+noise(X*5,Y*5)); flat=ss(9.6,9.0,np.abs(X+7.6)+0)*0
    pit=((X>-10.4)&(X<-4.3)&(Y>8.6)); Z=np.where(pit,Z*.3-.05,Z)
    dig=np.hypot((X-4.15)/1.15,(Y-6.55)/1.35)+.35*(fbm(X*1.6,Y*1.6,4,51)-.5); hole=ss(1.05,.62,dig); Z=Z-1.05*hole-.12*hole*fbm(X*4,Y*4,4,52); rim=np.exp(-((dig-1.12)/.17)**2); Z=Z+.13*rim*fbm(X*5,Y*5,4,53)*1.6
    hp=np.hypot((X-4.3)/1.45,(Y-2.7)/1.7)+.45*(fbm(X*1.3,Y*1.3,5,54)-.5); heap=ss(1.05,.05,hp); Z=Z+heap*(.95+.55*(fbm(X*2.6,Y*2.6,5,55)-.5))
    sp=np.clip(hole+heap*1.6+rim*.8,0,1)
    a={'g':ss(.42,.62,fbm(X*.5,Y*.5,5,11)),'l':lane,'sp':sp}; finish(Z,[layered('g',[('dirt_aerial_03',5.,.3,None,(1.0,.86,.70),.0),('aerial_ground_rock',4.4,1.1,'g',(.95,.80,.62),0),('gravel_ground_01',2.3,.4,'l',(.92,.74,.56),0),('excavated_soil_wall',2.6,.7,'sp',(.92,.68,.50),0)],bumpk=1.6)],a)
    rk=rocks(); scatter(rk,1100,.04,.15,lambda x,y:not(-9.9<x<-4.6 and y>9),Z); scatter(rk,110,.16,.42,lambda x,y:abs(x)>2.6 and not(-10<x<-4 and y>8.4) and not(x>5.6 and y>9),Z)
    # footing with rebar mat on the left
    box((-7.6,12.6,.18),(5.2,5.6,.5),con(),.02); box((-7.6,12.6,.42),(3.7,4.1,.12),mat('conc2',(.34,.33,.31),.9,bump=.4,bscale=18,vary=.4),.01)
    for k in range(13): cyl((-9.3+k*.285,10.7,.56),(-9.3+k*.285,14.5,.56),.012,steel(),n=8)
    for k in range(14): cyl((-9.4,10.75+k*.285,.58),(-5.8,10.75+k*.285,.58),.012,steel(),n=8)
    for k in range(9): cyl((-5.35,10.1+k*.62,.4),(-5.35+R(-.03,.03),10.1+k*.62,1.25),.013,steel(),n=8)
    for s in(-1,1): box((-7.6,12.6+s*2.88,.25),(5.5,.05,.62),wood(0),.004); box((-7.6+s*2.68,12.6,.25),(.05,5.7,.62),wood(1),.004)
    lumber(-5.2,5.2,.10); bars(-3.7,1.6,-.12,20,4.0,.017,.16); pipes3(-7.7,2.4,.22)
    zz=lambda x,y: float(Z[int((y+3.3)/stp),int((x+10.3)/stp)]); tripod(3.55,9.55,zz(3.55,9.55)); person(3.98,8.92,zz(3.98,8.92),.62); person(6.7,9.3,zz(6.7,9.3),2.3,(.05,.20,.55)); cyl((6.35,9.62,0),(6.35,9.62,2.0),.016,mat('red2',(.62,.03,.02),.4)); cyl((6.35,9.62,1.5),(6.35,9.62,2.05),.03,mat('yel',(.86,.52,.012),.34)); excavator(8.55,2.7,.10,.78)
    for x,y in((3.1,10.6),(3.1,14.2),(6.9,14.2),(6.9,10.6),(-3.0,3.4),(-2.9,8.6)): stake(x,y,zz(x,y))
    cone(2.9,16.2); lumber(6.6,16.4,1.35,6,3.2,3); [cone(x,y,zz(x,y),1.1,rz=R(0,1.5)) for x,y in((2.55,5.1),(2.6,7.9),(5.75,7.7))]
    light(38,-64,4.3,(1,.86,.68),.9,(.30,.44,.72),.55,FL)
if kind in('s2','under'):
    ln={'electric':lambda x,y: y-4.1-.35*np.sin(x*.5),'water':lambda x,y: y-11.3+x*.12,'comms':lambda x,y: y-7.6-.22*x,'gas':lambda x,y: x-2.75-.15*np.sin(y*.6),'sewer':lambda x,y: x+2.85+.1*np.sin(y*.4)}
    col={'electric':(.85,.02,.03),'water':(.02,.22,.80),'comms':(1.,.20,.0),'gas':(1.,.66,.0),'sewer':(.0,.42,.12)}
if kind=='s2':   # city street, autumn rain
    paintcol=1; Z=fbm(X*.35,Y*.35,4,3)*.05+.006*noise(X*30,Y*30); wet=ss(.50,.62,fbm(X*.42,Y*.8,6,21)); P=np.zeros((*X.shape,3)); pa=np.zeros_like(X); worn=ss(.28,.5,fbm(X*5,Y*5,4,31))
    lm=(np.abs(A-2.05)<.055)&(np.modf((Y+30)/3.2)[0]<.5); pa=np.where(lm,.8*ss(.25,.5,fbm(X*4,Y*4,4,8)),pa); P[lm]=(.7,.7,.68)
    for k in ln:
        d=np.abs(ln[k](X,Y)); al=Y if k in('gas','sewer') else X; m=ss(.075,.045,d+.03*(noise(X*22,Y*22)-.5))*(np.modf((al+40)/1.35)[0]<.62)*(.45+.55*worn)*.95; pa=np.where(m>pa,m,pa); P[m>.03]=col[k]
        # flow arrows
    for (x,y,c1) in((4.6,14.2,(1.,.66,0)),(-4.4,9.0,(.95,.05,.45)),(5.0,.6,(.95,.05,.45))):
        q=np.abs(np.hypot(X-x,Y-y)-.30)<.03; r=(np.abs(X-x)<.025)&(np.abs(Y-y)<.5)|(np.abs(Y-y)<.025)&(np.abs(X-x)<.5); m=(q|r)*(.5+.5*worn); pa=np.maximum(pa,m); P[q|r]=c1
    edge=6.55+.25*(fbm(Y*1.3,Y*0,3,5)-.5); tr=(X>edge)&(X<9.3); Z=np.where(tr,-1.5+.25*fbm(X*2,Y*2,4),Z); pile=(X>9.3); Z=np.where(pile,.1+.7*fbm(X*1.1,Y*1.1,5,2),Z)
    a={'wet':np.where(tr|pile,.15*wet,.42+.5*wet),'pa':pa*~tr,'s':((X>edge-.03)*1.),'w2':ss(.45,.6,fbm(X*.6,Y*.6,4,6))}
    finish(Z,[layered('g',[('worn_asphalt',2.4,.2,None,(.80,.82,.88),-.1),('asphalt_02',3.2,1.3,'w2',(.62,.64,.70),-.1),('excavated_soil_wall',3.,.4,'s',(.62,.52,.44),-.05)],wet=True,bumpk=1.2)],a,P)
    bl=mat('pblue',(.02,.16,.62),.28,0,.6,vary=.15,bscale=6); yl=mat('pyel',(.95,.56,.01),.3,0,.6,vary=.15,bscale=6)
    cyl((7.45,-4,-.75),(7.45,19,-.75),.24,bl,n=48); cyl((8.35,-4,-.85),(8.35,19,-.85),.15,yl,n=48)
    for y in(0.4,6.4,12.4): cyl((7.45,y-.22,-.75),(7.45,y+.22,-.75),.30,bl,n=48); 
    for y in(2.6,8.0,13.6): box((7.9,y,-.15),(3.0,.16,.16),steel(),.02); box((6.75,y,-.2),(.10,1.6,.5),wood(1),.01)
    mh=gltf('water_manhole_cover'); d=max(max(o.dimensions) for o in mh); [setattr(o,'hide_render',True) for o in mh]; [place(o,(4.35,9.55,.045),.5,.82/d) for o in mh]; cyl((4.35,9.55,0),(4.35,9.55,.045),.50,mat('ring',(.07,.07,.075),.4,.6,bump=.3),n=64)
    for x,y in((3.7,3.0),(5.7,5.3),(4.9,7.1),(5.9,10.6),(3.6,13.4),(-4.0,14.6),(-3.7,6.2)): cone(x,y,.02,1.25,rz=R(0,1.5))
    tripod(5.0,1.2,.02,True,1.1); lumber(-6.4,3.4,.05,6,3.6,3); bars(-7.9,3.0,.02,18,4.4); lumber(-7.0,12.2,.35,5,3.0,2)
    leaves(2600,lambda x,y:not 6.3<x<9.4 and (abs(x)>1.2 or random.random()<.35)); box((-9.4,8,.08),(1.6,30,.2),mat('kerb',(.09,.09,.092),.75,bump=.3,bscale=14,vary=.3),.03)
    light(48,-60,2.3,(.78,.86,1),10,(.34,.42,.55),1.15,(.05,.06,.07))
    for x,y in((4.8,5.2),(-5.2,10.2),(3.6,14.5),(-4.6,1.5)): l=bpy.data.lights.new('p','POINT'); l.energy=38; l.color=(1,.48,.16); l.shadow_soft_size=.25; o=bpy.data.objects.new('p',l); o.location=(x,y,2.6); bpy.context.collection.objects.link(o)
if kind=='under':  # the same street, soil removed
    Z=fbm(X*.8,Y*.8,5,3)*.35
    for k in ln: Z-= .30*np.exp(-(ln[k](X,Y)/.42)**2)
    a={'g':ss(.42,.6,fbm(X*.7,Y*.7,5,4))}; finish(Z,[layered('g',[('excavated_soil_wall',3.2,.4,None,(.95,.80,.66),0),('dirt_aerial_02',4.,1.,'g',(.72,.56,.44),0)],bumpk=2.)],a); rk=rocks(); scatter(rk,420,.05,.24,lambda x,y:all(abs(float(f(np.array(x),np.array(y))))>.3 for f in ln.values()),Z)
    rad={'electric':.085,'comms':.10,'water':.17,'gas':.13,'sewer':.23}; dep={'sewer':-.02,'water':.10,'gas':.30,'comms':.44,'electric':.52}; t=np.linspace(-11,19,240)
    for k,f in ln.items():
        pts=[(x,-float(f(np.array(x),np.array(0.))),dep[k]) for x in np.linspace(-11,11,160)] if k not in('gas','sewer') else [(-float(f(np.array(0.),np.array(y))),y,dep[k]) for y in t]
        c1=col[k]; tube(pts,rad[k],mat('p'+k,c1,.30,0,.6,vary=.12,bscale=5),32); b=mat('b'+k,tuple(v*.8+.01 for v in c1),.4)
        for i in range(12,len(pts)-1,34): cyl(pts[i-1],pts[i+1],rad[k]*1.22,b,n=48)
    light(46,-60,3.4,(1,.90,.76),3,(.40,.45,.55),.7,FL)
if kind=='s3':   # highway works, first snow, dusk
    paintcol=1; Z=fbm(X*.35,Y*.35,4,3)*.05; n=fbm(X*.8,Y*.35,5,12); bank=ss(3.7,5.6,A+1.3*(n-.45)+.3*(X>0)); Z+=bank*(.12+.55*fbm(X*.9,Y*.9,5,14))+.05*fbm(X*4,Y*4,4)*bank; dust=np.clip(ss(.50,.74,fbm(X*1.6,Y*.45,6,17))*.8+ss(2.9,4.2,A+(n-.45))*.8,0,1); dust*=1-.75*np.exp(-((A-.86)/.22)**4); worn=ss(.25,.5,fbm(X*5,Y*5,4,31))
    lm=(np.abs(A-2.35)<.065)&(np.modf((Y+30)/3.75)[0]<.42); P=np.zeros((*X.shape,3)); P[lm]=(.78,.78,.76); pa=lm*(.35+.6*worn)*(1-dust*.7)
    a={'d':dust,'b':bank,'pa':pa,'wet':.35*ss(.5,.6,fbm(X*.4,Y*.4,4,3))*(1-bank)*(1-dust)}; finish(Z,[layered('g',[('asphalt_02',3.2,.2,None,(.55,.57,.62),0),('asphalt_snow',2.6,.5,'d',(.92,.95,1.),0),('snow_02',3.,.4,'b',(.92,.95,1.),0)],wet=True,bumpk=1.3)],a,P)
    br=gltf('concrete_road_barrier_02'); [setattr(o,'hide_render',True) for o in br]; mx=max(max(o.dimensions) for o in br); sn=mat('sn',(.80,.85,.92),.8,bump=.4,bscale=40)
    for k in range(8):
        y=-2.6+k*2.75; box((-5.15,y,.12),(.62,2.6,.24),con(),.03); box((-5.15,y,.42),(.36,2.6,.5),con(),.10); box((-5.15,y,.72),(.20,2.6,.30),con(),.03); xx=np.linspace(-.10,.10,8); yy=np.linspace(-1.28,1.28,90); U,V=np.meshgrid(xx,yy); grid('cap',-5.15+U,y+V,.86+.075*(1-(U/.105)**2)*(.35+fbm(V*2+k*9,U*3,3)),[sn]); cyl((-5.15,y+1.30,.55),(-5.15,y+1.45,.55),.03,steel())
    for y in(-1.4,3.1,7.6,12.1,16.6): drum(4.1+R(-.12,.12),y)
    # grader wheels and blade at the right edge
    ye=mat('cat',(.82,.42,.018),.38,0,.4,bump=.06,bscale=14,vary=.25); rub=mat('rub',(.02,.02,.021),.85,bump=.5,bscale=60); sm=mat('exb',(.025,.025,.026),.6)
    for y in(6.2,8.0,13.2):
        cyl((7.6,y,.72),(8.15,y,.72),.72,rub,n=72); cyl((7.56,y,.72),(7.62,y,.72),.40,ye,n=48)
        for k in range(26): t=k/26*6.283; box((7.88,y+math.cos(t)*.735,.72+math.sin(t)*.735),(.54,.075,.06),rub,.015,rx=t+1.57,rz=0)
    box((8.9,7.1,1.5),(1.3,3.8,.9),ye,.12); box((9.0,9.9,1.9),(1.25,1.5,1.5),sm,.10); box((9.0,9.9,2.68),(1.15,1.4,.05),ye,.05); box((9.1,12.3,1.5),(.35,4.2,.35),ye,.05); o=box((8.4,11.4,.45),(3.6,.10,.62),ye,.03,rz=.5); box((8.9,6.6,1.97),(.9,2.2,.03),sm,.01)
    for y in(6.0,8.2): box((8.9,y,2.0),(1.2,1.0,.07),sn,.03)
    light(20,-62,2.5,(1,.70,.46),1.5,(.22,.30,.52),.62,(.10,.08,.09))
if kind=='s4':   # pipeline right of way, blizzard, blue hour
    rut,c=rutf(.86,.20,.14); Z=fbm(X*.30+Y*.1,Y*.22,5,3)*1.1+fbm(X*1.2+Y*.5,Y*.6-X*.3,5,8)*.18; Z*=ss(.9,3.2,A)*.85+.15; Z+=-.13*rut+.085*treads(rut,c,.17)+.07*np.exp(-((np.abs(X-c)-1.22)/.16)**2)*(.4+noise(X*4,Y*4)); far=ss(5.5,8.5,-X+1.5*(fbm(X*.5,Y*.5,4,5)-.5)); Z+=far*1.6*fbm(X*.7,Y*.7,6,9)
    a={'r':rut*.75,'f':far*ss(.5,.62,fbm(X*1.1,Y*1.1,6,13)),'k':ss(.4,.6,fbm(X*.5,Y*.5,4,22))}; finish(Z,[layered('g',[('snow_02',3.4,.4,None,(.95,.97,1.),0),('snow_field_aerial',6.,1.2,'k',(1.1,1.12,1.15),0),('asphalt_snow',2.,.2,'r',(.80,.86,.95),0),('aerial_ground_rock',3.,.3,'f',(.42,.44,.50),0)],bumpk=1.5)],a)
    pg=mat('pgreen',(.045,.13,.095),.32,.2,.5,bump=.05,vary=.3,bscale=5); sn=mat('sn',(.80,.85,.92),.8,bump=.4,bscale=40); wl=mat('weld',(.16,.13,.11),.5,.7,bump=.6,bscale=70); x0=4.7; zc=1.0
    cyl((x0,-4,zc),(x0,19,zc),.46,pg,n=96)
    for y in(-1.2,4.9,11.0,17.1): cyl((x0,y-.16,zc),(x0,y+.16,zc),.463,mat('bare',(.20,.19,.18),.45,.8,vary=.3),n=96); cyl((x0,y-.022,zc),(x0,y+.022,zc),.475,wl,n=96)
    U,V=np.meshgrid(np.linspace(-1,1,40),np.arange(-3.5,18.5,.05)); w1=.30*ss(.30,.62,fbm(V*.9,V*0,4,3)+.35*(noise(V*6,U*3)-.5)); grid('pc',x0-.05+U*w1,V,zc+np.sqrt(np.maximum(.46**2-(U*w1-.05)**2,0))+.055*(1-U**2)*np.minimum(1,w1*5)-.004,[sn])
    for y in(.6,3.0,7.0,9.2,13.2,15.4):
        for s in(0,1,2): box((x0,y,.10+.15*s),(1.9-.35*s,.24,.15),wood(s),.012,rz=R(-.03,.03))
        for s in(-1,1): box((x0+s*.62,y,.60),(.26,.22,.2),wood(1),.01,ry=-s*.5)
        ball((x0+.8,y,.32),(.28,.18,.07),sn); ball((x0-.8,y,.32),(.26,.17,.07),sn)
    rk=rocks(); scatter(rk,46,.35,1.3,lambda x,y:x<-5.8 or x>7.2,Z,.4,.6)
    for y in(1.5,8.4,15.0): stake(2.55,y,.1,1.0)
    light(26,-62,1.7,(.66,.80,1),5,(.14,.26,.62),.85,(.05,.08,.18))
if kind=='s5':   # transmission corridor, sunrise, melting snow
    rut,c=rutf(.86,.20,.14,9); lane=ss(2.1,1.3,np.abs(X-c)+.7*(fbm(X*.9,Y*.9,4,2)-.45)); mid=np.exp(-((X-c)/.34)**4)*lane; Z=(fbm(X*.35,Y*.35,5,1)-.5)*.5*(1-lane*.7)+fbm(X*4,Y*4,4,4)*.06-.11*rut+.02*treads(rut,c,.13); sn=ss(.60,.68,fbm(X*.55,Y*.55,6,41)-.12*lane); Z+=sn*.10
    a={'l':lane*(1-mid*.8),'s':sn,'g':ss(.4,.62,fbm(X*.6,Y*.6,5,6))}; finish(Z,[layered('g',[('withered_grass',2.6,.3,None,(1.0,.88,.56),0),('forrest_ground_01',3.,1.2,'g',(1.0,.86,.52),0),('brown_mud_rocks_01',2.6,.2,'l',(1.55,1.22,.92),0),('snow_02',3.,.4,'s',(.95,.97,1.),0)],bumpk=1.7)],a)
    tr=gltf('fir_tree_01'); tint(tr,(1.6,1.5,1.0)); print('INFO: fir',[(o.name,tuple(round(v,1) for v in o.dimensions),len(o.data.polygons)) for o in tr]); [setattr(o,'hide_render',True) for o in tr]
    for x,y,s in((-8.9,2.6,.74),(-9.6,-1.4,.82),(-7.4,-2.6,.6),(9.6,14.2,.70),(8.7,17.4,.62),(9.9,-1.6,.5)):
        o=random.choice(tr); b=o.bound_box; cx=[sum(v[i] for v in b)/8 for i in range(3)]; q=place(o,(0,0,0),0,1); q.matrix_world=Matrix.Translation((x,y,.1))@Matrix.Rotation(R(0,6.28),4,'Z')@Matrix.Scale(s,4)@Matrix.Translation((-o.matrix_world.translation.x,-o.matrix_world.translation.y,0))@o.matrix_world
    gr=gltf('grass_medium_01'); tint(gr,(3.6,2.6,1.1)); [setattr(o,'hide_render',True) for o in gr]; scatter(gr,1500,.22,.55,lambda x,y:(abs(x)>2.0) and sn[int((y+3.3)/stp),int((x+10.3)/stp)]<.3,Z,.1,0)
    # lattice tower standing outside the frame: only its long shadow and one footing are seen
    gm=mat('galv',(.45,.47,.50),.45,.8); T0=Vector((-13.2,17.2,0)); hh=30
    def leg(sx,sy,h): w=2.9*(1-h/hh*.80); return T0+Vector((sx*w,sy*w,h))
    lv=[0,5,9.5,13.5,17,20,22.5,25,27.5,30]
    for sx in(-1,1):
        for sy in(-1,1): cyl(leg(sx,sy,0),leg(sx,sy,30),.10,gm,n=6)
    for a1,b1 in zip(lv,lv[1:]):
        for (p,q) in(((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1))): cyl(leg(*p,a1),leg(*q,b1),.055,gm,n=6); cyl(leg(*q,a1),leg(*p,b1),.055,gm,n=6); cyl(leg(*p,b1),leg(*q,b1),.055,gm,n=6)
    zz=lambda x,y: float(Z[int((y+3.3)/stp),int((x+10.3)/stp)]); tripod(5.3,10.4,zz(5.3,10.4),True,.6)
    for x,y in((3.0,2.2),(3.0,7.2),(3.0,12.6),(-3.0,4.6),(-3.0,14.9)): stake(x,y,zz(x,y),.95)
    rk=rocks(); scatter(rk,240,.04,.20,lambda x,y:abs(x)<3.0,Z); scatter(rk,16,.3,.7,lambda x,y:3<abs(x)<9,Z)
    light(27,-62,5.6,(1,.68,.38),.22,(.26,.36,.58),.62,(.20,.12,.07))
if kind=='s6':   # golden grass, boulders, drone pad
    rut,c=rutf(.86,.22,.12,15); lane=ss(2.2,1.45,np.abs(X-c)+.6*(fbm(X*.9,Y*.9,4,2)-.45)); Z=(fbm(X*.3,Y*.3,5,7)-.5)*.9*(1-lane*.8)+fbm(X*4,Y*4,4,4)*.05-.07*rut
    pad=np.hypot(X-4.2,Y-9.4); fl=ss(1.6,1.0,pad); zp=float(Z[int(12.7/stp),int(14.5/stp)]); Z=Z*(1-fl)+zp*fl
    a={'l':lane,'g':ss(.42,.6,fbm(X*.5,Y*.5,5,6))}; finish(Z,[layered('g',[('aerial_grass_rock',4.,.3,None,(1.0,.92,.62),0),('forrest_ground_01',3.,1.2,'g',(.80,.86,.45),0),('gravel_ground_01',2.4,.2,'l',(1.05,.88,.68),0)],bumpk=1.8)],a)
    gr=gltf('grass_medium_01'); tint(gr,(3.6,2.6,1.1)); [setattr(o,'hide_render',True) for o in gr]; scatter(gr,3600,.22,.60,lambda x,y:abs(x)>1.9+R(0,.5) and math.hypot(x-4.2,y-9.4)>.95,Z,.1,0)
    sh=gltf('shrub_03'); tint(sh,(2.2,1.8,1.0)); [setattr(o,'hide_render',True) for o in sh]; scatter(sh,60,.5,1.0,lambda x,y:abs(x)>2.6 and math.hypot(x-4.2,y-9.4)>1.6,Z,.1,0)
    rk=rocks(); scatter(rk,420,.03,.14,lambda x,y:abs(x)<2.4,Z); scatter(rk,60,.45,1.9,lambda x,y:abs(x)>3.0 and math.hypot(x-4.2,y-9.4)>1.9,Z,.3,.4)
    og=mat('padO',(.95,.17,.015),.55,bump=.1); pk=mat('padK',(.022,.023,.025),.7,bump=.15,bscale=60); z=zp
    cyl((4.2,9.4,z),(4.2,9.4,z+.035),.80,og,n=96); cyl((4.2,9.4,z+.03),(4.2,9.4,z+.042),.70,pk,n=96); cyl((4.2,9.4,z+.04),(4.2,9.4,z+.046),.46,og,n=96); cyl((4.2,9.4,z+.043),(4.2,9.4,z+.050),.425,pk,n=96)
    for x,s in((-.13,(.055,.42)),(.13,(.055,.42)),(0,(.24,.055))): box((4.2+x,9.4,z+.052),(*s,.006),og,.001)
    light(24,-62,5.4,(1,.68,.34),.7,(.24,.34,.58),.45,(.18,.12,.07))
if kind.startswith('soil'):  # walls of a cut, lit from the upper left, for the Below Grade design
    n0=(fbm(X*.35,Y*.6,6,int(kind[-1])*7)-.5); Z=n0*1.1+fbm(X*2,Y*2.6,5,3)*.18; rk=rocks(); a={'g':ss(.42,.62,fbm(X*.4,Y*.7,5,int(kind[-1])*3))}
    if kind=='soil1':
        finish(Z,[layered('g',[('brown_mud_rocks_01',6.,.2,None,(.80,.62,.48),0),('brown_mud_02' if os.path.exists(D+'tex/brown_mud_02_diff.jpg') else 'excavated_soil_wall',7.,1.,'g',(.60,.44,.32),0)],bumpk=2.2)],a); scatter(rk,260,.05,.32,lambda x,y:True,Z,.5,.3); rt=mat('root',(.20,.12,.07),.9,bump=.6,bscale=30,vary=.4)
        for k in range(46):
            x,y=R(-10,10),18.2; w=R(.02,.07); pts=[]; d=R(-.5,.5)
            for i in range(int(R(20,90))): pts.append((x,y,float(Z[min(max(int((y+3.3)/stp),0),Z.shape[0]-1),min(max(int((x+10.3)/stp),0),Z.shape[1]-1)])+.03)); d=d*.93+R(-.22,.22); x+=d*.16; y-=R(.05,.15)
            if len(pts)>4: tube(pts,w,rt)
    if kind=='soil2': finish(Z,[layered('g',[('excavated_soil_wall',8.,.1,None,(.98,.80,.64),0),('dirt_aerial_03',7.,1.,'g',(.92,.70,.52),0)],bumpk=2.2)],a); scatter(rk,120,.06,.5,lambda x,y:True,Z,.5,.4)
    if kind=='soil3': finish(Z,[layered('g',[('gravel_ground_01',5.,.1,None,(.80,.68,.56),0),('aerial_ground_rock',7.,1.,'g',(.78,.64,.52),0)],bumpk=2.2)],a); scatter(rk,1500,.10,.55,lambda x,y:True,Z,.6,.2); scatter(rk,170,.6,1.5,lambda x,y:True,Z,.6,.35)
    if kind=='soil4':
        rd=1-np.abs(2*fbm(X*.33+Y*.12,Y*.55,6,5)-1); Z=rd*2.2+fbm(X*3,Y*5,5,8)*.22; finish(Z,[layered('g',[('aerial_ground_rock',9.,.1,None,(.40,.46,.54),0),('worn_asphalt',6.,1.,'g',(.80,.90,1.05),0)],bumpk=2.4)],a)
    light(30,-40,4.6,(1,.88,.74),2,(.36,.42,.52),.55,FL)
