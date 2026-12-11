import * as THREE from 'three';
import {seededRandom,type WorldGraph} from '@hexlands/world';
import type {Structure} from '@hexlands/engine';
import {LAKE_PALETTE} from './lakePalette';
import type {MaterialRuntime} from '../../materials/materialRegistry';

export interface LakeRenderOptions{waveIntensity?:number;waveDensity?:number;structures?:Record<string,Structure>}
export interface LakeLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];waveCount:number}

function hashText(text:string){let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return hash>>>0;}
function pointInHex(x:number,y:number,margin=.06){return Math.sqrt(3)*Math.abs(x)+Math.abs(y)<=Math.sqrt(3)*(1-margin);}
function pushRibbon(positions:number[],colors:number[],uvs:number[],a:THREE.Vector3,b:THREE.Vector3,width:number,color:THREE.Color){
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(length<.001)return;const nx=-dy/length*width/2,ny=dx/length*width/2;
 for(const point of [new THREE.Vector3(a.x+nx,a.y+ny,a.z),new THREE.Vector3(a.x-nx,a.y-ny,a.z),new THREE.Vector3(b.x+nx,b.y+ny,b.z),new THREE.Vector3(a.x-nx,a.y-ny,a.z),new THREE.Vector3(b.x-nx,b.y-ny,b.z),new THREE.Vector3(b.x+nx,b.y+ny,b.z)]){positions.push(point.x,point.y,point.z);colors.push(color.r,color.g,color.b);uvs.push(point.x*3,point.y*3);}
}

export function createLakeLayer(world:WorldGraph,options:LakeRenderOptions={},materialRuntime?:MaterialRuntime):LakeLayer{
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[],waveIntensity=Math.max(.35,Math.min(1.65,options.waveIntensity??1)),density=Math.max(.45,Math.min(1.8,options.waveDensity??1)),palette=['#c9eee3','#a9ded8','#b7dfd7',LAKE_PALETTE.ripple].map(color=>new THREE.Color(color));let waveCount=0;
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='lake'){
  const random=seededRandom((world.seed^hashText(tile.id)^0x1f123bb5)>>>0),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},buildingSites=Object.values(options.structures??{}).map(structure=>({node:world.nodes[structure.nodeId],level:structure.level})).filter(entry=>!!entry.node&&entry.node.adjacentTileIds.includes(tile.id));
  const wavelets=Math.round(18*density);
  for(let wave=0;wave<wavelets;wave++){
   const x0=(random()-.5)*1.48,y0=(random()-.5)*1.48,angle=random()*Math.PI*2,length=.035+random()*.08,phase=random()*Math.PI*2,frequency=.7+random()*1.1,amplitude=(.001+random()*.003)*waveIntensity,width=(.003+random()*.004)*waveIntensity,color=palette[Math.floor(random()*palette.length)],samples=4;let previous:THREE.Vector3|null=null;
   for(let sample=0;sample<=samples;sample++){
    const t=sample/samples,along=(t-.5)*length,curve=Math.sin(t*Math.PI*frequency+phase)*amplitude,x=x0+Math.cos(angle)*along-Math.sin(angle)*curve,y=y0+Math.sin(angle)*along+Math.cos(angle)*curve;
    if(!pointInHex(x,y,.08)||buildingSites.some(({node,level})=>Math.hypot(center.x+x-node!.x,center.y+y-node!.y)<(level===2?.54:.47))){previous=null;continue;}
    const point=new THREE.Vector3(center.x+x,center.y+y,.029+Math.sin(t*Math.PI+phase)*.0005*waveIntensity);
    if(previous)pushRibbon(positions,colors,uvs,previous,point,width,color);previous=point;
   }
   waveCount++;
  }
 }
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 if(positions.length){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();geometry.computeBoundingSphere();const material=materialRuntime?.standard('water.surface-detail',{tint:'#ffffff'},{color:'#ffffff',vertexColors:true,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide})??new THREE.MeshBasicMaterial({color:'#ffffff',vertexColors:true,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide});const waves=new THREE.Mesh(geometry,material);waves.renderOrder=2;group.add(waves);geometries.push(geometry);materials.push(material);}
 return{group,geometries,materials,waveCount};
}
