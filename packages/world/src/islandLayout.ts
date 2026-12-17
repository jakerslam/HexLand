import {hexDistance,seededRandom} from './index';

type Axial={q:number;r:number};
const directions:readonly Axial[]=[{q:1,r:0},{q:1,r:-1},{q:0,r:-1},{q:-1,r:0},{q:-1,r:1},{q:0,r:1}];
const key=({q,r}:Axial)=>`${q},${r}`;
function rotate(point:Axial,steps:number):Axial{
 let {q,r}=point;
 for(let i=0;i<steps;i++)[q,r]=[-r,q+r];
 return {q,r};
}

/** Grow connected landmasses first. A water channel separates the two regions. */
export function generateIslandLayout(seed:number,radius:number,homeSize:number,overseasSize:number){
 const random=seededRandom((seed^0x6b8b4567)>>>0),rotation=Math.floor(random()*6);
 const cells:Axial[]=[];
 for(let q=-radius;q<=radius;q++)for(let r=Math.max(-radius,-q-radius);r<=Math.min(radius,-q+radius);r++)cells.push({q,r});
 // Work in an unrotated coordinate system so the channel always separates land.
 const regions=[cells.filter(p=>p.q<0),cells.filter(p=>p.q>0)];
 function grow(region:Axial[],count:number){
  if(!Number.isInteger(count)||count<1||count>region.length)throw new Error('Island size exceeds its available region.');
  const available=new Map(region.map(p=>[key(p),p]));
  const seeds=region.filter(p=>Math.abs(p.r+p.q/2)<=radius*.55);
  const origin=seeds[Math.floor(random()*seeds.length)]??region[0]!;
  const selected=new Map([[key(origin),origin]]);
  while(selected.size<count){
   const frontier=new Map<string,{point:Axial;neighbors:number}>();
   for(const point of selected.values())for(const d of directions){
    const id=key({q:point.q+d.q,r:point.r+d.r}),candidate=available.get(id);
    if(!candidate||selected.has(id))continue;
    const entry=frontier.get(id);if(entry)entry.neighbors++;else frontier.set(id,{point:candidate,neighbors:1});
   }
   const choices=[...frontier.values()];
   if(!choices.length)throw new Error('Island region cannot accommodate the requested size.');
   // Favor compact coastlines while retaining seeded variation in each growth step.
   const weights=choices.map(({point,neighbors})=>Math.pow(1.8,neighbors)/(1+hexDistance(origin,point)*.35));
   let roll=random()*weights.reduce((a,b)=>a+b,0),index=0;
   while(index<weights.length-1&&roll>=weights[index]!){roll-=weights[index]!;index++;}
   const next=choices[index]!.point;selected.set(key(next),next);
  }
  return [...selected.values()].map(p=>key(rotate(p,rotation)));
 }
 return {homeTileIds:grow(regions[0]!,homeSize),overseasTileIds:grow(regions[1]!,overseasSize)};
}
