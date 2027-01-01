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

test('natural presentation profile tapers at sources and widens gradually inside the classic bound',async()=>{
 const {channelWidth}=await import('./riverChannel');
 const sample=(t:number)=>channelWidth(t,{x:0,y:0},undefined,false,'natural',.83);
 assert.equal(sample(0),0,'headwater starts at a fine point');
 assert.ok(sample(.08)>0&&sample(.08)<sample(.3));
 assert.ok(sample(.3)<sample(.8),'the channel grows downstream');
 for(const t of [0,.08,.16,.3,.5,.8,1])assert.ok(sample(t)<=channelWidth(t,{x:0,y:0}),`natural channel remains inside the existing bound at ${t}`);
});

test('reversed course keeps the headwater taper, signed flow UVs, and floating leaves downstream',async()=>{
 const {channelWidth,riverCurve}=await import('./riverChannel');
 const game=createGame({seed:42851,ruleset:'tradersBarbarians',tradersScenario:'rivers'}),course=[...game.rivers!.courses[0]!].reverse(),{curve,mouth,mouthAtStart}=riverCurve(game.world,course,true);
 assert.equal(mouthAtStart,true);
 const nearMouth=channelWidth(0,curve.getPoint(0),mouth,false,'natural',.6,mouthAtStart),atHeadwater=channelWidth(1,curve.getPoint(1),mouth,false,'natural',.6,mouthAtStart);
 assert.ok(nearMouth>atHeadwater&&atHeadwater===0,'width tapers at the reversed course headwater');
 const river=createRiverPresentation(game.world,[course],(x,y)=>-y,'#64c3c4','natural'),water=river.group.children.find(child=>child.type==='Mesh'&&(child as import('three').Mesh).geometry.getAttribute('mouth')) as import('three').Mesh;
 const uv=water.geometry.getAttribute('uv');assert.ok(uv.getX(0)>uv.getX(uv.count-2),'signed UVs increase in the physical downstream direction');
 const leaves=river.group.children.find(child=>child.type==='Mesh'&&((child as import('three').InstancedMesh).material as import('three').Material&{color?:import('three').Color}).color?.getHexString()==='8b9951') as import('three').InstancedMesh;
 assert.ok(leaves&&leaves.count>0);
 const foam=river.group.children.find(child=>child.type==='Mesh'&&((child as import('three').InstancedMesh).material as import('three').Material&{color?:import('three').Color}).color?.getHexString()==='e1f3ed'&&(child as import('three').InstancedMesh).count>0) as import('three').InstancedMesh;
 assert.ok(foam&&foam.count>0,'steep river reaches have visible flow flecks');
 const matrix=new (await import('three')).Matrix4(),position=new (await import('three')).Vector3();
 const closestT=(x:number,y:number)=>{let best=Infinity,at=0;for(let i=0;i<=400;i++){const t=i/400,p=curve.getPoint(t),distance=(p.x-x)**2+(p.y-y)**2;if(distance<best){best=distance;at=t;}}return at;};
 leaves.getMatrixAt(0,matrix);position.setFromMatrixPosition(matrix);const before=closestT(position.x,position.y);
 river.update(5);leaves.getMatrixAt(0,matrix);position.setFromMatrixPosition(matrix);const after=closestT(position.x,position.y);
 assert.ok(after<before,'floating leaf moves toward the mouth when the route is reversed');
 const foamStart=Array.from({length:Math.min(16,foam.count)},(_,i)=>{foam.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);return closestT(position.x,position.y);});
 river.update(1);
 const foamEnd=foamStart.map((_,i)=>{foam.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);return closestT(position.x,position.y);});
 assert.ok(foamEnd.some((t,i)=>t<foamStart[i]!),'animated foam follows the reversed physical flow toward the mouth');
 river.disposeInstances();river.geometries.forEach(g=>g.dispose());river.materials.forEach(m=>m.dispose());
});

test('road bridges span only the river crossing and ignore parallel roads',async()=>{
 const {roadRiverSpans}=await import('./riverChannel');
 const game=createGame({seed:42851});
 game.world.geographicalRivers=[{width:.32,points:[{x:0,y:-1,height:0},{x:0,y:1,height:-.1}]}];
 const spans=roadRiverSpans(game.world,{x:-.7,y:0},{x:.7,y:0});
 assert.equal(spans.length,1);
 assert.ok(Math.abs(spans[0]![0]-11/28)<1e-10&&Math.abs(spans[0]![1]-17/28)<1e-10,'classic crossing interval retains the original .055 edge tolerance');
 assert.ok(spans[0]![0]>0&&spans[0]![0]<.5&&spans[0]![1]>.5&&spans[0]![1]<1);
 assert.deepEqual(roadRiverSpans(game.world,{x:.5,y:-.5},{x:.5,y:.5}),[]);
});

test('natural river profile keeps bridge abutments aligned to the visible channel',async()=>{
 const {roadRiverSpans}=await import('./riverChannel');
 const game=createGame({seed:42851});
 game.world.geographicalRivers=[{width:.32,points:[{x:0,y:-1,height:0},{x:0,y:1,height:-.1}]}];
 const road={x0:-.7,y0:0,x1:.7,y1:0};
 const classic=roadRiverSpans(game.world,{x:road.x0,y:road.y0},{x:road.x1,y:road.y1});
 const natural=roadRiverSpans(game.world,{x:road.x0,y:road.y0},{x:road.x1,y:road.y1},'natural');
 assert.equal(natural.length,1);
 assert.ok(natural[0]![0]>classic[0]![0]&&natural[0]![1]<classic[0]![1]);
 assert.deepEqual(roadRiverSpans(game.world,{x:.5,y:-.5},{x:.5,y:.5},'natural'),[]);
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
