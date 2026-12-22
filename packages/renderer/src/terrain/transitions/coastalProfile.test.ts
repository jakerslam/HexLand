import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {coastlineForWorld,coastalProfile,COASTAL_BEACH_WIDTH} from './coastline';
import {createCoastalBeachGeometry,createCoastalLandColorTransitionGeometry} from './edgeTransitions';
import {createCoastField} from '../../water/oceanSurface';

test('coastal profiles vary continuously along edges and respect navigation clearance',()=>{
 const {world}=createGame({seed:42851,ruleset:'seafarers'});
 const sections=coastlineForWorld(world).sections,profiles=sections.flat().map(s=>coastalProfile(world,s));
 assert.ok(profiles.length>10);
 assert.ok(profiles.every(p=>p.width>0&&p.width<=COASTAL_BEACH_WIDTH&&p.rock>=0&&p.rock<=1));
 assert.ok(Math.max(...profiles.map(p=>p.width))-Math.min(...profiles.map(p=>p.width))>.025);
 const beach=createCoastalBeachGeometry(world,COASTAL_BEACH_WIDTH,()=>0);
 const land=createCoastalLandColorTransitionGeometry(world,COASTAL_BEACH_WIDTH,()=>0);
 assert.ok(beach&&land);
 const colors=beach!.getAttribute('color');assert.equal(colors.itemSize,4);
 const alpha=Array.from({length:colors.count},(_,i)=>colors.getW(i));
 assert.ok(alpha.includes(0)&&alpha.includes(1));
 for(const geometry of [beach,land]){
  assert.ok(Array.from(geometry!.getAttribute('position').array).every(Number.isFinite));geometry!.dispose();
 }
 const field=createCoastField(world);assert.ok(field.texture.image.data.byteLength>0);field.texture.dispose();
});

test('river outlets widen the beach locally and leave inland courses unchanged',async()=>{
 const {createWorldFromTiles,riverControlPoints}=await import('@hexlands/world');
 const {riverMouths,deltaInfluence}=await import('./riverMouths');
 const {coastalProfile}=await import('./coastline');
 const tile=(q:number,r:number)=>({id:`${q},${r}`,q,r,terrainId:'pasture' as const,deposits:[]});
 const world=createWorldFromTiles(42,[tile(0,0),tile(0,-1)]);
 const points=riverControlPoints(world,['0,0','0,-1']);
 world.geographicalRivers=[{width:.32,points:points.map((p,i)=>({...p,height:1-i*.1}))}];
 const mouths=riverMouths(world);
 assert.equal(mouths.length,1);
 const mouth=mouths[0]!;
 assert.equal(deltaInfluence(mouths,mouth.x,mouth.y),1);
 assert.equal(deltaInfluence(mouths,20,20),0);
 const sample={x:mouth.x,y:mouth.y,normal:{x:mouth.dx,y:mouth.dy},tileIds:['0,-1','0,-1'] as const,mix:0};
 assert.ok(coastalProfile(world,sample).width>COASTAL_BEACH_WIDTH);
});
