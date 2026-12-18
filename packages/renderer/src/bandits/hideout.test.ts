import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {hideoutForTile,hideoutUrl,HIDEOUTS,campActivity,relocationPhase,chooseHideoutSite,banditTownTile,chooseBanditBossSite} from './hideout';
test('terrain and gold choose a stable hideout asset',()=>{
 for(const id of HIDEOUTS)assert.equal(hideoutUrl(id),'/assets/hideouts/'+id+'.glb');
 assert.equal(hideoutForTile({terrainId:'mountain'}),'mountain');
 assert.equal(hideoutForTile({terrainId:'mountain',goldField:true}),'gold');
});
test('camp activity and relocation are deterministic and bounded',()=>{
 assert.deepEqual(campActivity(4,2),campActivity(4,2));
 assert.deepEqual(relocationPhase(0,1000),{departure:0,arrival:0});
 assert.deepEqual(relocationPhase(1000,1000),{departure:1,arrival:1});
 assert.deepEqual(relocationPhase(400,1000,true),{departure:1,arrival:1});
});
test('site avoids a central structure without changing the world',()=>{
 const game=createGame({seed:42851}),tile=Object.values(game.world.tiles).find(t=>t.terrainId==='desert')!;
 const before=JSON.stringify(game.world);
 const site=chooseHideoutSite(game.world,tile,[{nodeId:'c:'+tile.id}],[]);
 const center=game.world.nodes['c:'+tile.id]!;
 assert.ok(Math.hypot(site.x-center.x,site.y-center.y)>.2);
 assert.deepEqual(site,chooseHideoutSite(game.world,tile,[{nodeId:'c:'+tile.id}],[]));
 assert.equal(JSON.stringify(game.world),before);
});

test('the town stays at the initial desert while the boss can move elsewhere',()=>{
 const game=createGame({seed:42851}),town=banditTownTile(game.world)!;
 const other=Object.values(game.world.tiles).find(t=>t.id!==town.id)!;
 const before=JSON.stringify(game.world),home=chooseBanditBossSite(game.world,town,[],[]);
 const away=chooseBanditBossSite(game.world,other,[],[]);
 assert.notDeepEqual(home,away);
 assert.equal(banditTownTile(game.world)?.id,town.id);
 assert.deepEqual(chooseBanditBossSite(game.world,town,[],[]),home);
 assert.equal(JSON.stringify(game.world),before);
});
