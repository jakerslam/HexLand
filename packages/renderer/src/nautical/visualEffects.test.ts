import test from 'node:test';
import assert from 'node:assert/strict';
import {createCombustionEffects} from './combustionEffects';
import {createWaterDisturbances} from './waterDisturbance';

test('combustion instances have independent lifetimes and release their resources',()=>{
 const effects=createCombustionEffects(),first=effects.spawn(),second=effects.spawn();
 effects.update(first,1,0);effects.update(second,2,Math.PI);
 assert.notEqual(first.smoke,second.smoke);
 assert.ok(first.smoke.opacity>second.smoke.opacity);
 assert.ok(first.group.children.length<=20);
 effects.release(first);assert.equal(first.group.children.length,0);
 assert.ok(second.group.children.length>0);effects.dispose();
 assert.equal(second.group.children.length,0);
});
test('water disturbance is bounded and cleans up after dissipation',()=>{
 const effects=createWaterDisturbances(),splash=effects.spawn();
 effects.update(splash,-1);assert.equal(splash.group.visible,false);
 effects.update(splash,.6);assert.equal(splash.group.visible,true);
 const radius=splash.rings[0]!.scale.x;
 effects.update(splash,1.2);assert.ok(splash.rings[0]!.scale.x>radius);
 effects.update(splash,3);assert.equal(splash.group.visible,false);
 effects.release(splash);assert.equal(splash.group.children.length,0);effects.dispose();
});
