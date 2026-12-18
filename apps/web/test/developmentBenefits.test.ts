import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {developmentUpgradeBenefits} from '../src/developmentCardInfo';

test('development highlights only newly unlocked benefits and eligible metropolis claims',()=>{
 const game=createGame({seed:10,ruleset:'citiesKnights',players:[{name:'A',controller:'human'},{name:'B',controller:'ai'},{name:'C',controller:'ai'}]});
 const ck=game.citiesKnights!;
 ck.improvements.p1!.trade=1;
 assert.deepEqual(developmentUpgradeBenefits(game,'p1','trade').benefits,[]);
 ck.improvements.p1!.trade=2;
 assert.equal(developmentUpgradeBenefits(game,'p1','trade').benefits.length,1);
 ck.improvements.p1!.trade=3;
 assert.equal(developmentUpgradeBenefits(game,'p1','trade').claimsMetropolis,true);
 ck.metropolises.trade={ownerId:'p2',nodeId:'unused'};
 ck.improvements.p2!.trade=4;
 assert.equal(developmentUpgradeBenefits(game,'p1','trade').claimsMetropolis,false);
 ck.improvements.p1!.trade=4;
 assert.equal(developmentUpgradeBenefits(game,'p1','trade').claimsMetropolis,true);
 ck.improvements.p2!.trade=5;
 assert.equal(developmentUpgradeBenefits(game,'p1','trade').claimsMetropolis,false);
 ck.metropolises.trade={ownerId:'p1',nodeId:'unused'};
 assert.match(developmentUpgradeBenefits(game,'p1','trade').benefits[0]!,/permanent/);
 ck.improvements.p1!.trade=5;
 assert.deepEqual(developmentUpgradeBenefits(game,'p1','trade'),{claimsMetropolis:false,benefits:[]});
});
