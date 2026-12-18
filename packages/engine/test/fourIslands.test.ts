import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeMaritimeGeography,hexDistance} from '@hexlands/world';
import {createGame} from '../src/index';
import {FOUR_ISLANDS_PIRATE} from '../src/fourIslands';

test('Four Islands shuffles its official land groups, discs and ports reproducibly',()=>{
 for(let seed=0;seed<30;seed++){
  const s=createGame({seed,ruleset:'seafarers',seafarersPreset:'fourIslands'});
  const geo=analyzeMaritimeGeography(s.world),land=Object.values(s.world.tiles).filter(t=>t.terrainId!=='lake');
  assert.deepEqual(Object.values(geo.islands).sort((a,b)=>a-b),[2,2,5,19]);
  assert.equal(land.length,28);assert.equal(land.filter(t=>t.goldField).length,2);
  assert.equal(land.filter(t=>t.numberToken!==undefined).length,27);
  const red=land.filter(t=>t.numberToken===6||t.numberToken===8);
  assert.ok(red.every((a,i)=>red.slice(i+1).every(b=>hexDistance(a,b)>1)));
  assert.equal(s.ports.length,9);assert.equal(s.ports.filter(p=>p.ratio===2).length,5);
  assert.ok(s.ports.every(p=>geo.connectionTypes[p.connectionId]==='coast'));
  assert.equal(s.expansion!.pirateTileId,FOUR_ISLANDS_PIRATE);
  assert.equal(s.world.tiles[s.robberTileId]!.terrainId,'desert');
  const three=createGame({seed,ruleset:'seafarers',seafarersPreset:'fourIslands',players:Array.from({length:3},(_,i)=>({name:String(i),controller:'ai'}))});
  assert.equal(three.world.tiles[three.robberTileId]!.numberToken,12);
  assert.deepEqual(s.world.tiles,createGame({seed,ruleset:'seafarers',seafarersPreset:'fourIslands'}).world.tiles);
 }
});
