import type {Texture} from 'three';
import * as THREE from 'three';
import {forestGroundSvg} from './terrain/forest/forestGround';
import {mountainGroundSvg} from './terrain/mountain/mountainGround';
import {lakeGroundSvg} from './terrain/lake/lakeGround';
import {farmlandGroundSvg} from './terrain/farmland/farmlandGround';
import {clayGroundSvg} from './terrain/clay/clayGround';
import {pastureGroundSvg} from './terrain/pasture/pastureGround';

export function terrainSvg(terrain:string,baseColor:string,seed=''){
 if(terrain==='forest')return forestGroundSvg(seed);
 if(terrain==='mountain')return mountainGroundSvg();
 if(terrain==='lake')return lakeGroundSvg(seed);
 if(terrain==='farmland')return farmlandGroundSvg();
 if(terrain==='clay')return clayGroundSvg(seed);
 if(terrain==='pasture')return pastureGroundSvg(seed);
 const backdrop=`<defs><linearGradient id="ground" x2=".2" y2="1"><stop stop-color="${baseColor}"/><stop offset="1" stop-color="${baseColor}" stop-opacity=".78"/></linearGradient><pattern id="grain" width="34" height="29" patternUnits="userSpaceOnUse"><circle cx="4" cy="8" r="1" fill="#fff1d4" opacity=".18"/><circle cx="24" cy="20" r=".8" fill="#423724" opacity=".12"/><path d="M13 3v2m13 5v2M7 22v2" stroke="#fff1d4" stroke-opacity=".13"/></pattern></defs><rect width="256" height="256" fill="url(#ground)"/><rect width="256" height="256" fill="url(#grain)"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">${backdrop}<path d="M6 14q90-10 244 0" fill="none" stroke="#fff4d6" stroke-width="4" opacity=".18"/></svg>`;
}

export function svgTexture(svg:string,manager?:THREE.LoadingManager):Texture{
 const texture=new THREE.TextureLoader(manager).load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
 texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}
