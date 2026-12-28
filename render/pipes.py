import sys; sys.path.insert(0,__file__.replace('\\','/').rsplit('/',1)[0])
from lib import *
reset(); setup(456,1600,96,True); T=8.; W=T*456/1600; cam(0,0,T)
c=[((.80,.015,.03),.055),((1.,.62,.0),.085),((1.,.20,.0),.055),((.015,.20,.78),.11),((.0,.36,.11),.13)]
for k,(col,r) in enumerate(c):
    x=-W/2+W*(.16+.16*k); m=mat(f'p{k}',col,.26,0,.7,vary=.10,bscale=6); d=mat(f'd{k}',tuple(v*.75 for v in col),.35)
    cyl((x,-6,.32),(x,6,.32),r,m,n=64)
    for y in(-2.9+.6*k,1.1+.6*k): cyl((x,y-.16,.32),(x,y+.16,.32),r*1.28,m,n=64); [cyl((x,y+s*.165,.32),(x,y+s*.20,.32),r*1.36,d,n=64) for s in(-1,1)]
bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.is_shadow_catcher=True
light(38,-70,4.2,(1,.92,.82),2.5,(.34,.42,.55),.75,(.1,.1,.1)); render('pipes.png')
