// Local editor experiment. The TypeScript engine owns all state and validation.
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {bindClassicSphereRegion,dispatch,legalActions,type GameState,type GameCommand} from '../../../packages/engine/src/index';
import {terrainSurfaceHeight,buildingBaseHeight} from '../../../packages/renderer/src/terrain/terrainPlacement';
import {makeInteractiveFixture} from '../src/fixture';
import {axialToWorld,sampleLayeredSurface,sampleTerrainSlope,TERRAIN_TRANSITION_PRESETS,attachRiverValleys,applyGeographicalLayers,GEOGRAPHY_PRESETS,geographyPreset,type GeographyPreset} from '../../../packages/world/src/index';
import {riverCourseCurve} from '../../../packages/renderer/src/riverPresentation';
import {vegetationForWorld,tileAtVegetationPoint} from '../../../packages/renderer/src/terrain/forest/vegetationPlacement';

const sessions = new Map<string,GameState>();
function snapshot(state:GameState) {
 const structures=Object.values(state.structures).map(s=>{
  const n=state.world.nodes[s.nodeId]!;
  return {...s,...(state.world.geographicalLayers?{foundation:true}:{}),x:n.x,y:n.y,z:state.world.geographicalLayers?buildingBaseHeight(state.world,s.nodeId,state.structures):terrainSurfaceHeight(state.world,n.x,n.y,n.adjacentTileIds)};
 });
 const roads=Object.values(state.roads).map(r=>{
  const e=state.world.connections[r.connectionId]!,a=state.world.nodes[e.fromNodeId]!,b=state.world.nodes[e.toNodeId]!;
  const path=Array.from({length:5},(_,i)=>{
   const x=a.x+(b.x-a.x)*i/4,y=a.y+(b.y-a.y)*i/4;
   return [x,y,terrainSurfaceHeight(state.world,x,y,e.adjacentTileIds)];
  });
  return {...r,from:path[0],to:path[4],...(state.world.geographicalLayers?{path}:{})};
 });
 const playerId=state.players[0]!.id;
 const actions=legalActions(state).filter(a=>a.playerId===playerId&&['upgrade','buildSettlement','buildRoad'].includes(a.type));
 const targets=actions.map(command=>{
  if(command.type==='buildRoad'){
   const e=state.world.connections[command.connectionId]!,a=state.world.nodes[e.fromNodeId]!,b=state.world.nodes[e.toNodeId]!;
   const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
   return {command,x,y,z:terrainSurfaceHeight(state.world,x,y,e.adjacentTileIds)};
  }
  if(command.type==='buildSettlement'||command.type==='upgrade'){
   const n=state.world.nodes[command.nodeId]!;
   return {command,x:n.x,y:n.y,z:terrainSurfaceHeight(state.world,n.x,n.y,n.adjacentTileIds)};
  }
  throw new Error('Unexpected action');
 });
 return {structures,roads,actions,targets};
}
const server=createServer(async(req,res)=>{
 const reply=(status:number,data:unknown)=>{
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
 };
 if(req.method!=='POST'){reply(405,{error:'POST required'});return;}
 try{
  let body='';
  for await(const chunk of req){body+=chunk;if(body.length>8192){reply(413,{error:'Request too large'});return;}}
  const input=JSON.parse(body||'{}');
  if(req.url==='/session'){
   const seed=input.seed??42851;
   if(!Number.isSafeInteger(seed)){reply(400,{error:'Invalid seed'});return;}
   if(sessions.size>=16)sessions.delete(sessions.keys().next().value!);
   const radius=input.radius??3;
   if(![2,3,4,8].includes(radius)){reply(400,{error:'Invalid radius'});return;}
   const state=makeInteractiveFixture(radius,seed),id=randomUUID();
   if(input.spherical===true){
    try{bindClassicSphereRegion(state.world,{seed,resolution:3,radiusMeters:1000000});}
    catch{reply(400,{error:'No equivalent spherical region for this board size'});return;}
   }
   if(input.geographyPreset!==undefined){
    if(!GEOGRAPHY_PRESETS.includes(input.geographyPreset as GeographyPreset)){reply(400,{error:'Invalid geography preset'});return;}
    Object.assign(state.world,applyGeographicalLayers(state.world,geographyPreset(input.geographyPreset)));
    if(state.rivers)attachRiverValleys(state.world,state.rivers.courses);
   }
   sessions.set(id,state);
   const terrain=input.terrain===true?Object.values(state.world.tiles).map(tile=>{
    const center=axialToWorld(tile.q,tile.r),vertices:number[][]=[],triangles:number[][]=[],sides=36,rings=8;
    const pigments:number[][]=[];
    const palette={grass:0x85a55d,fertileSoil:0xb69a55,earth:0x776044,clay:0xb47a4e,sand:0xcab47b,gravel:0x99917a,rock:0x777f83};
    const linear=(v:number)=>{v/=255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4;};
    const add=(x:number,y:number)=>{
     vertices.push([x,y,tile.terrainId==='lake'?-.18:terrainSurfaceHeight(state.world,x,y,[tile.id])]);
     if(state.world.geographicalLayers&&tile.terrainId!=='lake'){
      const slope=sampleTerrainSlope(state.world,x,y).gradient;
      const surface=sampleLayeredSurface(state.world,x,y,slope)!;
      const rgb=[0,0,0];
      for(const key of Object.keys(palette) as (keyof typeof palette)[]){
       const hex=palette[key];for(let k=0;k<3;k++)rgb[k]!+=linear((hex>>(16-k*8))&255)*surface[key];
      }
      pigments.push([...rgb,1]);
     }
    };
    add(center.x,center.y);
    for(let ring=1;ring<=rings;ring++)for(let j=0;j<sides;j++){
     const edge=Math.floor(j/6),u=(j%6)/6,a=edge*Math.PI/3,b=(edge+1)*Math.PI/3;
     add(center.x+(Math.cos(a)*(1-u)+Math.cos(b)*u)*ring/rings,center.y+(Math.sin(a)*(1-u)+Math.sin(b)*u)*ring/rings);
    }
    for(let j=0;j<sides;j++)triangles.push([0,1+j,1+(j+1)%sides]);
    for(let ring=1;ring<rings;ring++)for(let j=0;j<sides;j++){
     const a=1+(ring-1)*sides+j,b=1+(ring-1)*sides+(j+1)%sides;
     triangles.push([a,a+sides,b],[b,a+sides,b+sides]);
    }
    return {id:tile.id,biome:tile.terrainId,vertices,triangles,...(pigments.length?{pigments}:{})};
   }):undefined;
   const vegetation=input.terrain===true?vegetationForWorld(state.world,{density:.6,...(state.world.geographicalLayers?{transitions:TERRAIN_TRANSITION_PRESETS.natural}:{})}).filter(v=>
    Object.values(state.structures).every(s=>{const n=state.world.nodes[s.nodeId]!;return Math.hypot(n.x-v.x,n.y-v.y)>.55;})
   ).map(v=>({...v,z:terrainSurfaceHeight(state.world,v.x,v.y,[v.tileId])})):undefined;
   const rivers=input.terrain===true?(state.rivers?.courses??[]).filter(c=>c.length>=2).map(course=>{
    const curve=riverCourseCurve(state.world,course),vertices:number[][]=[],water:number[][]=[],banks:number[][]=[];
    const samples=72;
    for(let i=0;i<=samples;i++){
     const p=curve.getPoint(i/samples),d=curve.getTangent(i/samples),width=.15+.025*Math.sin(i*.37);
     for(const side of [-1.5,-1,0,1,1.5]){
      const x=p.x-side*d.y*width,y=p.y+side*d.x*width;
      const tile=tileAtVegetationPoint(state.world,x,y);
      vertices.push([x,y,terrainSurfaceHeight(state.world,x,y,tile?[tile.id]:[])+.025]);
     }
     if(i<samples)for(let j=0;j<4;j++){
      const a=i*5+j,faces=[[a,a+5,a+1],[a+1,a+5,a+6]];
      (j===0||j===3?banks:water).push(...faces);
     }
    }
    return {vertices,water,banks};
   }):undefined;
   reply(200,{schema:'hexland-runtime-v1',layered:!!state.world.geographicalLayers,id,seed,radius,sphericalRegion:state.world.sphericalRegion,terrain,vegetation,rivers,...snapshot(state)});return;
  }
  const state=sessions.get(input.id);
  if(!state){reply(404,{error:'Unknown session'});return;}
  const playerId=state.players[0]!.id;
  if(req.url==='/snapshot'){reply(200,snapshot(state));return;}
  if(req.url==='/actions'){
   reply(200,{actions:legalActions(state).filter(a=>a.playerId===playerId&&['upgrade','buildSettlement','buildRoad'].includes(a.type))});return;
  }
  if(req.url==='/command'){
   const command=input.command as GameCommand;
   if(!command||command.playerId!==playerId||!['upgrade','buildSettlement','buildRoad'].includes(command.type)){reply(400,{error:'Unsupported command'});return;}
   const result=dispatch(state,command);
   if(!result.ok){reply(400,{error:result.reason});return;}
   sessions.set(input.id,result.state);
   reply(200,{...snapshot(result.state),events:result.state.events.slice(state.events.length)});return;
  }
  reply(404,{error:'Unknown route'});
 }catch{reply(400,{error:'Invalid request'});}
});
server.listen(Number(process.env.HEX_UNREAL_PORT??47933),'127.0.0.1',()=>console.log('HexLand Unreal bridge',server.address()));
