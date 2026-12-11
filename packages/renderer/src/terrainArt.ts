import type {Texture} from 'three';
import * as THREE from 'three';
import {forestGroundSvg} from './terrain/forest/forestGround';

const flock=(x:number,y:number,s:number)=>`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="1" cy="12" rx="15" ry="4" fill="#52633d" opacity=".2"/><path d="M-11 0a7 7 0 0 1 12-5 8 8 0 0 1 13 6 7 7 0 0 1-3 12h-19a7 7 0 0 1-3-13z" fill="#fff5dc" stroke="#74674e" stroke-width="1.7"/><path d="M10-2q8-5 10 1l-1 7-6 2-4-4z" fill="#584d41" stroke="#403a32" stroke-width="1.5"/><circle cx="17" cy="1" r=".8" fill="#fff1d4"/><path d="M-6 10v5m8-5v5m8-6v6" stroke="#594c3c" stroke-width="2" stroke-linecap="round"/></g>`;

const wheat=(x:number,y:number,s:number,tilt:number)=>`<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${s})" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0 14V-13" stroke="#826338" stroke-width="2"/><path d="M0-8q-8-1-8-7 8 0 8 7m0 3q8-1 8-7-8 0-8 7m0 5q-7-1-7-6 7 0 7 6m0 3q7-1 7-6-7 0-7 6" fill="#f3d779" stroke="#b18a3d" stroke-width="1.5"/></g>`;
const wheatRow=(y:number,offset:number)=>Array.from({length:12},(_,i)=>wheat(13+i*20+offset,y,.82+(i%3)*.04,((i+y)%2)?7:-7)).join('');
const clayMound=(x:number,y:number,s:number,tone:string)=>`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="13" rx="31" ry="6" fill="#684434" opacity=".2"/><path d="M-30 9q1-17 15-18 7-16 19-7 14-4 20 9 14 2 13 15-20 12-47 7-13 3-20-6z" fill="${tone}" stroke="#80503c" stroke-width="4" stroke-linejoin="round"/><path d="M-13 1q7-12 15 1m8-5q8-8 14 1" fill="none" stroke="#d99a70" stroke-width="4" stroke-linecap="round" opacity=".78"/></g>`;

export function terrainSvg(terrain:string,baseColor:string,seed=''){
 if(terrain==='forest')return forestGroundSvg(seed);
 const backdrop=`<defs><linearGradient id="ground" x2=".2" y2="1"><stop stop-color="${baseColor}"/><stop offset="1" stop-color="${baseColor}" stop-opacity=".78"/></linearGradient><pattern id="grain" width="34" height="29" patternUnits="userSpaceOnUse"><circle cx="4" cy="8" r="1" fill="#fff1d4" opacity=".18"/><circle cx="24" cy="20" r=".8" fill="#423724" opacity=".12"/><path d="M13 3v2m13 5v2M7 22v2" stroke="#fff1d4" stroke-opacity=".13"/></pattern></defs><rect width="256" height="256" fill="url(#ground)"/><rect width="256" height="256" fill="url(#grain)"/>`;
 let detail='';
 if(terrain==='pasture')detail=`<path d="M18 179q55-25 110-4t110-4" fill="none" stroke="#768f51" stroke-width="8" opacity=".2"/>${flock(40,51,.98)}${flock(105,45,.92)}${flock(175,58,.98)}${flock(68,108,.98)}${flock(137,101,1.02)}${flock(210,119,.94)}${flock(40,165,.94)}${flock(112,174,.98)}${flock(185,167,1.02)}<path d="M30 207q12-20 24 0m55-4q12-20 24 0m74-5q12-20 24 0" fill="none" stroke="#496f42" stroke-width="4" stroke-linecap="round"/>`;
 if(terrain==='farmland')detail=`<path d="M-20 30 275 20M-20 75 275 65M-20 120 275 110M-20 165 275 155M-20 210 275 200" stroke="#a17d37" stroke-width="4" opacity=".34"/>${wheatRow(45,0)}${wheatRow(96,10)}${wheatRow(147,0)}${wheatRow(198,10)}`;
 if(terrain==='mountain')detail=mountainSvg();
 if(terrain==='clay')detail=`${clayMound(42,52,.48,'#a9674a')}${clayMound(112,44,.43,'#b87551')}${clayMound(187,56,.48,'#9e6349')}${clayMound(70,119,.46,'#b87551')}${clayMound(147,113,.5,'#a9674a')}${clayMound(218,126,.44,'#9e6349')}${clayMound(39,187,.46,'#9e6349')}${clayMound(114,181,.49,'#b87551')}${clayMound(191,188,.45,'#a9674a')}`;
 if(terrain==='lake')detail=`<path d="M14 75q36-18 72 0t72 0 72 0M-3 147q38-20 76 0t76 0 76 0" fill="none" stroke="#d5f2ed" stroke-width="5" stroke-linecap="round" opacity=".4"/><path d="M30 190q42-21 84 0t84 0" fill="none" stroke="#367f9b" stroke-width="7" stroke-linecap="round" opacity=".28"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">${backdrop}${detail}<path d="M6 14q90-10 244 0" fill="none" stroke="#fff4d6" stroke-width="4" opacity=".18"/></svg>`;
}

