import bpy, numpy as np, math, os, sys, random, json
from mathutils import Vector, Matrix
D=os.path.dirname(os.path.abspath(__file__)).replace('\\','/')+'/'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def setup(w,h,spp,transparent=False,exposure=0,look='AgX - High Contrast'):
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
    c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.transmission_bounces=4; c.transparent_max_bounces=8; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.render.film_transparent=transparent
    s.view_settings.view_transform='AgX'; s.view_settings.look=look; s.view_settings.exposure=exposure
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if transparent else 'RGB'; s.render.threads_mode='FIXED'; s.render.threads=6
def cam(cx,cy,scale):
    d=bpy.data.cameras.new('c'); d.type='ORTHO'; d.ortho_scale=scale; d.clip_end=300; o=bpy.data.objects.new('c',d); o.location=(cx,cy,100); bpy.context.collection.objects.link(o); bpy.context.scene.camera=o
def light(elev=38,az=-52,strength=4.,color=(1,.9,.76),angle=1.,sky=(.42,.56,.8),skyk=.7,horizon=None):
    """az: where the sun stands, degrees clockwise from up (+y); -52 = upper left"""
    l=bpy.data.lights.new('sun','SUN'); l.energy=strength; l.color=color; l.angle=math.radians(angle); o=bpy.data.objects.new('sun',l)
    a=math.radians(az); e=math.radians(elev); v=Vector((math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e))); o.rotation_euler=v.to_track_quat('Z','Y').to_euler(); bpy.context.collection.objects.link(o)
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; n=w.node_tree.nodes; L=w.node_tree.links; bg=n['Background']; bg.inputs[1].default_value=skyk
    tc=n.new('ShaderNodeTexCoord'); sp=n.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sp.inputs[0]); r=n.new('ShaderNodeValToRGB'); L.new(sp.outputs[2],r.inputs[0]); h=horizon or tuple(min(1,c*1.5+.12) for c in sky)
    r.color_ramp.elements[0].color=(*h,1); r.color_ramp.elements[1].color=(*sky,1); r.color_ramp.elements[1].position=.75
    # soft clouds, so paint and glass have something to reflect
    ns=n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=2.2; ns.inputs['Detail'].default_value=5; L.new(tc.outputs['Generated'],ns.inputs[0]); r2=n.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position=.45; r2.color_ramp.elements[1].position=.68; L.new(ns.outputs[0],r2.inputs[0])
    m=n.new('ShaderNodeMix'); m.data_type='RGBA'; mt=n.new('ShaderNodeMath'); mt.operation='MULTIPLY'; r3=n.new('ShaderNodeMapRange'); r3.inputs[1].default_value=.35; r3.inputs[2].default_value=.75; L.new(sp.outputs[2],r3.inputs[0]); L.new(r2.outputs[0],mt.inputs[0]); L.new(r3.outputs[0],mt.inputs[1]); L.new(mt.outputs[0],m.inputs[0]); L.new(r.outputs[0],m.inputs[6]); m.inputs[7].default_value=(*[min(1.6,c*1.5+.25) for c in sky],1); L.new(m.outputs[2],bg.inputs[0])
_m={}
def mat(name,color,rough=.5,metal=0.,coat=0.,emit=None,ek=0.,trans=0.,bump=0.,bscale=60.,vary=0.,spec=.5):
    if name in _m: return _m[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; L=m.node_tree.links; b=n['Principled BSDF']; i=b.inputs
    i['Base Color'].default_value=(*color,1); i['Roughness'].default_value=rough; i['Metallic'].default_value=metal; i['Coat Weight'].default_value=coat; i['Coat Roughness'].default_value=.04; i['Transmission Weight'].default_value=trans; i['Specular IOR Level'].default_value=spec
    if emit: i['Emission Color'].default_value=(*emit,1); i['Emission Strength'].default_value=ek
    if bump or vary:
        t=n.new('ShaderNodeTexCoord'); x=n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=bscale; x.inputs['Detail'].default_value=6; L.new(t.outputs['Object'],x.inputs[0])
        if bump: bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.02; L.new(x.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],i['Normal'])
        if vary:
            y=n.new('ShaderNodeTexNoise'); y.inputs['Scale'].default_value=bscale*.12; y.inputs['Detail'].default_value=8; L.new(t.outputs['Object'],y.inputs[0]); r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.7; r.color_ramp.elements[0].color=(*[c*(1-vary) for c in color],1); r.color_ramp.elements[1].color=(*[min(1,c*(1+vary*.5)) for c in color],1); L.new(y.outputs[0],r.inputs[0]); L.new(r.outputs[0],i['Base Color'])
    _m[name]=m; return m
def obj(name,verts,faces,m,smooth=False,mi=None):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); 
    for x in (m if isinstance(m,list) else [m]): me.materials.append(x)
    if smooth: me.shade_smooth()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
def box(c,s,m,bev=.01,rz=0,rx=0,ry=0,seg=3):
    x,y,z=[k/2 for k in s]; v=[(a*x,b*y,d*z) for a in(-1,1) for b in(-1,1) for d in(-1,1)]
    o=obj('b',v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m); o.location=c; o.rotation_euler=(rx,ry,rz)
    if bev>0: b=o.modifiers.new('b','BEVEL'); b.width=min(bev,min(s)*.49); b.segments=seg; o.data.shade_smooth(); b.harden_normals=False
    return o
