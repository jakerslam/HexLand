import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {createRiversWorld,createRiversState} from '../../engine/src/rivers';
import {createBridgePresentation} from '../src/riverPresentation';

test('bridge decks reuse dock geometry without sharing disposable resources',()=>{
 const world=createRiversWorld(42),id=createRiversState(world,['a','b']).bridgeSiteIds[0]!;
 const dock=new THREE.Group(),source=new THREE.Mesh(new THREE.BoxGeometry(1,0.2,3),new THREE.MeshStandardMaterial());
 dock.add(source);
 const bridge=createBridgePresentation(world,id,()=>0,'#428abc',dock);
 bridge.group.updateMatrixWorld(true);
 assert.ok(bridge.group.children.length>=3);
 let deck:THREE.Mesh|undefined;
 bridge.group.traverse(object=>{if(object instanceof THREE.Mesh&&object.geometry.type==='BoxGeometry'&&object.geometry!==source.geometry)deck??=object;});
 assert.ok(deck);
 assert.notEqual(deck.geometry,source.geometry);
 assert.notEqual(deck.material,source.material);
 const bounds=new THREE.Box3().setFromObject(bridge.group);
 assert.ok(Number.isFinite(bounds.min.x)&&bounds.max.z>bounds.min.z);
 for(const geometry of bridge.geometries)geometry.dispose();
 for(const material of bridge.materials)material.dispose();
 source.geometry.dispose();(source.material as THREE.Material).dispose();
});

test('bridge remains visible without the dock asset',()=>{
 const world=createRiversWorld(42),id=createRiversState(world,['a','b']).bridgeSiteIds[0]!;
 const bridge=createBridgePresentation(world,id,()=>0,'#428abc');
 assert.equal(bridge.group.children.length,9);
 for(const geometry of bridge.geometries)geometry.dispose();
 for(const material of bridge.materials)material.dispose();
});
