import * as THREE from 'three';
import {sampleOceanWave,type WaveSettings,type WakePoint,type VesselConfig} from '../nautical';

/** Historical ribbons are rebuilt in world space from bounded samples. */
export function createWakeRenderer(config:VesselConfig,waves:WaveSettings,capacity=96){
 const geometry=new THREE.BufferGeometry(),vertices=capacity*2*3;
 const position=new THREE.BufferAttribute(new Float32Array(vertices*3),3).setUsage(THREE.DynamicDrawUsage);
 const uv=new THREE.BufferAttribute(new Float32Array(vertices*2),2);
 const strength=new THREE.BufferAttribute(new Float32Array(vertices),1).setUsage(THREE.DynamicDrawUsage);
 const indices:number[]=[];
 for(let strip=0;strip<3;strip++)for(let i=0;i<capacity-1;i++){const a=(strip*capacity+i)*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 geometry.setIndex(indices);geometry.setAttribute('position',position);geometry.setAttribute('uv',uv);geometry.setAttribute('strength',strength);
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:{value:0},uOrigin:{value:new THREE.Vector2()},uTravel:{value:new THREE.Vector2(1,0)}},vertexShader:`
 attribute float strength; varying float vStrength; varying vec2 vUv; varying vec2 vWorld;
 void main(){vStrength=strength;vUv=uv;vWorld=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0);}
 `,fragmentShader:`
 uniform float uTime; uniform vec2 uOrigin,uTravel; varying float vStrength; varying vec2 vUv; varying vec2 vWorld;
 void main(){
  float edge=pow(max(0.0,1.0-abs(vUv.x*2.0-1.0)),1.5);
  float fleck=.65+.35*sin(vWorld.x*38.0+sin(vWorld.y*21.0)+uTime*.8)*sin(vWorld.y*31.0-uTime*.6);
  gl_FragColor=vec4(.58,.83,.82,edge*vStrength*fleck*(1.0-smoothstep(-.08,0.0,dot(vWorld-uOrigin,uTravel))));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='WorldSpaceVesselWake';mesh.frustumCulled=false;mesh.renderOrder=2;
 return {mesh,geometry,material,update(points:readonly WakePoint[],time:number,lifetime:number,intensity:number,isWater:(x:number,y:number)=>boolean,travel?:{x:number;y:number;heading:number},surfaceHeight?:(x:number,y:number,t:number)=>number){
  material.uniforms.uTime!.value=time;if(travel){material.uniforms.uOrigin!.value.set(travel.x,travel.y);material.uniforms.uTravel!.value.set(Math.cos(travel.heading),Math.sin(travel.heading));}mesh.visible=points.length>1;if(points.length<2)return;
  for(let strip=0;strip<3;strip++){
   for(let i=0;i<capacity;i++){
    if(i>=points.length){
     const n=(strip*capacity+i)*2;
     for(let side=0;side<2;side++)position.setXYZ(n+side,position.getX(n-2+side),position.getY(n-2+side),position.getZ(n-2+side));
     strength.array.fill(0,n,(strip+1)*capacity*2);break;
    }
    const point=points[i]!,age=Math.max(0,time-point.time),life=Math.max(0,1-age/lifetime),heading=point.heading??0;
    const sideX=-Math.sin(heading),sideY=Math.cos(heading),sign=strip===1?1:strip===2?-1:0;
    const offset=sign*(config.hullWidth*.32+age*.018),width=strip===0?config.wakeWidth*(.9+age*.1):config.wakeWidth*.5;
    const x=point.x+sideX*offset,y=point.y+sideY*offset;
    const edgeSafe=isWater(x+sideX*width,y+sideY*width)&&isWater(x-sideX*width,y-sideY*width);
    const taper=Math.min(1,i/3,(points.length-1-i)/3);
    const alpha=!edgeSafe?0:life*life*Math.min(1,point.speed/config.maxSpeed)*intensity*(strip===0?.52:.6)*Math.max(0,taper);
    const z=-.18+(surfaceHeight?.(x,y,time)??sampleOceanWave(x,y,time,waves).height)+.018;
    for(let side=0;side<2;side++){const n=(strip*capacity+i)*2+side,d=(side?1:-1)*width,px=x+sideX*d,py=y+sideY*d;
     position.setXYZ(n,px,py,z);uv.setXY(n,side,i/capacity);strength.setX(n,alpha);
    }
   }
  }
  position.needsUpdate=true;uv.needsUpdate=true;strength.needsUpdate=true;
 }};
}
export function createBowWave(){
 const geometry=new THREE.PlaneGeometry(1,1,1,1);
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uSpeed:{value:0},uTime:{value:0}},vertexShader:`
 varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
 `,fragmentShader:`
 varying vec2 vUv;uniform float uSpeed,uTime;
 void main(){float along=vUv.y,side=abs(vUv.x-.5)*2.0;
 float crest=1.0-along*.78,band=1.0-smoothstep(.015,.09,abs(side-crest));
 float alpha=band*sin(along*3.14159)*uSpeed*(.55+.15*sin(along*25.0-uTime));
 gl_FragColor=vec4(.68,.88,.85,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const mesh=new THREE.Mesh(geometry,material);mesh.name='BowWave';mesh.renderOrder=3;return {mesh,material};
}
