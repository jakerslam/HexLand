import * as THREE from 'three';
import {sampleTerrainHeight,type WorldGraph,type AtmosphericState} from '@hexlands/world';
import {MAX_DRIFTING_CLOUDS,MIN_RAIN_CLOUD_ALTITUDE,type RainCloud} from './rainCloudData';

/** Cloud center height above sea level, in board world units. */
export const CLOUD_ALTITUDE={mean:2.125,variation:.325} as const;
export {MAX_DRIFTING_CLOUDS} from './rainCloudData';

/** Project a cloud onto the ground along the sunlight direction. */
export function cloudShadowOffset(height:number,sun:{x:number;y:number;z:number}){
 const z=Math.max(.28,sun.z/Math.max(.001,Math.hypot(sun.x,sun.y,sun.z)));
 const x=-sun.x/Math.max(.001,Math.hypot(sun.x,sun.y,sun.z))*height/z;
 const y=-sun.y/Math.max(.001,Math.hypot(sun.x,sun.y,sun.z))*height/z;
 const length=Math.hypot(x,y),limit=3.2;
 return length>limit?{x:x*limit/length,y:y*limit/length}:{x,y};
}

function seededRandom(seed:number){
 let state=seed>>>0;
 return ()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
}
const smooth=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
function cloudNoise(x:number,y:number,seed:number){
 const ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy);
 const hash=(a:number,b:number)=>{const n=Math.sin(a*127.1+b*311.7+seed*19.3)*43758.5453;return n-Math.floor(n);};
 const mix=THREE.MathUtils.lerp;
 return mix(mix(hash(ix,iy),hash(ix+1,iy),fx),mix(hash(ix,iy+1),hash(ix+1,iy+1),fx),fy);
}
export function cloudHoverStrength(x:number,y:number,cx:number,cy:number,rx:number,ry:number){
 if(rx<=0||ry<=0)return 0;
 return 1-smooth((Math.hypot((x-cx)/rx,(y-cy)/ry)-.55)/.7);
}
/** Soft, overlapping painted lobes. Each variant shares one texture across the board. */
export function cloudTexture(seed:number){
 const random=seededRandom(seed),w=128,h=96,data=new Uint8Array(w*h*4);
 const lobes=Array.from({length:7},(_,i)=>({
  x:-.62+i/6*1.24,y:(random()-.5)*.48,
  rx:.27+random()*.20,ry:.37+random()*.36
 }));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x/(w-1)*2-1),v=(y/(h-1)*2-1);
  let density=0;
  for(const l of lobes){
   const d=((u-l.x)/l.rx)**2+((v-l.y)/l.ry)**2;
   density+=Math.exp(-d*2.1)*.65;
  }
  const detail=.84+.12*cloudNoise(u*3+4,v*3+4,seed)+.04*cloudNoise(u*8+9,v*8+9,seed);
  const edge=smooth((1-Math.abs(u))*7)*smooth((1-Math.abs(v))*7);
  const alpha=smooth(density*1.25)*edge*detail;
  const light=Math.max(0,Math.min(1,.76+v*.18+Math.min(density,1)*.12));
  const i=(y*w+x)*4;data[i]=Math.round(220+35*light);data[i+1]=Math.round(228+27*light);data[i+2]=Math.round(232+23*light);data[i+3]=Math.round(255*alpha);
 }
 const texture=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);
 texture.colorSpace=THREE.SRGBColorSpace;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipMapLinearFilter;
 texture.generateMipmaps=true;texture.needsUpdate=true;return texture;
}
type Cloud={x:number;y:number;z:number;opacity:number;physicalOpacity:number;rainIntensity:number;radiusX:number;radiusY:number;shadow:THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>;shadowX:number;shadowY:number;shadowAge:number;parts:{sprite:THREE.Sprite;dx:number;dy:number;dz:number;alpha:number}[]};
/** A tapered, branching discharge in the board plane, visible inside a cloud. */
function lightningGeometry(random:()=>number){
 const vertices:number[]=[];
 const ribbon=(points:{x:number;y:number}[],width:number)=>{
  for(let i=1;i<points.length;i++){
   const a=points[i-1]!,b=points[i]!,length=Math.hypot(b.x-a.x,b.y-a.y)||1;
   const nx=-(b.y-a.y)/length,ny=(b.x-a.x)/length;
   const wa=width*(1-(i-1)/points.length*.8),wb=width*(1-i/points.length*.8);
   vertices.push(a.x+nx*wa,a.y+ny*wa,0,a.x-nx*wa,a.y-ny*wa,0,b.x+nx*wb,b.y+ny*wb,0,
    b.x+nx*wb,b.y+ny*wb,0,a.x-nx*wa,a.y-ny*wa,0,b.x-nx*wb,b.y-ny*wb,0);
  }
 };
 const points=Array.from({length:7},(_,i)=>({x:(random()-.5)*.32+i*.045,y:.52-i*.17}));
 ribbon(points,.028);
 const fork=points[3]!;
 ribbon([fork,{x:fork.x-.22,y:fork.y-.18},{x:fork.x-.19,y:fork.y-.30},{x:fork.x-.39,y:fork.y-.48}],.015);
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 return geometry;
}
/** Cosmetic, world-space clouds. Sprites never participate in board raycasts. */
export function createDriftingClouds(scene:THREE.Scene,world:WorldGraph,altitude:{mean:number;variation:number}=CLOUD_ALTITUDE){
 const group=new THREE.Group();group.name='DriftingClouds';scene.add(group);
 const random=seededRandom(world.seed^0x7a35f19),textures=[cloudTexture(13),cloudTexture(47),cloudTexture(89)];
 const tiles=Object.values(world.tiles);
 const xs=tiles.map(t=>1.5*t.q),ys=tiles.map(t=>Math.sqrt(3)*(t.r+t.q/2));
 const minX=Math.min(...xs)-3,maxX=Math.max(...xs)+3,minY=Math.min(...ys)-3,maxY=Math.max(...ys)+3;
 const width=maxX-minX,height=maxY-minY;
 const count=4*Math.min(10,Math.max(4,Math.round(tiles.length/7)));
 const clouds:Cloud[]=Array.from({length:count},(_,i)=>{
  // Stratification keeps the first frame distributed across the map.
  const cols=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/cols);
  const x=minX+(i%cols+.25+random()*.5)/cols*width,y=minY+(Math.floor(i/cols)+.25+random()*.5)/rows*height;
  const rawZ=altitude.mean+(random()*2-1)*Math.max(0,altitude.variation);
  const z=Number.isFinite(rawZ)?Math.max(MIN_RAIN_CLOUD_ALTITUDE,rawZ):CLOUD_ALTITUDE.mean;
  const n=3+Math.floor(random()*2),size=1.3+random()*.7;
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(size*(1+(n-1)*.35),size*.86,4,4),
   new THREE.MeshBasicMaterial({map:textures[i%textures.length]!,color:'#26363b',transparent:true,depthWrite:false,side:THREE.DoubleSide,opacity:0,polygonOffset:true,polygonOffsetFactor:-1}));
  shadow.name='CloudGroundShadow';shadow.raycast=()=>{};shadow.renderOrder=2;group.add(shadow);
  const cloud:Cloud={x,y,z,opacity:1,physicalOpacity:0,rainIntensity:0,radiusX:size*(1+(n-1)*.35)*.5,radiusY:size*.43,shadow,shadowX:Infinity,shadowY:Infinity,shadowAge:1,parts:[]};
  for(let j=0;j<n;j++){
   const material=new THREE.SpriteMaterial({map:textures[(i+j)%textures.length]!,transparent:true,depthWrite:false,opacity:0,rotation:(random()-.5)*.26});
   const sprite=new THREE.Sprite(material);sprite.raycast=()=>{};sprite.renderOrder=20;
   const dx=(j-(n-1)/2)*size*.35,dy=(random()-.5)*.65,dz=(random()-.5)*.16;
   sprite.scale.set(size*(.85+random()*.27),size*(.70+random()*.23),1);
   group.add(sprite);cloud.parts.push({sprite,dx,dy,dz,alpha:.33+random()*.08});
  }
  return cloud;
 });
 const rainClouds:RainCloud[]=clouds.map(c=>({x:c.x,y:c.y,altitude:c.z,radiusX:c.radiusX,radiusY:c.radiusY,precipitation:0}));
 const projected=new THREE.Vector3();
 const lightning=new THREE.Mesh(lightningGeometry(random),new THREE.MeshBasicMaterial({
  color:'#dedfff',transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending
 }));
 lightning.name='CloudLightning';lightning.renderOrder=21;lightning.raycast=()=>{};lightning.visible=false;group.add(lightning);
 let flashCloud:Cloud|undefined,flashAge=0,nextFlash=3+random()*5;
 const daylight=new THREE.Color('#ffffff'),nightlight=new THREE.Color('#7189b4'),stormlight=new THREE.Color('#596575'),cloudTint=new THREE.Color();
 return {
  rainClouds,
  update(dt:number,wind:number,strength:number,camera:THREE.Camera,pointer:{x:number;y:number}|null,viewportWidth:number,viewportHeight:number,paused:boolean,night=0,sun:{x:number;y:number;z:number}={x:0,y:0,z:1},cover=1,stormDarkness=0,sample?:(x:number,y:number)=>AtmosphericState,lightningIntensity=1){
   camera.updateMatrixWorld();
   const darkness=THREE.MathUtils.clamp(night,0,1);
   cloudTint.copy(daylight).lerp(stormlight,stormDarkness).lerp(nightlight,darkness*.65);
   const px=pointer?pointer.x/Math.max(1,viewportWidth)*2-1:Infinity,py=pointer?1-pointer.y/Math.max(1,viewportHeight)*2:Infinity;
   // Lightning is cosmetic and uses its own random stream. Keep it off in reduced motion.
   if(paused||lightningIntensity<=0){lightning.visible=false;flashCloud=undefined;}
   else{
    nextFlash-=Math.min(.1,dt);
    if(nextFlash<=0){
     const candidates=clouds.filter(c=>(sample?.(c.x,c.y).cloudDarkness??stormDarkness)>.72&&c.opacity>.3);
     flashCloud=candidates.length?candidates[Math.floor(random()*candidates.length)]:undefined;
     flashAge=0;nextFlash=flashCloud?7+random()*13:2;
     if(flashCloud){lightning.geometry.dispose();lightning.geometry=lightningGeometry(random);}
    }
    if(flashCloud){
     flashAge+=Math.min(.1,dt);
     const strength=THREE.MathUtils.clamp((sample?.(flashCloud.x,flashCloud.y).cloudDarkness??stormDarkness)*2-1,0,1);
     lightning.visible=flashAge<.5&&strength>0;
     lightning.position.set(flashCloud.x,flashCloud.y,flashCloud.z+.2);
     lightning.material.opacity=lightningIntensity*strength*smooth(flashAge/.09)*(1-smooth((flashAge-.12)/.38));
     if(flashAge>=.5)flashCloud=undefined;
    }else lightning.visible=false;
   }
   for(const [cloudIndex,cloud] of clouds.entries()){
    if(!paused){
     const speed=Math.max(0,strength)*.27;
     cloud.x+=Math.cos(wind)*speed*dt;cloud.y+=Math.sin(wind)*speed*dt;
     if(cloud.x<minX)cloud.x+=width;if(cloud.x>maxX)cloud.x-=width;
     if(cloud.y<minY)cloud.y+=height;if(cloud.y>maxY)cloud.y-=height;
    }
    const local=sample?.(cloud.x,cloud.y),localCover=local?.cloudCoverage??cover;
    const cloudDarkness=THREE.MathUtils.clamp(local?.cloudDarkness??stormDarkness,0,1);
    cloudTint.copy(daylight).lerp(stormlight,cloudDarkness).lerp(nightlight,darkness*.65);
    const boundary=smooth(Math.min(cloud.x-minX,maxX-cloud.x,cloud.y-minY,maxY-cloud.y)/1.5);
    let hover=0;
    for(const part of cloud.parts){
     const sprite=part.sprite;
     sprite.position.set(cloud.x+part.dx,cloud.y+part.dy,cloud.z+part.dz);
     if(pointer){
      projected.copy(sprite.position).project(camera);
      const rx=sprite.scale.x*Math.abs(camera.projectionMatrix.elements[0]!)/2;
      const ry=sprite.scale.y*Math.abs(camera.projectionMatrix.elements[5]!)/2;
      hover=Math.max(hover,cloudHoverStrength(px,py,projected.x,projected.y,rx,ry));
     }
    }
    const visibility=localCover<=0?0:THREE.MathUtils.smoothstep(localCover,(cloudIndex/clouds.length)*.82,Math.min(1,(cloudIndex/clouds.length)*.82+.18));
    const target=visibility*(1-.88*hover);
    cloud.opacity=THREE.MathUtils.damp(cloud.opacity,target,14,Math.min(.1,dt));
    cloud.physicalOpacity=THREE.MathUtils.damp(cloud.physicalOpacity,visibility,14,Math.min(.1,dt));
    const rain=rainClouds[cloudIndex]!;
    rain.x=cloud.x;rain.y=cloud.y;rain.altitude=cloud.z;
    const rainTarget=(local?.precipitationIntensity??(stormDarkness>.7?1:0))*cloud.physicalOpacity;
    cloud.rainIntensity=THREE.MathUtils.damp(cloud.rainIntensity,rainTarget,8,Math.min(.1,dt));
    rain.precipitation=cloud.rainIntensity*boundary;
    const offset=cloudShadowOffset(cloud.z,sun),sx=cloud.x+offset.x,sy=cloud.y+offset.y;
    cloud.shadow.position.set(sx,sy,0);
    cloud.shadow.material.opacity=.20*(1+cloudDarkness*.6)*cloud.opacity*boundary*(1-darkness);
    cloud.shadowAge+=dt;
    // Sample the terrain at a lower frequency than the cloud motion.
    const shadowTravel=Math.hypot(sx-cloud.shadowX,sy-cloud.shadowY);
    if(shadowTravel>.35||(cloud.shadowAge>.18&&shadowTravel>.06)){
     const geometry=cloud.shadow.geometry,positions=geometry.attributes.position!;
     for(let i=0;i<positions.count;i++){
      const gx=sx+positions.getX(i),gy=sy+positions.getY(i);
      positions.setZ(i,Math.max(-.1,sampleTerrainHeight(world,gx,gy))+.035);
     }
     positions.needsUpdate=true;geometry.computeBoundingSphere();
     cloud.shadowX=sx;cloud.shadowY=sy;cloud.shadowAge=0;
    }
    for(const part of cloud.parts){
     part.sprite.material.opacity=Math.min(1,part.alpha*(1+cloudDarkness*1.15))*cloud.opacity*boundary*(1-darkness*.18);
     part.sprite.material.color.copy(cloudTint);
    }
   }
  },
  dispose(){group.removeFromParent();lightning.geometry.dispose();lightning.material.dispose();for(const cloud of clouds){for(const part of cloud.parts)part.sprite.material.dispose();cloud.shadow.geometry.dispose();cloud.shadow.material.dispose();}textures.forEach(t=>t.dispose());group.clear();}
 };
}
