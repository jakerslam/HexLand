import * as THREE from 'three';
import type {Road} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';
import {distanceToSegment} from '../../roadGeometry';
import {clayHeightAt,clayTileSeed,composeClay,type ClayRubble} from './clayComposition';

export interface ClayRenderOptions{reliefScale?:number;rubbleDensity?:number;showInfrastructure?:boolean}
export interface ClayLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];rubbleCount:number}
type RoadSegment={a:WorldGraph['nodes'][string];b:WorldGraph['nodes'][string]};

const strata=['#87422f','#98482f','#aa5435','#bd653d','#cb7748','#9c4c35','#d08651'].map(color=>new THREE.Color(color));
const surfaceTones=['#bd7950','#c78356','#d18e5f','#b96c48','#d49a67','#ae694b'].map(color=>new THREE.Color(color));
const rubbleColors=['#87402f','#984a32','#a95636','#c16c42','#d08451','#b65e3b','#d69a64'].map(color=>new THREE.Color(color));
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));

function surfaceColor(height:number,slope:number,variation:number){
 const band=Math.floor((height+variation*.013)*17),color=slope>.48?strata[Math.abs(band)%strata.length].clone():surfaceTones[Math.floor(variation*surfaceTones.length)].clone();
 if(slope>.48)color.lerp(new THREE.Color('#673d32'),clamp((slope-.48)*.3,0,.2));
 color.multiplyScalar(.92+variation*.15);
 return color;
}

function makeSurfaceGeometry(world:WorldGraph,roads:RoadSegment[],reliefScale:number){
 const solidPositions:number[]=[],solidColors:number[]=[],fadedPositions:number[]=[],fadedColors:number[]=[],radialSteps=40,angularSteps=80;
 const pushFace=(targetPositions:number[],targetColors:number[],points:[number,number,number][],color:THREE.Color)=>{
  for(const point of points){targetPositions.push(point[0],point[1],point[2]);targetColors.push(color.r,color.g,color.b);}
 };
 const face=(tile:{id:string;q:number;r:number},points:[number,number,number][])=>{
  const cx=(points[0][0]+points[1][0]+points[2][0])/3,cy=(points[0][1]+points[1][1]+points[2][1])/3,localX=cx-1.5*tile.q,localY=cy-Math.sqrt(3)*(tile.r+tile.q/2),height=(points[0][2]+points[1][2]+points[2][2])/3;
  const maxZ=Math.max(points[0][2],points[1][2],points[2][2]),minZ=Math.min(points[0][2],points[1][2],points[2][2]),span=Math.max(.025,Math.hypot(points[2][0]-points[0][0],points[2][1]-points[0][1])),slope=(maxZ-minZ)/span;
  let hash=2166136261;for(let i=0;i<tile.id.length;i++)hash=Math.imul(hash^tile.id.charCodeAt(i),16777619);hash=Math.imul(hash^Math.round((localX+1)*97),16777619);hash=Math.imul(hash^Math.round((localY+1)*97),16777619);
  const variation=((hash>>>0)%1000)/1000,color=surfaceColor(height,slope,variation),faded=roads.some(({a,b})=>distanceToSegment(cx,cy,a.x,a.y,b.x,b.y)<.155);
  pushFace(faded?fadedPositions:solidPositions,faded?fadedColors:solidColors,points,color);
 };
 const clayTiles=Object.values(world.tiles).filter(tile=>tile.terrainId==='clay');
 for(const tile of clayTiles){
  const centerX=1.5*tile.q,centerY=Math.sqrt(3)*(tile.r+tile.q/2),seed=clayTileSeed(world,tile);
  const sample=(radius:number,index:number):[number,number,number]=>{
   const angle=index/angularSteps*Math.PI*2,sector=Math.floor(angle/(Math.PI/3)),normalAngle=(sector+.5)*Math.PI/3,boundaryRadius=Math.cos(Math.PI/6)/Math.cos(angle-normalAngle),r=radius*boundaryRadius*.985,x=Math.cos(angle)*r,y=Math.sin(angle)*r;
   return[centerX+x,centerY+y,clayHeightAt(x,y,seed,reliefScale)];
  };
  // Surface geometry is non-indexed so every face keeps the crisp, layered quarry facets.
  const center:[number,number,number]=[centerX,centerY,clayHeightAt(0,0,seed,reliefScale)],rows=Array.from({length:radialSteps},(_,ring)=>Array.from({length:angularSteps},(_,sector)=>sample((ring+1)/radialSteps,sector)));
  for(let sector=0;sector<angularSteps;sector++){
   const next=(sector+1)%angularSteps;face(tile,[center,rows[0][sector],rows[0][next]]);
  }
  for(let ring=0;ring<radialSteps-1;ring++)for(let sector=0;sector<angularSteps;sector++){
   const next=(sector+1)%angularSteps,inner=rows[ring][sector],innerNext=rows[ring][next],outer=rows[ring+1][sector],outerNext=rows[ring+1][next];
   face(tile,[inner,outer,outerNext]);face(tile,[inner,outerNext,innerNext]);
  }
 }
 const toGeometry=(positions:number[],colors:number[])=>{if(!positions.length)return null;const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;};
 return{solid:toGeometry(solidPositions,solidColors),faded:toGeometry(fadedPositions,fadedColors)};
}

