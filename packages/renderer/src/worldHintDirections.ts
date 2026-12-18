import * as THREE from 'three';

export type HintBounds={x:number;y:number;radiusX:number;radiusY:number};
export type EdgeDirection={x:number;y:number;angle:number;edge:'left'|'right'|'top'|'bottom'};

/** Find the clipped edge of a projected hint ring and place its arrow safely inside. */
export function hintEdgeDirection(bounds:HintBounds,width:number,height:number,margin=32):EdgeDirection|null{
 if(width<margin*2||height<margin*2)return null;
 const {x,y,radiusX,radiusY}=bounds;
 if(![x,y,radiusX,radiusY,width,height].every(Number.isFinite))return null;
 const edges=[
  {edge:'left' as const,amount:radiusX-x},
  {edge:'right' as const,amount:x+radiusX-width},
  {edge:'top' as const,amount:radiusY-y},
  {edge:'bottom' as const,amount:y+radiusY-height}
 ];
 const clipped=edges.reduce((a,b)=>b.amount>a.amount?b:a);
 if(clipped.amount<=0)return null;
 const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
 let px=clamp(x,margin,width-margin),py=clamp(y,margin,height-margin);
 if(clipped.edge==='left')px=margin;
 if(clipped.edge==='right')px=width-margin;
 if(clipped.edge==='top')py=margin;
 if(clipped.edge==='bottom')py=height-margin;
 let dx=x-px,dy=y-py;
 const outward=clipped.edge==='left'?-dx:clipped.edge==='right'?dx:clipped.edge==='top'?-dy:dy;
 // A partly clipped ring can have its center on the inner side of the arrow.
 if(outward<=0){dx=clipped.edge==='left'?-1:clipped.edge==='right'?1:0;dy=clipped.edge==='top'?-1:clipped.edge==='bottom'?1:0;}
 return {x:px,y:py,angle:Math.atan2(dy,dx)*180/Math.PI,edge:clipped.edge};
}

const arrowSvg=`<svg viewBox="0 0 52 36" width="52" height="36" aria-hidden="true">
 <path d="M3 12h23V5l22 15-22 14v-8H3z" fill="#785018" stroke="#573610" stroke-width="2" stroke-linejoin="round"/>
 <path d="M3 8h23V2l22 15-22 13v-8H3z" fill="#ffc83e" stroke="#765013" stroke-width="2" stroke-linejoin="round"/>
 <path d="M5 9h23V5l16 11-18-6H5z" fill="#fff1a0"/>
 <path d="M5 20h22v6l17-9-18 12v-7H5z" fill="#d48b18"/>
</svg>`;

/** DOM overlay keeps arrows crisp and independent of the scene's lighting. */
export class WorldHintDirectionLayer{
 private readonly nodes=new Map<string,HTMLDivElement>();
 private readonly projected=new THREE.Vector3();
 private readonly axisX=new THREE.Vector3();
 private readonly axisY=new THREE.Vector3();
 private readonly style:HTMLStyleElement;
 constructor(private readonly host:HTMLDivElement){
  this.style=document.createElement('style');
  this.style.textContent=`
   @keyframes hex-hint-arrow-bob{0%,100%{transform:translateX(-2px)}50%{transform:translateX(3px)}}
   .hex-hint-arrow-bob{animation:hex-hint-arrow-bob 1.1s ease-in-out infinite}
   @media(prefers-reduced-motion:reduce){.hex-hint-arrow-bob{animation:none}}
   .hex-hint-arrows-still .hex-hint-arrow-bob{animation:none}
  `;
  host.appendChild(this.style);
 }
 update(camera:THREE.Camera,width:number,height:number,visit:(callback:(id:string,position:THREE.Vector3,radius:number)=>void)=>void,paused=false){
  this.host.classList.toggle('hex-hint-arrows-still',paused);
  const visible=new Set<string>();
  camera.updateMatrixWorld();
  visit((id,position,radius)=>{
   this.projected.copy(position).project(camera);
   const x=(this.projected.x+1)*width/2,y=(1-this.projected.y)*height/2;
   this.axisX.copy(position);this.axisX.x+=radius;this.axisX.project(camera);
   this.axisY.copy(position);this.axisY.y+=radius;this.axisY.project(camera);
   const radiusX=Math.hypot(this.axisX.x-this.projected.x,this.axisY.x-this.projected.x)*width/2;
   const radiusY=Math.hypot(this.axisX.y-this.projected.y,this.axisY.y-this.projected.y)*height/2;
   const direction=hintEdgeDirection({x,y,radiusX,radiusY},width,height);
   if(!direction)return;
   visible.add(id);
   let node=this.nodes.get(id);
   if(!node){
    node=document.createElement('div');
    node.setAttribute('aria-hidden','true');
    node.style.cssText='position:absolute;width:52px;height:36px;transform-origin:center;pointer-events:none;filter:drop-shadow(0 2px 2px #34250b99)';
    node.innerHTML='<div class="hex-hint-arrow-bob">'+arrowSvg+'</div>';
    this.host.appendChild(node);this.nodes.set(id,node);
   }
   node.style.left=direction.x+'px';node.style.top=direction.y+'px';
   node.style.transform=`translate(-50%,-50%) rotate(${direction.angle}deg)`;
  });
  for(const [id,node] of this.nodes)if(!visible.has(id)){node.remove();this.nodes.delete(id);}
 }
 dispose(){for(const node of this.nodes.values())node.remove();this.nodes.clear();this.style.remove();}
}
