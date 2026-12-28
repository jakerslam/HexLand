import * as THREE from 'three';
import {createGame} from '@hexlands/engine';
import {axialToWorld,sampleTerrainHeight,TERRAIN_TRANSITION_PRESETS} from '@hexlands/world';
import {createFarmlandLayer} from '../../packages/renderer/src/terrain/farmland/FarmlandTile';
import {createMaterialRuntime} from '../../packages/renderer/src/materials/materialRegistry';
import {PAINTOVER_MATERIALS} from '../../packages/renderer/src/paintover';
const game=createGame({seed:42851}),tile=Object.values(game.world.tiles).find(t=>t.terrainId==='farmland')!,center=axialToWorld(tile.q,tile.r);
const material=createMaterialRuntime(PAINTOVER_MATERIALS);
const base=createFarmlandLayer(game.world,game.roads,{paintover:true,transitions:TERRAIN_TRANSITION_PRESETS.classic},material);
const trial=createFarmlandLayer(game.world,game.roads,{paintover:true,transitions:TERRAIN_TRANSITION_PRESETS.classic,strategicLodPreview:true},material);
const scene=new THREE.Scene();scene.background=new THREE.Color('#d9cba6');
const cam=new THREE.OrthographicCamera(-6.2,6.2,4.45,-4.45,.1,50);cam.up.set(0,0,1);cam.position.set(0,-6.5,11);cam.lookAt(0,0,0);
const sun=new THREE.DirectionalLight('#fff1d9',1.65);sun.position.set(center.x-3,center.y+4,6);scene.add(sun,new THREE.HemisphereLight('#e3f1fb','#8c8170',.78));
// This neutral terrain patch only provides depth context, not a complete game scene.
const groundGeo=new THREE.PlaneGeometry(14,14,64,64),attr=groundGeo.getAttribute('position');
for(let i=0;i<attr.count;i++){const x=attr.getX(i),y=attr.getY(i);attr.setXYZ(i,x,y,sampleTerrainHeight(game.world,x,y)-.015);}
groundGeo.computeVertexNormals();scene.add(new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({color:'#ac8643',roughness:1})));
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(640,460);renderer.outputColorSpace=THREE.SRGBColorSpace;document.body.append(renderer.domElement);
(window as any).captureHarvest=(preview:boolean,zoom:number)=>{
 scene.remove(base.group,trial.group);const layer=preview?trial:base;scene.add(layer.group);layer.update(0,0,0,zoom);
 renderer.render(scene,cam);return {png:renderer.domElement.toDataURL('image/png'),triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,seed:game.seed,tile:tile.id,zoom};
};
(window as any).ready=true;
