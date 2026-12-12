import * as THREE from 'three';
import type {Structure} from '@hexlands/engine';
import {seededRandom,type WorldGraph} from '@hexlands/world';
import {buildingBaseHeight,type TerrainPlacementOptions} from '../terrainPlacement';
import type {MaterialId} from '../../materials/materialRegistry';

interface Point{x:number;y:number;z:number}
interface PlayerColor{id:string;color:string}
export const BUILDING_SURFACE_MATERIALS:MaterialId[]=['architecture.cut-stone','architecture.rough-stone','architecture.plaster','architecture.timber','architecture.wood-planks','architecture.painted-wood','architecture.brick','architecture.roof-shingles','architecture.roof-tiles','architecture.metal'];

class GeometryBuilder{
 private readonly surfaces=new Map<MaterialId,{positions:number[];colors:number[];uvs:number[]}>();
 private pivotX=0;private pivotY=0;private rotation=0;
 transformAt(x:number,y:number,rotation:number){this.pivotX=x;this.pivotY=y;this.rotation=rotation;}
 clearTransform(){this.pivotX=0;this.pivotY=0;this.rotation=0;}
 private transform(point:Point):Point{const dx=point.x-this.pivotX,dy=point.y-this.pivotY,c=Math.cos(this.rotation),s=Math.sin(this.rotation);return{x:this.pivotX+dx*c-dy*s,y:this.pivotY+dx*s+dy*c,z:point.z};}
 triangle(a:Point,b:Point,c:Point,color:string,light=1,materialId:MaterialId='architecture.plaster'){
  const tint=new THREE.Color(color).multiplyScalar(light),group=this.surfaces.get(materialId)??{positions:[],colors:[],uvs:[]},ta=this.transform(a),tb=this.transform(b),tc=this.transform(c),ab=new THREE.Vector3(tb.x-ta.x,tb.y-ta.y,tb.z-ta.z),ac=new THREE.Vector3(tc.x-ta.x,tc.y-ta.y,tc.z-ta.z),normal=ab.cross(ac),ax=Math.abs(normal.x),ay=Math.abs(normal.y),az=Math.abs(normal.z);
  for(const point of [ta,tb,tc]){group.positions.push(point.x,point.y,point.z);group.colors.push(tint.r,tint.g,tint.b);const u=az>=ax&&az>=ay?point.x:ax>=ay?point.y:point.x,v=az>=ax&&az>=ay?point.y:point.z;group.uvs.push(u*4.5,v*4.5);}
  this.surfaces.set(materialId,group);
 }
 quad(a:Point,b:Point,c:Point,d:Point,color:string,light=1,materialId:MaterialId='architecture.plaster'){this.triangle(a,b,c,color,light,materialId);this.triangle(a,c,d,color,light,materialId);}
 box(originX:number,originY:number,x:number,y:number,z:number,width:number,depth:number,height:number,color:string,light=1,materialId:MaterialId='architecture.plaster'){
  const x0=originX+x-width/2,x1=originX+x+width/2,y0=originY+y-depth/2,y1=originY+y+depth/2,z0=z,z1=z+height;
  this.quad({x:x0,y:y0,z:z0},{x:x1,y:y0,z:z0},{x:x1,y:y0,z:z1},{x:x0,y:y0,z:z1},color,.94*light,materialId);
  this.quad({x:x1,y:y1,z:z0},{x:x0,y:y1,z:z0},{x:x0,y:y1,z:z1},{x:x1,y:y1,z:z1},color,.86*light,materialId);
  this.quad({x:x0,y:y1,z:z0},{x:x0,y:y0,z:z0},{x:x0,y:y0,z:z1},{x:x0,y:y1,z:z1},color,.9*light,materialId);
  this.quad({x:x1,y:y0,z:z0},{x:x1,y:y1,z:z0},{x:x1,y:y1,z:z1},{x:x1,y:y0,z:z1},color,1*light,materialId);
  this.quad({x:x0,y:y0,z:z1},{x:x1,y:y0,z:z1},{x:x1,y:y1,z:z1},{x:x0,y:y1,z:z1},color,1.05*light,materialId);
  this.quad({x:x0,y:y1,z:z0},{x:x1,y:y1,z:z0},{x:x1,y:y0,z:z0},{x:x0,y:y0,z:z0},color,.78*light,materialId);
 }
 geometry(groupMaterials=false){const geometry=new THREE.BufferGeometry(),positions:number[]=[],colors:number[]=[],uvs:number[]=[];let offset=0;for(const [materialIndex,id] of BUILDING_SURFACE_MATERIALS.entries()){const surface=this.surfaces.get(id);if(!surface||!surface.positions.length)continue;positions.push(...surface.positions);colors.push(...surface.colors);uvs.push(...surface.uvs);if(groupMaterials)geometry.addGroup(offset,surface.positions.length/3,materialIndex);offset+=surface.positions.length/3;}geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;}
}

