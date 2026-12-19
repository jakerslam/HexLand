import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {aquaticDockIndex,intersectsDock} from './docks';
import {portBerth} from '../nautical/portDock';

test('dock collision uses berth geometry and permits fish beneath the deck',()=>{
 const game=createGame({seed:42,ruleset:'seafarers'}),port=game.ports[0]!;
 const edge=game.world.connections[port.connectionId]!,a=game.world.nodes[edge.fromNodeId]!,b=game.world.nodes[edge.toNodeId]!;
 const tile=game.world.tiles[edge.adjacentTileIds[0]!]!;
 const berth=portBerth(a,b,{x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},0);
 const index=aquaticDockIndex(game.world,[port]);
 assert.equal(intersectsDock(index,berth.dock,.01),true);
 assert.equal(intersectsDock(index,berth.dock,.01,.14),false);
 const pile={x:berth.dock.x+Math.cos(berth.dockRotation)*.085-Math.sin(berth.dockRotation)*.18,
  y:berth.dock.y+Math.sin(berth.dockRotation)*.085+Math.cos(berth.dockRotation)*.18};
 assert.equal(intersectsDock(index,pile,.01,.14),true);
 assert.equal(intersectsDock(aquaticDockIndex(game.world,[port],new Set(edge.adjacentTileIds)),berth.dock,.01),false);
});
