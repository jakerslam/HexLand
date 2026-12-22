import {brickworksSite,createBrickworksGeometry,type BrickworksSite} from './brickworks';
import {sampleTerrainHeight,sampleBaseTerrainHeight,sampleGeologicalRelief} from '@hexlands/world';
import {createContactShadowResources} from '../../lighting/contactShadows';
import * as THREE from 'three';
import type {Road,Structure} from '@hexlands/engine';
import type {HexTile,WorldGraph} from '@hexlands/world';
import {distanceToSegment} from '../../roadGeometry';
import {clayHeightAt,clayReliefForTile,clayTileSeed,composeClay,type ClayRubble} from './clayComposition';
import type {MaterialRuntime} from '../../materials/materialRegistry';

export interface ClayRenderOptions{paintover?:boolean;reliefScale?:number;rubbleDensity?:number;showInfrastructure?:boolean;structures?:Record<string,Structure>}
export interface ClayLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];rubbleCount:number}
type RoadSegment={a:WorldGraph['nodes'][string];b:WorldGraph['nodes'][string]};

const clayLow=new THREE.Color('#b96d49'),clayMid=new THREE.Color('#cf8759'),clayHigh=new THREE.Color('#e0aa75'),clayShade=new THREE.Color('#96573f');
const rubbleColors=['#9b6247','#aa6949','#b87550','#c17d54','#d09162','#a8664c','#d8a477'].map(color=>new THREE.Color(color));
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));

export function claySurfaceColor(height:number,slope:number,variation:number,paintover=false){
 const weathering=clamp(.42+variation*.42+height*.12,0,1),color=weathering<.58?clayLow.clone().lerp(clayMid,weathering/.58):clayMid.clone().lerp(clayHigh,(weathering-.58)/.42),sediment=.5+.5*Math.sin(height*5.4+variation*2.7);
 const strata=Math.cos(height*29+variation*.65);color.lerp(clayShade,clamp((strata-.52)*.065,0,.03));color.lerp(clayHigh,clamp((-strata-.76)*.04,0,.01));
 if(paintover){
  const exposed=clamp(slope*.65,0,1);
  color.lerp(clayShade,exposed*clamp(strata*.24,0,.19));
  color.lerp(clayHigh,exposed*clamp(-strata*.28,0,.24));
 }
 color.lerp(clayShade,clamp((slope-.34)*.11,0,.045));color.multiplyScalar(.97+sediment*.055);
 return color;
}

