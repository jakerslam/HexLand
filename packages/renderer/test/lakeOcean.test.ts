import test from 'node:test';
import assert from 'node:assert/strict';
import {generateWorld} from '@hexlands/world';
import {lakeWaterGeometry,clipOceanToLakeTiles} from '../src/water/lakeOcean';
import * as THREE from 'three';

test('gallery lake surfaces use world-space ocean geometry and preserve the world',()=>{
 const world=generateWorld(42,2,{terrainCounts:{forest:4,pasture:4,mountain:3,clay:3,lake:2},productivityWeights:{5:1}});
 const before=JSON.stringify(world),geometry=lakeWaterGeometry(world,-.18),positions=geometry.getAttribute('position');
 assert.ok(positions.count>0);
 for(let i=0;i<positions.count;i++)assert.ok(Math.abs(positions.getZ(i)+.18)<1e-6);
 const surface={mesh:new THREE.Mesh(new THREE.PlaneGeometry()),seabed:new THREE.Mesh(new THREE.PlaneGeometry())};
 clipOceanToLakeTiles(surface,world);
 assert.equal(surface.mesh.geometry.getAttribute('position').count,positions.count);
 assert.equal(JSON.stringify(world),before);
 geometry.dispose();surface.mesh.geometry.dispose();surface.seabed.geometry.dispose();
});
