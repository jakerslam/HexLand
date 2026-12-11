import type {Texture} from 'three';
import * as THREE from 'three';
import {forestGroundSvg} from './terrain/forest/forestGround';
import {mountainGroundSvg} from './terrain/mountain/mountainGround';
import {lakeGroundSvg} from './terrain/lake/lakeGround';
import {farmlandGroundSvg} from './terrain/farmland/farmlandGround';
import {clayGroundSvg} from './terrain/clay/clayGround';

const flock=(x:number,y:number,s:number)=>`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="1" cy="12" rx="15" ry="4" fill="#52633d" opacity=".2"/><path d="M-11 0a7 7 0 0 1 12-5 8 8 0 0 1 13 6 7 7 0 0 1-3 12h-19a7 7 0 0 1-3-13z" fill="#fff5dc" stroke="#74674e" stroke-width="1.7"/><path d="M10-2q8-5 10 1l-1 7-6 2-4-4z" fill="#584d41" stroke="#403a32" stroke-width="1.5"/><circle cx="17" cy="1" r=".8" fill="#fff1d4"/><path d="M-6 10v5m8-5v5m8-6v6" stroke="#594c3c" stroke-width="2" stroke-linecap="round"/></g>`;

export function terrainSvg(terrain:string,baseColor:string,seed=''){
 if(terrain==='forest')return forestGroundSvg(seed);
 if(terrain==='mountain')return mountainGroundSvg();
 if(terrain==='lake')return lakeGroundSvg(seed);
 if(terrain==='farmland')return farmlandGroundSvg();
 if(terrain==='clay')return clayGroundSvg(seed);
 const backdrop=`<defs><linearGradient id="ground" x2=".2" y2="1"><stop stop-color="${baseColor}"/><stop offset="1" stop-color="${baseColor}" stop-opacity=".78"/></linearGradient><pattern id="grain" width="34" height="29" patternUnits="userSpaceOnUse"><circle cx="4" cy="8" r="1" fill="#fff1d4" opacity=".18"/><circle cx="24" cy="20" r=".8" fill="#423724" opacity=".12"/><path d="M13 3v2m13 5v2M7 22v2" stroke="#fff1d4" stroke-opacity=".13"/></pattern></defs><rect width="256" height="256" fill="url(#ground)"/><rect width="256" height="256" fill="url(#grain)"/>`;
 let detail='';
 if(terrain==='pasture')detail=`<path d="M18 179q55-25 110-4t110-4" fill="none" stroke="#768f51" stroke-width="8" opacity=".2"/>${flock(40,51,.98)}${flock(105,45,.92)}${flock(175,58,.98)}${flock(68,108,.98)}${flock(137,101,1.02)}${flock(210,119,.94)}${flock(40,165,.94)}${flock(112,174,.98)}${flock(185,167,1.02)}<path d="M30 207q12-20 24 0m55-4q12-20 24 0m74-5q12-20 24 0" fill="none" stroke="#496f42" stroke-width="4" stroke-linecap="round"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">${backdrop}${detail}<path d="M6 14q90-10 244 0" fill="none" stroke="#fff4d6" stroke-width="4" opacity=".18"/></svg>`;
}

export function svgTexture(svg:string,manager?:THREE.LoadingManager):Texture{
 const texture=new THREE.TextureLoader(manager).load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
 texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}