function makeSurfaceGeometry(world:WorldGraph,roads:RoadSegment[],reliefScale:number,paintover=false){
 const solidPositions:number[]=[],solidColors:number[]=[],solidNormals:number[]=[],fadedPositions:number[]=[],fadedColors:number[]=[],fadedNormals:number[]=[],radialSteps=40,angularSteps=80;
 const pushFace=(targetPositions:number[],targetColors:number[],targetNormals:number[],points:[number,number,number][],normals:THREE.Vector3[],colors:THREE.Color[])=>{
  for(const [index,point] of points.entries()){targetPositions.push(point[0],point[1],point[2]);const color=colors[index];targetColors.push(color.r,color.g,color.b);const normal=normals[index];targetNormals.push(normal.x,normal.y,normal.z);}
 };
 const face=(tile:HexTile,seed:number,points:[number,number,number][])=>{
  const cx=(points[0][0]+points[1][0]+points[2][0])/3,cy=(points[0][1]+points[1][1]+points[2][1])/3,localX=cx-1.5*tile.q,localY=cy-Math.sqrt(3)*(tile.r+tile.q/2),height=(points[0][2]+points[1][2]+points[2][2])/3;
  let hash=2166136261;for(let i=0;i<tile.id.length;i++)hash=Math.imul(hash^tile.id.charCodeAt(i),16777619);
  const tileReliefScale=clamp(clayReliefForTile(tile,reliefScale),.7,1.45),phase=(hash>>>0)%97,epsilon=.025,faded=roads.some(({a,b})=>distanceToSegment(cx,cy,a.x,a.y,b.x,b.y)<.155),surfaceSamples=points.map(point=>{const x=point[0]-1.5*tile.q,y=point[1]-Math.sqrt(3)*(tile.r+tile.q/2),dx=(clayHeightAt(x+epsilon,y,seed,tileReliefScale)-clayHeightAt(x-epsilon,y,seed,tileReliefScale))/(2*epsilon),dy=(clayHeightAt(x,y+epsilon,seed,tileReliefScale)-clayHeightAt(x,y-epsilon,seed,tileReliefScale))/(2*epsilon),variation=clamp(.5+.22*Math.sin(x*6+phase)+.22*Math.sin(y*7-phase*.71),0,1);return{normal:new THREE.Vector3(-dx,-dy,1).normalize(),color:claySurfaceColor(point[2],Math.hypot(dx,dy),variation,paintover)};}),normals=surfaceSamples.map(sample=>sample.normal),colors=surfaceSamples.map(sample=>sample.color);
  pushFace(faded?fadedPositions:solidPositions,faded?fadedColors:solidColors,faded?fadedNormals:solidNormals,points,normals,colors);
 };
 const clayTiles=Object.values(world.tiles).filter(tile=>tile.terrainId==='clay');
 for(const tile of clayTiles){
  const centerX=1.5*tile.q,centerY=Math.sqrt(3)*(tile.r+tile.q/2),seed=clayTileSeed(world,tile);
  const sample=(radius:number,index:number):[number,number,number]=>{
   const angle=index/angularSteps*Math.PI*2,sector=Math.floor(angle/(Math.PI/3)),normalAngle=(sector+.5)*Math.PI/3,boundaryRadius=Math.cos(Math.PI/6)/Math.cos(angle-normalAngle),r=radius*boundaryRadius*.985,x=Math.cos(angle)*r,y=Math.sin(angle)*r;
   return[centerX+x,centerY+y,clayHeightAt(x,y,seed,clayReliefForTile(tile,reliefScale))];
  };
  // Non-indexed faces retain the sediment color variation while sampled normals keep the terrain softly lit.
  const tileReliefScale=clayReliefForTile(tile,reliefScale),center:[number,number,number]=[centerX,centerY,clayHeightAt(0,0,seed,tileReliefScale)],rows=Array.from({length:radialSteps},(_,ring)=>Array.from({length:angularSteps},(_,sector)=>sample((ring+1)/radialSteps,sector)));
  for(let sector=0;sector<angularSteps;sector++){
   const next=(sector+1)%angularSteps;face(tile,seed,[center,rows[0][sector],rows[0][next]]);
  }
  for(let ring=0;ring<radialSteps-1;ring++)for(let sector=0;sector<angularSteps;sector++){
   const next=(sector+1)%angularSteps,inner=rows[ring][sector],innerNext=rows[ring][next],outer=rows[ring+1][sector],outerNext=rows[ring+1][next];
   face(tile,seed,[inner,outer,outerNext]);face(tile,seed,[inner,outerNext,innerNext]);
  }
 }
 const toGeometry=(positions:number[],colors:number[],normals:number[])=>{if(!positions.length)return null;const geometry=new THREE.BufferGeometry(),uvs:number[]=[];for(let index=0;index<positions.length;index+=3)uvs.push(positions[index]*1.15,positions[index+1]*1.15);geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeBoundingSphere();return geometry;};
 return{solid:toGeometry(solidPositions,solidColors,solidNormals),faded:toGeometry(fadedPositions,fadedColors,fadedNormals)};
}

function rockGround(world:WorldGraph,rock:ClayRubble):number{
 if(world.geology?.enabled&&world.geology.mode==='continuous')return .025+sampleTerrainHeight(world,rock.x,rock.y);
 return sampleBaseTerrainHeight(world,rock.x,rock.y)+Math.max(rock.z-rock.size*.14,sampleGeologicalRelief(world,rock.x,rock.y));
}

