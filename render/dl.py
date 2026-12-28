import json,urllib.request,os,sys,concurrent.futures as cf
H={'User-Agent':'texture-fetch/1.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=60).read()
T="dirt_aerial_02 dirt_aerial_03 aerial_ground_rock gravel_ground_01 muddy_tracks brown_mud_rocks_01 asphalt_02 worn_asphalt aerial_asphalt_01 asphalt_snow snow_02 snow_05 snow_field_aerial aerial_grass_rock sparse_grass forrest_ground_01 withered_grass grass_path_3 excavated_soil_wall rusty_metal_02 concrete_floor_worn_001 brown_planks_09".split()
M="fir_tree_01 fir_sapling_medium namaqualand_boulder_02 rock_moss_set_01 rock_07 concrete_road_barrier_02 water_manhole_cover shrub_03 grass_medium_01 korean_fire_extinguisher_01".split()
jobs=[]
for a in T+M:
    try: j=json.loads(get('https://api.polyhaven.com/files/'+a))
    except Exception as e: print('no',a,e); continue
    if a in T:
        for k,n in (('Diffuse','diff'),('nor_gl','nor'),('Rough','rough'),('Displacement','disp')):
            if k in j:
                x=j[k]['2k'].get('jpg') or j[k]['2k'].get('png'); jobs.append((x['url'],f'tex/{a}_{n}.jpg'))
    else:
        g=j['gltf']['1k']['gltf']; jobs.append((g['url'],f'mod/{a}/{a}.gltf'))
        for p,v in g['include'].items(): jobs.append((v['url'],f'mod/{a}/{p}'))
def do(x):
    u,p=x; os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p):
        b=get(u); open(p,'wb').write(b)
    return os.path.getsize(p)
with cf.ThreadPoolExecutor(8) as ex: s=sum(ex.map(do,jobs))
print(len(jobs),'files',s//2**20,'MB')
