import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,dispatch,legalActions} from '@hexlands/engine';
import {sampleTerrainHeight} from '@hexlands/world';
import {terrainTileGeometry} from '../src/terrain/terrainSurface';
import {coastalTileShape} from '../src/terrain/transitions/coastline';
import {buildingBaseHeight,roadSurfaceHeight} from '../src/terrain/terrainPlacement';

test('terrain mesh, roads and foundations use the canonical height field',()=>{
 const world=createGame({seed:42851}).world;
 for(const tile of Object.values(world.tiles)){
  if(tile.terrainId==='lake')continue;
  const geometry=terrainTileGeometry(world,tile.id,coastalTileShape(world,tile.id)),p=geometry.getAttribute('position');
  const cx=1.5*tile.q,cy=Math.sqrt(3)*(tile.r+tile.q/2);
  for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getZ(i)-sampleTerrainHeight(world,cx+p.getX(i),cy+p.getY(i)))<1e-6);
  geometry.dispose();
 }
 for(const edge of Object.values(world.connections)){
  const a=world.nodes[edge.fromNodeId]!,b=world.nodes[edge.toNodeId]!;
  if(edge.adjacentTileIds.some(id=>world.tiles[id]?.terrainId==='lake'))continue;
  assert.ok(roadSurfaceHeight(world,edge.id,.5)>=sampleTerrainHeight(world,(a.x+b.x)/2,(a.y+b.y)/2));
 }
 for(const node of Object.values(world.nodes))if(node.buildable)assert.ok(Number.isFinite(buildingBaseHeight(world,node.id)));
});

test('commands retain the immutable elevation field and saves preserve it',()=>{
 const game=createGame({seed:42851}),field=game.world.elevation,command=legalActions(game)[0];
 assert.ok(field);assert.ok(command);
 const result=dispatch(game,command);
 assert.ok(result.ok);
 if(!result.ok)return;
 assert.equal(result.state.world,game.world);
 assert.equal(result.state.world.elevation,field);
 const saved=JSON.parse(JSON.stringify(result.state));
 assert.deepEqual(saved.world.elevation,field);
 assert.equal(sampleTerrainHeight(saved.world,0,0),sampleTerrainHeight(game.world,0,0));
});
