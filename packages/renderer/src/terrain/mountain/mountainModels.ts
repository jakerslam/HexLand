import * as THREE from 'three';
import type {MountainPeak} from './mountainComposition';
import {MOUNTAIN_PALETTE} from './mountainPalette';

function shade(hex:string,amount:number){return new THREE.Color(hex).multiplyScalar(amount);}
function pushTriangle(positions:number[],colors:number[],a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,color:THREE.Color){for(const point of [a,b,c]){positions.push(point.x,point.y,point.z);colors.push(color.r,color.g,color.b);}}

export function createMountainGeometry(peaks:MountainPeak[],seed:number,snowCoverage:number){
 const positions:number[]=[],colors:number[]=[],random=()=>{seed=(seed+0x6d2b79f5)|0;let t=seed;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};
 const rockColors=MOUNTAIN_PALETTE.rock.map(color=>new THREE.Color(color)),snowColors=MOUNTAIN_PALETTE.snow.map(color=>new THREE.Color(color));
 for(const peak of peaks){
  const sides=7,levels=[{radius:1,height:.035},{radius:.77,height:.21},{radius:.47,height:.57},{radius:.19,height:.83}],rings:THREE.Vector3[][]=[];
  for(let level=0;level<levels.length;level++){
   const config=levels[level],ring:THREE.Vector3[]=[];
   for(let sector=0;sector<sides;sector++){
    const angle=sector/sides*Math.PI*2+peak.rotation,irregular=1+(random()-.5)*.2,topWobble=level===0?0:(random()-.5)*.07;
    const localX=Math.cos(angle)*peak.radius*config.radius*irregular,localY=Math.sin(angle)*peak.radius*config.radius*irregular,x=peak.x+localX,y=peak.y+localY,z=config.height*peak.height+topWobble*peak.height;
    ring.push(new THREE.Vector3(x,y,z));
   }
   rings.push(ring);
  }
  for(let level=0;level<rings.length-1;level++)for(let sector=0;sector<sides;sector++){
   const next=(sector+1)%sides,a=rings[level][sector],b=rings[level][next],c=rings[level+1][next],d=rings[level+1][sector];
   const rock=rockColors[Math.floor(random()*rockColors.length)].clone().multiplyScalar(.82+random()*.35),isUpper=level>=2,snowChance=snowCoverage*peak.snowFactor,capSnow=isUpper&&random()<(level===2?snowChance*.42:snowChance*.8),sideSnow=level===1&&random()<snowChance*.08;
   const color=capSnow?snowColors[Math.floor(random()*snowColors.length)]:sideSnow?snowColors[Math.floor(random()*snowColors.length)]:rock;
   pushTriangle(positions,colors,a,b,c,color);pushTriangle(positions,colors,a,c,d,capSnow&&random()<.34?snowColors[Math.floor(random()*snowColors.length)]:rock);
  }
  const summit=new THREE.Vector3(peak.x+(random()-.5)*peak.radius*.12,peak.y+(random()-.5)*peak.radius*.12,peak.height);
  for(let sector=0;sector<sides;sector++){
   const next=(sector+1)%sides,color=random()<snowCoverage*peak.snowFactor?snowColors[Math.floor(random()*snowColors.length)]:rockColors[Math.floor(random()*rockColors.length)];
   pushTriangle(positions,colors,rings[rings.length-1][sector],rings[rings.length-1][next],summit,color);
  }
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

export function createMountainBoulderGeometry(){return new THREE.DodecahedronGeometry(1,0);}
