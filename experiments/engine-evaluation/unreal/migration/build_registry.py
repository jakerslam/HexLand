"""Build a deterministic inventory without importing or modifying source art."""
import argparse, hashlib, json, re, struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[4]
HERE=Path(__file__).resolve().parent
PUBLIC=ROOT/'apps/web/public'
def gltf_info(path):
    with path.open('rb') as f:
        header=f.read(20)
        if len(header)<20 or header[:4]!=b'glTF' or header[16:20]!=b'JSON':
            raise ValueError('Invalid GLB '+str(path))
        size=struct.unpack_from('<I',header,12)[0]
        return json.loads(f.read(size))
def destination(relative):
    parts=[re.sub(r'[^A-Za-z0-9_]','_',p) for p in relative.with_suffix('').parts]
    return '/Game/HexLand/Migrated/'+'/'.join(parts[1:])
PROCEDURAL=[
 ('terrain','packages/world/src/geographicalLayers.ts','Layered terrain fields'),
 ('terrain-mesh','packages/renderer/src/terrain/terrainSurface.ts','Hex terrain mesh'),
 ('vegetation','packages/renderer/src/terrain/forest/vegetationPlacement.ts','Vegetation placement'),
 ('rivers','packages/renderer/src/riverPresentation.ts','River curves'),
 ('roads','packages/renderer/src/roadGeometry.ts','Road mesh'),
 ('fields','packages/renderer/src/terrain/farmland','Crop geometry and animation'),
 ('pasture','packages/renderer/src/terrain/pasture','Grass geometry and animation'),
 ('mountains','packages/renderer/src/terrain/mountain','Mountain formation'),
 ('clay','packages/renderer/src/terrain/clay','Clay formation'),
 ('forest','packages/renderer/src/terrain/forest','Forest geometry'),
 ('ocean','packages/renderer/src/water','Water and waves'),
 ('settlement-details','packages/renderer/src/architecture/settlementDetails.ts','Settlement detail'),
 ('bandit-camp','packages/renderer/src/bandits','Bandit camp presentation'),
 ('naval-effects','packages/renderer/src/nautical','Vessels and water effects'),
 ('weather','packages/renderer/src/atmosphere','Atmospheric effects'),
 ('city-improvements','packages/renderer/src/cities','City improvements'),
 ('traders','packages/renderer/src/architecture/tradersTrade.ts','Traders structures'),
]
def build():
    assets=[]
    for path in sorted((PUBLIC/'assets').rglob('*.glb')):
        rel=path.relative_to(PUBLIC); doc=gltf_info(path)
        assets.append(dict(id=rel.with_suffix('').as_posix(),source=rel.as_posix(),
            kind='skeletal' if doc.get('skins') else 'static',category=rel.parts[1],
            sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
            provenance={'source':rel.as_posix(),'license':'See repository source provenance; individual license unverified'},
            destination=destination(rel),lod=('LOD1' if 'lod1' in rel.parts else 'LOD2' if 'lod2' in rel.parts else 'source'),materials=len(doc.get('materials',[])),
            textures=len(doc.get('images',[])),animations=[a.get('name','unnamed') for a in doc.get('animations',[])],
            meshCount=len(doc.get('meshes',[])),entities=[rel.parts[1]],importStatus='notImported',
            materialStatus='unverified',animationStatus='unverified',collisionStatus='unverified',
            placementStatus='unverified',visualVerification='unverified',knownDefects=[]))
    sources=[dict(source=p.relative_to(ROOT).as_posix(),kind='blenderSource',importStatus='sourceOnly')
             for p in sorted((ROOT/'assets/blender').rglob('*.blend'))]
    procedural=[dict(id='procedural/'+i,source=s,description=d,importStatus='requiresNativeAdapter')
                for i,s,d in PROCEDURAL]
    support=[dict(source=p.relative_to(PUBLIC).as_posix(),kind=p.suffix.lstrip('.'),status='sourceOnly')
             for p in sorted((PUBLIC/'assets').rglob('*')) if p.is_file() and p.suffix.lower()!='.glb']
    return dict(version=2,assets=assets,blenderSources=sources,procedural=procedural,supportFiles=support)
if __name__=='__main__':
    data=build()
    (HERE/'registry.json').write_text(json.dumps(data,indent=2)+'\n')
    print(f"{len(data['assets'])} GLBs, {len(data['blenderSources'])} Blender sources, {len(data['procedural'])} procedural families")