function roof(builder:GeometryBuilder,originX:number,originY:number,x:number,y:number,baseZ:number,width:number,depth:number,eaves:number,rise:number,color:string,ownerTint=color,roofMaterial:MaterialId='architecture.roof-tiles'){
 const x0=originX+x-width/2,x1=originX+x+width/2,front=originY+y-depth/2,back=originY+y+depth/2,ridgeY=originY+y,peakZ=baseZ+eaves+rise;
 const roofTint=new THREE.Color(ownerTint).lerp(new THREE.Color(color),.08).lerp(new THREE.Color('#fff4d8'),.16).getStyle();
 builder.quad({x:x0,y:front,z:baseZ+eaves},{x:x1,y:front,z:baseZ+eaves},{x:x1,y:ridgeY,z:peakZ},{x:x0,y:ridgeY,z:peakZ},roofTint,.94,roofMaterial);
 builder.quad({x:x1,y:back,z:baseZ+eaves},{x:x0,y:back,z:baseZ+eaves},{x:x0,y:ridgeY,z:peakZ},{x:x1,y:ridgeY,z:peakZ},roofTint,.77,roofMaterial);
 builder.triangle({x:x0,y:front,z:baseZ+eaves},{x:x0,y:back,z:baseZ+eaves},{x:x0,y:ridgeY,z:peakZ},'#eadfc7',.94);
 builder.triangle({x:x1,y:back,z:baseZ+eaves},{x:x1,y:front,z:baseZ+eaves},{x:x1,y:ridgeY,z:peakZ},'#d8c9aa',.82);
 builder.box(originX,originY,x, y, peakZ-.025,width+.055,.045,.05,roofTint,1,roofMaterial);
 builder.box(originX,originY,x,y-depth/2-.014,baseZ+eaves-.012,width+.07,.035,.035,roofTint,.9,roofMaterial);
 builder.box(originX,originY,x,y+depth/2+.014,baseZ+eaves-.012,width+.07,.035,.035,roofTint,.9,roofMaterial);
}

