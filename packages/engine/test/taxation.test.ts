import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,type GameCommand} from '../src/index';

test('Taxation moves the robber to land only after the first invasion',()=>{
 const state=createGame({seed:42,ruleset:'citiesKnights'});
 state.phase='playing';state.turnStep='actions';
 const ck=state.citiesKnights!,deck=ck.decks.politics;
 const card=deck.splice(deck.findIndex(c=>c.type==='taxation'),1)[0]!;
 ck.hands.p1!.push(card);
 const tiles=Object.values(state.world.tiles),water=tiles.find(t=>t.id!==state.robberTileId)!;
 water.terrainId='lake';water.deposits=[];delete water.numberToken;
 const land=tiles.find(t=>t.id!==water.id&&t.id!==state.robberTileId)!;
 const command=(tileId:string):GameCommand=>({type:'playProgress',playerId:'p1',cardId:card.id,choices:{tileIds:[tileId]}});
 assert.equal(dispatch(state,command(land.id)).ok,false);
 ck.firstInvasion=true;
 const before=structuredClone(state);
 assert.equal(dispatch(state,command(water.id)).ok,false);
 assert.deepEqual(state,before);
 const result=dispatch(state,command(land.id));
 assert.equal(result.ok,true);
 if(result.ok)assert.equal(result.state.robberTileId,land.id);
});
