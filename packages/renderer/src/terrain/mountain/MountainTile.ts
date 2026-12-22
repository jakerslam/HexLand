import {mineEntranceSite,createMinePortalGeometry,createMineTrackGeometry,type MineEntranceSite} from './mineEntrances';
import {sampleTerrainHeight,sampleBaseTerrainHeight,sampleGeologicalRelief} from '@hexlands/world';
import {createContactShadowResources} from '../../lighting/contactShadows';
import * as THREE from 'three';
import type {Road,Structure} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';
import {distanceToSegment} from '../../roadGeometry';
import {composeMountain,type MountainBoulder} from './mountainComposition';
import {createMountainBoulderGeometry,createMountainGeometry,mountainSurfaceHeight} from './mountainModels';
import type {MaterialRuntime} from '../../materials/materialRegistry';
import {mountainPineSites,createMountainPines,type MountainPine} from './mountainPines';

export interface MountainRenderOptions{paintover?:boolean;peakScale?:number;snowCoverage?:number;detailDensity?:number;showInfrastructure?:boolean}
export interface MountainLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];peakCount:number;boulderCount:number}
type RoadSegment={a:WorldGraph['nodes'][string];b:WorldGraph['nodes'][string]};
type RaisedBoulder=MountainBoulder&{z:number};

function rockGround(world:WorldGraph,rock:RaisedBoulder):number{
 if(world.geology?.enabled&&world.geology.mode==='continuous')return .025+sampleTerrainHeight(world,rock.x,rock.y);
 return sampleBaseTerrainHeight(world,rock.x,rock.y)+Math.max(rock.z-rock.size*.22,sampleGeologicalRelief(world,rock.x,rock.y));
}

