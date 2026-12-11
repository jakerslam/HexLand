import * as THREE from 'three';
import {seededRandom,type WorldGraph} from '@hexlands/world';
import {LAKE_PALETTE} from './lakePalette';

export interface LakeRenderOptions{waveIntensity?:number;waveDensity?:number}
export interface LakeLayer{group:THREE.Group;geometries:THREE.BufferGeometry[];materials:THREE.Material[];waveCount:number}

function hashText(text:string){let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return hash>>>0;}
function pointInHex(x:number,y:number,margin=.06){return Math.sqrt(3)*Math.abs(x)+Math.abs(y)<=Math.sqrt(3)*(1-margin);}
function pushRibbon(positions:number[],colors:number[],a:THREE.Vector3,b:THREE.Vector3,width:number,color:THREE.Color){
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(length<.001)return;const nx=-dy/length*width/2,ny=dx/length*width/2;
 for(const point of [new THREE.Vector3(a.x+nx,a.y+ny,a.z),new THREE.Vector3(a.x-nx,a.y-ny,a.z),new THREE.Vector3(b.x+nx,b.y+ny,b.z),new THREE.Vector3(a.x-nx,a.y-ny,a.z),new THREE.Vector3(b.x-nx,b.y-ny,b.z),new THREE.Vector3(b.x+nx,b.y+ny,b.z)]){positions.push(point.x,point.y,point.z);colors.push(color.r,color.g,color.b);}
}

export function createLakeLayer(world:WorldGraph,options:LakeRenderOptions={}):LakeLayer{
 const positions:number[]=[],colors:number[]=[],waveIntensity=Math.max(.35,Math.min(1.65,options.waveIntensity??1)),density=Math.max(.45,Math.min(1.8,options.waveDensity??1)),palette=[LAKE_PALETTE.foam,LAKE_PALETTE.ripple,'#b7dfd7',LAKE_PALETTE.shadow].map(color=>new THREE.Color(color));let waveCount=0;
 for(const tile of Object.values(world.tiles))if(tile.terrainId==='lake'){
  const random=seededRandom((world.seed^hashText(tile.id)^0x1f123bb5)>>>0),center={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},rowCount=Math.round(11*density);
  for(let row=0;row<rowCount;row++){
   const start=-.82+random()*.12,end=.82-random()*.12,baseY=-.73+row/(rowCount-1)*1.46+(random()-.5)*.05,phase=random()*Math.PI*2,frequency=1.2+random()*1.3,amplitude=(.018+random()*.033)*waveIntensity,width=(.009+random()*.012)*waveIntensity,color=palette[Math.floor(random()*palette.length)],samples=30;let previous:THREE.Vector3|null=null;
   for(let sample=0;sample<=samples;sample++){
    const t=sample/samples,x=start+(end-start)*t,y=baseY+Math.sin(t*Math.PI*frequency*2+phase)*amplitude+Math.sin(t*Math.PI*5+phase*.6)*amplitude*.22;
    if(!pointInHex(x,y)||Math.hypot(x,y+.48)<.19){previous=null;continue;}
    const point=new THREE.Vector3(center.x+x,center.y+y,.21+Math.sin(t*Math.PI*2+phase)*.025*waveIntensity);
    if(previous)pushRibbon(positions,colors,previous,point,width,color);previous=point;
   }
   waveCount++;
  }
 }
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 if(positions.length){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();const material=new THREE.MeshBasicMaterial({color:'#ffffff',vertexColors:true,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide});const waves=new THREE.Mesh(geometry,material);waves.renderOrder=2;group.add(waves);geometries.push(geometry);materials.push(material);}
 return{group,geometries,materials,waveCount};
}
