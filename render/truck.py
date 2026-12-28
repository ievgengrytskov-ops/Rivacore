import sys; sys.path.insert(0,__file__.replace('\\','/').rsplit('/',1)[0])
from lib import *; import truckmodel
kind,ppm,spp=sys.argv[-3],float(sys.argv[-2]),int(sys.argv[-1]); reset()
W,H=5.2,7.4; setup(int(W*ppm),int(H*ppm),spp,True)
truckmodel.build(snow=kind=='snow',beacon={'day':.8,'wet':5.,'snow':6.,'gold':1.2}[kind],lights={'day':.0,'wet':1.2,'snow':2.,'gold':.2}[kind])
if kind=='day': light(40,-64,4.4,(1,.90,.76),1.0,(.20,.34,.62),.62,(.10,.11,.10))
if kind=='wet': light(55,-64,1.0,(.80,.88,1),30,(.34,.42,.54),.62,(.05,.06,.07))
if kind=='snow': light(50,-64,.8,(.62,.75,1),40,(.26,.40,.78),.62,(.05,.07,.12))
if kind=='gold': light(24,-64,5.2,(1,.68,.36),1.2,(.22,.30,.50),.5,(.20,.12,.06))
bpy.ops.mesh.primitive_plane_add(size=40); p=bpy.context.object; p.is_shadow_catcher=True
c=bpy.data.cameras.new('c'); c.lens_unit='FOV'; T=math.radians(15); dist=26; c.sensor_fit='VERTICAL'; c.angle=2*math.atan(H/2/dist); co=bpy.data.objects.new('c',c); co.location=(.7,-.25-math.sin(T)*dist,.9+math.cos(T)*dist); co.rotation_euler=(T,0,0); bpy.context.collection.objects.link(co); bpy.context.scene.camera=co; render(f'truck-{kind}.png')
