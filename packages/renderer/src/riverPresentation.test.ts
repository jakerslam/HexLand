import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '@hexlands/engine';
import {createRiverPresentation} from './riverPresentation';

test('river banks and floating leaves are reproducible and disposable',()=>{
 const game=createGame({seed:42851,ruleset:'tradersBarbarians',tradersScenario:'rivers'});
 const river=createRiverPresentation(game.world,game.rivers!.courses,()=>0);
 assert.ok(river.group.children.length>=4);
 river.update(12);river.disposeInstances();
 for(const g of river.geometries)g.dispose();
 for(const m of river.materials)m.dispose();
});

test('river surfaces carry slope-based rapid data and support reduced motion',()=>{
 const game=createGame({seed:42851,ruleset:'tradersBarbarians',tradersScenario:'rivers'});
 const river=createRiverPresentation(game.world,game.rivers!.courses,(x,y)=>x*.5+y*.3);
 const surfaces=river.group.children.filter(c=>c.type==='Mesh') as import('three').Mesh[];
 assert.ok(surfaces.some(m=>m.geometry.getAttribute('rapid')));
 for(const m of surfaces){
  const rapid=m.geometry.getAttribute('rapid');if(!rapid)continue;
  for(let i=0;i<rapid.count;i++)assert.ok(rapid.getX(i)>=0&&rapid.getX(i)<=1);
 }
 river.update(10,false);river.disposeInstances();
 river.geometries.forEach(g=>g.dispose());river.materials.forEach(m=>m.dispose());
});

test('cascades occur only on steep downhill river surfaces',()=>{
 const game=createGame({seed:42851,ruleset:'tradersBarbarians',tradersScenario:'rivers'});
 const make=(height:(x:number,y:number)=>number)=>createRiverPresentation(game.world,game.rivers!.courses,height);
 const flat=make(()=>0),sloped=make((x,y)=>x*2+y*1.5);
 const values=(river:ReturnType<typeof make>)=>river.group.children.flatMap(child=>{
  if(child.type!=='Mesh')return [];
  const attribute=(child as import('three').Mesh).geometry.getAttribute('cascade');
  return attribute?Array.from(attribute.array):[];
 });
 assert.ok(values(flat).length>0);
 assert.ok(values(flat).every(value=>value===0));
 assert.ok(values(sloped).some(value=>value>.5));
 assert.ok(values(sloped).every(value=>value>=0&&value<=1));
 for(const river of [flat,sloped]){
  river.disposeInstances();river.geometries.forEach(g=>g.dispose());river.materials.forEach(m=>m.dispose());
 }
});

test('vegetation clearance tracks the visible channel rather than the carved valley',async()=>{
 const {riverCurve,channelWidth,riverVisualOccupies}=await import('./riverChannel');
 const game=createGame({seed:42851,ruleset:'tradersBarbarians',tradersScenario:'rivers'});
 const course=game.rivers!.courses[0]!,{curve,mouth}=riverCurve(game.world,course);
 const t=.45,p=curve.getPoint(t),d=curve.getTangent(t),width=channelWidth(t,p,mouth);
 assert.ok(riverVisualOccupies(game.world,p.x,p.y));
 const outside=width+.12;
 assert.equal(riverVisualOccupies(game.world,p.x-d.y*outside,p.y+d.x*outside),false);
});

test('road bridges span only the river crossing and ignore parallel roads',async()=>{
 const {roadRiverSpans}=await import('./riverChannel');
 const game=createGame({seed:42851});
 game.world.geographicalRivers=[{width:.32,points:[{x:0,y:-1,height:0},{x:0,y:1,height:-.1}]}];
 const spans=roadRiverSpans(game.world,{x:-.7,y:0},{x:.7,y:0});
 assert.equal(spans.length,1);
 assert.ok(spans[0]![0]>0&&spans[0]![0]<.5&&spans[0]![1]>.5&&spans[0]![1]<1);
 assert.deepEqual(roadRiverSpans(game.world,{x:.5,y:-.5},{x:.5,y:.5}),[]);
});

test('river mouth reaches open water with a continuous shallow-water blend',async()=>{
 const {riverCurve}=await import('./riverChannel');
 for(const seed of [42,42851,9012]){
  const game=createGame({seed,ruleset:'tradersBarbarians',tradersScenario:'rivers'});
  for(const course of game.rivers!.courses){
  const {curve,mouth}=riverCurve(game.world,course);
  assert.ok(mouth);
  const end=curve.getPoint(1),along=(end.x-mouth!.x)*mouth!.dx+(end.y-mouth!.y)*mouth!.dy;
  assert.ok(along>.55,'the channel continues beyond the shoreline');
  const river=createRiverPresentation(game.world,[course],()=>0,'#64c3c4');
  const surface=river.group.children.find(child=>child.type==='Mesh'&&
   (child as import('three').Mesh).geometry.getAttribute('mouth')) as import('three').Mesh;
  assert.ok(surface);
  const mouthBlend=surface.geometry.getAttribute('mouth')!,position=surface.geometry.getAttribute('position')!;
  assert.ok(mouthBlend.getX(mouthBlend.count-1)>.99);
  assert.ok(Math.abs(position.getZ(position.count-1)+.17)<1e-5,'the river meets ocean water height offshore');
  river.disposeInstances();river.geometries.forEach(g=>g.dispose());river.materials.forEach(m=>m.dispose());
  }
 }
});
