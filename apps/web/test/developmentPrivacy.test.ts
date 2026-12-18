import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {developmentCardInfo,developmentCardPresentation} from '../src/developmentCardInfo';

test('another player’s development cards do not reveal commodity affordability',()=>{
 const game=createGame({seed:45,ruleset:'citiesKnights'});
 game.phase='playing';game.turnStep='actions';game.activePlayerIndex=1;
 const node=Object.values(game.world.nodes).find(node=>node.buildable)!;
 game.structures[node.id]={id:'city',nodeId:node.id,ownerId:'p2',level:2};
 const ck=game.citiesKnights!;
 const render=(showInventory:boolean)=>developmentCardPresentation(developmentCardInfo(game,'p2','trade'),showInventory);
 const empty=render(false),ownEmpty=render(true);
 ck.commodities.p2!.cloth=5;
 assert.deepEqual(render(false),empty);
 assert.notDeepEqual(render(true),ownEmpty);
});