function cottage(builder:GeometryBuilder,originX:number,originY:number,baseZ:number,x:number,y:number,width:number,depth:number,wallHeight:number,roofRise:number,roofColor:string,withDetails:boolean,rotation=0,ownerAccent=roofColor,roofMaterial:MaterialId='architecture.roof-tiles',foundationMaterial:MaterialId='architecture.cut-stone'){
 builder.transformAt(originX+x,originY+y,rotation);
 const wall='#fff0d3',door='#795036',window='#82c4d3',wood='#795033',stone='#b0a58b',wallBase=baseZ+.045,eaves=wallBase+wallHeight+.025,frontY=y-depth/2;
 builder.box(originX,originY,x,y,baseZ,width+.035,depth+.035,.055,stone,1,foundationMaterial);
 builder.box(originX,originY,x,y,wallBase,width,depth,wallHeight,wall,1,'architecture.plaster');
 const x0=x-width/2,x1=x+width/2;
 builder.triangle({x:originX+x0,y:originY+frontY,z:wallBase+wallHeight},{x:originX+x0,y:originY+y+depth/2,z:wallBase+wallHeight},{x:originX+x0,y:originY+y,z:eaves+roofRise},wall,.94);
 builder.triangle({x:originX+x1,y:originY+y+depth/2,z:wallBase+wallHeight},{x:originX+x1,y:originY+frontY,z:wallBase+wallHeight},{x:originX+x1,y:originY+y,z:eaves+roofRise},wall,.82);
 roof(builder,originX,originY,x,y,wallBase,width+.09,depth+.09,wallHeight+.025,roofRise,roofColor,ownerAccent,roofMaterial);
 builder.box(originX,originY,x,y,eaves+roofRise-.012,width*.72,.018,.018,ownerAccent,1.1,'architecture.painted-wood');
 if(!withDetails){builder.clearTransform();return;}
 const surfaceY=y-depth/2-.018,doorWidth=Math.min(.125,width*.31),doorHeight=Math.min(.22,wallHeight*.72),windowOffset=width*.34,windowFrameWidth=Math.min(.092,width*.24),windowFrameHeight=Math.min(.09,wallHeight*.38),windowPaneWidth=Math.min(.067,width*.18),windowPaneHeight=windowFrameHeight*.76,windowZ=wallBase+wallHeight*.53,chimneyWidth=Math.min(.085,width*.22),chimneyDepth=Math.min(.09,depth*.48),chimneyHeight=Math.min(.19,roofRise*.88);
 builder.box(originX,originY,x,surfaceY,wallBase+.012,doorWidth,.022,doorHeight,door,1,'architecture.timber');
 builder.box(originX,originY,x-windowOffset,surfaceY-.003,windowZ,windowFrameWidth,.024,windowFrameHeight,'#f7eed9',1,'architecture.plaster');
 builder.box(originX,originY,x+windowOffset,surfaceY-.003,windowZ,windowFrameWidth,.024,windowFrameHeight,'#f7eed9',1,'architecture.plaster');
 builder.box(originX,originY,x-windowOffset,surfaceY-.018,windowZ,windowPaneWidth,.018,windowPaneHeight,window,1,'architecture.painted-wood');
 builder.box(originX,originY,x+windowOffset,surfaceY-.018,windowZ,windowPaneWidth,.018,windowPaneHeight,window,1,'architecture.painted-wood');
 builder.box(originX,originY,x-windowOffset-width*.12,surfaceY-.017,windowZ,windowWidth(width),.018,windowFrameHeight*.72,wood,1,'architecture.timber');
 builder.box(originX,originY,x+windowOffset+width*.12,surfaceY-.017,windowZ,windowWidth(width),.018,windowFrameHeight*.72,wood,1,'architecture.timber');
 const beamWidth=Math.max(.018,width*.075);
 builder.box(originX,originY,x-width*.41,surfaceY-.018,wallBase+wallHeight*.48,beamWidth,.022,wallHeight*.86,wood,1,'architecture.timber');
 builder.box(originX,originY,x+width*.41,surfaceY-.018,wallBase+wallHeight*.48,beamWidth,.022,wallHeight*.86,wood,1,'architecture.timber');
 builder.box(originX,originY,x,surfaceY-.019,wallBase+wallHeight*.78,width*.88,.022,beamWidth,wood,1,'architecture.timber');
 builder.box(originX,originY,x,surfaceY-.021,wallBase+wallHeight*.12,doorWidth*1.18,.038,.028,'#c5a267',1,'architecture.wood-planks');
 builder.box(originX,originY,x+doorWidth*.24,surfaceY-.044,wallBase+doorHeight*.46,.018,.014,.018,'#b9a878',1,'architecture.metal');
 builder.box(originX,originY,x,y-depth*.5-.06,baseZ+.082,width*.52,.11,.04,'#a8875a',1,'architecture.wood-planks');
 builder.box(originX,originY,x+width*.24,y+depth*.17,wallBase+wallHeight+.045,chimneyWidth,chimneyDepth,chimneyHeight,'#9e5f48',1,'architecture.brick');
 builder.clearTransform();
}
function windowWidth(width:number){return Math.max(.012,width*.05);}

