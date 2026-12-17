import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {EntityRegistry} from '../src/core/EntityRegistry';
test('reconciliation retains unchanged objects and disposes only removed or changed entities',()=>{
 const attached=new Set<Group>(),disposed:Group[]=[];
 const registry=new EntityRegistry<Group>(o=>attached.add(o),o=>attached.delete(o),o=>disposed.push(o));
 const reconcile=(items:{id:string;version:number}[])=>registry.reconcile(items,e=>e.id,e=>String(e.version),()=>new Group());
 reconcile([{id:'a',version:1},{id:'b',version:1}]);const a=registry.get('a'),b=registry.get('b');
 assert.deepEqual(reconcile([{id:'a',version:1},{id:'b',version:1}]),{created:0,replaced:0,removed:0,retained:2});
 assert.equal(registry.get('a'),a);assert.equal(registry.get('b'),b);assert.equal(disposed.length,0);
 assert.deepEqual(reconcile([{id:'a',version:2}]),{created:0,replaced:1,removed:1,retained:0});
 assert.equal(attached.size,1);assert.equal(disposed.length,2);registry.clear();assert.equal(attached.size,0);assert.equal(disposed.length,3);
});
