import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {legalActions,type GameState} from '@hexlands/engine';
import type {WorldConnection,WorldNode} from '@hexlands/world';
import {TERRAIN_INFO} from '@hexlands/content';
import {pickConnectionAt,pickNodeAt,type ScreenConnection,type ScreenNode,type ScreenPoint} from './picking';

type Mode='inspect'|'road'|'settlement'|'upgrade';
type SpatialPick={kind:'node'|'connection';id:string};
type Pick=SpatialPick|{kind:'tile';id:string};
type View={x:number;y:number;zoom:number};

export function WorldView({state,mode,onPick,onHover}:{state:GameState;mode:Mode;onPick:(kind:Pick['kind'],id:string)=>void;onHover?:(target:(SpatialPick&{legal:boolean})|null)=>void}) {
 const host=useRef<HTMLDivElement>(null),pickRef=useRef(onPick),hoverRef=useRef(onHover),viewRef=useRef<View|null>(null);
 pickRef.current=onPick;hoverRef.current=onHover;
 useEffect(()=>{
  const root=host.current;if(!root)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#5797b3');
  const camera=new THREE.OrthographicCamera(-11,11,8,-8,.1,100),savedView=viewRef.current;
  camera.position.set(savedView?.x??0,savedView?.y??0,30);camera.zoom=savedView?.zoom??(state.world.radius===2?1.4:state.world.radius===3?1.15:.85);camera.lookAt(camera.position.x,camera.position.y,0);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(root.clientWidth,root.clientHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;root.appendChild(renderer.domElement);scene.add(new THREE.AmbientLight(0xffffff,2));
  const tileMeshes:THREE.Object3D[]=[],targetObjects=new Map<string,THREE.Object3D>(),materials:THREE.Material[]=[],geometries:THREE.BufferGeometry[]=[],textures:THREE.Texture[]=[];
  const mat=(color:string)=>{const material=new THREE.MeshStandardMaterial({color,roughness:.94});materials.push(material);return material;};
  const hexShape=new THREE.Shape();for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a),y=Math.sin(a);i===0?hexShape.moveTo(x,y):hexShape.lineTo(x,y);}hexShape.closePath();
  for(const tile of Object.values(state.world.tiles)){
   const pos={x:1.5*tile.q,y:Math.sqrt(3)*(tile.r+tile.q/2)},geometry=new THREE.ShapeGeometry(hexShape),mesh=new THREE.Mesh(geometry,mat(TERRAIN_INFO[tile.terrainId].color));geometries.push(geometry);mesh.scale.set(.99,.99,1);mesh.position.set(pos.x,pos.y,0);mesh.userData={kind:'tile',id:tile.id};mesh.material.side=THREE.DoubleSide;scene.add(mesh);tileMeshes.push(mesh);
   const group=new THREE.Group();group.position.set(pos.x,pos.y,.15);
   if(tile.terrainId==='forest')for(const [dx,dy,s] of [[-.35,.18,.36],[.32,.25,.3],[0,-.23,.42]] as number[][]){const treeGeometry=new THREE.ConeGeometry(s*.48,s,5),tree=new THREE.Mesh(treeGeometry,mat('#426d3d'));geometries.push(treeGeometry);tree.position.set(dx,dy+s*.42,0);group.add(tree);}
   if(tile.terrainId==='mountain')for(const [dx,dy,s] of [[-.25,0,.45],[.25,.15,.55]] as number[][]){const mountainGeometry=new THREE.ConeGeometry(s*.55,s,6),mountain=new THREE.Mesh(mountainGeometry,mat('#6c7783'));geometries.push(mountainGeometry);mountain.position.set(dx,dy+s*.3,0);group.add(mountain);}
   if(tile.terrainId==='farmland')for(let y=-.35;y<=.35;y+=.22){const rowGeometry=new THREE.BoxGeometry(1.15,.035,.03),row=new THREE.Mesh(rowGeometry,mat('#b89445'));geometries.push(rowGeometry);row.position.set(0,y,.02);group.add(row);}
   if(tile.terrainId==='clay'){const moundGeometry=new THREE.SphereGeometry(.4,8,5),mound=new THREE.Mesh(moundGeometry,mat('#a56649'));geometries.push(moundGeometry);mound.scale.set(1.2,.65,.3);mound.position.set(0,-.08,0);group.add(mound);}
   if(tile.terrainId==='pasture')for(const x of [-.3,.15,.38]){const sheepGeometry=new THREE.SphereGeometry(.17,7,5),sheep=new THREE.Mesh(sheepGeometry,mat('#f0ead7'));geometries.push(sheepGeometry);sheep.position.set(x,0,.04);group.add(sheep);}
   if(tile.terrainId==='lake'){const waveGeometry=new THREE.TorusGeometry(.4,.035,5,24),wave=new THREE.Mesh(waveGeometry,mat('#d3eff0'));geometries.push(waveGeometry);wave.position.set(0,0,.04);group.add(wave);}
   scene.add(group);
   const badgeGeometry=new THREE.CircleGeometry(.25,24),badge=new THREE.Mesh(badgeGeometry,mat('#f4e8c9'));geometries.push(badgeGeometry);badge.position.set(pos.x,pos.y-.48,.35);scene.add(badge);
   const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#403626';ctx.font='bold 62px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(tile.deposits[0].productivity),64,64);const texture=new THREE.CanvasTexture(canvas);textures.push(texture);const number=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true}));materials.push(number.material);number.scale.set(.35,.35,1);number.position.set(pos.x,pos.y-.48,.5);scene.add(number);
  }
  for(const road of Object.values(state.roads)){const connection=state.world.connections[road.connectionId];if(!connection)continue;const a=state.world.nodes[connection.fromNodeId],b=state.world.nodes[connection.toNodeId];if(!a||!b)continue;const length=Math.hypot(b.x-a.x,b.y-a.y),angle=Math.atan2(b.y-a.y,b.x-a.x),ownerColor=state.players.find(p=>p.id===road.ownerId)?.color??'#66513a';const plankGeometry=new THREE.BoxGeometry(length+.06,.14,.08),plank=new THREE.Mesh(plankGeometry,mat('#54412e'));geometries.push(plankGeometry);plank.position.set((a.x+b.x)/2,(a.y+b.y)/2,.55);plank.rotation.z=angle;scene.add(plank);const roadGeometry=new THREE.BoxGeometry(length-.04,.07,.09),roadMesh=new THREE.Mesh(roadGeometry,mat(ownerColor));geometries.push(roadGeometry);roadMesh.position.set((a.x+b.x)/2,(a.y+b.y)/2,.61);roadMesh.rotation.z=angle;scene.add(roadMesh);}
  for(const structure of Object.values(state.structures)){const n=state.world.nodes[structure.nodeId];if(!n)continue;const color=state.players.find(p=>p.id===structure.ownerId)?.color??'#376db6',baseGeometry=new THREE.CylinderGeometry(.19,.24,.09,6),base=new THREE.Mesh(baseGeometry,mat(color));geometries.push(baseGeometry);base.rotation.x=Math.PI/2;base.position.set(n.x,n.y,.7);scene.add(base);const house=new THREE.Group(),bodyGeometry=new THREE.BoxGeometry(.28,.25,.26),body=new THREE.Mesh(bodyGeometry,mat('#f4e5c3'));geometries.push(bodyGeometry);body.position.z=.88;house.add(body);const roofGeometry=new THREE.ConeGeometry(.24,.21,4),roof=new THREE.Mesh(roofGeometry,mat(color));geometries.push(roofGeometry);roof.position.set(0,.18,.9);roof.rotation.z=Math.PI/4;house.add(roof);house.position.set(n.x,n.y,0);scene.add(house);if(structure.level===2){const crownGeometry=new THREE.ConeGeometry(.36,.3,5),crown=new THREE.Mesh(crownGeometry,mat('#c99f43'));geometries.push(crownGeometry);crown.position.set(n.x,n.y,.93);scene.add(crown);}}
  const availableActions=legalActions(state),legalConnections=new Set(availableActions.filter(a=>a.type==='buildRoad').map(a=>a.type==='buildRoad'?a.connectionId:'')),legalNodes=new Set(availableActions.flatMap(a=>a.type==='buildSettlement'||a.type==='upgrade'?[a.nodeId]:[]));
  const previewMaterial=(color:string,dashed=false)=>{const material=dashed?new THREE.LineDashedMaterial({color,dashSize:.12,gapSize:.08,transparent:true,opacity:.9}):new THREE.MeshBasicMaterial({color,transparent:true,opacity:.65});materials.push(material);return material;};
  if(mode==='road')for(const connection of Object.values(state.world.connections).filter(c=>legalConnections.has(c.id))){const a=state.world.nodes[connection.fromNodeId],b=state.world.nodes[connection.toNodeId];if(!a||!b)continue;const geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x,a.y,.68),new THREE.Vector3(b.x,b.y,.68)]),line=new THREE.Line(geometry,previewMaterial('#fff4bd',true));geometries.push(geometry);line.computeLineDistances();line.userData={kind:'connection',id:connection.id};scene.add(line);targetObjects.set(`connection:${connection.id}`,line);}
  if(mode==='settlement'||mode==='upgrade')for(const node of Object.values(state.world.nodes).filter(n=>legalNodes.has(n.id))){const geometry=new THREE.CircleGeometry(.15,20),marker=new THREE.Mesh(geometry,previewMaterial('#fff1ad'));geometries.push(geometry);marker.position.set(node.x,node.y,.8);marker.userData={kind:'node',id:node.id};scene.add(marker);targetObjects.set(`node:${node.id}`,marker);}
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let hoveredKey:string|null=null;
  const screen=(x:number,y:number,z=0):ScreenPoint=>{const projected=new THREE.Vector3(x,y,z).project(camera),rect=renderer.domElement.getBoundingClientRect();return{x:(projected.x+1)*rect.width/2,y:(1-projected.y)*rect.height/2};};
  let screenNodes:ScreenNode[]=[],screenConnections:ScreenConnection[]=[];
  const refreshProjections=()=>{screenNodes=Object.values(state.world.nodes).map(n=>({id:n.id,point:screen(n.x,n.y,.8)}));screenConnections=Object.values(state.world.connections).map(c=>({id:c.id,from:screen(state.world.nodes[c.fromNodeId].x,state.world.nodes[c.fromNodeId].y,.68),to:screen(state.world.nodes[c.toNodeId].x,state.world.nodes[c.toNodeId].y,.68)}));};
  refreshProjections();
  const targetAt=(point:ScreenPoint):SpatialPick|null=>{
   if(mode==='road'){const id=pickConnectionAt(point,screenConnections);return id?{kind:'connection',id}:null;}
   if(mode==='settlement'||mode==='upgrade'){const id=pickNodeAt(point,screenNodes);return id?{kind:'node',id}:null;}
   const node=pickNodeAt(point,screenNodes,8);if(node)return{kind:'node',id:node};const connection=pickConnectionAt(point,screenConnections,6);return connection?{kind:'connection',id:connection}:null;
  };
  const updateHover=(target:SpatialPick|null)=>{
   if(hoveredKey){const previous=targetObjects.get(hoveredKey);if(previous){const material=previous instanceof THREE.Line?previous.material as THREE.LineDashedMaterial:(previous as THREE.Mesh).material as THREE.MeshBasicMaterial;material.color.set(previous instanceof THREE.Line?'#fff4bd':'#fff1ad');if(previous instanceof THREE.Mesh)previous.scale.setScalar(1);}}
   hoveredKey=null;
   if(target){const legal=target.kind==='connection'?legalConnections.has(target.id):target.kind==='node'&&legalNodes.has(target.id);const key=`${target.kind}:${target.id}`,object=targetObjects.get(key);if(object){hoveredKey=key;const material=object instanceof THREE.Line?object.material as THREE.LineDashedMaterial:(object as THREE.Mesh).material as THREE.MeshBasicMaterial;material.color.set('#ffe072');if(target.kind==='node')object.scale.setScalar(legal?1.65:1.35);}}
   hoverRef.current?.(target?{...target,legal:target.kind==='connection'?legalConnections.has(target.id):target.kind==='node'&&legalNodes.has(target.id)}:null);
  };
  const move=(event:PointerEvent)=>{if(drag)return;const rect=renderer.domElement.getBoundingClientRect(),point={x:event.clientX-rect.left,y:event.clientY-rect.top};updateHover(targetAt(point));};
  const click=(event:PointerEvent)=>{
   if(event.button!==0||drag)return;const rect=renderer.domElement.getBoundingClientRect(),point={x:event.clientX-rect.left,y:event.clientY-rect.top},target=targetAt(point);
   if(target){pickRef.current(target.kind,target.id);return;}
   pointer.set(point.x/rect.width*2-1,-point.y/rect.height*2+1);raycaster.setFromCamera(pointer,camera);const tile=raycaster.intersectObjects(tileMeshes,false)[0]?.object;if(tile?.userData.kind==='tile')pickRef.current('tile',tile.userData.id);
  };
  renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerleave',()=>updateHover(null));renderer.domElement.addEventListener('pointerdown',click);
  const rememberView=()=>{viewRef.current={x:camera.position.x,y:camera.position.y,zoom:camera.zoom};refreshProjections();};
  const wheel=(event:WheelEvent)=>{camera.zoom=THREE.MathUtils.clamp(camera.zoom*(event.deltaY<0?1.1:.9),.65,2.5);camera.updateProjectionMatrix();rememberView();};root.addEventListener('wheel',wheel,{passive:true});
  const keys=(event:KeyboardEvent)=>{if(event.key==='+'||event.key==='=')camera.zoom=THREE.MathUtils.clamp(camera.zoom*1.12,.65,2.5);if(event.key==='-')camera.zoom=THREE.MathUtils.clamp(camera.zoom/1.12,.65,2.5);if(event.key==='Home'){camera.position.set(0,0,30);camera.zoom=state.world.radius===2?1.4:state.world.radius===3?1.15:.85;}camera.updateProjectionMatrix();rememberView();};window.addEventListener('keydown',keys);
  let drag=false,lastX=0,lastY=0;renderer.domElement.addEventListener('pointerdown',event=>{if(event.button===2){drag=true;lastX=event.clientX;lastY=event.clientY;}});renderer.domElement.addEventListener('pointermove',event=>{if(drag){camera.position.x-=(event.clientX-lastX)*17/(renderer.domElement.clientHeight*camera.zoom);camera.position.y+=(event.clientY-lastY)*17/(renderer.domElement.clientHeight*camera.zoom);lastX=event.clientX;lastY=event.clientY;rememberView();}});renderer.domElement.addEventListener('pointerup',()=>{drag=false;});renderer.domElement.addEventListener('pointercancel',()=>{drag=false;});renderer.domElement.addEventListener('contextmenu',event=>event.preventDefault());
  const resize=()=>{const width=root.clientWidth,height=root.clientHeight,aspect=width/height;camera.left=-8.5*aspect;camera.right=8.5*aspect;camera.top=8.5;camera.bottom=-8.5;camera.updateProjectionMatrix();renderer.setSize(width,height);refreshProjections();};const observer=new ResizeObserver(resize);observer.observe(root);resize();let frame=0;const draw=()=>{frame=requestAnimationFrame(draw);renderer.render(scene,camera);};draw();
  return()=>{rememberView();cancelAnimationFrame(frame);observer.disconnect();root.removeEventListener('wheel',wheel);window.removeEventListener('keydown',keys);renderer.domElement.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('pointerdown',click);renderer.dispose();for(const geometry of geometries)geometry.dispose();for(const material of materials)material.dispose();for(const texture of textures)texture.dispose();root.removeChild(renderer.domElement);};
 },[state,mode]);
 return <div className="world-view" ref={host} aria-label="Interactive hex world"/>;
}
