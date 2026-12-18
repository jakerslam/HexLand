import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {BuildingArt} from './BuildingArt';
import {useCompactPreview} from './useCompactPreview';

/** Small, static render of the same GLB used by the board renderer. */
function DesktopBuildingModelPreview({kind,color,size=148,height=126,pastureBackground=false,modelScale=1.35,modelUrl}:{kind:'village'|'city'|'ship';color:string;size?:number;height?:number;pastureBackground?:boolean;modelScale?:number;modelUrl?:string}){
 const host=useRef<HTMLDivElement>(null);
 const[status,setStatus]=useState<'loading'|'ready'|'fallback'>('loading');
 useEffect(()=>{
  const element=host.current;if(!element)return;
  setStatus('loading');
  let disposed=false,model:THREE.Group|undefined;
  const width=size,renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(width,height,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x000000,0);element.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,width/height,.01,100);camera.up.set(0,0,1);camera.position.set(1.6,-2.2,1.6);scene.add(new THREE.HemisphereLight(0xfff4dc,0x6d604b,2.1));const key=new THREE.DirectionalLight(0xfff1d7,2.5);key.position.set(-3,-4,7);scene.add(key);const fill=new THREE.DirectionalLight(0xb4d4ff,.75);fill.position.set(4,2,3);scene.add(fill);
  const loader=new GLTFLoader();loader.load(modelUrl??(kind==='ship'?'/assets/ships/hexland-sail-ship.glb?revision=1':`/assets/buildings/hexland-${kind}.glb`),gltf=>{
   if(disposed){gltf.scene.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();for(const material of Array.isArray(object.material)?object.material:[object.material])material.dispose();}});return;}model=gltf.scene;model.rotation.x=Math.PI/2;
   if(kind==='city'&&!modelUrl){const library=model.getObjectByName('City_Component_Library');if(library)library.visible=false;const composition=model.getObjectByName('City_Composition');if(composition)composition.visible=true;}
   model.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=false;object.receiveShadow=false;const recolor=(source:THREE.Material)=>{const material=source;if(/owner[_ ]roof/i.test(source.name)&&'color' in material)(material as THREE.MeshStandardMaterial).color.set(color);return material;};object.material=Array.isArray(object.material)?object.material.map(recolor):recolor(object.material);}});
   model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),modelSize=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),extent=Math.max(modelSize.x,modelSize.y,modelSize.z)||1;model.scale.setScalar(modelScale/extent);model.position.set(-center.x*model.scale.x,-center.y*model.scale.y,-center.z*model.scale.z);scene.add(model);camera.lookAt(0,0,0);camera.updateProjectionMatrix();renderer.render(scene,camera);setStatus('ready');
  },()=>{if(!disposed)setStatus('fallback');});
  return()=>{disposed=true;renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();if(model)model.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();for(const material of Array.isArray(object.material)?object.material:[object.material])material.dispose();}});};
 },[kind,color,size,height,modelScale,modelUrl]);
 return <div className={`building-model-preview building-model-preview-${kind} model-viewport ${pastureBackground?'model-viewport-pasture':''} ${status==='loading'?'model-viewport-loading':''}`} style={{width:size,height,flex:'none'} as React.CSSProperties} ref={host} aria-hidden="true">{status!=='ready'&&<span className="model-viewport-fallback">{kind==='ship'?<span className="ship-preview-fallback">⛵</span>:<BuildingArt kind={kind==='village'?'settlement':'city'} size={Math.round(Math.min(size,height)*.72)}/>}</span>}{status==='loading'&&<span className="model-viewport-spinner"/>}</div>;
}

export function BuildingModelPreview(props:Parameters<typeof DesktopBuildingModelPreview>[0]){
 const compact=useCompactPreview();
 if(!compact)return <DesktopBuildingModelPreview {...props}/>;
 const {kind,size=148,height=126}=props;
 return <div className="building-model-preview model-viewport" style={{width:size,height,flex:'none'}} aria-hidden="true"><BuildingArt kind={kind==='village'?'settlement':kind==='ship'?'road':'city'} size={Math.round(Math.min(size,height)*.72)}/></div>;
}
