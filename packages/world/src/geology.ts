import type {WorldGraph} from './index';

export interface GeologicalProfile {elevation:number;ridge:number;frequency:number;roughness:number;direction:number;foothills:number}
export interface GeologicalConfig {
 version:1;enabled:boolean;variedRidges?:boolean;mode?:'original'|'continuous'|'connected';connectivity:number;mixed:number;blend:number;
 mountain:GeologicalProfile;clay:GeologicalProfile;
}
export const DEFAULT_GEOLOGY:GeologicalConfig={
 version:1,enabled:true,variedRidges:true,mode:'connected',connectivity:.85,mixed:.8,blend:.8,
 mountain:{elevation:1.55,ridge:.88,frequency:.85,roughness:.58,direction:32,foothills:1},
 clay:{elevation:.48,ridge:.58,frequency:.72,roughness:.28,direction:48,foothills:1}
};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const smooth=(v:number)=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
const hash=(s:number,x:number,y:number)=>{let h=s^Math.imul(x,374761393)^Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
function noise(s:number,x:number,y:number){
 const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);
 const mix=(p:number,q:number,t:number)=>p+(q-p)*t;
 return mix(mix(hash(s,a,b),hash(s,a+1,b),u),mix(hash(s,a,b+1),hash(s,a+1,b+1),u),v)*2-1;
}
type Neighbor={x:number;y:number;kind:'mountain'|'clay'|'other'|'water'};
const neighborhoods=new WeakMap<WorldGraph,Map<string,Neighbor[]>>();
function neighbors(world:WorldGraph,q:number,r:number){
 let cache=neighborhoods.get(world);if(!cache){cache=new Map();neighborhoods.set(world,cache);}
 const key=q+','+r;let list=cache.get(key);if(list)return list;
 list=[];
 for(let dq=-3;dq<=3;dq++)for(let dr=-3;dr<=3;dr++){
  const a=q+dq,b=r+dr,tile=world.tiles[a+','+b],kind=tile?.terrainId;
  list.push({x:1.5*a,y:Math.sqrt(3)*(b+a/2),kind:!tile||kind==='lake'?'water':kind==='mountain'||kind==='clay'?kind:'other'});
 }
 cache.set(key,list);return list;
}
/** A compact world-space kernel joins neighboring formations. All surface users
 * sample this same field, including points on either side of a logical edge. */
export function sampleGeologicalRelief(world:WorldGraph,x:number,y:number){
 const c=world.geology??DEFAULT_GEOLOGY;
 // Detailed meshes remain the primary surface; only adjacent formations add saddles.
 if(!c.enabled||c.mode==='original')return 0;
 if(c.mode!=='continuous')return sampleGeologicalConnections(world,x,y,c);
 const q=Math.round(2*x/3),r=Math.round(y/Math.sqrt(3)-x/3);
 const radius=1.08+clamp(c.connectivity,0,1)*.58+clamp(c.blend,0,1)*.22;
 let mountain=0,clay=0,water=0,total=0;
 for(const n of neighbors(world,q,r)){
  const d=Math.hypot(x-n.x,y-n.y)/radius;if(d>=1)continue;
  const w=(1-d*d)**3;total+=w;
  if(n.kind==='mountain')mountain+=w;else if(n.kind==='clay')clay+=w;else if(n.kind==='water')water+=w;
 }
 if(total<1e-8)return 0;
 mountain/=total;clay/=total;water/=total;
 if(mountain+clay===0)return 0;
 const seed=world.seed>>>0,phase=(seed%65521)*.00021;
 const field=(p:GeologicalProfile,offset:number,terraced:boolean)=>{
  const angle=p.direction*Math.PI/180,along=x*Math.cos(angle)+y*Math.sin(angle),across=-x*Math.sin(angle)+y*Math.cos(angle);
  const f=clamp(p.frequency,.2,2),warp=noise(seed^offset,x*.43,y*.43)*.8;
  const broad=.5+.5*noise(seed^offset,x*.48*f,y*.48*f);
  const ridge=1-Math.abs(Math.sin(across*1.65*f+warp*2+phase));
  const folds=.5+.5*Math.sin(along*1.3*f+warp*2+phase*.7);
  const detail=noise(seed^offset^71,x*3.1*f,y*3.1*f)*.13*clamp(p.roughness,0,1);
  let shape:number;
  if(terraced){
   const gullies=Math.pow(1-Math.abs(noise(seed^offset^29,x*1.8*f,y*1.8*f)),7);
   shape=.19+broad*.58+clamp(p.ridge,0,1)*ridge*(.18+.32*folds)-gullies*.065+detail*.55;
   shape+=Math.sin(shape*32+along*.7)*.025;
  }else{
   // Jittered world-space summit centers produce peaks independent of hexes.
   const spacing=2.7/f,ix=Math.floor(x/spacing),iy=Math.floor(y/spacing);
   let summit=0;
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    const gx=ix+u,gy=iy+v;
    const px=(gx+.18+.64*hash(seed^offset,gx,gy))*spacing;
    const py=(gy+.18+.64*hash(seed^offset^97,gx,gy))*spacing;
    const dx=x-px,dy=y-py,d=Math.sqrt(dx*dx+dy*dy)/(spacing*.47);
    summit=Math.max(summit,Math.pow(Math.max(0,1-d),.85)*(.7+.5*hash(seed^offset^43,gx,gy)));
   }
   const crags=1-Math.abs(noise(seed^offset^123,x*1.55*f,y*1.55*f));
   const fractures=(1-Math.abs(noise(seed^offset^811,x*5.2*f,y*5.2*f)))-.5;
   shape=.06+broad*.15+summit*1.38+clamp(p.ridge,0,1)*ridge*(.12+.36*folds)+crags*.14+fractures*.085*clamp(p.roughness,0,1)+detail;
  }
  return Math.max(0,shape)*clamp(p.elevation,0,2);
 };
 // Sharpen the distinction between profiles while retaining a shared apron.
 const mix=clamp(c.mixed,0,1);
 const exponent=(foothills:number)=>Math.max(.45,1.7-clamp(foothills,0,1)*.65+(.9-mix)*.45);
 const m=Math.pow(mountain,exponent(c.mountain.foothills)),k=Math.pow(clay,exponent(c.clay.foothills));
 return ((m?m*field(c.mountain,0x61a3,false):0)+(k?k*field(c.clay,0x9b21,true):0))*(1-smooth((water-.4)/.55));
}

