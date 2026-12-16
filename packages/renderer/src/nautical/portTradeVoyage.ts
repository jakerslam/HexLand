import * as THREE from 'three';

/** One visual trading voyage, followed by an incoming replacement ship. */
export function samplePortTradeVoyage(elapsedMs:number,home:THREE.Vector3,edge:THREE.Vector3,control:THREE.Vector3,dockedRotation:number){
 const phase=Math.max(0,elapsedMs)/2600,returning=phase>=1;
 const t=Math.min(1,returning?phase-1:phase),p=returning?1-t:t,u=1-p;
 const position=home.clone().multiplyScalar(u*u).addScaledVector(control,2*u*p).addScaledVector(edge,p*p);
 const direction=returning?-1:1;
 const dx=direction*(2*u*(control.x-home.x)+2*p*(edge.x-control.x));
 const dy=direction*(2*u*(control.y-home.y)+2*p*(edge.y-control.y));
 const travelRotation=Math.atan2(dy,dx)+Math.PI/2;
 const turn=returning?THREE.MathUtils.smoothstep(t,.75,1):1-THREE.MathUtils.smoothstep(t,0,.2);
 const rotation=travelRotation+Math.atan2(Math.sin(dockedRotation-travelRotation),Math.cos(dockedRotation-travelRotation))*turn;
 const opacity=returning?THREE.MathUtils.smoothstep(t,0,.3):1-THREE.MathUtils.smoothstep(t,.7,1);
 return {position,rotation,opacity,done:phase>=2};
}
