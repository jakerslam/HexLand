import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {generateWorld} from '@hexlands/world';
import {createRoadGeometry,ROAD_ART,type RoadProfileId} from '@hexlands/renderer';
import {BuildingArt} from './BuildingArt';
import {useCompactPreview} from './useCompactPreview';

const previewWorld=generateWorld(17,0,{terrainCounts:{pasture:1},productivityWeights:{5:1}});
const previewConnection=Object.values(previewWorld.connections).find(edge=>edge.kind==='perimeter')!;

/** Render the same cobblestone geometry used for placed roads. */
function DesktopRoadModelPreview({color,profile='cobblestone'}:{color:string;profile?:RoadProfileId}){
 const host=useRef<HTMLDivElement>(null),[ready,setReady]=useState(false);
 useEffect(()=>{
  const element=host.current;if(!element)return;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{setReady(false);return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(64,60,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0,0);element.appendChild(renderer.domElement);
  const road={id:'preview',connectionId:previewConnection.id,ownerId:'preview'};
  const geometry=createRoadGeometry(previewWorld,{[road.id]:road},[{id:'preview',color}],ROAD_ART.width,{}, {},{[road.id]:road},true,profile);
  if(!geometry){renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();return;}
  const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,roughness:.9});
  const scene=new THREE.Scene(),mesh=new THREE.Mesh(geometry,material);scene.add(mesh);
  geometry.computeBoundingBox();const center=geometry.boundingBox!.getCenter(new THREE.Vector3());mesh.position.copy(center).multiplyScalar(-1);
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,100);camera.up.set(0,0,1);camera.position.set(1.3,-1.8,2.1);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  // Fit the projected road, including its shoulders, to the preview viewport.
  const positions=geometry.getAttribute('position'),point=new THREE.Vector3();let halfX=0,halfY=0;
  for(let i=0;i<positions.count;i++){point.fromBufferAttribute(positions,i).sub(center).applyMatrix4(camera.matrixWorldInverse);halfX=Math.max(halfX,Math.abs(point.x));halfY=Math.max(halfY,Math.abs(point.y));}
  const aspect=64/60,halfHeight=Math.max(halfY,halfX/aspect)*1.12;
  camera.left=-halfHeight*aspect;camera.right=halfHeight*aspect;camera.top=halfHeight;camera.bottom=-halfHeight;camera.updateProjectionMatrix();
  scene.add(new THREE.HemisphereLight(0xfff4dc,0x6d604b,2.1));
  const light=new THREE.DirectionalLight(0xfff1d7,2.5);light.position.set(-3,-4,7);scene.add(light);
  renderer.render(scene,camera);setReady(true);
  return()=>{geometry.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
 },[color,profile]);
 return <div ref={host} className="building-model-preview building-model-preview-road model-viewport" style={{width:64,height:60,flex:'none'}} aria-hidden="true">{!ready&&<span className="model-viewport-fallback"><BuildingArt kind="road" size={42}/></span>}</div>;
}

export function RoadModelPreview(props:Parameters<typeof DesktopRoadModelPreview>[0]){
 const compact=useCompactPreview();
 return compact?<div className="building-model-preview model-viewport" style={{width:64,height:60,flex:'none'}} aria-hidden="true"><BuildingArt kind="road" size={42}/></div>:<DesktopRoadModelPreview {...props}/>;
}
