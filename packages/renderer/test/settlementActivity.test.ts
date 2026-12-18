import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,InstancedMesh,Matrix4,Vector3} from 'three';
import {createGame} from '@hexlands/engine';
import {createSettlementActivity} from '../src/animation/settlementActivity';

test('settlement residents are bounded, quality-aware and do not mutate the simulation',()=>{
 const state=createGame({seed:42851,players:[{name:'Player 1',controller:'human'},{name:'Player 2',controller:'ai'},{name:'Player 3',controller:'ai'}]});
 const nodes=Object.values(state.world.nodes).filter(node=>node.buildable).slice(0,20);
 for(const [i,node] of nodes.entries())state.structures[node.id]={id:'test:'+i,nodeId:node.id,ownerId:state.players[0]!.id,level:i%2?1:2};
 const before=JSON.stringify(state),scene=new Scene(),activity=createSettlementActivity(scene);
 const visibleResidents=()=>{
  const mesh=scene.children.find(child=>child instanceof InstancedMesh&&child.name==='Ambient farmers') as InstancedMesh;
  const matrix=new Matrix4(),position=new Vector3();let count=0;
  for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);if(position.z>-9999)count++;}
  return count;
 };
 activity.update(state,1,0,0,2,'high');
 assert.equal(visibleResidents(),12);
 activity.update(state,2,0,0,2,'low');
 assert.equal(visibleResidents(),3);
 activity.update(state,3,0,0,.4,'high');
 assert.equal(visibleResidents(),0);
 assert.equal(JSON.stringify(state),before);
 activity.dispose();assert.equal(scene.children.length,0);
});
