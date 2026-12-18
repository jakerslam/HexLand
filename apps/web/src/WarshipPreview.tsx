import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {createWarshipModel} from '@hexlands/renderer';

export function WarshipPreview({thumbnail=false}:{thumbnail?:boolean}){
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,50),model=createWarshipModel();
  camera.up.set(0,0,1);camera.position.set(2,-2.5,2.1);camera.lookAt(0,0,.28);scene.add(model.group);
  scene.add(new THREE.HemisphereLight(0xffefd6,0x777e94,2.1));
  const sun=new THREE.DirectionalLight(0xffe6bb,2.5);sun.position.set(-3,-4,6);scene.add(sun);
  const waterGeo=new THREE.CircleGeometry(1.35,64),waterMat=new THREE.MeshStandardMaterial({color:'#438ca8',roughness:.55});
  const water=new THREE.Mesh(waterGeo,waterMat);water.position.z=-.11;scene.add(water);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);const aspect=w/h;camera.left=-1.65*aspect;camera.right=1.65*aspect;camera.top=1.65;camera.bottom=-1.65;camera.updateProjectionMatrix();renderer.render(scene,camera);};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let dragging=false,lastX=0;
  const down=(e:PointerEvent)=>{dragging=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);};
  const move=(e:PointerEvent)=>{if(!dragging)return;model.group.rotation.z+=(e.clientX-lastX)*.012;lastX=e.clientX;renderer.render(scene,camera);};
  const up=()=>{dragging=false;};
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up);
  return()=>{observer.disconnect();model.dispose();waterGeo.dispose();waterMat.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
 },[]);
 return <div ref={host} style={{width:thumbnail?64:'100%',height:thumbnail?60:'100%',minHeight:thumbnail?0:240,flex:'none',overflow:'hidden',touchAction:'none'}} aria-label="Warship model preview. Drag to rotate." role="img"/>;
}
