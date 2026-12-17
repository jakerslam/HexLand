import test from 'node:test';
import assert from 'node:assert/strict';
import {createGpuFrameTimer} from '../src/core/gpuFrameTimer';

test('GPU timer handles unsupported contexts without issuing queries',()=>{
 const timer=createGpuFrameTimer({getExtension:()=>null,isContextLost:()=>false} as unknown as WebGL2RenderingContext);
 assert.equal(timer.supported,false);timer.begin();timer.end();assert.equal(timer.read(),undefined);timer.dispose();
});
test('GPU timer reads asynchronously and discards disjoint results',()=>{
 let available=false,disjoint=false,begins=0,ends=0,deleted=0;
 const gl={QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,getExtension:()=>({TIME_ELAPSED_EXT:3,GPU_DISJOINT_EXT:4}),
  isContextLost:()=>false,createQuery:()=>({}),beginQuery:()=>begins++,endQuery:()=>ends++,deleteQuery:()=>deleted++,
  getQueryParameter:(_q:unknown,key:number)=>key===1?available:2_500_000,getParameter:()=>disjoint} as unknown as WebGL2RenderingContext;
 const timer=createGpuFrameTimer(gl);
 for(let i=0;i<20;i++){timer.begin();timer.end();}
 assert.equal(begins,1);assert.equal(ends,1);assert.equal(timer.read(),undefined);
 available=true;timer.begin();timer.end();assert.equal(timer.read(),2.5);assert.equal(deleted,1);
 for(let i=0;i<19;i++){timer.begin();timer.end();}
 disjoint=true;timer.begin();timer.end();assert.equal(timer.read(),undefined);
 timer.dispose();
});
