import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {cloneInstanceMaterials,cityMaterialStage,cityStageDelay} from './instanceMaterials';

test('building instances share material copies within each construction stage',()=>{
 const source=new THREE.MeshStandardMaterial({color:'white'}),geometry=new THREE.BoxGeometry();
 const root=new THREE.Group(),hall=new THREE.Group(),market=new THREE.Group();
 hall.name='City_TownHall';market.name='City_Marketplace';root.add(hall,market);
 const a=new THREE.Mesh(geometry,source),b=new THREE.Mesh(geometry,[source,source]),c=new THREE.Mesh(geometry,source);
 hall.add(a,b);market.add(c);
 const owned:THREE.Material[]=[];
 cloneInstanceMaterials(root,owned,material=>{(material as THREE.MeshStandardMaterial).color.set('red');},mesh=>cityMaterialStage(mesh,root));
 assert.equal(owned.length,2);
 assert.equal(a.material,b.material[0]);assert.equal(b.material[0],b.material[1]);
 assert.notEqual(a.material,c.material);assert.notEqual(a.material,source);
 assert.equal(source.color.getHexString(),'ffffff');
 assert.equal(cityStageDelay(a,root),.04);assert.equal(cityStageDelay(c,root),.26);
 const second=new THREE.Mesh(geometry,source),other:THREE.Material[]=[];
 cloneInstanceMaterials(second,other,()=>{});
 assert.notEqual(second.material,a.material);
 for(const material of [...owned,...other])material.dispose();
 source.dispose();geometry.dispose();
});
