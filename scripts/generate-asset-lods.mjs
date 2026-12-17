import {readFileSync,writeFileSync} from 'node:fs';
import {MeshoptSimplifier} from 'meshoptimizer';
await MeshoptSimplifier.ready;
const result={};
for(const [name,file] of Object.entries({village:'buildings/hexland-village',city:'buildings/hexland-city'})){
 const bytes=readFileSync('apps/web/public/assets/'+file+'.glb');
 const jsonLength=bytes.readUInt32LE(12),gltf=JSON.parse(bytes.subarray(20,20+jsonLength).toString());
 const binStart=20+jsonLength+8;
 const components={5121:[1,'readUInt8'],5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5126:[4,'readFloatLE']};
 function readAccessor(index){
  const a=gltf.accessors[index],view=gltf.bufferViews[a.bufferView], [size,method]=components[a.componentType];
  const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],stride=view.byteStride??size*width,start=binStart+(view.byteOffset??0)+(a.byteOffset??0);
  return Array.from({length:a.count*width},(_,i)=>bytes[method](start+Math.floor(i/width)*stride+(i%width)*size));
 }
 let before=0,after=0;result[name]={};
 gltf.meshes.forEach((mesh,mi)=>mesh.primitives.forEach((p,pi)=>{
  if(p.mode!==undefined&&p.mode!==4||p.indices===undefined||p.attributes.POSITION===undefined)return;
  const indices=Uint32Array.from(readAccessor(p.indices)),positions=Float32Array.from(readAccessor(p.attributes.POSITION));
  const target=Math.max(3,Math.floor(indices.length*.48/3)*3);
  const [reduced]=MeshoptSimplifier.simplify(indices,positions,3,target,.035);
  before+=indices.length/3;after+=reduced.length/3;
  if(reduced.length<indices.length*.95){
   const encoded=Buffer.alloc(reduced.length*4);reduced.forEach((v,i)=>encoded.writeUInt32LE(v,i*4));
   result[name][mi+':'+pi]=encoded.toString('base64');
  }
 }));
 console.log(name,before,'→',after);
}
writeFileSync('packages/renderer/src/terrain/buildings/assetLods.json',JSON.stringify(result)+'\n');