export function createClayLayer(world:WorldGraph,roads:Record<string,Road>,options:ClayRenderOptions={}):ClayLayer{
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],reliefScale=clamp(options.reliefScale??1,.7,1.45),rubble:ClayRubble[]=[],roadSegments=options.showInfrastructure===false?[]:Object.values(roads).map(road=>{const connection=world.connections[road.connectionId];if(!connection)return null;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return a&&b?{a,b}:null;}).filter((segment):segment is RoadSegment=>segment!==null);
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='clay')rubble.push(...composeClay(world,tile,{rubbleDensity:options.rubbleDensity,reliefScale}).rubble);
 const surface=makeSurfaceGeometry(world,roadSegments,reliefScale),surfaceMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:1,metalness:0,flatShading:true,side:THREE.DoubleSide});
 materials.push(surfaceMaterial);
 if(surface.solid){geometries.push(surface.solid);const mesh=new THREE.Mesh(surface.solid,surfaceMaterial);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
 if(surface.faded){geometries.push(surface.faded);const fadedMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:1,flatShading:true,side:THREE.DoubleSide,transparent:true,opacity:.36,depthWrite:false});materials.push(fadedMaterial);const mesh=new THREE.Mesh(surface.faded,fadedMaterial);mesh.castShadow=false;mesh.receiveShadow=false;group.add(mesh);}
 if(rubble.length){const geometry=new THREE.IcosahedronGeometry(1,0);geometries.push(geometry);const groups:[ClayRubble[],ClayRubble[]]=[[],[]];for(const rock of rubble){const fades=roadSegments.some(({a,b})=>distanceToSegment(rock.x,rock.y,a.x,a.y,b.x,b.y)<rock.size+.1);groups[fades?1:0].push(rock);}
  const addRubble=(items:ClayRubble[],fade:boolean)=>{if(!items.length)return;const material=new THREE.MeshLambertMaterial({color:'#ffffff',flatShading:true,transparent:fade,opacity:fade?.34:1,depthWrite:!fade});materials.push(material);const mesh=new THREE.InstancedMesh(geometry,material,items.length),dummy=new THREE.Object3D();mesh.castShadow=!fade;mesh.receiveShadow=false;for(const [index,rock] of items.entries()){dummy.position.set(rock.x,rock.y,rock.z);dummy.rotation.set((index%3)*.08,(index%2)*.1,rock.rotation);dummy.scale.set(rock.size,rock.size*.78,rock.size*.56);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,rubbleColors[rock.colorIndex]);}mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);};
  addRubble(groups[0],false);addRubble(groups[1],true);
 }
 return{group,geometries,materials,rubbleCount:rubble.length};
}
