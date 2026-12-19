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
