import * as THREE from 'three';
import type {WorldGraph} from '@hexlands/world';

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
function cloudTexture(seed:number){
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
type Cloud={x:number;y:number;z:number;opacity:number;parts:{sprite:THREE.Sprite;dx:number;dy:number;dz:number;alpha:number}[]};
/** Cosmetic, world-space clouds. Sprites never participate in board raycasts. */
export function createDriftingClouds(scene:THREE.Scene,world:WorldGraph){
 const group=new THREE.Group();group.name='DriftingClouds';scene.add(group);
 const random=seededRandom(world.seed^0x7a35f19),textures=[cloudTexture(13),cloudTexture(47),cloudTexture(89)];
 const tiles=Object.values(world.tiles);
 const xs=tiles.map(t=>1.5*t.q),ys=tiles.map(t=>Math.sqrt(3)*(t.r+t.q/2));
 const minX=Math.min(...xs)-3,maxX=Math.max(...xs)+3,minY=Math.min(...ys)-3,maxY=Math.max(...ys)+3;
 const width=maxX-minX,height=maxY-minY;
 const count=2*Math.min(10,Math.max(4,Math.round(tiles.length/7)));
 const clouds:Cloud[]=Array.from({length:count},(_,i)=>{
  // Stratification keeps the first frame distributed across the map.
  const cols=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/cols);
  const cloud:Cloud={x:minX+(i%cols+.25+random()*.5)/cols*width,y:minY+(Math.floor(i/cols)+.25+random()*.5)/rows*height,z:1.8+random()*.65,opacity:1,parts:[]};
  const n=3+Math.floor(random()*2),size=1.3+random()*.7;
  for(let j=0;j<n;j++){
   const material=new THREE.SpriteMaterial({map:textures[(i+j)%textures.length]!,transparent:true,depthWrite:false,opacity:0,rotation:(random()-.5)*.26});
   const sprite=new THREE.Sprite(material);sprite.raycast=()=>{};sprite.renderOrder=20;
   const dx=(j-(n-1)/2)*size*.35,dy=(random()-.5)*.65,dz=(random()-.5)*.16;
   sprite.scale.set(size*(.85+random()*.27),size*(.70+random()*.23),1);
   group.add(sprite);cloud.parts.push({sprite,dx,dy,dz,alpha:.33+random()*.08});
  }
  return cloud;
 });
 const projected=new THREE.Vector3();
 const daylight=new THREE.Color('#ffffff'),nightlight=new THREE.Color('#7189b4'),cloudTint=new THREE.Color();
 return {
  update(dt:number,wind:number,strength:number,camera:THREE.Camera,pointer:{x:number;y:number}|null,viewportWidth:number,viewportHeight:number,paused:boolean,night=0){
   camera.updateMatrixWorld();
   const darkness=THREE.MathUtils.clamp(night,0,1);
   cloudTint.copy(daylight).lerp(nightlight,darkness);
   const px=pointer?pointer.x/Math.max(1,viewportWidth)*2-1:Infinity,py=pointer?1-pointer.y/Math.max(1,viewportHeight)*2:Infinity;
   for(const cloud of clouds){
    if(!paused){
     const speed=Math.max(0,strength)*.27;
     cloud.x+=Math.cos(wind)*speed*dt;cloud.y+=Math.sin(wind)*speed*dt;
     if(cloud.x<minX)cloud.x+=width;if(cloud.x>maxX)cloud.x-=width;
     if(cloud.y<minY)cloud.y+=height;if(cloud.y>maxY)cloud.y-=height;
    }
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
    const target=1-.88*hover;
    cloud.opacity=THREE.MathUtils.damp(cloud.opacity,target,14,Math.min(.1,dt));
    for(const part of cloud.parts){
     part.sprite.material.opacity=part.alpha*cloud.opacity*boundary*(1-darkness*.18);
     part.sprite.material.color.copy(cloudTint);
    }
   }
  },
  dispose(){group.removeFromParent();for(const cloud of clouds)for(const part of cloud.parts)part.sprite.material.dispose();textures.forEach(t=>t.dispose());group.clear();}
 };
}