export function createMountainLayer(world:WorldGraph,roads:Record<string,Road>,structures:Record<string,Structure>,options:MountainRenderOptions={},materialRuntime?:MaterialRuntime):MountainLayer{
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],surfaceGeometry:THREE.BufferGeometry[]=[],mines:MineEntranceSite[]=[],boulders:RaisedBoulder[]=[],fadedBoulders:RaisedBoulder[]=[],pines:MountainPine[]=[],shownRoads=options.showInfrastructure===false?{}:roads,shownStructures=options.showInfrastructure===false?{}:structures,roadSegments=Object.values(shownRoads).map(road=>{const connection=world.connections[road.connectionId];if(!connection)return null;const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];return a&&b?{a,b}:null;}).filter((segment):segment is RoadSegment=>segment!==null);let peakCount=0;
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='mountain'){
  const composition=composeMountain(world,tile,{peakScale:options.peakScale,snowCoverage:options.snowCoverage,detailDensity:options.detailDensity,roads:shownRoads,structures:shownStructures}),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)};
  const mine=mineEntranceSite(world,tile,composition,shownStructures,shownRoads);if(mine)mines.push(mine);
  pines.push(...mountainPineSites(world,tile,composition,shownRoads,shownStructures,mine));
  if(!(world.geology?.enabled&&world.geology.mode==='continuous')&&composition.peaks.length){const geometry=createMountainGeometry(composition.peaks,composition.seed,options.snowCoverage??.42,options.paintover);geometry.translate(center.x,center.y,0);surfaceGeometry.push(geometry);peakCount+=composition.peaks.length;}
  const summitHeight=Math.max(.1,...composition.peaks.map(peak=>peak.height));
  for(const rock of composition.boulders){const z=mountainSurfaceHeight(rock.x,rock.y,composition.peaks,composition.seed);if(z>.025+summitHeight*.42)continue;const placed={...rock,x:rock.x+center.x,y:rock.y+center.y,z:(!(world.geology?.enabled&&world.geology.mode==='continuous')?z:.025)+rock.size*.22};if(mine&&Math.hypot(placed.x-mine.x,placed.y-mine.y)<.24)continue;(rock.faded||roadSegments.some(({a,b})=>distanceToSegment(placed.x,placed.y,a.x,a.y,b.x,b.y)<.08+placed.size*1.3)?fadedBoulders:boulders).push(placed);}
 }
 const surface=mergeGeometries(surfaceGeometry);if(surface){geometries.push(surface);const material=materialRuntime?.standard('terrain.mountain-rock',{tint:'#ffffff'},{color:'#ffffff',vertexColors:true,flatShading:false,side:THREE.DoubleSide})??new THREE.MeshLambertMaterial({color:'#ffffff',vertexColors:true,flatShading:false,side:THREE.DoubleSide});materials.push(material);const mesh=new THREE.Mesh(surface,material);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);for(const geometry of surfaceGeometry)geometry.dispose();}
 if(boulders.length||fadedBoulders.length){const geometry=createMountainBoulderGeometry();geometries.push(geometry);if(boulders.length){const {geometry:shadowGeometry,material:shadowMaterial}=createContactShadowResources('#303a40',.25),shadows=new THREE.InstancedMesh(shadowGeometry,shadowMaterial,boulders.length),shadowDummy=new THREE.Object3D();geometries.push(shadowGeometry);materials.push(shadowMaterial);shadows.renderOrder=1;shadows.castShadow=false;shadows.receiveShadow=false;for(const [index,rock] of boulders.entries()){shadowDummy.position.set(rock.x,rock.y,rockGround(world,rock)+.003);shadowDummy.rotation.z=rock.rotation;shadowDummy.scale.set(rock.size*1.35,rock.size*.94,1);shadowDummy.updateMatrix();shadows.setMatrixAt(index,shadowDummy.matrix);}shadows.instanceMatrix.needsUpdate=true;shadows.computeBoundingSphere();group.add(shadows);}const addBoulders=(items:RaisedBoulder[],fade:boolean)=>{if(!items.length)return;const material=materialRuntime?.standard('terrain.gravel',{tint:'#ffffff'},{color:'#ffffff',vertexColors:true,flatShading:true,transparent:fade,opacity:fade?.3:1,depthWrite:!fade})??new THREE.MeshLambertMaterial({color:'#ffffff',flatShading:true,transparent:fade,opacity:fade?.3:1,depthWrite:!fade});materials.push(material);const mesh=new THREE.InstancedMesh(geometry,material,items.length),dummy=new THREE.Object3D();mesh.castShadow=!fade;mesh.receiveShadow=false;for(const [index,rock] of items.entries()){dummy.position.set(rock.x,rock.y,rockGround(world,rock)+rock.size*.22);dummy.rotation.set((index%3)*.17,(index%4)*.13,rock.rotation);dummy.scale.set(rock.size*1.2,rock.size,.68*rock.size);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,new THREE.Color(rock.color));}mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);};addBoulders(boulders,false);addBoulders(fadedBoulders,true);}
 if(mines.length){
  const geometry=createMinePortalGeometry(),material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92});
  geometries.push(geometry);materials.push(material);
  const portals=new THREE.InstancedMesh(geometry,material,mines.length),dummy=new THREE.Object3D();
  mines.forEach((site,i)=>{dummy.position.set(site.x,site.y,site.z+.006);dummy.rotation.z=site.angle;dummy.updateMatrix();portals.setMatrixAt(i,dummy.matrix);});
  portals.castShadow=true;portals.receiveShadow=true;portals.raycast=()=>{};group.add(portals);
  const tracksGeometry=createMineTrackGeometry();geometries.push(tracksGeometry);
  const tracks=new THREE.InstancedMesh(tracksGeometry,material,mines.length),rotation=new THREE.Matrix4(),shear=new THREE.Matrix4(),translation=new THREE.Matrix4();
  mines.forEach((site,i)=>{
   rotation.makeRotationZ(site.angle);
   shear.set(1,0,0,0, 0,1,0,0, 0,site.trackGrade,1,0, 0,0,0,1);
   translation.makeTranslation(site.x,site.y,site.z+.006);
   tracks.setMatrixAt(i,translation.clone().multiply(rotation).multiply(shear));
  });
  tracks.receiveShadow=true;tracks.raycast=()=>{};group.add(tracks);
 }
 const pineLayer=createMountainPines(pines);
 if(pineLayer){group.add(pineLayer.mesh);geometries.push(pineLayer.geometry);materials.push(pineLayer.material);}
 return{group,geometries,materials,peakCount,boulderCount:boulders.length};
}

function mergeGeometries(geometries:THREE.BufferGeometry[]){
 if(!geometries.length)return null;
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[],normals:number[]=[];for(const geometry of geometries){const position=geometry.getAttribute('position'),color=geometry.getAttribute('color'),uv=geometry.getAttribute('uv'),normal=geometry.getAttribute('normal');for(let index=0;index<position.count;index++){positions.push(position.getX(index),position.getY(index),position.getZ(index));colors.push(color.getX(index),color.getY(index),color.getZ(index));uvs.push(uv.getX(index),uv.getY(index));normals.push(normal.getX(index),normal.getY(index),normal.getZ(index));}}
 const merged=new THREE.BufferGeometry();merged.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));merged.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));merged.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));merged.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));merged.computeBoundingSphere();return merged;
}
