import {performance} from 'node:perf_hooks';
import * as THREE from 'three';
import {DEFAULT_GEOLOGY,generateWorld,sampleTerrainHeight} from '../packages/world/src/index';
import {terrainTileGeometry} from '../packages/renderer/src/terrain/terrainSurface';

const start=performance.now();
const world=generateWorld(42851,2,{terrainCounts:{mountain:10,clay:9},productivityWeights:{6:1}});
const generationMs=performance.now()-start;
const hex=new THREE.Shape();
for(let i=0;i<=6;i++){
 const a=i*Math.PI/3;
 if(i===0)hex.moveTo(Math.cos(a),Math.sin(a));else hex.lineTo(Math.cos(a),Math.sin(a));
}
const results=[];
for(const enabled of [false,true]){
 world.geology={...DEFAULT_GEOLOGY,enabled};
 let checksum=0,triangles=0;
 let t=performance.now();
 for(let i=0;i<30000;i++)checksum+=sampleTerrainHeight(world,Math.sin(i*2.31)*3,Math.cos(i*1.71)*3);
 const samplingMs=performance.now()-t;t=performance.now();
 for(const tile of Object.values(world.tiles)){
  const g=terrainTileGeometry(world,tile.id,hex);triangles+=g.index!.count/3;g.dispose();
 }
 results.push({enabled,samplingMs,meshMs:performance.now()-t,triangles,checksum});
}
console.log(JSON.stringify({generationMs,results},null,2));