function addVillage(builder:GeometryBuilder,x:number,y:number,color:string,baseZ:number,random:()=>number){
 const platformTop=baseZ;
 // Three readable cottages form a compact hamlet instead of one stacked block.
 cottage(builder,x,y,platformTop,0,.19,.215,.17,.205,.155,'#d47c4c',true,(random()-.5)*.34,color,'architecture.roof-tiles','architecture.cut-stone');
 cottage(builder,x,y,platformTop,-.155,-.085,.20,.16,.19,.145,'#c96a45',true,(random()-.5)*.34,color,'architecture.roof-shingles','architecture.rough-stone');
 cottage(builder,x,y,platformTop,.155,-.085,.20,.16,.20,.15,'#df9655',true,(random()-.5)*.34,color,'architecture.roof-shingles','architecture.cut-stone');
}

function addCity(builder:GeometryBuilder,x:number,y:number,color:string,baseZ:number,random:()=>number){
 const platformTop=baseZ;
 const shade=(amount:number)=>`#${new THREE.Color(color).multiplyScalar(amount).getHexString()}`;
 // A civic hall and three larger cottages give the city a distinct skyline.
 cottage(builder,x,y,platformTop,0,.105,.31,.245,.31,.235,'#d27849',true,(random()-.5)*.22,color,'architecture.roof-tiles','architecture.rough-stone');
 builder.box(x,y,0,.105,platformTop+.57,.105,.10,.13,'#a58f68');
 builder.box(x,y,0,.105,platformTop+.72,.13,.125,.025,shade(.92));
 cottage(builder,x,y,platformTop,-.205,-.18,.245,.19,.245,.17,'#cf6b45',true,(random()-.5)*.5,color);
 cottage(builder,x,y,platformTop,.205,-.18,.245,.19,.255,.18,'#df9655',true,(random()-.5)*.5,color);
 cottage(builder,x,y,platformTop,0,.345,.18,.15,.19,.145,'#c96a45',true,(random()-.5)*.34,color,'architecture.roof-shingles','architecture.cut-stone');
}

export function createBuildingPieceGeometry(level:1|2,color='#fff1ad',seed=42851,baseZ=0){
 const builder=new GeometryBuilder(),random=seededRandom(seed>>>0);if(level===2)addCity(builder,0,0,color,baseZ,random);else addVillage(builder,0,0,color,baseZ,random);return builder.geometry();
}

export function buildingVisualSeed(worldSeed:number,nodeId:string){let hash=(worldSeed^2166136261)>>>0;for(const character of nodeId)hash=Math.imul(hash^character.charCodeAt(0),16777619);return hash>>>0;}

export function createBuildingGeometry(world:WorldGraph,structures:Record<string,Structure>,players:PlayerColor[],placementOptions:TerrainPlacementOptions={}){
 const builder=new GeometryBuilder();let count=0;
 for(const structure of Object.values(structures)){
  const node=world.nodes[structure.nodeId];if(!node)continue;const color=players.find(player=>player.id===structure.ownerId)?.color??'#376db6',baseZ=buildingBaseHeight(world,node.id,structures,placementOptions,structure.level);
  const random=seededRandom(buildingVisualSeed(world.seed,node.id));if(structure.level===2)addCity(builder,node.x,node.y,color,baseZ,random);else addVillage(builder,node.x,node.y,color,baseZ,random);count++;
 }
 return count?builder.geometry(true):null;
}
