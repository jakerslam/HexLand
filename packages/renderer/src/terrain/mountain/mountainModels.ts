import * as THREE from 'three';
import type {MountainPeak} from './mountainComposition';
import {MOUNTAIN_PALETTE} from './mountainPalette';
import {foothillGrass,foothillTurfColor} from './foothillGrass';

const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const smoothstep=(a:number,b:number,value:number)=>{const t=clamp((value-a)/(b-a),0,1);return t*t*(3-2*t);};
const ROCK_COLORS=MOUNTAIN_PALETTE.rock.map(color=>new THREE.Color(color));
const SNOW_COLORS=MOUNTAIN_PALETTE.snow.map(color=>new THREE.Color(color));
const CLIFF_COLOR=new THREE.Color('#555d60'),HIGH_ALTITUDE_COLOR=new THREE.Color('#b5b3a9'),MOSS_COLOR=new THREE.Color(MOUNTAIN_PALETTE.moss);
const FOOTHILL_TURF=foothillTurfColor();

/** Seeded shared height query used by both the landform mesh and scree placement. */
export function mountainSurfaceHeight(x:number,y:number,peaks:MountainPeak[],seed:number){
 const phase=(seed>>>0)%65521*.00063;let massif=0;
 for(const peak of peaks){
  const dx=x-peak.x,dy=y-peak.y,along=dx*Math.cos(peak.rotation)+dy*Math.sin(peak.rotation),across=-dx*Math.sin(peak.rotation)+dy*Math.cos(peak.rotation),rx=peak.radius*1.28,ry=peak.radius*.7,theta=Math.atan2(across/ry,along/rx),edgeWarp=1+Math.sin(theta*3+phase+peak.rotation)*.105+Math.sin(theta*7-phase*.8)*.052,dist=Math.hypot(along/rx,across/ry)/edgeWarp;
  const crest=peak.height*Math.pow(clamp(1-dist,0,1),.72),shoulder=peak.height*.32*Math.pow(clamp(1-dist/1.56,0,1),1.08);
  // Radial erosion opens narrow gullies between the ridges. Fade at the
  // summit and apron so the crest and adjoining terrain remain stable.
  const channel=Math.pow(Math.max(0,Math.cos(theta*5+phase+dist*2.2)),8);
  const erosion=channel*.15*peak.height*smoothstep(.08,.32,dist)*(1-smoothstep(.75,1.5,dist));
  massif=Math.max(massif,crest-erosion,shoulder-erosion*.5);
 }
 if(massif<.002)return .025;
 const broad=Math.sin(x*11.7+Math.sin(y*6.5+phase)*.8+phase)*Math.sin(y*13.8-x*3.8+phase*.47),fracture=Math.sin(x*29+y*17+phase*1.3)*Math.sin(y*24-x*10-phase*.8),ridgeFold=1-Math.abs(Math.sin(x*17+y*4+phase)*Math.sin(y*13-x*7-phase*.71)),rough=(broad*.045+fracture*.019+(ridgeFold-.5)*.065)*smoothstep(.03,.22,massif);
 // Weathered sediment shelves interrupt the steep faces. The same
 // height function seats roads and structures on these visible ledges.
 const strataPhase=massif*36+x*2.1-y*1.3+phase;
 const ledge=Math.sin(strataPhase)*.012*smoothstep(.1,.35,massif)*(1-smoothstep(1.1,1.7,massif));
 return .025+Math.max(0,massif+rough+ledge);
}

export function mountainFaceColor(height:number,slope:number,x:number,y:number,edge:number,seed:number,snowCoverage:number,maxHeight:number){
 let hash=(seed^Math.round((x+1.2)*157)^Math.imul(Math.round((y+1.2)*163),0x45d9f3b))>>>0;hash=Math.imul(hash^(hash>>>16),0x7feb352d);hash=Math.imul(hash^(hash>>>15),0x846ca68b);hash^=hash>>>16;
 const variation=(hash>>>0)/4294967295,elevation=clamp((height-.025)/maxHeight,0,1);
 const strata=.5+.25*Math.sin(height*8.4+x*1.4-y*.8)+.16*Math.sin(y*4.1+x*2.7+seed*.00017);
 let color=ROCK_COLORS[0].clone().lerp(ROCK_COLORS[3],smoothstep(.08,.92,elevation)*.58).lerp(ROCK_COLORS[5],smoothstep(.55,1,elevation)*.24);
 color.lerp(ROCK_COLORS[1],(strata-.5)*.17);
 const cliff=smoothstep(.55,1.7,slope);color.lerp(CLIFF_COLOR,cliff*.28);
 const altitude=smoothstep(.42,.9,elevation);color.lerp(HIGH_ALTITUDE_COLOR,altitude*.2);
 const scree=smoothstep(.67,.96,edge);color.lerp(MOSS_COLOR,scree*.3*(1-smoothstep(.2,.48,elevation)));
 color.multiplyScalar(.94+variation*.1);
 const snowField=.5+.23*Math.sin(x*4.8+y*2.3+seed*.00031)+.17*Math.sin(y*6.2-x*3.7+seed*.00019)+.1*Math.sin(x*2.2-y*5.1+seed*.00013);
 const snowLine=1-snowCoverage*.9,snowMask=smoothstep(snowLine-.1,snowLine+.1,snowField*.38+elevation*.62)*smoothstep(.42,.66,elevation);
 if(snowMask>0)color.lerp(SNOW_COLORS[Math.floor(variation*SNOW_COLORS.length)],snowMask*.82);
 color.lerp(FOOTHILL_TURF,foothillGrass(elevation*2.5,slope)*.92);
 return color;
}