type ConnectionRidge={x:number;y:number;nx:number;ny:number;kind:'mountain'|'clay';mixed:boolean;phase:number};
const ridgeFields=new WeakMap<WorldGraph,Map<string,ConnectionRidge[]>>();
function connectionRidges(world:WorldGraph){
 const cached=ridgeFields.get(world);if(cached)return cached;
 const ridges:ConnectionRidge[]=[];
 const directions=[[1,0],[0,1],[1,-1]] as const;
 for(const tile of Object.values(world.tiles)){
  if(tile.terrainId!=='mountain'&&tile.terrainId!=='clay')continue;
  for(const [dq,dr] of directions){
   const other=world.tiles[`${tile.q+dq},${tile.r+dr}`];
   if(!other||(other.terrainId!=='mountain'&&other.terrainId!=='clay'))continue;
   const ax=1.5*tile.q,ay=Math.sqrt(3)*(tile.r+tile.q/2);
   const dx=1.5*dq,dy=Math.sqrt(3)*(dr+dq/2),length=Math.sqrt(dx*dx+dy*dy);
   ridges.push({x:ax+dx/2,y:ay+dy/2,nx:dx/length,ny:dy/length,kind:tile.terrainId,mixed:tile.terrainId!==other.terrainId,phase:hash(world.seed,tile.q,tile.r)*Math.PI*2});
  }
 }
 const buckets=new Map<string,ConnectionRidge[]>();
 for(const ridge of ridges){
  for(let bx=Math.floor((ridge.x-1.5)/2);bx<=Math.floor((ridge.x+1.5)/2);bx++)
   for(let by=Math.floor((ridge.y-1.5)/2);by<=Math.floor((ridge.y+1.5)/2);by++){
    const key=bx+','+by,list=buckets.get(key)??[];list.push(ridge);buckets.set(key,list);
   }
 }
 ridgeFields.set(world,buckets);return buckets;
}
/** Small, staggered outcrops bridge shared edges without changing the
 * underlying mountain and clay peaks. The compact footprints meet at low cols. */
function sampleGeologicalConnections(world:WorldGraph,x:number,y:number,c:GeologicalConfig){
 let height=0;
 for(const r of connectionRidges(world).get(Math.floor(x/2)+','+Math.floor(y/2))??[]){
  const dx=x-r.x,dy=y-r.y;
  if(Math.abs(dx)>1.5||Math.abs(dy)>1.5)continue;
  const strength=clamp(r.mixed?c.mixed:c.connectivity,0,1);
  if(!strength)continue;
  const along=dx*r.nx+dy*r.ny,across=-dx*r.ny+dy*r.nx;
  const width=.8+clamp(c.blend,0,1)*.35;
  const amplitude=r.mixed?.20:r.kind==='mountain'?.78:.29;
  // Individual angular summits, offset from one another in both directions.
  // Their overlapping skirts form short ridges and leave visible notches.
  for(let i=-1;i<=1;i++){
   const phase=r.phase+i*2.13;
   const u=(along-Math.sin(phase)*.18)/(.68*width);
   const v=(across-i*.43-Math.cos(phase)*.045)/(.38*width);
   const angle=Math.atan2(v,u);
   const distance=Math.hypot(u,v)/(1+.10*Math.sin(angle*3+phase)+.045*Math.sin(angle*7-phase));
   if(distance>=1)continue;
   const peak=Math.pow(1-distance,.86);
   const grain=1+.075*Math.sin(x*23+y*17+phase)*Math.min(distance*3,1);
   const summit= .85+.15*Math.cos(phase);
   height=Math.max(height,amplitude*strength*peak*grain*summit);
  }
 }
 return height;
}
