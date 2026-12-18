import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {cityLocationLabel} from '../src/cityLocation';

test('city placement labels identify terrain and stay stable across list ordering',()=>{
 const game=createGame({seed:50123,ruleset:'citiesKnights'});
 const nodes=Object.values(game.world.nodes).filter(n=>n.type==='vertex'&&n.buildable).slice(0,2);
 const ids=nodes.map(n=>n.id);
 for(const node of nodes){
  const label=cityLocationLabel(game,node.id,ids);
  assert.match(label,/^City [12] · /);
  assert.equal(label,cityLocationLabel(game,node.id,[...ids].reverse()));
 }
 assert.notEqual(cityLocationLabel(game,ids[0]!,ids),cityLocationLabel(game,ids[1]!,ids));
});
