"""Apply recorded import results to the inventory. Visual status requires manual review."""
import json
from pathlib import Path
here=Path(__file__).resolve().parent
registry=json.loads((here/'registry.json').read_text())
report={r['id']:r for r in json.loads((here/'import-report.json').read_text())}
review=json.loads((here/'visual-review.json').read_text())
registry['sceneReview']=review
mesh_report=json.loads((here/'mesh-rendering.json').read_text())
non_nanite=set(mesh_report['updated']+mesh_report['alreadyDisabled'])
for asset in registry['assets']:
    result=report.get(asset['id'])
    if not result:continue
    asset['importStatus']=result['status']
    asset['unrealAssets']=result.get('meshes',[])
    asset['unrealAnimations']=result.get('animations',[])
    static=[p.split('.')[0] for p in asset['unrealAssets'] if '/StaticMeshes/' in p]
    if static:
        asset['staticRendering']='nonNanite' if all(p in non_nanite for p in static) else 'unverified'
    if result['status']!='imported':
        asset['knownDefects'].append(result.get('error','No mesh returned by importer'))
        continue
    asset['materialStatus']='importedUnverified'
    asset['animationStatus']=('importedUnverified' if result.get('animations') else
                              'flattenedForPreview' if asset['animations'] else 'notApplicable')
    asset['collisionStatus']='unverified'
    if asset['animations'] and not result.get('animations'):
        asset['knownDefects'].append('Source animation is not retained in the static preview.')
    if not result.get('prepared') and not result.get('skeletal'):
        asset['knownDefects'].append('Imported directly; transforms require visual review.')
    if asset['id'] in review['assets']:
        asset['visualVerification']='sceneLevelOnly'
        asset['placementStatus']='sceneObserved'
        asset['knownDefects'].extend(review['assets'][asset['id']])
for family in registry['procedural']:
    if family['id'].split('/')[-1] in {'terrain','terrain-mesh','vegetation','rivers','roads','fields','pasture'}:
        family['importStatus']='partialNativeAdapter'
        family['knownDefects']=['Coverage varies by scenario; visual parity remains unverified.']
(here/'registry.json').write_text(json.dumps(registry,indent=2)+'\n')
print(f'Applied {len(report)} import records')
