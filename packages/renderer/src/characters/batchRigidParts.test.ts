import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {batchRigidParts} from './batchRigidParts';

test('rigid surfaces batch in pivot space with original colors and preserve animated parts',()=>{
 const root=new THREE.Group(),pivot=new THREE.Group();root.add(pivot);
 const geometry=new THREE.BoxGeometry(1,1,1);
 const red=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:'#cc3322'}));
 const blue=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:'#3344cc'}));
 const moving=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial());moving.name='Moving';
 red.position.x=2;blue.position.x=-2;pivot.add(red,blue,moving);
 const clip=new THREE.AnimationClip('move',1,[new THREE.NumberKeyframeTrack('Moving.position[x]',[0,1],[0,1])]);
 batchRigidParts(root,[clip]);
 assert.equal(pivot.children.length,2);assert.ok(pivot.children.includes(moving));
 const batch=pivot.children.find(o=>o instanceof THREE.Mesh&&o!==moving) as THREE.Mesh;
 assert.ok(batch.geometry.getAttribute('color'));batch.geometry.computeBoundingBox();
 assert.equal(batch.geometry.boundingBox!.min.x,-2.5);assert.equal(batch.geometry.boundingBox!.max.x,2.5);
});
