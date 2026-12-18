import {type ExpeditionCommand,type ExpeditionResource,type ExpeditionState,explorationView,expeditionSetupTargets,dispatchExpedition,EXPEDITION_SHIP_CAPACITY,expeditionCargoSize,expeditionSailingBudget,expeditionSailingPaths} from '@hexlands/engine';

type View=ReturnType<typeof explorationView>;
type WithoutPlayer<T>=T extends unknown?Omit<T,'playerId'>:never;
type Action=WithoutPlayer<ExpeditionCommand>;
const resources:ExpeditionResource[]=['wood','brick','ore','wheat','wool'];
const pip=(n:number|undefined)=>n===undefined?0:6-Math.abs(7-n);

/** Rank commands using only the player's projection. The engine remains the
 * authority on legality. No concealed tiles, random state or other wallets
 * are accepted by this policy. */
export function rankExpeditionActions(view:View,setupTargets:string[]=[],playerId=view.activePlayerId):ExpeditionCommand[]{
 const id=playerId, ranked:{action:Action;score:number}[]=[];
 const add=(action:Action,score:number)=>ranked.push({action,score});
 const board=view.board, wallet=view.ownWallet;
 if(view.pendingTrade){
  const trade=view.pendingTrade;
  if(id!==trade.to)return [];
  const keys=[...resources,'gold'] as const;
  const affordable=keys.every(k=>(k==='gold'?wallet?.gold??0:wallet?.resources[k]??0)>=(trade.receive[k]??0));
  const value=(bundle:typeof trade.give)=>keys.reduce((n,k)=>n+(bundle[k]??0)*(k==='gold'?.5:1),0);
  return [{type:'respondTrade',playerId:id,accept:affordable&&value(trade.give)>=value(trade.receive)}];
 }
 const routes=Object.values(board.routes), ships=Object.values(view.ships).filter(s=>s.ownerId===id);
 const harbors=Object.values(view.harbors).filter(h=>h.ownerId===id);
 const cargo=Object.values(view.cargo).filter(c=>c.ownerId===id);
 const at=(shipId:string,kind?:string)=>cargo.filter(c=>c.location.kind==='ship'&&c.location.id===shipId&&(!kind||c.kind===kind));
 const room=(shipId:string)=>EXPEDITION_SHIP_CAPACITY-at(shipId).reduce((n,c)=>n+expeditionCargoSize(c.kind),0);
 const touches=(routeId:string,nodeId:string)=>board.routes[routeId]?.ends.includes(nodeId);
 const siteScore=(node:string)=> (board.corners[node]?.tiles??[]).reduce((n,t)=>n+pip(board.known[t]?.numberToken),0);
 const occupied=new Set([...Object.keys(view.settlements),...Object.values(view.harbors).map(h=>h.nodeId)]);
 const openNode=(n:string)=>!occupied.has(n)&&(board.corners[n]?.tiles??[]).every(t=>!!board.known[t]&&
   (view.sites[t]?.kind!=='lair'||view.sites[t].resolved)&&(view.sites[t]?.kind!=='spice'||!!view.sites[t].friendId))&&
   (board.corners[n]?.tiles??[]).some(t=>board.known[t]?.terrainId!=='lake'||view.sites[t]?.kind==='spice')&&
   !routes.some(r=>r.ends.includes(n)&&r.ends.some(x=>x!==n&&occupied.has(x)));
 if(view.phase==='setup'){
  const step=view.setup?.queue[view.setup.index];
  if(step)for(const targetId of setupTargets)add({type:'setupPlace',kind:step.kind,targetId},
   step.kind==='harbor'||step.kind==='settlement'?siteScore(targetId):0);
 }else if(view.phase==='awaitRoll')add({type:'rollProduction'},1);
 else if(view.phase==='discard'){
  let remaining=view.pendingDiscards[id]??0;
  const bundle:Partial<Record<ExpeditionResource,number>>={};
  for(const r of [...resources].sort((a,b)=>(wallet?.resources[b]??0)-(wallet?.resources[a]??0))){
   const amount=Math.min(remaining,wallet?.resources[r]??0);
   if(amount){bundle[r]=amount;remaining-=amount;}
  }
  if(!remaining&&view.pendingDiscards[id])add({type:'discard',resources:bundle},1);
 }else if(view.phase==='placePirate'){
  for(const tileId of view.pirateSeaTileIds)if(tileId!==view.pirateTileId)
   add({type:'placePirate',tileId,victimId:view.pirateVictimsByTile[tileId]?.[0]},0);
 }else if(view.phase==='tradeBuild'&&wallet){
  const can=(cost:Partial<Record<ExpeditionResource,number>>)=>resources.every(r=>wallet.resources[r]>=(cost[r]??0));
  const coastal=(node:string)=>board.corners[node]?.tiles.some(t=>board.known[t]?.terrainId==='lake')||
   routes.some(r=>r.ends.includes(node)&&r.tiles.length===1);
  const harborSites=Object.values(view.settlements).filter(s=>s.ownerId===id&&coastal(s.nodeId)&&harbors.length<4);
  for(const s of harborSites)if(can({wheat:2,ore:2}))
   add({type:'buildHarbor',nodeId:s.nodeId},90);
  for(const r of routes)if(!view.roads[r.id]&&r.tiles.every(t=>board.known[t]&&
    (board.known[t]!.terrainId!=='lake'||view.sites[t]?.kind==='spice'))&&
    r.ends.some(n=>occupied.has(n)?view.settlements[n]?.ownerId===id||harbors.some(h=>h.nodeId===n):
     Object.entries(view.roads).some(([edge,p])=>p===id&&touches(edge,n)))){
   if(can({wood:1,brick:1}))add({type:'buildRoad',routeId:r.id},20+Math.max(...r.ends.map(siteScore))*.1);
  }
  for(const n of Object.keys(board.corners))if(openNode(n)&&Object.entries(view.roads).some(([r,p])=>p===id&&touches(r,n))&&can({wood:1,brick:1,wheat:1,wool:1}))
   add({type:'buildSettlement',nodeId:n},100+siteScore(n));
  for(const h of harbors){
   const atHarbor={kind:'harbor' as const,id:h.id};
   if(!cargo.some(c=>c.kind==='settler')&&can({wood:1,brick:1,wheat:1,wool:1}))
    add({type:'buildSettler',at:atHarbor},80);
   if(view.scenario!=='landHo'&&!cargo.some(c=>c.kind==='crew')&&can({ore:1,wool:1}))
    add({type:'buildCrew',at:atHarbor},45);
   if(ships.length<3&&can({wood:1,wool:1}))for(const r of routes)
    if(r.ends.includes(h.nodeId)&&r.tiles.some(t=>board.known[t]?.terrainId==='lake')&&
     r.tiles.every(t=>!!board.known[t])&&!Object.values(view.ships).some(s=>s.routeId===r.id))
      add({type:'buildShip',routeId:r.id},50);
  }
  // Exchange only toward the next useful purchase. Avoid circular trades.
  const goal:Partial<Record<ExpeditionResource,number>>=harborSites.length?{wheat:2,ore:2}:
   !cargo.some(c=>c.kind==='settler')?{wood:1,brick:1,wheat:1,wool:1}:
   view.scenario!=='landHo'&&!cargo.some(c=>c.kind==='crew')?{ore:1,wool:1}:
   {wood:1,brick:1,wheat:1,wool:1};
  for(const receive of resources)if(wallet.resources[receive]<(goal[receive]??0)){
   if(wallet.gold>=2&&view.goldPurchases<2)add({type:'buyResource',resource:receive},40);
   for(const give of resources)if(give!==receive&&wallet.resources[give]-(goal[give]??0)>=3)
    add({type:'tradeResource',give,receive},35);
  }
  add({type:'beginMovement'},0);
 }else if(view.phase==='movement'){
  if(view.tracks.fish&&!view.fishRolled&&!view.activeShipId)add({type:'rollFish'},1000);
  const unknown=new Set(board.unknownTileIds);
  const routeTouchesSite=(routeId:string,tileId:string)=>!!board.routes[routeId]&&
   (board.routes[routeId]!.tiles.includes(tileId)||board.routes[routeId]!.ends.some(n=>board.corners[n]?.tiles.includes(tileId)));
  const sea=(r:typeof routes[number])=>r.tiles.length===1||r.tiles.some(t=>board.known[t]?.terrainId==='lake');
  const seaRoutes=routes.filter(sea), adjacency=new Map<string,string[]>();
  const byNode=new Map<string,string[]>();
  for(const r of seaRoutes)for(const n of r.ends){const list=byNode.get(n)??[];list.push(r.id);byNode.set(n,list);}
  for(const r of seaRoutes)adjacency.set(r.id,[...new Set(r.ends.flatMap(n=>byNode.get(n)??[]))].filter(x=>x!==r.id));
  const active=view.activeShipId;
  for(const ship of ships){
   if(active&&active!==ship.id)continue;
   const aboard=at(ship.id),settler=aboard.some(c=>c.kind==='settler'),crew=aboard.find(c=>c.kind==='crew');
   for(const c of cargo)if(c.location.kind==='ship'&&c.location.id===ship.id){
    if(c.kind==='settler')for(const nodeId of board.routes[ship.routeId]?.ends??[])
     if(openNode(nodeId))add({type:'deploySettler',shipId:ship.id,nodeId},200+siteScore(nodeId));
    if((c.kind==='fish'||c.kind==='spice')&&board.routes[ship.routeId]?.ends.some(n=>view.councilDockNodeIds.includes(n)))
     add({type:'deliverCargo',cargoId:c.id},220);
   }
   for(const h of harbors)if(touches(ship.routeId,h.nodeId)){
    for(const c of cargo)if(c.location.kind==='harbor'&&c.location.id===h.id&&
     room(ship.id)>=expeditionCargoSize(c.kind))
      add({type:'transfer',cargoId:c.id,to:{kind:'ship',id:ship.id}},110);
   }
   for(const [tileId,site] of Object.entries(view.sites))if(routeTouchesSite(ship.routeId,tileId)){
    if(crew&&(site.kind==='lair'&&site.capturedTurn===undefined&&site.crews.length<3||site.kind==='spice'&&!site.friendId))
     add({type:'placeCrew',cargoId:crew.id,tileId},180);
    if(site.kind==='fish'&&site.haul&&room(ship.id)>=2)add({type:'catchFish',shipId:ship.id,tileId},180);
   }
   if(!ship.stopped){
    const destinationCargo=aboard.some(c=>c.kind==='fish'||c.kind==='spice');
    const missionSites=Object.entries(view.sites).filter(([,s])=>
     s.kind==='lair'&&s.capturedTurn===undefined||s.kind==='spice'&&!s.friendId);
    const fishSites=Object.entries(view.sites).filter(([,s])=>s.kind==='fish'&&s.haul);
    const pickup=harbors.filter(h=>cargo.some(c=>c.location.kind==='harbor'&&c.location.id===h.id&&
     room(ship.id)>=expeditionCargoSize(c.kind)));
    const purpose=seaRoutes.filter(r=>{
     if(settler&&r.ends.some(openNode))return true;
     if(destinationCargo&&r.ends.some(n=>view.councilDockNodeIds.includes(n)))return true;
     if(crew&&missionSites.some(([t])=>routeTouchesSite(r.id,t)))return true;
     if(room(ship.id)>=2&&fishSites.some(([t])=>routeTouchesSite(r.id,t)))return true;
     return !aboard.length&&pickup.some(h=>r.ends.includes(h.nodeId));
    });
    const goals=(purpose.length?purpose:seaRoutes.filter(r=>
     r.ends.some(n=>board.corners[n]?.tiles.some(t=>unknown.has(t))))).map(r=>r.id);
    const distance=new Map<string,number>(goals.map(g=>[g,0])), queue=[...goals];
    for(let i=0;i<queue.length;i++)for(const n of adjacency.get(queue[i]!)??[])if(!distance.has(n)){
     distance.set(n,distance.get(queue[i]!)!+1);queue.push(n);
    }
    const current=distance.get(ship.routeId)??Infinity;
    const swiftVoyage=Object.values(view.sites).filter(s=>s.kind==='spice'&&s.friendId===id&&s.advantage==='swiftVoyage').length;
    if(ship.moved>=expeditionSailingBudget(ship.boosted,swiftVoyage)){
     if(!ship.boosted&&wallet?.resources.wool&&Number.isFinite(current)&&current>0)
      add({type:'boost',shipId:ship.id},58);
     continue;
    }
    const remaining=expeditionSailingBudget(ship.boosted,swiftVoyage)-ship.moved;
    const paths=expeditionSailingPaths(view,ship,remaining);
    for(const [routeId,path] of Object.entries(paths)){
     const d=distance.get(routeId)??Infinity;
     if(d<current)add({type:'move',shipId:ship.id,routeId,
       ...(path.length>1?{viaRouteIds:path.slice(0,-1)}:{})},60+(current-d)/path.length);
    }
   }
   if(active===ship.id)add({type:'finishShip',shipId:ship.id},1);
  }
  add({type:'endTurn'},0);
 }
 return ranked.sort((a,b)=>b.score-a.score||JSON.stringify(a.action).localeCompare(JSON.stringify(b.action)))
  .map(({action})=>({...action,playerId:id} as ExpeditionCommand));
}

/** Execute one bounded AI decision through the same reducer as a human.
 * Only setup's legal target list is supplied by the engine. */
export function stepExpeditionAI(state:ExpeditionState):{state:ExpeditionState;command?:ExpeditionCommand;error?:string}{
 const player=state.pendingTrade?.to??(state.phase==='discard'?Object.keys(state.pendingDiscards)[0]!:state.activePlayerId);
 const view=explorationView(state,player);
 const actions=rankExpeditionActions(view,state.phase==='setup'?expeditionSetupTargets(state):[],player);
 let error:string|undefined;
 for(const command of actions){
  const result=dispatchExpedition(state,command);
  if(result.ok)return {state:result.state,command};
  error=result.reason;
 }
 return {state,error:error??'No action available.'};
}
