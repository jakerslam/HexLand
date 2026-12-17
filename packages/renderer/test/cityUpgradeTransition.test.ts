import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,BoxGeometry,MeshStandardMaterial} from 'three';
import {createCityUpgradeTransitions} from '../src/animation/cityUpgradeTransition';

test('city upgrade stages buildings and restores material state on completion',()=>{
 const scene=new Group(),parent=new Group(),previous=new Group(),city=new Group();
 scene.add(parent);parent.add(city);
 const first=new MeshStandardMaterial(),last=new MeshStandardMaterial(),old=new MeshStandardMaterial(),geometry=new BoxGeometry();
 const hall=new Mesh(geometry,first),mill=new Mesh(geometry,last);hall.name='City_TownHall';mill.name='City_Landmark_Windmill';city.add(hall,mill);
 let disposed=0;old.addEventListener('dispose',()=>disposed++);
 const transitions=createCityUpgradeTransitions();
 transitions.begin(parent,previous,city,[old],[first,last],0);
 transitions.update(450);
 assert.ok(first.opacity>last.opacity);assert.ok(old.opacity<1);assert.equal(first.depthWrite,false);
 transitions.update(1200);
 assert.equal(first.opacity,1);assert.equal(last.opacity,1);assert.equal(first.transparent,false);assert.equal(first.depthWrite,true);
 assert.equal(previous.parent,null);assert.equal(disposed,1);assert.equal(city.position.z,0);
 transitions.dispose();geometry.dispose();first.dispose();last.dispose();
});
