import * as THREE from 'three';
import type {Structure} from '@hexlands/engine';
import type {WorldGraph} from '@hexlands/world';

interface Point{x:number;y:number;z:number}
interface PlayerColor{id:string;color:string}

class GeometryBuilder{
 readonly positions:number[]=[];
 readonly colors:number[]=[];
 triangle(a:Point,b:Point,c:Point,color:string,light=1){const tint=new THREE.Color(color).multiplyScalar(light);for(const point of [a,b,c]){this.positions.push(point.x,point.y,point.z);this.colors.push(tint.r,tint.g,tint.b);}}
 quad(a:Point,b:Point,c:Point,d:Point,color:string,light=1){this.triangle(a,b,c,color,light);this.triangle(a,c,d,color,light);}
 box(originX:number,originY:number,x:number,y:number,z:number,width:number,depth:number,height:number,color:string,light=1){
  const x0=originX+x-width/2,x1=originX+x+width/2,y0=originY+y-depth/2,y1=originY+y+depth/2,z0=z,z1=z+height;
  this.quad({x:x0,y:y0,z:z0},{x:x1,y:y0,z:z0},{x:x1,y:y0,z:z1},{x:x0,y:y0,z:z1},color,.91*light);
  this.quad({x:x1,y:y1,z:z0},{x:x0,y:y1,z:z0},{x:x0,y:y1,z:z1},{x:x1,y:y1,z:z1},color,.78*light);
  this.quad({x:x0,y:y1,z:z0},{x:x0,y:y0,z:z0},{x:x0,y:y0,z:z1},{x:x0,y:y1,z:z1},color,.84*light);
  this.quad({x:x1,y:y0,z:z0},{x:x1,y:y1,z:z0},{x:x1,y:y1,z:z1},{x:x1,y:y0,z:z1},color,.96*light);
  this.quad({x:x0,y:y0,z:z1},{x:x1,y:y0,z:z1},{x:x1,y:y1,z:z1},{x:x0,y:y1,z:z1},color,1.08*light);
  this.quad({x:x0,y:y1,z:z0},{x:x1,y:y1,z:z0},{x:x1,y:y0,z:z0},{x:x0,y:y0,z:z0},color,.66*light);
 }
 geometry(){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;}
}

function roof(builder:GeometryBuilder,originX:number,originY:number,x:number,y:number,baseZ:number,width:number,depth:number,eaves:number,rise:number,color:string){
 const x0=originX+x-width/2,x1=originX+x+width/2,front=originY+y-depth/2,back=originY+y+depth/2,ridgeY=originY+y,peakZ=baseZ+eaves+rise;
 builder.quad({x:x0,y:front,z:baseZ+eaves},{x:x1,y:front,z:baseZ+eaves},{x:x1,y:ridgeY,z:peakZ},{x:x0,y:ridgeY,z:peakZ},color,.94);
 builder.quad({x:x1,y:back,z:baseZ+eaves},{x:x0,y:back,z:baseZ+eaves},{x:x0,y:ridgeY,z:peakZ},{x:x1,y:ridgeY,z:peakZ},color,.77);
 builder.triangle({x:x0,y:front,z:baseZ+eaves},{x:x0,y:back,z:baseZ+eaves},{x:x0,y:ridgeY,z:peakZ},'#eadfc7',.94);
 builder.triangle({x:x1,y:back,z:baseZ+eaves},{x:x1,y:front,z:baseZ+eaves},{x:x1,y:ridgeY,z:peakZ},'#d8c9aa',.82);
 builder.box(originX,originY,x, y, peakZ-.025,width+.055,.045,.05,color);
 builder.box(originX,originY,x,y-depth/2-.014,baseZ+eaves-.012,width+.07,.035,.035,color,.9);
 builder.box(originX,originY,x,y+depth/2+.014,baseZ+eaves-.012,width+.07,.035,.035,color,.9);
}