export function createMountainGeometry(peaks:MountainPeak[],seed:number,snowCoverage:number,paintover=false){
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[],normals:number[]=[],normalCache=new Map<string,THREE.Vector3>(),radialSteps=34,angularSteps=72,maxHeight=Math.max(.1,...peaks.map(peak=>peak.height));
 const surfaceNormal=(x:number,y:number)=>{
  const key=x.toFixed(5)+','+y.toFixed(5);let normal=normalCache.get(key);
  if(!normal){
   const e=.018,dx=(mountainSurfaceHeight(x+e,y,peaks,seed)-mountainSurfaceHeight(x-e,y,peaks,seed))/(2*e),
    dy=(mountainSurfaceHeight(x,y+e,peaks,seed)-mountainSurfaceHeight(x,y-e,peaks,seed))/(2*e);
   normal=new THREE.Vector3(-dx,-dy,1).normalize();normalCache.set(key,normal);
  }
  return normal;
 };
 const pushTriangle=(a:[number,number,number],b:[number,number,number],c:[number,number,number],color:THREE.Color)=>{
  const face=new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a))
   .cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c),new THREE.Vector3(...a))).normalize();
  for(const point of [a,b,c]){
   positions.push(point[0],point[1],point[2]);colors.push(color.r,color.g,color.b);uvs.push(point[0]*.85,point[1]*.85);
   const normal=surfaceNormal(point[0],point[1]).clone().lerp(face,.22).normalize();normals.push(normal.x,normal.y,normal.z);
  }
 };
 const addFace=(a:[number,number,number],b:[number,number,number],c:[number,number,number])=>{
  const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,height=(a[2]+b[2]+c[2])/3,highest=Math.max(a[2],b[2],c[2]),lowest=Math.min(a[2],b[2],c[2]),span=Math.max(.018,Math.hypot(c[0]-a[0],c[1]-a[1])),slope=(highest-lowest)/span,edge=(Math.sqrt(3)*Math.abs(x)+Math.abs(y))/Math.sqrt(3),color=mountainFaceColor(height,slope,x,y,edge,seed,snowCoverage,maxHeight);
  // Estimate local sky occlusion from surrounding slopes at a broad enough
  // radius to shade ravines without emphasizing individual mesh triangles.
  const radius=.12,nearby=(dx:number,dy:number)=>mountainSurfaceHeight(x+dx,y+dy,peaks,seed);
  const enclosure=(nearby(radius,0)+nearby(-radius,0)+nearby(0,radius)+nearby(0,-radius))*.25-height;
  color.multiplyScalar(1-.24*smoothstep(.008,.16,enclosure));
  if(paintover){
   // Color the exposed strata without moving vertices or softening the ridge.
   const seam=Math.sin(height*32+x*3.1-y*1.8+Math.sin(y*6.2)*.48);
   const cut=smoothstep(.23,.9,slope)*smoothstep(.09,.3,height);
   color.multiplyScalar(1+cut*(.12*smoothstep(.44,.92,seam)-.17*smoothstep(.54,.96,-seam)));
  }
  pushTriangle(a,b,c,color);
 };
 const sample=(radius:number,index:number):[number,number,number]=>{
  const angle=index/angularSteps*Math.PI*2,sector=Math.floor(angle/(Math.PI/3)),normalAngle=(sector+.5)*Math.PI/3,boundary=Math.cos(Math.PI/6)/Math.cos(angle-normalAngle),r=radius*boundary*.985,x=Math.cos(angle)*r,y=Math.sin(angle)*r;
  return[x,y,mountainSurfaceHeight(x,y,peaks,seed)];
 };
 const center:[number,number,number]=[0,0,mountainSurfaceHeight(0,0,peaks,seed)],rings=Array.from({length:radialSteps},(_,ring)=>Array.from({length:angularSteps},(_,sector)=>sample((ring+1)/radialSteps,sector)));
 for(let sector=0;sector<angularSteps;sector++){const next=(sector+1)%angularSteps;addFace(center,rings[0][sector],rings[0][next]);}
 for(let ring=0;ring<radialSteps-1;ring++)for(let sector=0;sector<angularSteps;sector++){
  const next=(sector+1)%angularSteps,inner=rings[ring][sector],innerNext=rings[ring][next],outer=rings[ring+1][sector],outerNext=rings[ring+1][next];addFace(inner,outer,outerNext);addFace(inner,outerNext,innerNext);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.computeBoundingSphere();return geometry;
}

export function createMountainBoulderGeometry(){
 const geometry=new THREE.DodecahedronGeometry(1,0),positions=geometry.getAttribute('position'),colors=new Float32Array(positions.count*3).fill(1);
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));return geometry;
}