function mountainSvg(){
 return `<path d="m25 177 57-106 36 47 48-91 65 150-65-13-40 19-53-4z" fill="#788590" stroke="#59636c" stroke-width="5" stroke-linejoin="round"/><path d="m82 71 14 30-16-8-11 18-12-8zM166 27l24 52-24-10-18 18-17-13z" fill="#f7f0df" stroke="#e2d8c1" stroke-width="4" stroke-linejoin="round"/><path d="m82 71 14 30 15 17-21 47-13-4 8-33-14-23zM166 27l24 52 20 72-34-22-11-33-12-36z" fill="#aab3ba" opacity=".74"/><path d="m25 177 57-106-11 73-28 45zM166 27l-13 33-18 34-17 24-19 57 40-19 40-13 41 34z" fill="#5f6b76" opacity=".55"/><path d="M39 185q48-11 96 1t96-1" fill="none" stroke="#46545e" stroke-width="7" opacity=".35"/>`;
}

export function buildingSvg(color:string,city:boolean){
 const village=`<ellipse cx="64" cy="110" rx="43" ry="10" fill="#252a24" opacity=".22"/><path d="M28 57h72v48H28z" fill="#f7e8c8" stroke="#5a4933" stroke-width="4"/><path d="m20 60 44-38 44 38-8 10-36-30-36 30z" fill="${color}" stroke="#403526" stroke-width="4" stroke-linejoin="round"/><path d="M54 72h21v33H54z" fill="#79573a" stroke="#59432f" stroke-width="3"/><path d="M35 72h12v12H35zM81 72h12v12H81z" fill="#86b8c3" stroke="#66553e" stroke-width="2"/><path d="M35 90h12m34 0h12" stroke="#d4b875" stroke-width="3"/>`;
 const cityArt=`<ellipse cx="64" cy="111" rx="50" ry="10" fill="#252a24" opacity=".24"/><path d="M13 67h37v39H13zM52 48h43v58H52zM94 64h23v42H94z" fill="#f5e4bf" stroke="#594a36" stroke-width="4"/><path d="m8 68 24-23 24 23-7 8-17-16-17 16z" fill="${color}" stroke="#403526" stroke-width="3"/><path d="m46 50 28-30 29 30-7 8-22-22-21 22z" fill="#c89d43" stroke="#55442c" stroke-width="4"/><path d="M88 65 106 47l17 18-5 7-12-12-12 12z" fill="${color}" stroke="#403526" stroke-width="3"/><path d="M65 75h15v31H65z" fill="#79573a" stroke="#59432f" stroke-width="3"/><path d="M20 80h9v10h-9zm22 0h9v10h-9zm22-15h10v11H64zm19 0h10v11H83zm18 18h9v9h-9z" fill="#82b5bf" stroke="#65533d" stroke-width="2"/><path d="M58 44V29h8V19h8v10h8v15" fill="#e3c26f" stroke="#705c37" stroke-width="2"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">${city?cityArt:village}</svg>`;
}

export function svgTexture(svg:string,manager?:THREE.LoadingManager):Texture{
 const texture=new THREE.TextureLoader(manager).load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
 texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}
