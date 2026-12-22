import type {WorldGraph} from './index';

type Point={x:number;y:number};
const center=(q:number,r:number):Point=>({x:1.5*q,y:Math.sqrt(3)*(r+q/2)});
const unit=(x:number,y:number):Point=>{const d=Math.hypot(x,y)||1;return{x:x/d,y:y/d};};

/**
 * Route the presentation channel through the same sequence of scenario hexes.
 * On mountain hexes use a low flank, facing the next reach, instead of the summit.
 * The scenario's crossing edges and gameplay identities remain unchanged.
 */
export function routeRiverControls(world:WorldGraph,course:readonly string[],heightAt:(x:number,y:number)=>number):Point[]{
 const tiles=course.map(id=>world.tiles[id]);
 if(tiles.length<2||tiles.some(t=>!t))return [];
 const centers=tiles.map(t=>center(t!.q,t!.r)),points:Point[]=[];
 for(let i=0;i<tiles.length;i++){
  const tile=tiles[i]!,c=centers[i]!,next=centers[Math.min(i+1,centers.length-1)]!,prev=centers[Math.max(0,i-1)]!;
  let p=c;
  if(tile.terrainId==='mountain'){
   const forward=i===0?unit(next.x-c.x,next.y-c.y):i===tiles.length-1?unit(c.x-prev.x,c.y-prev.y):unit(next.x-prev.x,next.y-prev.y);
   // Sample both flanks. A source must face downstream and stay near the
   // mountain's foot, leaving its central summit and silhouette intact.
   const candidates:Point[]=[];
   for(const side of [-1,1])for(const angle of (i===0?[.65,.9,1.15]:[Math.PI/2])){
    const along=i===0?Math.cos(angle):0,across=i===0?Math.sin(angle):1;
    candidates.push({x:c.x+.84*(forward.x*along-forward.y*across*side),
     y:c.y+.84*(forward.y*along+forward.x*across*side)});
   }
   const score=(v:Point)=>heightAt(v.x,v.y)+.035*Math.hypot(v.x-next.x,v.y-next.y);
   p=candidates.reduce((best,v)=>score(v)<score(best)?v:best);
  }
  if(points.length){
   const a=points.at(-1)!,d=unit(p.x-a.x,p.y-a.y);
   const middle={x:(a.x+p.x)/2,y:(a.y+p.y)/2};
   const side=[-1,1].map(sign=>({x:middle.x-d.y*.12*sign,y:middle.y+d.x*.12*sign}));
   points.push(heightAt(side[0]!.x,side[0]!.y)<=heightAt(side[1]!.x,side[1]!.y)?side[0]!:side[1]!);
  }
  points.push(p);
 }
 const last=centers.at(-1)!,previous=centers.at(-2)!,d=unit(last.x-previous.x,last.y-previous.y);
 points.push({x:last.x+d.x*.9,y:last.y+d.y*.9});
 return points;
}
