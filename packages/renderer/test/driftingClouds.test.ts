import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {generateWorld} from '@hexlands/world';
import {cloudHoverStrength,createDriftingClouds} from '../src/atmosphere/driftingClouds';

test('cloud hover fades smoothly outside the projected puff',()=>{
 assert.equal(cloudHoverStrength(0,0,0,0,1,1),1);
 assert.equal(cloudHoverStrength(2,0,0,0,1,1),0);
 assert.ok(cloudHoverStrength(.9,0,0,0,1,1)>0);
 assert.equal(cloudHoverStrength(0,0,0,0,0,1),0);
});

test('clouds drift with wind, fade under the pointer and never intercept raycasts',()=>{
 const world=generateWorld(42,2,{terrainCounts:{forest:19},productivityWeights:{5:1}});
 const scene=new THREE.Scene(),clouds=createDriftingClouds(scene,world);
 const group=scene.getObjectByName('DriftingClouds')!;
 const camera=new THREE.OrthographicCamera(-12,12,12,-12,.1,100);
 camera.position.set(0,-12,25);camera.up.set(0,0,1);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 clouds.update(.1,0,1,camera,null,800,800,false);
 const sprite=group.children.find(child=>child instanceof THREE.Sprite) as THREE.Sprite;
 const initialX=sprite.position.x,initialY=sprite.position.y;
 clouds.update(.1,0,1,camera,null,800,800,false);
 assert.ok(sprite.position.x>initialX);assert.equal(sprite.position.y,initialY);
 const opacity=sprite.material.opacity,screen=sprite.position.clone().project(camera);
 const pointer={x:(screen.x+1)*400,y:(1-screen.y)*400};
 for(let i=0;i<15;i++)clouds.update(.1,0,1,camera,pointer,800,800,true);
 assert.ok(sprite.material.opacity<opacity*.3);
 const raycaster=new THREE.Raycaster();raycaster.setFromCamera(new THREE.Vector2(screen.x,screen.y),camera);
 assert.equal(raycaster.intersectObjects(group.children).length,0);
 for(let i=0;i<15;i++)clouds.update(.1,0,1,camera,null,800,800,true);
 assert.ok(sprite.material.opacity>opacity*.9);
 let disposed=false;sprite.material.addEventListener('dispose',()=>{disposed=true;});
 clouds.dispose();assert.ok(disposed);assert.equal(scene.getObjectByName('DriftingClouds'),undefined);
});
