import * as THREE from 'three';
import {coastlineClearance,type NavigableWater,type NavigationPilot} from './navigation';
import {stepVessel} from './vesselMotion';
import type {VesselConfig} from './types';

/** Board-space inspection overlay, enabled with ?nauticalDebug=1. */
export function createNavigationDebug(water:NavigableWater,pilots:NavigationPilot[],config:VesselConfig){
 const group=new THREE.Group(),geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[],textures:THREE.Texture[]=[];group.name='Nautical navigation diagnostics';
 function line(points:THREE.Vector3[],color:string,loop=false){const geometry=new THREE.BufferGeometry().setFromPoints(points),material=new THREE.LineBasicMaterial({color,depthTest:false,transparent:true,opacity:.9}),object=loop?new THREE.LineLoop(geometry,material):new THREE.Line(geometry,material);geometries.push(geometry);materials.push(material);object.renderOrder=30;group.add(object);return object;}
 const at=(p:{x:number;y:number},z=.16)=>new THREE.Vector3(p.x,p.y,z);
 const shore:number[]=[],beach:number[]=[];for(const polygon of water.beach){const p=polygon.points;if(p.length<4)continue;shore.push(p[0]!.x,p[0]!.y,.15,p[1]!.x,p[1]!.y,.15);beach.push(p[2]!.x,p[2]!.y,.15,p[3]!.x,p[3]!.y,.15);}
 for(const [positions,color] of [[shore,'#ffab42'],[beach,'#70e9ff']] as const){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));const material=new THREE.LineBasicMaterial({color,depthTest:false});const object=new THREE.LineSegments(geometry,material);object.renderOrder=30;group.add(object);geometries.push(geometry);materials.push(material);}
 const entries=pilots.map(pilot=>{
  const route=line(pilot.route.waypoints.map(p=>at(p)), '#d89cff',true),hull=line(Array.from({length:5},()=>new THREE.Vector3()),'#fff36b'),velocity=line([new THREE.Vector3(),new THREE.Vector3()],'#60ff85'),desired=line([new THREE.Vector3(),new THREE.Vector3()],'#ff8eab'),arc=line(Array.from({length:31},()=>new THREE.Vector3()),'#ffb74d');
  const markerGeometry=new THREE.RingGeometry(.11,.14,20),markerMaterial=new THREE.MeshBasicMaterial({color:'#f19cff',depthTest:false,side:THREE.DoubleSide}),marker=new THREE.Mesh(markerGeometry,markerMaterial);group.add(marker);geometries.push(markerGeometry);materials.push(markerMaterial);
  const canvas=document.createElement('canvas');canvas.width=360;canvas.height=100;const context=canvas.getContext('2d')!,texture=new THREE.CanvasTexture(canvas),material=new THREE.SpriteMaterial({map:texture,depthTest:false,transparent:true}),label=new THREE.Sprite(material);label.scale.set(1.8,.5,1);group.add(label);textures.push(texture);materials.push(material);let lastLabel=-Infinity;
  return{pilot,route,hull,velocity,desired,arc,marker,context,texture,label,get lastLabel(){return lastLabel;},set lastLabel(value:number){lastLabel=value;}};
 });
 const update=(seconds:number,wind:number)=>{for(const item of entries){const {pilot}=item,m=pilot.motion,c=Math.cos(m.heading),s=Math.sin(m.heading),l=config.hullLength/2,w=config.hullWidth/2,corner=(a:number,b:number)=>at({x:m.x+c*a-s*b,y:m.y+s*a+c*b}),set=(object:THREE.Line,points:THREE.Vector3[])=>{const attr=object.geometry.getAttribute('position') as THREE.BufferAttribute;points.forEach((p,i)=>attr.setXYZ(i,p.x,p.y,p.z));attr.needsUpdate=true;object.geometry.computeBoundingSphere();};
  set(item.hull,[corner(l,w),corner(l,-w),corner(-l,-w),corner(-l,w),corner(l,w)]);set(item.velocity,[at(m),at({x:m.x+m.velocityX*4,y:m.y+m.velocityY*4})]);set(item.desired,[at(m),at({x:m.x+Math.cos(pilot.targetHeading)*.8,y:m.y+Math.sin(pilot.targetHeading)*.8})]);
  const forecast={...m},points=[at(forecast)];for(let i=0;i<30;i++){stepVessel(forecast,pilot.targetHeading,wind,.72,.05,config);stepVessel(forecast,pilot.targetHeading,wind,.72,.05,config);points.push(at(forecast));}set(item.arc,points);item.marker.position.copy(at(pilot.route.waypoints[pilot.routeIndex]!));item.label.position.set(m.x,m.y,.8);
  if(seconds-item.lastLabel>.5){const ctx=item.context;ctx.clearRect(0,0,360,100);ctx.fillStyle='rgba(20,28,38,.85)';ctx.fillRect(0,0,360,100);ctx.fillStyle='#fff';ctx.font='20px monospace';ctx.fillText(`${pilot.state}  coast ${coastlineClearance(water,m).toFixed(2)}`,8,26);ctx.fillText(`stuck ${pilot.recovery.stuckEvents}  recover ${Math.max(0,pilot.recovery.recoveryUntil-seconds).toFixed(1)}s`,8,55);ctx.fillText(`heading ${(pilot.targetHeading*180/Math.PI).toFixed(0)}°`,8,82);item.texture.needsUpdate=true;item.lastLabel=seconds;}
 }};
 return{group,update,dispose:()=>{for(const geometry of geometries)geometry.dispose();for(const material of materials)material.dispose();for(const texture of textures)texture.dispose();}};
}
