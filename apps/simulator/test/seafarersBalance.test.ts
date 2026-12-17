import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,wonderCost,wonderBuildReason} from '@hexlands/engine';
import {HeuristicController} from '@hexlands/ai';
import {seafarersPresetModules,resolveWonderBalance} from '@hexlands/content';

test('wonder stage costs are validated, charged and preserved on save',()=>{
 const s=createGame({seed:12,ruleset:'seafarers',wonderBalance:{stageMultipliers:[1,1,2,2],leadVictoryPoints:12}});
 s.phase='playing';s.turnStep='actions';
 const p=s.players[s.activePlayerIndex]!;
 for(const r of ['wood','brick','ore','wheat','wool'] as const)p.resources[r]=8;
 s.expansion!.wonders={observatory:{ownerId:p.id,level:2}};
 assert.equal(wonderCost(s,2).wood,2);
 assert.equal(wonderBuildReason(s,p.id,'observatory'),undefined);
 const result=dispatch(s,{type:'buildWonder',playerId:p.id,wonderId:'observatory'});
 assert.equal(result.ok,true);
 if(!result.ok)return;
 assert.equal(result.state.players[s.activePlayerIndex]!.resources.wood,6);
 assert.equal(result.state.expansion!.wonders!.observatory!.level,3);
 assert.deepEqual(JSON.parse(JSON.stringify(result.state.wonderBalance)),s.wonderBalance);
 assert.throws(()=>resolveWonderBalance({stageMultipliers:[1,0,1,1]}));
});
test('preset dependencies are validated and Classic ignores expansion options',()=>{
 assert.equal(seafarersPresetModules('cloth').neutralVillages,true);
 assert.throws(()=>seafarersPresetModules('custom',{maritime:false}));
 const s=createGame({seed:12,ruleset:'seafarers',seafarersPreset:'cloth'});
 assert.equal(s.expansion!.preset,'cloth');assert.equal(s.expansion!.modules!.cloth,true);
 assert.equal(createGame({seed:12,seafarersPreset:'cloth'}).expansion,undefined);
});
test('AI decisions do not depend on concealed tile contents',()=>{
 const s=createGame({seed:42851,ruleset:'seafarers',players:[1,2,3].map(i=>({name:'AI '+i,controller:'ai' as const,strategy:'strong'}))});
 const changed=structuredClone(s);
 for(const tile of Object.values(changed.expansion!.fogTiles??{})){
  tile.terrainId='mountain';tile.numberToken=12;tile.deposits=[{resourceId:'ore',quantity:99}];
 }
 const ai=new HeuristicController();
 assert.deepEqual(ai.chooseAction(s),ai.chooseAction(changed));
});
