// Local-only experimental bridge. The engine remains the sole command authority.
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {dispatch,type GameState,type GameCommand} from '../../packages/engine/src/index';
import {showcaseTerrain} from './showcase-terrain';
import {makeInteractiveFixture,portableScene} from './src/fixture';
import {vegetationForWorld} from '../../packages/renderer/src/terrain/forest/vegetationPlacement';
import {terrainSurfaceHeight} from '../../packages/renderer/src/terrain/terrainPlacement';
const root=dirname(fileURLToPath(import.meta.url)), web=resolve(root,'web-build');
const sessions=new Map<string,{state:GameState;radius:number;seed:number;used:number}>();
function placements(s:GameState){
 return {
  structures:Object.values(s.structures).map(b=>{const n=s.world.nodes[b.nodeId]!;return {...b,x:n.x,y:n.y,z:terrainSurfaceHeight(s.world,n.x,n.y,n.adjacentTileIds),asset:b.level===2?'city':'village'};}),
  roads:Object.values(s.roads).map(r=>{const e=s.world.connections[r.connectionId]!,a=s.world.nodes[e.fromNodeId]!,b=s.world.nodes[e.toNodeId]!;
   return {...r,from:[a.x,a.y,terrainSurfaceHeight(s.world,a.x,a.y,a.adjacentTileIds)],to:[b.x,b.y,terrainSurfaceHeight(s.world,b.x,b.y,b.adjacentTileIds)]};})
 };
}
function send(res:import('node:http').ServerResponse,status:number,data:unknown){const body=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','Content-Length':Buffer.byteLength(body)});res.end(body);}
const types:Record<string,string>={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.pck':'application/octet-stream','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.ico':'image/x-icon'};
createServer(async(req,res)=>{
 const url=new URL(req.url??'/','http://127.0.0.1:47932');
 if(req.method==='POST'&&url.pathname.startsWith('/api/')){
  try{
   let body='';for await(const chunk of req){body+=chunk;if(body.length>8192){send(res,413,{error:'Request too large'});return;}}
   const input=JSON.parse(body);
   if(url.pathname==='/api/session'){
    const radius=Number(input.radius??3),seed=Number(input.seed??42851);
    if(![2,3,4,8].includes(radius)||!Number.isSafeInteger(seed)){send(res,400,{error:'Invalid seed or radius'});return;}
    for(const [id,s] of sessions)if(Date.now()-s.used>3600000)sessions.delete(id);
    if(sessions.size>=16)sessions.delete(sessions.keys().next().value!);
    const state=makeInteractiveFixture(radius,seed),id=randomUUID();
    const portable=portableScene(radius,seed,state);
    const geology=showcaseTerrain(state.world,state);
    const residents=[[-0.25,0.45],[0.55,0.15],[-0.6,-0.65]].map(([x,y])=>{
     const tile=Object.values(state.world.tiles).find(t=>Math.hypot(1.5*t.q-x!,Math.sqrt(3)*(t.r+t.q/2)-y!)<0.9);
     return {asset:'farmer',x:x!,y:y!,z:tile?terrainSurfaceHeight(state.world,x!,y!,[tile.id]):0.1,size:0.34};
    });
    const scene={...portable,...geology,roads:placements(state).roads,
     instances:[...portable.instances.filter(i=>!['horse','rider','farmer'].includes(i.asset)),...residents],vegetation:vegetationForWorld(state.world).map(v=>({...v,z:terrainSurfaceHeight(state.world,v.x,v.y,[v.tileId])}))};
    const nodes=Object.values(state.world.nodes).filter(n=>n.type==='vertex'&&n.buildable).map(n=>({id:n.id,x:n.x,y:n.y,z:terrainSurfaceHeight(state.world,n.x,n.y,n.adjacentTileIds)}));
    const edges=Object.values(state.world.connections).filter(e=>e.kind==='perimeter'&&e.buildable).map(e=>({id:e.id,from:e.fromNodeId,to:e.toNodeId}));
    sessions.set(id,{state,radius,seed,used:Date.now()});
    send(res,200,{id,scene,nodes,edges,...placements(state)});return;
   }
   if(url.pathname==='/api/command'){
    const session=sessions.get(input.id);
    if(!session){send(res,404,{error:'Session expired. Reload the scene.'});return;}
    const c=input.command as GameCommand;
    if(!c||!['buildRoad','buildSettlement','upgrade'].includes(c.type)||c.playerId!==session.state.players[0]!.id){send(res,400,{error:'Unsupported command'});return;}
    const result=dispatch(session.state,c);
    if(!result.ok){send(res,400,{error:result.reason});return;}
    session.state=result.state;session.used=Date.now();send(res,200,placements(result.state));return;
   }
   send(res,404,{error:'Unknown endpoint'});
  }catch{send(res,400,{error:'Invalid request'});}
  return;
 }
 if(req.method==='GET'&&url.pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
 if(req.method==='GET'&&url.pathname==='/health'){send(res,200,{service:'hexland-godot-lab'});return;}
 if(req.method==='GET'){
  const path=resolve(web,'.'+(url.pathname==='/'?'/index.html':url.pathname));
  if(path.startsWith(web+'/')&&existsSync(path)&&statSync(path).isFile()){
   res.writeHead(200,{'Content-Type':types[extname(path)]??'application/octet-stream'});res.end(readFileSync(path));return;
  }
 }
 send(res,404,{error:'Not found'});
}).listen(47932,'127.0.0.1',()=>console.log('Godot bridge and web demo http://127.0.0.1:47932/'));
