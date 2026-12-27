import {sampleTerrainHeight,logicalTerrainAt,type TerrainTransitionSettings} from '@hexlands/world';
import * as THREE from 'three';
import type {Road,Structure} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';
import {distanceToSegment} from '../../roadGeometry';
import {composeFarmland,type WheatPlant} from './farmlandComposition';
import {FARMLAND_PALETTE as p} from './farmlandPalette';
import type {MaterialRuntime} from '../../materials/materialRegistry';
import {ROAD_ART,WORLD_MOTION_DIRECTIONS} from '../../visualConfiguration';

export interface FarmlandRenderOptions{paintover?:boolean;strategicLodPreview?:boolean;cropDensity?:number;showInfrastructure?:boolean;structures?:Record<string,Structure>;transitions?:TerrainTransitionSettings}
export interface FarmlandLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];cropCount:number;update:(time:number,wind?:number,strength?:number,zoom?:number,interaction?:{value:THREE.Vector4})=>void}
type RoadSegment={a:WorldGraph['nodes'][string];b:WorldGraph['nodes'][string]};
const fieldColors=['#ddb44d','#efc857','#f4d977','#d8a93d','#f7df91'].map(color=>new THREE.Color(color));

/** Reuse the established distant crop mesh earlier in an isolated strategic
 * preview. The production thresholds remain unchanged until visual review. */
export function useDistantCropGeometry(zoom:number,wasDistant:boolean,preview=false){
 // A fitted Classic board is approximately 1.74x on desktop/landscape.
 // Enter at that real strategic view, but retain full detail at zoom 2.
 const [enter,exit]=preview?[1.85,2.0]:[1.1,1.4];
 return zoom<(wasDistant?exit:enter);
}

