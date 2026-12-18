import {test} from 'node:test';
import assert from 'node:assert/strict';
import {menuVersionLabel} from '../apps/web/src/versionPresentation.ts';

test('menu versions omit build metadata and retain prerelease versions',()=>{
 assert.equal(menuVersionLabel('v0.1.0+349abede7c67'),'0.1.0');
 assert.equal(menuVersionLabel('v1.2.3-beta.1+abc123'),'1.2.3-beta.1');
 assert.equal(menuVersionLabel('v2.0.0'),'2.0.0');
});
