"""Export existing HexLand woodland meshes and deterministic preview placements."""
import bpy
import json
import math
import random
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'generated-fbx/woodland'
out.mkdir(parents=True,exist_ok=True)
trees=json.loads((root/'godot/woodland.json').read_text())
scene=json.loads((root/'results/scene.json').read_text())
for species,tree in trees.items():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    p=tree['positions']; c=tree['colors']
    verts=[(p[i],-p[i+1],p[i+2]) for i in range(0,len(p),3)]
    # Reflecting the source Y axis reverses winding. Restore outward normals.
    faces=[(i,i+2,i+1) for i in range(0,len(verts),3)]
    mesh=bpy.data.meshes.new(species);mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(species,mesh);bpy.context.collection.objects.link(obj)
    for name in ('wood','leaf'):
        mat=bpy.data.materials.get(name) or bpy.data.materials.new(name)
        mesh.materials.append(mat)
    for face in mesh.polygons:
        i=face.vertices[0]*3
        face.material_index=0 if c[i]>c[i+1]*1.15 else 1
    obj.select_set(True);bpy.context.view_layer.objects.active=obj
    bpy.ops.export_scene.fbx(filepath=str(out/(species+'.fbx')),use_selection=True,
        add_leaf_bones=False,axis_forward='-Z',axis_up='Y')
tiles={t['id']:t for t in scene['tiles']}
rng=random.Random(scene['seed'])
placements=[]
for mesh in scene['meshes']:
    if tiles[mesh['tileId']]['terrain']!='forest':continue
    cx,cy,_=mesh['vertices'][0]
    for j in range(5):
        angle=2*math.pi*(j/5+rng.uniform(-.05,.05))
        radius=rng.uniform(.32,.70)
        x=cx+radius*math.cos(angle);y=cy+radius*math.sin(angle)
        z=min(mesh['vertices'],key=lambda p:(p[0]-x)**2+(p[1]-y)**2)[2]
        placements.append(dict(species=rng.choice(['pine','oak','birch']),x=x,y=y,z=z,
                               scale=rng.uniform(.4,.6),yaw=rng.uniform(0,360)))
(out/'placements.json').write_text(json.dumps(placements))
