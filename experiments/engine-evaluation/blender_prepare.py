"""Run with Blender in background. Creates disposable FBX imports for editor evaluation."""
import bpy, json, os
from pathlib import Path
root=Path(__file__).resolve().parent
repo=root.parents[1]
data=json.loads((root/'results/scene.json').read_text())
out=root/'generated-fbx'
out.mkdir(exist_ok=True)
palette={'mountain':'75818a','clay':'bf7950','forest':'487245','farmland':'bd9a43','pasture':'94b75e','lake':'438ea4','desert':'d3b47b'}
def clear():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
def material(name,hexcolor):
    mat=bpy.data.materials.get(name) or bpy.data.materials.new(name)
    rgb=[int(hexcolor[i:i+2],16)/255 for i in (0,2,4)]
    mat.diffuse_color=(*rgb,1)
    return mat
def mesh(name,verts,faces,mat):
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
def export(name):
    bpy.ops.export_scene.fbx(filepath=str(out/(name+'.fbx')),use_selection=False,add_leaf_bones=False,axis_forward='-Z',axis_up='Y',embed_textures=True,path_mode='COPY')
clear()
tiles={t['id']:t for t in data['tiles']}
for m in data['meshes']:
    terrain=tiles[m['tileId']]['terrain']
    mesh(m['tileId'],m['vertices'],m['triangles'],material(terrain,palette[terrain]))
for i,r in enumerate(data['rivers']):
    mesh('river'+str(i),r['vertices'],r['triangles'],material('river','397f91'))
export('terrain')
for key,path in data['assets'].items():
    clear()
    bpy.ops.import_scene.gltf(filepath=str(repo/'apps/web/public'/path.lstrip('/')))
    export(key)
clear()
placements=[dict(s,size=1.05 if s['asset']=='city' else .72) for s in data['structures']]+data['instances']
(out/'placements.json').write_text(json.dumps({'instances':placements}))
print('FBX evaluation inputs:',out)
