import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {militaryOptions,militaryCost} from '../src/militaryOptions';

test('military picker keeps unaffordable valid actions and distinguishes activation costs',()=>{
 const game=createGame({seed:42851,ruleset:'citiesKnights'});
 game.phase='playing';game.turnStep='actions';game.activePlayerIndex=0;
 const id=game.players[0]!.id,ck=game.citiesKnights!;
 const node=Object.values(game.world.nodes).find(n=>n.buildable)!;
 ck.knights.test={id:'test',ownerId:id,nodeId:node.id,strength:1,active:false,createdTurn:0};
 game.players[0]!.resources.wheat=0;
 const options=militaryOptions(game,id,'knight');
 const activate=options.find(o=>o.command.type==='activateKnight')!;
 const promote=options.find(o=>o.command.type==='promoteKnight')!;
 assert.ok(activate.reason);
 assert.deepEqual(activate.cost,{wheat:1});
 assert.deepEqual(promote.cost,{ore:1,wool:1});
 assert.deepEqual(militaryCost({type:'buildWall',playerId:id,nodeId:node.id}),{brick:2});
 ck.knights.test.strength=3;
 assert.equal(militaryOptions(game,id,'knight').some(o=>o.command.type==='promoteKnight'),false);
});
