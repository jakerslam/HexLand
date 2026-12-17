import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(new URL('../packages/renderer/package.json',import.meta.url));
const {Matrix4,Vector3,Quaternion,Box3}=require('three');
const ids=['beacon','citadel','observatory','shipyard','aqueduct'];
const entries={};
for(const id of ids)for(const suffix of ['1','2','3','4','lod2']){
 const file=`apps/web/public/assets/monuments/${id}-${suffix}.glb`;
 const bytes=await readFile(file),length=bytes.readUInt32LE(12);
 const gltf=JSON.parse(bytes.toString('utf8',20,20+length));
 const bounds=new Box3();let triangles=0,primitives=0;
 function visit(index,parent){
  const node=gltf.nodes[index];
  const local=node.matrix?new Matrix4().fromArray(node.matrix):new Matrix4().compose(
   new Vector3().fromArray(node.translation??[0,0,0]),new Quaternion().fromArray(node.rotation??[0,0,0,1]),new Vector3().fromArray(node.scale??[1,1,1]));
  const world=new Matrix4().multiplyMatrices(parent,local);
  if(node.mesh!==undefined)for(const p of gltf.meshes[node.mesh].primitives){
   const a=gltf.accessors[p.attributes.POSITION];
   if(a.min&&a.max)bounds.union(new Box3(new Vector3().fromArray(a.min),new Vector3().fromArray(a.max)).applyMatrix4(world));
   const count=gltf.accessors[p.indices??p.attributes.POSITION].count;
   if(p.mode===undefined||p.mode===4)triangles+=Math.floor(count/3);
   primitives++;
  }
  for(const child of node.children??[])visit(child,world);
 }
 for(const root of gltf.scenes[gltf.scene??0].nodes)visit(root,new Matrix4());
 const round=v=>v.toArray().map(n=>+n.toFixed(4));
 entries[id+'-'+suffix]={file,bytes:bytes.length,triangles,primitives,
  boundsYUp:{min:round(bounds.min),max:round(bounds.max),size:round(bounds.getSize(new Vector3()))},
  materials:(gltf.materials??[]).map(m=>m.name),
  pivots:gltf.nodes.map(n=>n.name).filter(n=>n&&/Pivot|Rotor|Flow/.test(n))};
}
await writeFile('assets/metadata/monument-runtime-manifest.json',JSON.stringify({coordinates:'glTF Y-up, authored units; runtime normalizes footprint',entries},null,2)+'\n');