function cottage(builder:GeometryBuilder,originX:number,originY:number,baseZ:number,x:number,y:number,width:number,depth:number,wallHeight:number,roofRise:number,roofColor:string,withDetails:boolean){
 const wall='#eddfc2',door='#79553a',window='#7fb2bd',eaves=wallHeight+.025,frontY=y-depth/2;
 builder.box(originX,originY,x,y,baseZ,width,depth,wallHeight,wall);
 const x0=x-width/2,x1=x+width/2;
 builder.triangle({x:originX+x0,y:originY+frontY,z:baseZ+wallHeight},{x:originX+x0,y:originY+y+depth/2,z:baseZ+wallHeight},{x:originX+x0,y:originY+y,z:baseZ+eaves+roofRise},wall,.94);
 builder.triangle({x:originX+x1,y:originY+y+depth/2,z:baseZ+wallHeight},{x:originX+x1,y:originY+frontY,z:baseZ+wallHeight},{x:originX+x1,y:originY+y,z:baseZ+eaves+roofRise},wall,.82);
 roof(builder,originX,originY,x,y,baseZ,width+.09,depth+.09,eaves,roofRise,roofColor);
 if(!withDetails)return;
 const surfaceY=y-depth/2-.014,doorWidth=Math.min(.125,width*.31),doorHeight=Math.min(.22,wallHeight*.72),windowOffset=width*.34,windowFrameWidth=Math.min(.092,width*.24),windowFrameHeight=Math.min(.09,wallHeight*.38),windowPaneWidth=Math.min(.067,width*.18),windowPaneHeight=windowFrameHeight*.76,windowZ=baseZ+wallHeight*.53,chimneyWidth=Math.min(.085,width*.22),chimneyDepth=Math.min(.09,depth*.48),chimneyHeight=Math.min(.19,roofRise*.88);
 builder.box(originX,originY,x,surfaceY,baseZ+.012,doorWidth,.022,doorHeight,door);
 builder.box(originX,originY,x-windowOffset,surfaceY-.003,windowZ,windowFrameWidth,.024,windowFrameHeight,'#f7eed9');
 builder.box(originX,originY,x+windowOffset,surfaceY-.003,windowZ,windowFrameWidth,.024,windowFrameHeight,'#f7eed9');
 builder.box(originX,originY,x-windowOffset,surfaceY-.018,windowZ,windowPaneWidth,.018,windowPaneHeight,window);
 builder.box(originX,originY,x+windowOffset,surfaceY-.018,windowZ,windowPaneWidth,.018,windowPaneHeight,window);
 builder.box(originX,originY,x,surfaceY-.012,baseZ+.13,.035,.02,.035,'#c5a267');
 builder.box(originX,originY,x+width*.24,y+depth*.17,baseZ+wallHeight+.045,chimneyWidth,chimneyDepth,chimneyHeight,'#9e5f48');
}

function addVillage(builder:GeometryBuilder,x:number,y:number,color:string,baseZ:number){
 const platformTop=baseZ;
 // A Village is a small hamlet: three separate cottages on a shared plot.
 cottage(builder,x,y,platformTop,0,.18,.18,.14,.18,.13,`#${new THREE.Color(color).multiplyScalar(1.08).getHexString()}`,true);
 cottage(builder,x,y,platformTop,-.135,-.08,.18,.14,.17,.12,`#${new THREE.Color(color).multiplyScalar(.9).getHexString()}`,true);
 cottage(builder,x,y,platformTop,.135,-.08,.18,.14,.19,.13,color,true);
}

function addCity(builder:GeometryBuilder,x:number,y:number,color:string,baseZ:number){
 const platformTop=baseZ;
 const shade=(amount:number)=>`#${new THREE.Color(color).multiplyScalar(amount).getHexString()}`;
 // Four larger, distinct cottages form a compact town rather than one large hall.
 cottage(builder,x,y,platformTop,-.18,.20,.24,.18,.24,.17,shade(.9),true);
 cottage(builder,x,y,platformTop,.18,.20,.24,.18,.25,.18,shade(1.08),true);
 cottage(builder,x,y,platformTop,-.18,-.20,.24,.18,.23,.17,color,true);
 cottage(builder,x,y,platformTop,.18,-.20,.24,.18,.25,.18,shade(1.16),true);
}

export function createBuildingPieceGeometry(level:1|2,color='#fff1ad'){
 const builder=new GeometryBuilder();if(level===2)addCity(builder,0,0,color,0);else addVillage(builder,0,0,color,0);return builder.geometry();
}

export function createBuildingGeometry(world:WorldGraph,structures:Record<string,Structure>,players:PlayerColor[]){
 const builder=new GeometryBuilder();let count=0;
 for(const structure of Object.values(structures)){
  const node=world.nodes[structure.nodeId];if(!node)continue;const color=players.find(player=>player.id===structure.ownerId)?.color??'#376db6',onLake=node.adjacentTileIds.some(tileId=>world.tiles[tileId]?.terrainId==='lake'),baseZ=onLake?.15:.065;
  if(structure.level===2)addCity(builder,node.x,node.y,color,baseZ);else addVillage(builder,node.x,node.y,color,baseZ);count++;
 }
 return count?builder.geometry():null;
}