export function createFarmlandLayer(world:WorldGraph,roads:Record<string,Road>,options:FarmlandRenderOptions={},materialRuntime?:MaterialRuntime):FarmlandLayer{
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],plants:WheatPlant[]=[],roadSegments=options.showInfrastructure===false?[]:Object.values(roads).map(road=>{const connection=world.connections[road.connectionId];if(!connection)return null;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return a&&b?{a,b}:null;}).filter((segment):segment is RoadSegment=>segment!==null);
 for(const tile of Object.values(world.tiles)){
  const cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2);
  const margin=options.transitions?.enabled&&['pasture','forest'].includes(tile.terrainId)&&Array.from({length:6},(_,i)=>{
   const a=(i+.5)*Math.PI/3;return logicalTerrainAt(world,cx+1.75*Math.cos(a),cy+1.75*Math.sin(a))?.terrainId;
  }).includes('farmland');
  if(tile.terrainId==='farmland'||margin)plants.push(...composeFarmland(world,tile,{density:options.cropDensity,transitions:options.transitions,structures:options.showInfrastructure===false?{}:options.structures}).plants);
 }
 if(!plants.length)return{group,geometries,materials,cropCount:0,update:()=>{}};
 const cropShaders:{uniforms:{uCropTime:{value:number}}}[]=[];
 const geometry=createWheatClusterGeometry(),distantGeometry=createDistantWheatGeometry(options.strategicLodPreview===true),cropMeshes:THREE.InstancedMesh[]=[];
 if(options.paintover){accentGrainHeads(geometry);accentGrainHeads(distantGeometry);}
 geometries.push(geometry,distantGeometry);let distant=false;
 const groups:[WheatPlant[],WheatPlant[]]=[[],[]];for(const plant of plants){if(roadSegments.some(({a,b})=>distanceToSegment(plant.x,plant.y,a.x,a.y,b.x,b.y)<ROAD_ART.width/2+.025))continue;const fades=plant.faded;groups[fades?1:0].push(plant);}
 const windStrength={value:1};
 const pointerInteraction={value:new THREE.Vector4()};
 const windAngle=THREE.MathUtils.degToRad(WORLD_MOTION_DIRECTIONS.wind),windDirection=new THREE.Vector2(Math.cos(windAngle),Math.sin(windAngle));
 const addPlants=(items:WheatPlant[],fade:boolean)=>{if(!items.length)return;const material=materialRuntime?.standard('vegetation.crops',{tint:'#ffffff'},{color:'#ffffff',vertexColors:true,flatShading:true,side:THREE.DoubleSide,...(options.paintover?{map:null}:{}),transparent:fade,opacity:fade?.32:1,depthWrite:!fade})??new THREE.MeshLambertMaterial({color:'#ffffff',vertexColors:true,flatShading:true,side:THREE.DoubleSide,transparent:fade,opacity:fade?.32:1,depthWrite:!fade});material.onBeforeCompile=shader=>{shader.uniforms.uCropTime={value:0};shader.uniforms.uCropWind={value:windDirection};shader.uniforms.uCropStrength=windStrength;shader.uniforms.uCropPointer=pointerInteraction;shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uCropTime;\nuniform vec2 uCropWind;\nuniform float uCropStrength;\nuniform vec4 uCropPointer;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec2 cropWorldPosition = instanceMatrix[3].xy + transformed.xy;\nfloat cropWave = sin(dot(cropWorldPosition, uCropWind) * 9.0 - uCropTime * 1.45);\nvec2 cropLocalWind = normalize(vec2(dot(instanceMatrix[0].xy, uCropWind), dot(instanceMatrix[1].xy, uCropWind)));\nfloat cropHeight = clamp(transformed.z / 0.3, 0.0, 1.0);\nvec2 cropPush = uCropPointer.zw * (1.0 - smoothstep(0.025, 0.425, distance(instanceMatrix[3].xy, uCropPointer.xy)));\nvec2 cropLocalPush = vec2(dot(normalize(instanceMatrix[0].xy), cropPush), dot(normalize(instanceMatrix[1].xy), cropPush));\ntransformed.xy += (cropLocalWind * cropWave * 0.07 * uCropStrength + cropLocalPush * 0.22) * cropHeight * cropHeight;\n#endif');cropShaders.push(shader as unknown as {uniforms:{uCropTime:{value:number}}});};material.customProgramCacheKey=()=> 'hexland-wind-bending-wheat-v3';materials.push(material);const mesh=new THREE.InstancedMesh(geometry,material,items.length),dummy=new THREE.Object3D();for(const [index,plant] of items.entries()){dummy.position.set(plant.x,plant.y,.018+sampleTerrainHeight(world,plant.x,plant.y));dummy.rotation.set(0,0,plant.rotation);dummy.scale.set(plant.scale,plant.scale,plant.scale*plant.height/.34);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,fieldColors[plant.colorIndex]);}mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=false;mesh.receiveShadow=false;group.add(mesh);cropMeshes.push(mesh);};
 addPlants(groups[0],false);addPlants(groups[1],true);
 return{group,geometries,materials,cropCount:plants.length,update:(time:number,wind=windAngle,strength=.72,zoom=2,interaction?:{value:THREE.Vector4})=>{
  // Hysteresis keeps small camera changes from switching geometry repeatedly.
  const next=useDistantCropGeometry(zoom,distant,options.strategicLodPreview===true);
  if(next!==distant){distant=next;for(const mesh of cropMeshes)mesh.geometry=distant?distantGeometry:geometry;}
  if(interaction)pointerInteraction.value.copy(interaction.value);else pointerInteraction.value.set(0,0,0,0);windStrength.value=strength/.72;windDirection.set(Math.cos(wind),Math.sin(wind));for(const shader of cropShaders)shader.uniforms.uCropTime.value=time;}};
}

/** Broaden and light the tips at strategic zoom while keeping each row rooted. */
function accentGrainHeads(geometry:THREE.BufferGeometry){
 const positions=geometry.getAttribute('position');
 const colors=geometry.getAttribute('color');
 const gold=new THREE.Color('#ffe187'),color=new THREE.Color();
 for(let i=0;i<positions.count;i++){
  const tip=THREE.MathUtils.smoothstep(positions.getZ(i),.16,.29);
  if(tip===0)continue;
  positions.setXY(i,positions.getX(i)*(1+tip*.27),positions.getY(i)*(1+tip*.48));
  color.fromBufferAttribute(colors,i).lerp(gold,tip*.48);
  colors.setXYZ(i,color.r,color.g,color.b);
 }
 geometry.computeVertexNormals();
 geometry.computeBoundingSphere();
}

function createWheatClusterGeometry(){
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[],stem=new THREE.Color(p.stem),leaf=new THREE.Color(p.leaf),grain=new THREE.Color(p.grain),grainLight=new THREE.Color(p.grainLight),grainShade=new THREE.Color(p.grainShade);
 const tri=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,color:THREE.Color)=>{for(const point of [a,b,c]){positions.push(point.x,point.y,point.z);colors.push(color.r,color.g,color.b);uvs.push(point.x*36,point.z*9);}};
 const quad=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,d:THREE.Vector3,color:THREE.Color)=>{tri(a,b,c,color);tri(a,c,d,color);};
 const kernel=(x:number,y:number,z:number,size:number,color:THREE.Color)=>{const top=new THREE.Vector3(x,y,z+size),bottom=new THREE.Vector3(x,y,z-size),east=new THREE.Vector3(x+size*.62,y,z),west=new THREE.Vector3(x-size*.62,y,z),north=new THREE.Vector3(x,y+size*.52,z),south=new THREE.Vector3(x,y-size*.52,z);for(const face of [[top,east,north],[top,north,west],[top,west,south],[top,south,east],[bottom,north,east],[bottom,west,north],[bottom,south,west],[bottom,east,south]] as THREE.Vector3[][])tri(face[0],face[1],face[2],color);};
 for(const [stalkIndex,stalkX] of [-.048,-.016,.016,.048].entries()){
  const x=stalkX,y=(stalkIndex%2?1:-1)*.009,base=.012,top=.3+(stalkIndex===1?.018:0),half=.0055;
  quad(new THREE.Vector3(x-half,y,base),new THREE.Vector3(x+half,y,base),new THREE.Vector3(x+half*.42,y,top),new THREE.Vector3(x-half*.42,y,top),stem);
  quad(new THREE.Vector3(x,y-half,base),new THREE.Vector3(x,y+half,base),new THREE.Vector3(x,y+half*.42,top),new THREE.Vector3(x,y-half*.42,top),stem);
  const leafStart=.045+(stalkIndex%3)*.012;
  for(const side of [-1,1]){
   const from=new THREE.Vector3(x,y,leafStart),tip=new THREE.Vector3(x+side*.057,y+side*.012,leafStart+.09),edgeA=new THREE.Vector3(x+side*.019,y+.011,leafStart+.012),edgeB=new THREE.Vector3(x+side*.024,y-.011,leafStart+.02);
   tri(from,edgeA,tip,leaf);tri(from,tip,edgeB,leaf);
  }
  for(let kernelIndex=0;kernelIndex<4;kernelIndex++){const side=kernelIndex%2?1:-1,z=.222+kernelIndex*.019+(stalkIndex===1?.012:0),offset=side*.014;kernel(x+offset,y,z,.016,kernelIndex%3===0?grainLight:grain);kernel(x-offset*.82,y,z+.006,.013,grainShade);}
  const awnTop=new THREE.Vector3(x,y,top+.025),awnBase=new THREE.Vector3(x,y,top-.015),awnLeft=new THREE.Vector3(x-.006,y-.004,top+.004),awnRight=new THREE.Vector3(x+.006,y+.004,top+.004);quad(awnBase,awnLeft,awnTop,awnRight,grainLight);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

/** Four readable stalks with simple grain silhouettes for strategic zoom. */
export function createDistantWheatGeometry(harvestPreview=false){
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[];
 const stem=new THREE.Color(p.stem),grain=new THREE.Color(p.grainLight);
 const triangle=(a:number[],b:number[],c:number[],color:THREE.Color)=>{
  for(const v of [a,b,c]){positions.push(v[0]!,v[1]!,v[2]!);colors.push(color.r,color.g,color.b);uvs.push(v[0]!*36,v[2]!*9);}
 };
 for(const [i,x] of [-.048,-.016,.016,.048].entries()){
  const y=(i%2?1:-1)*.009,z=.30+(i===1?.018:0);
  triangle([x-.005,y,.012],[x+.005,y,.012],[x,y,z],stem);
  triangle([x,y-.005,.012],[x,y+.005,.012],[x,y,z],stem);
  // In the preview, reuse the same faceted kernel construction at two
  // overlapping heights. An elongated grain silhouette reads as wheat rather
  // than a single diamond at board zoom, with a bounded triangle cost.
  const heads=harvestPreview?[
   {x:x-.006,bottom:z-.10,top:z-.018,middle:z-.053,width:.025,depth:.017},
   {x:x+.004,bottom:z-.045,top:z+.025,middle:z-.005,width:.022,depth:.015},
  ]:[{x,bottom:z-.085,top:z+.025,middle:z-.032,width:.023,depth:.014}];
  for(const h of heads){
   const bottom=[h.x,y,h.bottom],top=[h.x,y,h.top],left=[h.x-h.width,y,h.middle],right=[h.x+h.width,y,h.middle],front=[h.x,y-h.depth,h.middle],back=[h.x,y+h.depth,h.middle];
   for(const [a,b] of [[left,front],[front,right],[right,back],[back,left]]){triangle(bottom,a!,b!,grain);triangle(top,b!,a!,grain);}
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
