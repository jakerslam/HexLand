import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceMission,createMissionTrack,missionLeader,missionPoints,lairHero,placeFishHaul,spiceAdvantages} from '../src/explorationMissions';

test('mission ties favor the first marker to reach the space',()=>{
 let t=createMissionTrack(['a','b']);assert.equal(missionLeader(t),undefined);
 t=advanceMission(t,'a',2);t=advanceMission(t,'b',2);
 assert.equal(missionLeader(t),'a');assert.equal(missionPoints(t,'a'),2);
 t=advanceMission(t,'b');assert.equal(missionLeader(t),'b');assert.equal(missionPoints(t,'b'),3);
 t=advanceMission(t,'a');assert.equal(missionLeader(t),'b');
});
test('lair hero uses crew count to break tied totals and rerolls equal totals',()=>{
 assert.equal(lairHero(['a','a','b'],(()=>{const rolls=[5,6];return ()=>rolls.shift()!;})()),'a');
 const rolls=[6,6,2,1,3];
 assert.equal(lairHero(['a','b','c'],()=>rolls.shift()!),'b');
 assert.equal(lairHero(['a','a','a'],()=>{throw Error('No roll needed');}),'a');
});
test('fish cannot appear under a pirate or on an occupied shoal',()=>{
 const sites={a:{kind:'fish' as const,number:2,haul:false},b:{kind:'fish' as const,number:3,haul:true}};
 assert.equal((placeFishHaul(sites,2,'a').a as typeof sites.a).haul,false);
 assert.equal((placeFishHaul(sites,2).a as typeof sites.a).haul,true);
 assert.equal(sites.a.haul,false);
});
test('spice advantages accumulate by player',()=>{
 const sites={a:{kind:'spice' as const,advantage:'swiftVoyage' as const,remaining:2,friendId:'a'},
 b:{kind:'spice' as const,advantage:'swiftVoyage' as const,remaining:1,friendId:'a'},
 c:{kind:'spice' as const,advantage:'fastGold' as const,remaining:3,friendId:'b'}};
 assert.equal(spiceAdvantages(sites,'a').swiftVoyage,2);
 assert.equal(spiceAdvantages(sites,'a').fastGold,0);
});
