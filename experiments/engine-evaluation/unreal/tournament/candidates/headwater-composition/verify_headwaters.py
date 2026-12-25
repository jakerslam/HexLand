"""Inspect exact bridge mesh samples using Blender's existing BVH and mathutils.
blender -b --python verify_headwaters.py -- BASE_JSON STUDY_JSON
All distances are regional units (1 unit = 10 m).
"""
import json, math, statistics, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
a,b=(json.loads(Path(p).read_text()) for p in sys.argv[sys.argv.index('--')+1:])
assert a['seed']==b['seed']
for key in a:
    if key not in ('id','terrain','rivers','decorations'):assert a[key]==b[key],key
def by_key(d):return {(r['kind'],r['x'],r['y']):r for r in d}
old,new=by_key(a['decorations']),by_key(b['decorations'])
assert old.keys()<=new.keys() and all(old[k]==new[k] for k in old)
assert all(k[0]=='rock' for k in new.keys()-old.keys())
max_regain=0;changed=0;old_angles=[];new_angles=[]
for x,y in zip(a['terrain'],b['terrain']):
    assert x['id']==y['id'] and x['triangles']==y['triangles']
    for v,w in zip(x['vertices'],y['vertices']):
        assert v[:2]==w[:2] and w[2]>=v[2]-1e-9
        delta=w[2]-v[2];max_regain=max(max_regain,delta);changed+=delta>1e-10
    if x['biome']!='mountain':assert x==y;continue
    for tri in y['triangles']:
        if not any(x['normals'][i]!=y['normals'][i] for i in tri):continue
        p,q,r=(Vector(y['vertices'][i]) for i in tri)
        face=(q-p).cross(r-p).normalized()
        if face.z<0:face.negate()
        for i in tri:
            n,m=Vector(x['normals'][i]),Vector(y['normals'][i])
            assert abs(m.length-1)<1e-5 and m.z>=-1e-6
            old_angles.append(math.degrees(face.angle(n)))
            new_angles.append(math.degrees(face.angle(m)))
assert changed>0 and statistics.median(new_angles)<statistics.median(old_angles)
def tree(d):
    verts=[];faces=[]
    for t in d['terrain']:
        if t['biome'] in ('lake','fog'):continue
        off=len(verts);verts.extend(Vector(v) for v in t['vertices'])
        faces.extend(tuple(i+off for i in f) for f in t['triangles'])
    return BVHTree.FromPolygons(verts,faces,all_triangles=True)
def inspect(d):
    bv=tree(d);counts=[]
    for r in d['rivers']:
        v=list(map(Vector,r['vertices']))
        points=[p for i,p in enumerate(v) if i%5 in (1,2,3)]
        for face in r['water']:
            p,q,t=(v[i] for i in face)
            points.extend(((p+q+t)/3,(p+q)/2,(q+t)/2,(p+t)/2))
        diffs=[];bank_gaps=[]
        for p in points:
            loc,*_=bv.ray_cast(Vector((p.x,p.y,100)),Vector((0,0,-1)))
            if loc is not None:diffs.append(loc.z-p.z)
        for i,p in enumerate(v):
            if i%5 in (0,4):
                loc,*_=bv.ray_cast(Vector((p.x,p.y,100)),Vector((0,0,-1)))
                if loc is not None:bank_gaps.append(p.z-loc.z)
        counts.append({'water_samples':len(points),'terrain_hits':len(diffs),'water_above_terrain_min_m':-10*max(diffs),
                       'terrain_over_water_gt_2cm':sum(x>.002 for x in diffs),
                       'bank_hits':len(bank_gaps),'bank_abs_gap_gt_20cm':sum(abs(x)>.02 for x in bank_gaps)})
    return counts
before,after=inspect(a),inspect(b)
for idx,(r,s) in enumerate(zip(a['rivers'],b['rivers'])):
    assert r['water']==s['water'] and r['banks']==s['banks']
    rv,sv=r['vertices'],s['vertices']
    assert rv[2::5]==sv[2::5] # water centerline/levels are identical
    assert math.dist(sv[1][:2],sv[3][:2])<math.dist(rv[1][:2],rv[3][:2])
    start=math.ceil((len(rv)//5-1)*.12)*5
    assert max(math.dist(x,y) for x,y in zip(rv[start:],sv[start:]))<.001
    assert after[idx]['terrain_over_water_gt_2cm']==0
    assert after[idx]['bank_abs_gap_gt_20cm']==0
    assert before[idx]['terrain_hits']==after[idx]['terrain_hits']
print(json.dumps({'seed':a['seed'],'max_restored_relief_m':max_regain*10,'changed_height_vertices':changed,
    'new_rock_count':len(new)-len(old),'median_curve_normal_to_triangle_deg_before':statistics.median(old_angles),
    'median_curve_normal_to_triangle_deg_after':statistics.median(new_angles),'before':before,'after':after},indent=2))
