"""Compare old/opt-in river ribbon against actual exported terrain triangles.
Run Blender --background --python compare_contact.py -- BASE_JSON CANDIDATE_JSON.
"""
import json
import statistics
import sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path

a,b=(json.loads(Path(x).read_text()) for x in sys.argv[sys.argv.index('--')+1:])
for key in ('seed','terrain','vegetation','roads','structures','ports','actions','targets','decorations','shoreline','shoreLand','prototypes','status'):
    assert a[key]==b[key],key
verts=[]; faces=[]
for tile in a['terrain']:
    offset=len(verts)
    verts.extend(Vector(p) for p in tile['vertices'])
    faces.extend(tuple(offset+i for i in f) for f in tile['triangles'])
tree=BVHTree.FromPolygons(verts,faces,all_triangles=True)
for idx,(before,after) in enumerate(zip(a['rivers'],b['rivers'])):
    assert before['banks']==after['banks'] and before['water']==after['water']
    old=[];new=[];miss=0
    for n,(p,q) in enumerate(zip(before['vertices'],after['vertices'])):
        assert p[:2]==q[:2]
        if n%5 not in (0,4):
            assert p==q
            continue
        loc,*_=tree.ray_cast(Vector((p[0],p[1],100)),Vector((0,0,-1)))
        if loc is None:
            miss+=1
            continue
        old.append(10*(p[2]-loc.z));new.append(10*(q[2]-loc.z))
    def summary(gaps):
        return {'samples':len(gaps),'gap_above_0.2m':sum(g>.2 for g in gaps),'below_0.2m':sum(g<-.2 for g in gaps),'median_m':statistics.median(gaps),'max_m':max(gaps),'min_m':min(gaps)}
    print(json.dumps({'river':idx,'no_terrain_hit':miss,'before':summary(old),'after':summary(new)}))