def cyl(a,b,r,m,r2=None,n=24,cap=True):
    a=Vector(a); b=Vector(b); d=b-a; q=d.to_track_quat('Z','Y'); r2=r if r2 is None else r2; v=[];f=[]
    for k,(p,R) in enumerate(((a,r),(b,r2))):
        for i in range(n): t=2*math.pi*i/n; v.append(p+q@Vector((math.cos(t)*R,math.sin(t)*R,0)))
    for i in range(n): f.append((i,(i+1)%n,n+(i+1)%n,n+i))
    o=obj('cy',v,f,m,True)
    if cap: obj('cap',v,[tuple(range(n))[::-1],tuple(range(n,2*n))],m)
    return o
def ball(c,s,m,seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,location=c); o=bpy.context.object; o.scale=s if hasattr(s,'__len__') else (s,s,s); o.data.materials.append(m); o.data.shade_smooth(); return o
def tube(pts,r,m,n=12):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=n//4; sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts): p.co=(*q,1)
    cu.materials.append(m); cu.use_fill_caps=True; o=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(o)
    for p in sp.points: pass
    return o
def grid(name,X,Y,Z,mats,mi=None,attrs={},smooth=True):
    h,w=X.shape; me=bpy.data.meshes.new(name); co=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32); idx=np.arange(h*w).reshape(h,w); q=np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1).reshape(-1,4).astype(np.int32)
    me.vertices.add(len(co)); me.vertices.foreach_set('co',co.ravel()); me.loops.add(q.size); me.loops.foreach_set('vertex_index',q.ravel()); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start',np.arange(0,q.size,4,dtype=np.int32)); 
    for m in mats: me.materials.append(m)
    if mi is not None: me.polygons.foreach_set('material_index',mi[:-1,:-1].ravel().astype(np.int32))
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(q),bool))
    for k,a in attrs.items(): at=me.attributes.new(k,'FLOAT','POINT'); at.data.foreach_set('value',a.astype(np.float32).ravel())
    me.update(calc_edges=True); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
def hsh(i,j,s): return np.modf(np.abs(np.sin(i*127.1+j*311.7+s*74.7)*43758.5453))[0]
def noise(x,y,s=0):
    i=np.floor(x);j=np.floor(y);f=x-i;g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g)
    return (hsh(i,j,s)*(1-f)+hsh(i+1,j,s)*f)*(1-g)+(hsh(i,j+1,s)*(1-f)+hsh(i+1,j+1,s)*f)*g
def fbm(x,y,o=5,s=0):
    r=0;a=.5
    for k in range(o): r=r+a*noise(x,y,s+k); x,y=x*1.62+y*1.18+3.1,y*1.62-x*1.18+1.7; a*=.5
    return r
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def gltf(name,sel=None):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=D+f'mod/{name}/{name}.gltf'); new=[o for o in bpy.data.objects if o not in before]; bpy.context.view_layer.update(); return [o for o in new if o.type=='MESH']
def join_model(name):
    os_=gltf(name); return os_
def place(o,loc,rz=0,s=1,tilt=(0,0)):
    n=bpy.data.objects.new(o.name+'i',o.data); n.matrix_world=Matrix.Translation(loc)@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(tilt[0],4,'X')@Matrix.Rotation(tilt[1],4,'Y')@Matrix.Scale(s,4)@Matrix.LocRotScale(None,o.matrix_world.to_quaternion(),o.matrix_world.to_scale()); bpy.context.collection.objects.link(n); return n
GEO=os.environ.get('GEO')
def geo(p):
    """shape instead of light: shading normal, world position and material number of every pixel, for relief, parallax and point clouds"""
    sc=bpy.context.scene; c=sc.cycles; c.samples=int(os.environ.get('GEOSPP','6')); c.use_denoising=False; c.use_adaptive_sampling=False; c.max_bounces=0; vl=sc.view_layers[0]; vl.use_pass_normal=True; vl.use_pass_position=True; vl.use_pass_material_index=True
    for i,m in enumerate(bpy.data.materials): m.pass_index=i
    json.dump({m.pass_index:m.name for m in bpy.data.materials},open(D+'geo/'+p.replace('.png','.json'),'w'))
    sc.use_nodes=True; t=sc.node_tree; t.nodes.clear(); r=t.nodes.new('CompositorNodeRLayers'); f=t.nodes.new('CompositorNodeOutputFile'); f.base_path=D+'geo/'; f.format.file_format='OPEN_EXR'; f.format.color_depth='32'; f.format.color_mode='RGBA'; f.file_slots.clear()
    for k in('Normal','Position','IndexMA'): f.file_slots.new(p.replace('.png','-')+k+'-'); t.links.new(r.outputs[k],f.inputs[-1])
    sc.render.filepath=D+'geo/tmp.png'; bpy.ops.render.render(write_still=True); print('SAVED geo',p)
def render(p):
    if GEO: return geo(p)
    bpy.context.scene.render.filepath=D+'out/'+p; bpy.ops.render.render(write_still=True); print('SAVED',p)
