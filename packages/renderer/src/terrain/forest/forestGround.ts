import {FOREST_PALETTE} from './forestPalette';

function randomFor(seed:string){let value=2166136261;for(let i=0;i<seed.length;i++)value=Math.imul(value^seed.charCodeAt(i),16777619);return()=>{value=(value+0x6d2b79f5)|0;let t=value;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}

export function forestGroundSvg(seed:string){
 const random=randomFor(seed),soil=Array.from({length:8},()=>{const x=18+random()*220,y=24+random()*208,rx=12+random()*19,ry=5+random()*11,rotation=Math.floor(random()*360),opacity=(.12+random()*.13).toFixed(2);return`<path d="M${x-rx} ${y}q${rx*.2} ${-ry*1.8} ${rx} ${-ry*.7}q${rx*1.3} ${-ry*.1} ${rx} ${ry}q${-rx*.4} ${ry*1.3} ${-rx*1.4} ${ry}q${-rx*.9} 0 ${-rx*.6} ${-ry}" transform="rotate(${rotation} ${x} ${y})" fill="${FOREST_PALETTE.soil}" opacity="${opacity}"/>`;}).join('');
 const moss=Array.from({length:11},()=>{const x=12+random()*232,y=16+random()*224,r=8+random()*20;return`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.45}" fill="${random()>.5?FOREST_PALETTE.lightGrass:FOREST_PALETTE.darkGrass}" opacity="${(.09+random()*.09).toFixed(2)}"/>`;}).join('');
 const tufts=Array.from({length:38},()=>{const x=8+random()*240,y=8+random()*240,h=3+random()*7,lean=(random()-.5)*5,color=random()>.5?FOREST_PALETTE.lightGrass:FOREST_PALETTE.darkGrass;return`<path d="M${x} ${y}l${lean} ${-h}m${-lean*.6} ${h*.45}l${-2} ${-h*.65}m${lean*.3} ${h*.2}l2 ${-h*.7}" fill="none" stroke="${color}" stroke-width="1.2" stroke-linecap="round" opacity=".65"/>`;}).join('');
 const stones=Array.from({length:5},()=>{const x=20+random()*216,y=20+random()*216,r=2.5+random()*4;return`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.63}" fill="#8a9182" opacity=".66"/><path d="M${x-r*.5} ${y-r*.25}q${r*.4} ${-r*.6} ${r*.85} ${-.1*r}" fill="none" stroke="#c0c4b4" stroke-width="1.1" opacity=".75"/>`;}).join('');
 return`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><defs><linearGradient id="canopyGround" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#91ad65"/><stop offset=".55" stop-color="#739653"/><stop offset="1" stop-color="#567744"/></linearGradient><pattern id="microGrass" width="26" height="23" patternUnits="userSpaceOnUse"><circle cx="4" cy="7" r="1" fill="#b8c980" opacity=".28"/><circle cx="18" cy="18" r=".8" fill="#435f39" opacity=".28"/></pattern></defs><rect width="256" height="256" fill="url(#canopyGround)"/><rect width="256" height="256" fill="url(#microGrass)"/>${moss}${soil}${tufts}${stones}<path d="M8 16q92-14 240 0" fill="none" stroke="#d2df9e" stroke-width="2" opacity=".18"/></svg>`;
}

import * as THREE from 'three';
import {vegetationNoise} from './vegetationPlacement';

/** Seamless, neutral woodland pigment with tiny leaf and needle marks.
 * World-space UVs keep this texture continuous across adjacent hexes. */
export function createWoodlandFloorTexture(leafLitter=1){
 const size=256,data=new Uint8Array(size*size*4),marks=Array.from({length:Math.round(460*leafLitter)},(_,i)=>{
  const rand=(salt:number)=>{let n=Math.imul(i+salt,1597334677);n=Math.imul(n^(n>>>16),2246822519);return((n^(n>>>13))>>>0)/4294967296;};
  return{x:rand(11)*size,y:rand(29)*size,angle:rand(47)*Math.PI*2,length:2+rand(61)*5,width:.7+rand(79)*2.1,tone:rand(89)};
 });
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  // Periodic noise on a torus avoids texture seams.
  const a=x/size*Math.PI*2,b=y/size*Math.PI*2;
  const n=vegetationNoise(412,Math.cos(a)*2+Math.cos(b)*2,Math.sin(a)*2+Math.sin(b)*2);
  const patch=vegetationNoise(719,Math.cos(a)*3+Math.cos(b)*3,Math.sin(a)*3+Math.sin(b)*3);
  let value=199+n*28+patch*23,red=1.02,green=1,blue=.94;
  if(patch>.66){red=.95;green=1.02;blue=.91;}
  else if(patch<.35){red=1.06;green=.97;blue=.85;}
  for(const mark of marks){
   const dx=((x-mark.x+size*1.5)%size)-size*.5,dy=((y-mark.y+size*1.5)%size)-size*.5;
   if(Math.abs(dx)>8||Math.abs(dy)>8)continue;
   const u=dx*Math.cos(mark.angle)+dy*Math.sin(mark.angle),v=-dx*Math.sin(mark.angle)+dy*Math.cos(mark.angle);
   if(u*u/(mark.length*mark.length)+v*v/(mark.width*mark.width)<1){
    value=mark.tone>.5?249:165;
    if(Math.abs(v)<.35)value*=.85;
    red=1.06;green=.97;blue=.83;break;
   }
  }
  const i=(y*size+x)*4;data[i]=Math.min(255,value*red);data[i+1]=Math.min(255,value*green);data[i+2]=Math.min(255,value*blue);data[i+3]=255;
 }
 const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
 texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipMapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;return texture;
}
