import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

export type MonumentId='beacon'|'citadel'|'observatory'|'shipyard'|'aqueduct'|'greatWall'|'greatBridge'|'grandTheater'|'grandCastle'|'grandMonument';
export type MonumentLod='detail'|'distant';
export interface MonumentDefinition {
 id:MonumentId;name:string;category:'maritime'|'fortification'|'scholarship'|'infrastructure';
 source:string;stages:readonly string[];lods:readonly MonumentLod[];footprint:number;
 attachmentPoints:readonly string[];animations:readonly string[];materials:readonly string[];
 license:string;
}
const define=(id:MonumentId,name:string,category:MonumentDefinition['category'],attachmentPoints:string[],animations:string[]):MonumentDefinition=>({
 id,name,category,source:'assets/blender/monuments/'+id+'-master.blend',
 stages:[1,2,3,4].map(stage=>id+'-'+stage),lods:['detail','distant'],footprint:.78,
 attachmentPoints,animations,materials:['Beacon heraldry','Beacon lamp','Beacon windows','Monument channel water'],license:'Original HexLand artwork'
});
export const MONUMENTS:Record<MonumentId,MonumentDefinition>={
 beacon:define('beacon','Beacon of Tides','maritime',['Beacon_LanternRotor','Beacon_FlagPivot'],['lantern rotation','banner']),
 citadel:define('citadel','Highland Citadel','fortification',['Citadel_BannerPivot'],['banner']),
 observatory:define('observatory','Celestial Observatory','scholarship',['Observatory_Rotor','Observatory_BannerPivot'],['telescope','banner']),
 shipyard:define('shipyard','Grand Shipyard','maritime',['Shipyard_Rotor','Shipyard_BannerPivot'],['crane','banner']),
 aqueduct:define('aqueduct','Royal Aqueduct','infrastructure',['Aqueduct_Flow','Aqueduct_BannerPivot'],['water glints','banner']),
 greatWall:define('greatWall','Great Wall','fortification',[],[]),
 greatBridge:define('greatBridge','Great Bridge','infrastructure',[],[]),
 grandTheater:define('grandTheater','Grand Theater','scholarship',[],[]),
 grandCastle:define('grandCastle','Grand Castle','fortification',[],[]),
 grandMonument:define('grandMonument','Grand Monument','infrastructure',[],[])
};
type CachedAsset={request:Promise<THREE.Group>;users:number};
const cache=new Map<string,CachedAsset>();
const instanceUrls=new WeakMap<THREE.Group,string>();
function releaseSource(source:THREE.Group){
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 source.traverse(o=>{
  if(!(o instanceof THREE.Mesh))return;
  geometries.add(o.geometry);
  for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
 });
 for(const m of materials){
  for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);
  m.dispose();
 }
 for(const texture of textures)texture.dispose();
 for(const geometry of geometries)geometry.dispose();
}
type AnimatedParts={beacons:THREE.Object3D[];banners:THREE.Object3D[];telescopes:THREE.Object3D[];cranes:THREE.Object3D[];flows:THREE.Object3D[]};
const animatedParts=new WeakMap<THREE.Group,AnimatedParts>();
export function monumentAssetUrl(id:MonumentId,stage:number,lod:MonumentLod='detail'){
 if(!(id in MONUMENTS))throw new RangeError('Invalid monument');
 if(lod!=='detail'&&lod!=='distant')throw new RangeError('Invalid monument LOD');
 if(!Number.isInteger(stage)||stage<1||stage>4)throw new RangeError('Invalid monument stage');
 return '/assets/monuments/'+(stage===4&&lod==='distant'?id+'-lod2':id+'-'+stage)+'.glb';
}
export function loadMonument(id:MonumentId,stage:number,owner='#376db6',lod:MonumentLod='detail'):Promise<THREE.Group>{
 const url=monumentAssetUrl(id,stage,lod);
 let entry=cache.get(url);
 if(!entry){
  const request=new GLTFLoader().loadAsync(url).then(({scene})=>{
   const axis=new THREE.Group();scene.rotation.x+=Math.PI/2;axis.add(scene);axis.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(axis),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
   const root=new THREE.Group(),scale=MONUMENTS[id].footprint/Math.max(size.x,size.y);
   axis.position.set(-center.x,-center.y,-bounds.min.z);root.add(axis);root.scale.setScalar(scale);return root;
  }).catch(error=>{cache.delete(url);throw error;});
  entry={request,users:0};cache.set(url,entry);
 }
 entry.users++;
 return entry.request.then(source=>{
  const model=source.clone(true),owned:THREE.Material[]=[];
  const parts:AnimatedParts={beacons:[],banners:[],telescopes:[],cranes:[],flows:[]};
  model.traverse(object=>{
   if(object.name==='Beacon_LanternRotor')parts.beacons.push(object);
   if(object.name.includes('BannerPivot')||object.name==='Beacon_FlagPivot')parts.banners.push(object);
   if(object.name.startsWith('Observatory_Rotor'))parts.telescopes.push(object);
   if(object.name.startsWith('Shipyard_Rotor'))parts.cranes.push(object);
   if(object.name==='Aqueduct_Flow')parts.flows.push(object);
   if(!(object instanceof THREE.Mesh))return;
   const customize=(m:THREE.Material)=>{
    if(!m.name.includes('heraldry')&&!m.name.includes('lamp')&&!m.name.includes('windows')&&!m.name.includes('beam'))return m;
    const copy=m.clone();owned.push(copy);
    if(copy instanceof THREE.MeshStandardMaterial&&m.name.includes('heraldry'))copy.color.set(owner);
    return copy;
   };
   object.material=Array.isArray(object.material)?object.material.map(customize):customize(object.material);
   object.castShadow=true;object.receiveShadow=true;
  });
  model.userData.ownedMaterials=owned;animatedParts.set(model,parts);instanceUrls.set(model,url);return model;
 });
}
export function disposeMonument(model:THREE.Group){
 animatedParts.delete(model);
 const url=instanceUrls.get(model);
 if(url){
  instanceUrls.delete(model);
  const entry=cache.get(url);
  if(entry&&--entry.users===0){
   cache.delete(url);
   void entry.request.then(releaseSource).catch(()=>{});
  }
 }
 for(const material of (model.userData.ownedMaterials??[]) as THREE.Material[])material.dispose();
}
export function animateMonument(model:THREE.Group,time:number,night:number,wind=1){
 const parts=animatedParts.get(model);
 if(parts){
  for(const o of parts.beacons)o.rotation.y=time*.32;
  for(const o of parts.banners)o.rotation.y=Math.sin(time*2.2)*.08*wind;
  for(const o of parts.telescopes)o.rotation.y=time*.09;
  for(const o of parts.cranes)o.rotation.y=Math.sin(time*.20)*.12;
  for(const o of parts.flows)o.position.x=Math.sin(time*.7)*.035;
 }
 for(const material of (model.userData.ownedMaterials??[]) as THREE.Material[]){
  if(!(material instanceof THREE.MeshStandardMaterial))continue;
  if(material.name.includes('lamp'))material.emissiveIntensity=.35+night*2.7;
  if(material.name.includes('beam'))material.opacity=night*.13;
  if(material.name.includes('windows')){
   material.emissive.set('#ffc778');material.emissiveIntensity=night*.8;
  }
 }
}
