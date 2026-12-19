// Local editor experiment. The TypeScript engine owns all state and validation.
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {dispatch,legalActions,type GameState,type GameCommand} from '../../../packages/engine/src/index';
import {terrainSurfaceHeight} from '../../../packages/renderer/src/terrain/terrainPlacement';
import {makeInteractiveFixture} from '../src/fixture';

const sessions = new Map<string,GameState>();
function snapshot(state:GameState) {
 const structures=Object.values(state.structures).map(s=>{
  const n=state.world.nodes[s.nodeId]!;
  return {...s,x:n.x,y:n.y,z:terrainSurfaceHeight(state.world,n.x,n.y,n.adjacentTileIds)};
 });
 const roads=Object.values(state.roads).map(r=>{
  const e=state.world.connections[r.connectionId]!,a=state.world.nodes[e.fromNodeId]!,b=state.world.nodes[e.toNodeId]!;
  return {...r,from:[a.x,a.y,terrainSurfaceHeight(state.world,a.x,a.y,a.adjacentTileIds)],
   to:[b.x,b.y,terrainSurfaceHeight(state.world,b.x,b.y,b.adjacentTileIds)]};
 });
 return {structures,roads};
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
   const state=makeInteractiveFixture(3,seed),id=randomUUID();
   sessions.set(id,state);
   reply(200,{id,seed,...snapshot(state)});return;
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
   reply(200,snapshot(result.state));return;
  }
  reply(404,{error:'Unknown route'});
 }catch{reply(400,{error:'Invalid request'});}
});
server.listen(Number(process.env.HEX_UNREAL_PORT??47933),'127.0.0.1',()=>console.log('HexLand Unreal bridge',server.address()));