export function createClayLayer(world:WorldGraph,roads:Record<string,Road>,options:ClayRenderOptions={},materialRuntime?:MaterialRuntime):ClayLayer{
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],reliefScale=clamp(options.reliefScale??1,.7,1.45),rubble:ClayRubble[]=[],kilns:BrickworksSite[]=[],roadSegments=options.showInfrastructure===false?[]:Object.values(roads).map(road=>{const connection=world.connections[road.connectionId];if(!connection)return null;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return a&&b?{a,b}:null;}).filter((segment):segment is RoadSegment=>segment!==null);
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='clay'){
  const site=brickworksSite(world,tile,options.showInfrastructure===false?{}:options.structures??{},options.showInfrastructure===false?{}:roads,reliefScale);
  if(site)kilns.push(site);
  const debris=composeClay(world,tile,{rubbleDensity:options.rubbleDensity,reliefScale,structures:options.showInfrastructure===false?{}:options.structures}).rubble;
  rubble.push(...debris.filter(rock=>!site||Math.hypot(rock.x-site.x,rock.y-site.y)>.24));
 }
 const surface=!(world.geology?.enabled&&world.geology.mode==='continuous')?makeSurfaceGeometry(world,roadSegments,reliefScale,options.paintover):{solid:null,faded:null},surfaceMaterial=materialRuntime?.standard('terrain.clay',{tint:'#ffffff'},{color:'#ffffff',vertexColors:true,roughness:1,metalness:0,side:THREE.DoubleSide})??new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:1,metalness:0,side:THREE.DoubleSide});
 materials.push(surfaceMaterial);
 if(surface.solid){geometries.push(surface.solid);const mesh=new THREE.Mesh(surface.solid,surfaceMaterial);mesh.castShadow=false;mesh.receiveShadow=false;group.add(mesh);}
 if(surface.faded){geometries.push(surface.faded);const fadedMaterial=materialRuntime?.standard('terrain.clay',{tint:'#ffffff'},{color:'#ffffff',vertexColors:true,roughness:1,side:THREE.DoubleSide,transparent:true,opacity:.36,depthWrite:false})??new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:1,side:THREE.DoubleSide,transparent:true,opacity:.36,depthWrite:false});materials.push(fadedMaterial);const mesh=new THREE.Mesh(surface.faded,fadedMaterial);mesh.castShadow=false;mesh.receiveShadow=false;group.add(mesh);}
 if(rubble.length){const groups:[ClayRubble[],ClayRubble[]]=[[],[]];for(const rock of rubble){const fades=rock.faded||roadSegments.some(({a,b})=>distanceToSegment(rock.x,rock.y,a.x,a.y,b.x,b.y)<rock.size+.1);groups[fades?1:0].push(rock);}
  if(groups[0].length){const {geometry:shadowGeometry,material:shadowMaterial}=createContactShadowResources('#604332',.23),shadows=new THREE.InstancedMesh(shadowGeometry,shadowMaterial,groups[0].length),shadowDummy=new THREE.Object3D();geometries.push(shadowGeometry);materials.push(shadowMaterial);shadows.renderOrder=1;shadows.castShadow=false;shadows.receiveShadow=false;for(const [index,rock] of groups[0].entries()){shadowDummy.position.set(rock.x,rock.y,rockGround(world,rock)+.004);shadowDummy.rotation.z=rock.rotation;shadowDummy.scale.set(rock.size*1.18,rock.size*.8,1);shadowDummy.updateMatrix();shadows.setMatrixAt(index,shadowDummy.matrix);}shadows.instanceMatrix.needsUpdate=true;shadows.computeBoundingSphere();group.add(shadows);}
  const geometry=new THREE.IcosahedronGeometry(1,0),vertexColors=new Float32Array(geometry.attributes.position.count*3);vertexColors.fill(1);geometry.setAttribute('color',new THREE.BufferAttribute(vertexColors,3));geometries.push(geometry);
  const addRubble=(items:ClayRubble[],fade:boolean)=>{if(!items.length)return;const material=materialRuntime?.standard('terrain.gravel',{tint:'#ffffff'},{color:'#ffffff',flatShading:true,vertexColors:true,transparent:fade,opacity:fade?.34:1,depthWrite:!fade})??new THREE.MeshLambertMaterial({color:'#ffffff',flatShading:true,transparent:fade,opacity:fade?.34:1,depthWrite:!fade});materials.push(material);const mesh=new THREE.InstancedMesh(geometry,material,items.length),dummy=new THREE.Object3D();mesh.castShadow=!fade;mesh.receiveShadow=false;for(const [index,rock] of items.entries()){dummy.position.set(rock.x,rock.y,rockGround(world,rock)+rock.size*.14);dummy.rotation.set((index%3)*.08,(index%2)*.1,rock.rotation);dummy.scale.set(rock.size,rock.size*.78,rock.size*.56);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,rubbleColors[rock.colorIndex]);}mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);};
  addRubble(groups[0],false);addRubble(groups[1],true);
 }
 if(kilns.length){
  const geometry=createBrickworksGeometry(),material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
  geometries.push(geometry);materials.push(material);
  const mesh=new THREE.InstancedMesh(geometry,material,kilns.length),dummy=new THREE.Object3D();
  kilns.forEach((site,i)=>{dummy.position.set(site.x,site.y,site.z);dummy.rotation.z=site.angle;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.raycast=()=>{};group.add(mesh);
 }
 return{group,geometries,materials,rubbleCount:rubble.length};
}
