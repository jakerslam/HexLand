import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {layPillagedCityOnSide} from '../src/cities/pillagedCity';

test('pillaged city lies on its side and rests on the ground',()=>{
 const city=new THREE.Group();
 city.add(new THREE.Mesh(new THREE.BoxGeometry(2,1,3),new THREE.MeshBasicMaterial()));
 const hidden=new THREE.Mesh(new THREE.BoxGeometry(100,100,100),new THREE.MeshBasicMaterial());
 hidden.visible=false;city.add(hidden);
 const holder=layPillagedCityOnSide(city);holder.updateMatrixWorld(true);
 const visible=city.children[0] as THREE.Mesh;
 const bounds=new THREE.Box3().setFromObject(visible);
 assert.ok(Math.abs(bounds.min.z)<1e-8);
 assert.ok(Math.abs(bounds.getCenter(new THREE.Vector3()).x)<1e-8);
 assert.ok(Math.abs(bounds.getSize(new THREE.Vector3()).z-.65)<1e-8);
});
