import {useEffect,useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {BuildingArt} from './BuildingArt';

function createCardDeck(){
 const deck=new THREE.Group();
 const edge=new THREE.MeshStandardMaterial({color:'#d7c59e',roughness:.9});
 const back=new THREE.MeshStandardMaterial({color:'#507f91',roughness:.8});
 const gold=new THREE.MeshStandardMaterial({color:'#d5ae62',roughness:.7});
 for(let i=0;i<3;i++){
  const card=new THREE.Group();card.position.set((i-1)*.10,0,i*.035);card.rotation.z=(i-1)*.10;
  card.add(new THREE.Mesh(new THREE.BoxGeometry(.66,.035,.94),edge));
  const face=new THREE.Mesh(new THREE.BoxGeometry(.63,.01,.91),back);face.position.y=.022;card.add(face);
  const emblem=new THREE.Mesh(new THREE.OctahedronGeometry(.15),gold);emblem.scale.set(1,.12,1.5);emblem.position.y=.035;card.add(emblem);
  deck.add(card);
 }
 return deck;
}

type PreviewKind='village'|'city'|'ship'|'card';
const thumbnails=new Map<string,Promise<string>>();
let thumbnailRenderer:THREE.WebGLRenderer|undefined;

function renderThumbnail(kind:PreviewKind,color:string,size:number,height:number,modelScale:number,modelUrl?:string){
 const key=JSON.stringify([kind,color,size,height,modelScale,modelUrl]);
 const cached=thumbnails.get(key);if(cached)return cached;
 const request=(async()=>{
  const model=kind==='card'&&!modelUrl?createCardDeck():(await new GLTFLoader().loadAsync(modelUrl??(kind==='ship'?'/assets/ships/hexland-sail-ship.glb?revision=1':`/assets/buildings/hexland-${kind}.glb`))).scene;
  const ownedGeometry=new Set<THREE.BufferGeometry>(),ownedMaterials=new Set<THREE.Material>();
  try{
   model.rotation.x=Math.PI/2;
   if(kind==='city'&&!modelUrl){const library=model.getObjectByName('City_Component_Library');if(library)library.visible=false;const composition=model.getObjectByName('City_Composition');if(composition)composition.visible=true;}
   model.traverse(object=>{if(!(object instanceof THREE.Mesh))return;ownedGeometry.add(object.geometry);
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
     ownedMaterials.add(material);
     if(/owner[_ ]roof/i.test(material.name)&&'color' in material)(material as THREE.MeshStandardMaterial).color.set(color);
    }
   });
   model.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(model),dimensions=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
   const extent=Math.max(dimensions.x,dimensions.y,dimensions.z)||1;
   model.scale.setScalar(modelScale/extent);model.position.copy(center).multiplyScalar(-modelScale/extent);
   const renderer=thumbnailRenderer??=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
   renderer.setPixelRatio(1);renderer.setSize(size*2,height*2,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0,0);
   const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,size/height,.01,100);
   camera.up.set(0,0,1);camera.position.set(1.6,-2.2,1.6);camera.lookAt(0,0,0);
   scene.add(new THREE.HemisphereLight(0xfff4dc,0x6d604b,2.1));
   const keyLight=new THREE.DirectionalLight(0xfff1d7,2.5);keyLight.position.set(-3,-4,7);scene.add(keyLight);
   const fill=new THREE.DirectionalLight(0xb4d4ff,.75);fill.position.set(4,2,3);scene.add(fill);scene.add(model);
   renderer.render(scene,camera);
   const result=renderer.domElement.toDataURL('image/png');scene.remove(model);return result;
  }finally{for(const geometry of ownedGeometry)geometry.dispose();for(const material of ownedMaterials)material.dispose();}
 })();
 thumbnails.set(key,request);void request.catch(()=>thumbnails.delete(key));return request;
}

/** Cache actual model renders so a full build drawer uses one WebGL context. */
export function BuildingModelPreview({kind,color,size=148,height=126,pastureBackground=false,modelScale=1.35,modelUrl}:{kind:PreviewKind;color:string;size?:number;height?:number;pastureBackground?:boolean;modelScale?:number;modelUrl?:string}){
 const [image,setImage]=useState<string|null>(null);
 useEffect(()=>{
  let active=true;setImage(null);
  void renderThumbnail(kind,color,size,height,modelScale,modelUrl).then(result=>{if(active)setImage(result);}).catch(()=>{});
  return()=>{active=false;};
 },[kind,color,size,height,modelScale,modelUrl]);
 return <div className={`building-model-preview building-model-preview-${kind} model-viewport ${pastureBackground?'model-viewport-pasture':''}`} style={{width:size,height,flex:'none'}} aria-hidden="true">
  {image?<img src={image} alt="" style={{width:'100%',height:'100%',objectFit:'contain'}}/>:<span className="model-viewport-fallback">{kind==='ship'||kind==='card'?<span>{kind==='ship'?'⛵':'▤'}</span>:<BuildingArt kind={kind==='village'?'settlement':'city'} size={Math.round(Math.min(size,height)*.72)}/>}</span>}
 </div>;
}
