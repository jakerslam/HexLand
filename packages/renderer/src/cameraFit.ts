import * as THREE from 'three';
import type {WorldGraph} from '@hexlands/world';

/** Keep world units equally sized on both screen axes at every viewport size. */
export function setOrthographicViewport(camera:THREE.OrthographicCamera,width:number,height:number,shift=0){
 const aspect=Math.max(1,width)/Math.max(1,height);
 camera.left=-8.5*aspect-shift;
 camera.right=8.5*aspect-shift;
 camera.top=8.5;
 camera.bottom=-8.5;
}

/** Fit playable land and unexplored hexes, excluding the decorative open-ocean border. */
export function fittedWorldView(world:WorldGraph,width:number,height:number,tiltDegrees:number,rotationDegrees:number,hiddenTileIds:readonly string[]=[],focusTileIds?:readonly string[]){
 const aspect=Math.max(.25,width/Math.max(1,height)),camera=new THREE.OrthographicCamera(-8.5*aspect,8.5*aspect,8.5,-8.5,.1,100),hidden=new Set(hiddenTileIds),allTiles=Object.values(world.tiles),requested=focusTileIds?new Set(focusTileIds):null,focusTiles=requested?allTiles.filter(tile=>requested.has(tile.id)):world.oceanTiles?allTiles.filter(tile=>tile.terrainId!=='lake'||hidden.has(tile.id)):allTiles,centers=(focusTiles.length?focusTiles:allTiles).map(tile=>({tile,x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)}));
 if(!centers.length)return{x:0,y:0,zoom:1};
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const center of centers)for(let i=0;i<6;i++){const angle=i*Math.PI/3,x=center.x+Math.cos(angle)*1.08,y=center.y+Math.sin(angle)*1.08;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 const x=(minX+maxX)/2,y=(minY+maxY)/2,rotation=THREE.MathUtils.degToRad(rotationDegrees),tilt=THREE.MathUtils.degToRad(tiltDegrees),distance=30;if(tiltDegrees<.5){camera.up.set(0,1,0);camera.position.set(x,y,distance);}else{camera.up.set(0,0,1);camera.position.set(x+Math.sin(rotation)*Math.sin(tilt)*distance,y-Math.cos(rotation)*Math.sin(tilt)*distance,Math.cos(tilt)*distance);}camera.lookAt(x,y,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 let extentX=0,extentY=0;const include=(px:number,py:number,z:number)=>{const point=new THREE.Vector3(px,py,z).project(camera);extentX=Math.max(extentX,Math.abs(point.x));extentY=Math.max(extentY,Math.abs(point.y));};
 for(const center of centers){for(let i=0;i<6;i++){const angle=i*Math.PI/3;include(center.x+Math.cos(angle)*1.08,center.y+Math.sin(angle)*1.08,0);}include(center.x,center.y,center.tile.terrainId==='mountain'?2.45:center.tile.terrainId==='forest'?2.05:1.55);if(center.tile.terrainId==='mountain')for(let i=0;i<6;i++){const angle=i*Math.PI/3;include(center.x+Math.cos(angle)*.62,center.y+Math.sin(angle)*.62,2.2);}}
 const focusIds=new Set(centers.map(center=>center.tile.id));
 for(const node of Object.values(world.nodes))if(node.adjacentTileIds.some(id=>focusIds.has(id)))include(node.x,node.y,1.55);
 const portraitLayout=width<=900&&height>width,fitHorizontal=portraitLayout ? .96 : .97,fitVertical=portraitLayout ? .92 : .94,zoom=THREE.MathUtils.clamp(Math.min(fitHorizontal/Math.max(.01,extentX),fitVertical/Math.max(.01,extentY)),.32,2.5);

 return{x,y,zoom};
}


export type MapBounds={minX:number;maxX:number;minY:number;maxY:number};

/** Bounds of visible land and unexplored hexes, including their coastlines. */
export function playableMapBounds(world:WorldGraph,hiddenTileIds:readonly string[]=[]):MapBounds{
 const hidden=new Set(hiddenTileIds),all=Object.values(world.tiles);
 const visible=world.oceanTiles?all.filter(t=>t.terrainId!=='lake'||hidden.has(t.id)):all;
 const tiles=visible.length?visible:all;
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const tile of tiles){
  const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2);
  minX=Math.min(minX,x-1.08);maxX=Math.max(maxX,x+1.08);
  minY=Math.min(minY,y-Math.sqrt(3)/2*1.08);maxY=Math.max(maxY,y+Math.sqrt(3)/2*1.08);
 }
 return tiles.length?{minX,maxX,minY,maxY}:{minX:0,maxX:0,minY:0,maxY:0};
}

/** Keep the viewport on the board, with a small margin around its coast. */
export function clampMapTarget(target:{x:number;y:number},bounds:MapBounds,halfWidth:number,halfHeight:number,tilt:number,rotation:number,padding=1){
 const topDown=tilt<Math.PI/360,angle=topDown?0:rotation,cos=Math.cos(angle),sin=Math.sin(angle);
 const groundHeight=halfHeight/Math.max(.25,Math.cos(tilt));
 const extentX=Math.abs(cos)*halfWidth+Math.abs(sin)*groundHeight;
 const extentY=Math.abs(sin)*halfWidth+Math.abs(cos)*groundHeight;
 const limit=(value:number,min:number,max:number,extent:number)=>{
  const low=min-padding+extent,high=max+padding-extent;
  return low>high?(min+max)/2:THREE.MathUtils.clamp(value,low,high);
 };
 return{x:limit(target.x,bounds.minX,bounds.maxX,extentX),y:limit(target.y,bounds.minY,bounds.maxY,extentY)};
}
