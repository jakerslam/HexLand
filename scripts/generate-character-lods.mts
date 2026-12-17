import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {MeshoptSimplifier} from 'meshoptimizer';
import {CHARACTER_ASSETS,characterLodIndexUrl} from '../packages/content/src/characters';
await MeshoptSimplifier.ready;
const urls=new Set(['/assets/environment/worker.glb',...CHARACTER_ASSETS.flatMap(a=>[a.model,...(a.mount?[a.mount]:[])])]);
const components:Record<number,[number,(b:Buffer,o:number)=>number]>={5121:[1,(b,o)=>b.readUInt8(o)],5123:[2,(b,o)=>b.readUInt16LE(o)],5125:[4,(b,o)=>b.readUInt32LE(o)],5126:[4,(b,o)=>b.readFloatLE(o)]};
mkdirSync('apps/web/public/assets/characters/lods',{recursive:true});
for(const url of urls){
 const bytes=readFileSync('apps/web/public'+url),length=bytes.readUInt32LE(12),g=JSON.parse(bytes.subarray(20,20+length).toString()),bin=20+length+8;
 function accessor(i:number):number[]{
  const a=g.accessors[i],v=g.bufferViews[a.bufferView],[size,read]=components[a.componentType]!,width=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4} as Record<string,number>)[a.type]!;
  const stride=v.byteStride??size*width,start=bin+(v.byteOffset??0)+(a.byteOffset??0);
  return Array.from({length:a.count*width},(_,k)=>read(bytes,start+Math.floor(k/width)*stride+(k%width)*size));
 }
 const result:Record<string,Record<string,string>>={'1':{},'2':{}};
 g.meshes.forEach((m:any,mi:number)=>m.primitives.forEach((p:any,pi:number)=>{
  if((p.mode!==undefined&&p.mode!==4)||p.indices===undefined||p.attributes.POSITION===undefined)return;
  const indices=Uint32Array.from(accessor(p.indices)),positions=Float32Array.from(accessor(p.attributes.POSITION));
  for(const [level,ratio,error] of [[1,.60,.035],[2,.28,.07]]){
   const [out]=MeshoptSimplifier.simplify(indices,positions,3,Math.max(3,Math.floor(indices.length*ratio!/3)*3),error!);
   if(out.length>=indices.length*.95)continue;
   const encoded=Buffer.alloc(out.length*4);out.forEach((v,k)=>encoded.writeUInt32LE(v,k*4));
   result[String(level)]![mi+':'+pi]=encoded.toString('base64');
  }
 }));
 writeFileSync('apps/web/public'+characterLodIndexUrl(url),JSON.stringify(result)+'\n');
}
