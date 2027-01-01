import {roadRiverSpans,type RiverChannelProfile} from './riverChannel';
import * as THREE from 'three';
import type {Road,Structure} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';
import {roadNodeHeight,roadSurfaceHeight,terrainSurfaceHeight,type TerrainPlacementOptions} from './terrain/terrainPlacement';
import {ROAD_ART} from './visualConfiguration';
import {ROAD_PROFILES,type RoadProfileId} from './roadProfiles';

export function distanceToSegment(px:number,py:number,ax:number,ay:number,bx:number,by:number){
 const dx=bx-ax,dy=by-ay,length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/length)):0;
 return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
}

export function roadElevation(world:WorldGraph,connectionId:string,structures:Record<string,Structure>={},placementOptions:TerrainPlacementOptions={}){return roadSurfaceHeight(world,connectionId,.5,structures,placementOptions);}

export function createRoadGeometry(world:WorldGraph,roads:Record<string,Road>,players:{id:string;color:string}[],width:number=ROAD_ART.width,structures:Record<string,Structure>={},placementOptions:TerrainPlacementOptions={},networkRoads:Record<string,Road>=roads,showPlayerColors=true,profileId:RoadProfileId='cobblestone',showOutlines=false,smoothJunctions=false,riverProfile:RiverChannelProfile='classic',riverCourses?:readonly (readonly string[])[]){
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[],half=width/2;
 const pushTriangle=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,color:THREE.Color)=>{for(const point of [a,b,c]){positions.push(point.x,point.y,point.z);colors.push(color.r,color.g,color.b);uvs.push(point.x*4.2,point.y*4.2);}};
 const pushQuad=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,d:THREE.Vector3,color:THREE.Color)=>{pushTriangle(a,b,c,color);pushTriangle(a,c,d,color);};
 const tint=(color:THREE.Color,factor:number)=>color.clone().multiplyScalar(factor);
 const roadsAtNode=(nodeId:string,ownerId:string)=>Object.values(networkRoads).filter(candidate=>candidate.ownerId===ownerId&&(()=>{const edge=world.connections[candidate.connectionId];return edge?.fromNodeId===nodeId||edge?.toNodeId===nodeId;})());
 const bendAt=(nodeId:string,road:Road)=>{if(structures[nodeId])return null;const touching=roadsAtNode(nodeId,road.ownerId);if(touching.length!==2||!touching.some(item=>item.connectionId===road.connectionId))return null;const partner=touching.find(item=>item.connectionId!==road.connectionId),edge=partner&&world.connections[partner.connectionId],otherNodeId=edge&&(edge.fromNodeId===nodeId?edge.toNodeId:edge.fromNodeId),otherNode=otherNodeId&&world.nodes[otherNodeId],node=world.nodes[nodeId];return partner&&edge&&node&&otherNode?{partner,edge,otherNode}:null;};
 const branchAt=(nodeId:string,road:Road)=>{if(!smoothJunctions||structures[nodeId])return null;const touching=roadsAtNode(nodeId,road.ownerId);return touching.length>=3&&touching.some(item=>item.connectionId===road.connectionId)?touching:null;};
 for(const road of Object.values(roads)){
  const connection=world.connections[road.connectionId];if(!connection)continue;
  const a=world.nodes[connection.fromNodeId],b=world.nodes[connection.toNodeId];if(!a||!b)continue;
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(!length)continue;
  const nx=-dy/length,ny=dx/length,ownerColor=new THREE.Color(showPlayerColors?(players.find(player=>player.id===road.ownerId)?.color??'#66513a'):'#998a78');
  let hash=2166136261;for(const character of connection.id)hash=Math.imul(hash^character.charCodeAt(0),16777619);const random=()=>{hash=(hash+0x6d2b79f5)|0;let value=hash;value=Math.imul(value^(value>>>15),value|1);value^=value+Math.imul(value^(value>>>7),value|61);return((value^(value>>>14))>>>0)/4294967296;};
  const trim=(nodeId:string)=>structures[nodeId]?.level===2?.2:structures[nodeId]?.level===1?.135:0,bendRadius=Math.min(length*.24,width*ROAD_ART.junctionRadiusScale),startBend=bendAt(connection.fromNodeId,road),endBend=bendAt(connection.toNodeId,road),startBranch=branchAt(connection.fromNodeId,road),endBranch=branchAt(connection.toNodeId,road),hubRadius=width*.58,trimStart=Math.min(length*.28,Math.max(trim(connection.fromNodeId),startBend?bendRadius:0,startBranch?hubRadius:0)),trimEnd=Math.min(length*.28,Math.max(trim(connection.toNodeId),endBend?bendRadius:0,endBranch?hubRadius:0));
  const spans=roadRiverSpans(world,a,b,riverProfile,riverCourses).filter(([lo,hi])=>hi>trimStart/length&&lo<1-trimEnd/length);
  const startT=trimStart/length,endT=1-trimEnd/length;
  const cuts=[...new Set([...Array.from({length:7},(_,i)=>startT+(endT-startT)*i/6),
   ...spans.flatMap(([lo,hi])=>[Math.max(startT,lo),Math.min(endT,hi)])])].filter(t=>t>=startT&&t<=endT).sort((x,y)=>x-y);
  const stations=cuts.map(t=>({x:a.x+dx*t,y:a.y+dy*t,half,z:roadSurfaceHeight(world,connection.id,t,structures,placementOptions)+ROAD_ART.surfaceLift}));
  // Smooth only the visual deck. Keep the original endpoint elevations so
  // neighboring roads and structures meet at the same canonical height.
  const rawHeights=stations.map(station=>station.z);
  for(let i=1;i<stations.length-1;i++){
   const smoothed=(rawHeights[i-1]!+2*rawHeights[i]!+rawHeights[i+1]!)/4;
   stations[i]!.z=Math.max(rawHeights[i]!,smoothed);
  }
  const dirt=new THREE.Color('#d0a168'),track=new THREE.Color(ROAD_PROFILES[profileId].detail),railWidth=ROAD_ART.railWidth;
  const profile=ROAD_PROFILES[profileId],mortar=new THREE.Color(profile.base),stonePalette=(profileId==='cobblestone'?['#a79b89','#b8aa95','#968c80','#c0b19b']:profileId==='paved'?['#aeb4ba','#a2aab2','#b6bdc3']:['#a79c8a','#b2a696','#887e70']).map(c=>new THREE.Color(c));
  // Beveled stones follow the same sampled road centerline, including bends.
  const cobbles=(from:{x:number;y:number;z:number},to:{x:number;y:number;z:number})=>{
   if(!profile.stone)return;
   const sx=to.x-from.x,sy=to.y-from.y,len=Math.hypot(sx,sy);if(len<1e-5)return;
   const ux=sx/len,uy=sy/len,vx=-uy,vy=ux;
   const rows=Math.max(1,Math.round(len/.045));
   for(let row=0;row<rows;row++)for(let column=0;column<6;column++){
    const t=(row+.5)/rows,cx=from.x+sx*t,cy=from.y+sy*t,cz=THREE.MathUtils.lerp(from.z,to.z,t);
    const lateral=(column-2.5)*width*.145+(row%2?1:-1)*width*.018;
    const x=cx+vx*lateral,y=cy+vy*lateral,hl=len/rows*.44,hw=width*.064;
    const color=stonePalette[Math.floor(random()*stonePalette.length)]!;
    const skew=(random()-.5)*.08;
    // Rounded, slightly irregular river stones with a low beveled crown.
    const outline=Array.from({length:10},(_,i)=>{
     const angle=i*Math.PI*2/10,radius=.94+random()*.10;
     return [Math.cos(angle)*radius,Math.sin(angle)*radius];
    });
    const ring=(scale:number,z:number)=>outline.map(([a,b])=>new THREE.Vector3(x+ux*a!*hl*scale+vx*(b!+skew*a!)*hw*scale,y+uy*a!*hl*scale+vy*(b!+skew*a!)*hw*scale,cz+z+(to.z-from.z)*a!*hl*scale/len));
    const lower=ring(1,.001),upper=ring(.82,.009+random()*.003);
    for(let k=1;k<upper.length-1;k++)pushTriangle(upper[0]!,upper[k]!,upper[k+1]!,color);
    for(let k=0;k<lower.length;k++)pushQuad(lower[k]!,lower[(k+1)%lower.length]!,upper[(k+1)%upper.length]!,upper[k]!,tint(color,.72));
   }
  };
  for(let index=0;index<stations.length-1;index++){
   const from=stations[index],to=stations[index+1],innerFrom=from.half-railWidth*1.6,innerTo=to.half-railWidth*1.6,points=(station:{x:number;y:number;half:number;z:number},offset:number)=>new THREE.Vector3(station.x+nx*offset,station.y+ny*offset,station.z);
   const midT=(cuts[index]!+cuts[index+1]!)/2;
   if(spans.some(([lo,hi])=>midT>lo&&midT<hi))continue;
   pushQuad(points(from,innerFrom),points(from,-innerFrom),points(to,-innerTo),points(to,innerTo),mortar);
   cobbles(from,to);
   for(const side of [-1,1]){
    // A short earth shoulder supports the deck on steep terrain without
    // modifying the canonical terrain or the road's gameplay footprint.
    const outer=(station:typeof from)=>{
     const x=station.x+nx*side*(station.half+.025),y=station.y+ny*side*(station.half+.025);
     const ground=terrainSurfaceHeight(world,x,y,connection.adjacentTileIds,structures,placementOptions);
     return new THREE.Vector3(x,y,Math.min(station.z-.025,ground+.008));
    };
    const lowerFrom=outer(from),lowerTo=outer(to),upperFrom=points(from,side*from.half),upperTo=points(to,side*to.half);
    const drop=Math.max(upperFrom.z-lowerFrom.z,upperTo.z-lowerTo.z);
    if(showOutlines&&drop>.10){
     // Retaining courses meet the sampled ground even where a smoothed deck
     // crosses a steep slope. The recessed joints keep the deck readable.
     const courses=Math.min(8,Math.ceil(drop/.09)),wall=new THREE.Color('#847568'),joint=new THREE.Color('#64584d');
     const seam=(low:THREE.Vector3,high:THREE.Vector3,t:number)=>low.clone().lerp(high,t);
     for(let course=0;course<courses;course++){
      const lo=course/courses,hi=(course+1)/courses,lip=hi-.07/courses;
      pushQuad(seam(lowerFrom,upperFrom,lo),seam(lowerTo,upperTo,lo),seam(lowerTo,upperTo,lip),seam(lowerFrom,upperFrom,lip),tint(wall,course%2?.92:1));
      pushQuad(seam(lowerFrom,upperFrom,lip),seam(lowerTo,upperTo,lip),seam(lowerTo,upperTo,hi),seam(lowerFrom,upperFrom,hi),joint);
     }
    }else if(showOutlines)pushQuad(upperFrom,lowerFrom,lowerTo,upperTo,tint(mortar,.83));
    const railOuterFrom=side*(from.half-railWidth*.35),railInnerFrom=side*(from.half-railWidth*1.35),railOuterTo=side*(to.half-railWidth*.35),railInnerTo=side*(to.half-railWidth*1.35);
    if(showOutlines)pushQuad(points(from,railOuterFrom),points(from,railInnerFrom),points(to,railInnerTo),points(to,railOuterTo),tint(ownerColor,1));
    const trackOuterFrom=side*.034,trackInnerFrom=side*.022,trackOuterTo=side*.034,trackInnerTo=side*.022;
    if(showOutlines)pushQuad(points(from,trackOuterFrom),points(from,trackInnerFrom),points(to,trackInnerTo),points(to,trackOuterTo),tint(track,.88+random()*.15));
   }
  }
  // Replace the submerged stretch with a stone arch. The deck is the same
  // width as the road and meets its sampled elevation at both abutments.
  for(const [rawLo,rawHi] of spans){
   const lo=Math.max(startT,rawLo),hi=Math.min(endT,rawHi);
   if(hi-lo<.015)continue;
   const z0=roadSurfaceHeight(world,connection.id,lo,structures,placementOptions)+ROAD_ART.surfaceLift;
   const z1=roadSurfaceHeight(world,connection.id,hi,structures,placementOptions)+ROAD_ART.surfaceLift;
   const rise=Math.min(.23,Math.max(.10,(hi-lo)*length*.3));
   const stone=new THREE.Color('#9d907b'),joint=new THREE.Color('#776c5c'),coping=new THREE.Color('#b9aa90');
   const deck=(t:number)=>({x:a.x+dx*(lo+(hi-lo)*t),y:a.y+dy*(lo+(hi-lo)*t),z:THREE.MathUtils.lerp(z0,z1,t)+Math.sin(Math.PI*t)*rise});
   const point=(t:number,side:number,z:number)=>{const p=deck(t);return new THREE.Vector3(p.x+nx*side,p.y+ny*side,p.z+z);};
   const soffit=(t:number)=>-.24+Math.pow(Math.max(0,Math.sin(Math.PI*t)),.72)*.13;
   const count=16;
   for(let j=0;j<count;j++){
    const t=j/count,u=(j+1)/count,from=deck(t),to=deck(u);
    pushQuad(point(t,-half,0),point(t,half,0),point(u,half,0),point(u,-half,0),mortar);
    cobbles(from,to);
    pushQuad(point(t,-half,soffit(t)),point(u,-half,soffit(u)),point(u,half,soffit(u)),point(t,half,soffit(t)),joint);
    for(const side of [-1,1]){
     const w=side*half;
     pushQuad(point(t,w,soffit(t)),point(u,w,soffit(u)),point(u,w,0),point(t,w,0),tint(stone,j%3===0?.9:1));
     // Voussoir joints and a low coping along the parapet.
     pushQuad(point(t,w,0),point(u,w,0),point(u,w,.035),point(t,w,.035),stone);
     pushQuad(point(t,w,.035),point(u,w,.035),point(u,w-side*.025,.035),point(t,w-side*.025,.035),coping);
     pushQuad(point(t,w-side*.025,.035),point(u,w-side*.025,.035),point(u,w-side*.025,0),point(t,w-side*.025,0),stone);
    }
   }
  }
  // A two-road bend is rendered once per junction. The quadratic connector
  // trims both straight pieces back to tangent points, making the road read as
  // one continuous curve instead of two blunt segments meeting at a dot.
  for(const nodeId of [connection.fromNodeId,connection.toNodeId]){
   const bend=bendAt(nodeId,road);if(!bend||(!road.id.startsWith('preview:')&&road.connectionId.localeCompare(bend.partner.connectionId)>0))continue;
   const node=world.nodes[nodeId],thisIsStart=connection.fromNodeId===nodeId,thisAnchorT=thisIsStart?Math.min(.24,bendRadius/length):Math.max(.76,1-bendRadius/length),partnerLength=Math.hypot(bend.otherNode.x-node.x,bend.otherNode.y-node.y),partnerRadius=Math.min(partnerLength*.24,width*ROAD_ART.junctionRadiusScale),partnerAtStart=bend.edge.fromNodeId===nodeId,partnerAnchorT=partnerAtStart?Math.min(.24,partnerRadius/partnerLength):Math.max(.76,1-partnerRadius/partnerLength),thisZ=roadSurfaceHeight(world,connection.id,thisAnchorT,structures,placementOptions)+ROAD_ART.surfaceLift,partnerZ=roadSurfaceHeight(world,bend.edge.id,partnerAnchorT,structures,placementOptions)+ROAD_ART.surfaceLift,nodeZ=roadNodeHeight(world,nodeId,structures,placementOptions)+ROAD_ART.surfaceLift,start={x:node.x+(thisIsStart?b.x-a.x:a.x-b.x)/length*bendRadius,y:node.y+(thisIsStart?b.y-a.y:a.y-b.y)/length*bendRadius,z:thisZ},finish={x:node.x+(bend.otherNode.x-node.x)/partnerLength*partnerRadius,y:node.y+(bend.otherNode.y-node.y)/partnerLength*partnerRadius,z:partnerZ},curve=Array.from({length:13},(_,index)=>{const t=index/12,u=1-t;return{x:u*u*start.x+2*u*t*node.x+t*t*finish.x,y:u*u*start.y+2*u*t*node.y+t*t*finish.y,z:u*u*start.z+2*u*t*nodeZ+t*t*finish.z};}),curveColor=new THREE.Color(showPlayerColors?(players.find(player=>player.id===road.ownerId)?.color??'#66513a'):'#998a78');
   for(let index=0;index<curve.length-1;index++){
    const from=curve[index]!,to=curve[index+1]!,before=curve[Math.max(0,index-1)]!,after=curve[Math.min(curve.length-1,index+2)]!,tdx=after.x-before.x,tdy=after.y-before.y,tLength=Math.hypot(tdx,tdy)||1,cnx=-tdy/tLength,cny=tdx/tLength,pts=(point:{x:number;y:number;z:number},offset:number)=>new THREE.Vector3(point.x+cnx*offset,point.y+cny*offset,point.z),inner=half-railWidth*1.6;
    pushQuad(pts(from,inner),pts(from,-inner),pts(to,-inner),pts(to,inner),mortar);
    cobbles(from,to);
    for(const side of [-1,1]){if(showOutlines)pushQuad(pts(from,side*(half-railWidth*.35)),pts(from,side*(half-railWidth*1.35)),pts(to,side*(half-railWidth*1.35)),pts(to,side*(half-railWidth*.35)),tint(curveColor,1));if(showOutlines)pushQuad(pts(from,side*.034),pts(from,side*.022),pts(to,side*.022),pts(to,side*.034),tint(track,.92));}
   }
  }
  // Three-road branches do not have a two-edge bend connector. Fill their
  // shared center once, owned by the lexically first connection, so the
  // incoming strips meet as one paved hub instead of ending in overlapping
  // square corners. Occupied nodes keep their building footprint clear.
  for(const nodeId of [connection.fromNodeId,connection.toNodeId]){
   const touching=branchAt(nodeId,road);
   if(!touching||touching.some(item=>item.connectionId.localeCompare(connection.id)<0))continue;
   const node=world.nodes[nodeId];if(!node)continue;
   const centerZ=roadNodeHeight(world,nodeId,structures,placementOptions)+ROAD_ART.surfaceLift,radius=hubRadius,segments=12;
   const center=new THREE.Vector3(node.x,node.y,centerZ);
   for(let segment=0;segment<segments;segment++){
    const a=segment/segments*Math.PI*2,b=(segment+1)/segments*Math.PI*2;
    pushTriangle(center,new THREE.Vector3(node.x+Math.cos(a)*radius,node.y+Math.sin(a)*radius,centerZ),new THREE.Vector3(node.x+Math.cos(b)*radius,node.y+Math.sin(b)*radius,centerZ),mortar);
   }
   // A center stone and two staggered rings continue the cobble pattern
   // across the trimmed branch mouths without stacking three road meshes.
   const stones:{x:number;y:number;r:number}[]=[],spacing=width*.145;
   for(let row=-4;row<=4;row++)for(let column=-4;column<=4;column++){const x=column*spacing+(Math.abs(row)%2?spacing*.5:0),y=row*spacing*.86;if(Math.hypot(x,y)<radius-.018)stones.push({x,y,r:width*.058});}
   for(const stone of stones){const color=stonePalette[Math.floor(random()*stonePalette.length)]!,top=centerZ+.011+random()*.002;for(let index=0;index<8;index++){const a=index/8*Math.PI*2,b=(index+1)/8*Math.PI*2;pushTriangle(new THREE.Vector3(node.x+stone.x,node.y+stone.y,top),new THREE.Vector3(node.x+stone.x+Math.cos(a)*stone.r,node.y+stone.y+Math.sin(a)*stone.r,top),new THREE.Vector3(node.x+stone.x+Math.cos(b)*stone.r,node.y+stone.y+Math.sin(b)*stone.r,top),color);}}
  }
 }
 if(!positions.length)return null;
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}
