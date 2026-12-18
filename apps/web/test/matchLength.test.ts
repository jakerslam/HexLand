import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {matchLength} from '../src/matchLength';

test('match estimates use measured scenario rounds and disclose the human pace assumption',()=>{
 const classic=matchLength('classic')!;
 assert.equal(classic.rounds,22.45);
 assert.equal(classic.games,100);
 assert.deepEqual(classic.minutes,[65,115]);
 assert.match(classic.explanation,/3–5 minutes per round/);
 assert.equal(matchLength('seafarers','integrated')?.rounds,36.24);
 assert.equal(matchLength('tradersBarbarians','rivers')?.rounds,18.71);
 assert.equal(matchLength('explorersPirates','landHo')?.rounds,8.73);
 assert.notEqual(matchLength('explorersPirates','landHo')?.label,matchLength('explorersPirates','explorersPirates')?.label);
});

test('unmeasured custom configurations have no invented estimate',()=>{
 assert.equal(matchLength('seafarers','custom'),undefined);
 assert.equal(matchLength('unknown'),undefined);
});

test('match length data matches the recorded benchmark reports',()=>{
 const script=fileURLToPath(new URL('../../../scripts/generate-match-lengths.mjs',import.meta.url));
 execFileSync(process.execPath,[script,'--check']);
});
