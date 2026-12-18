import * as THREE from 'three';

/** Short-lived, world-space disturbances shared by vegetation and water. */
export class TerrainInteraction {
 readonly vegetation={value:new THREE.Vector4()};
 readonly water={value:Array.from({length:6},()=>new THREE.Vector4())};
 private samples:{x:number;y:number;time:number;strength:number}[]=[];
 private direction=new THREE.Vector2();
 private lastTime=-Infinity;
 private lastX=0;
 private lastY=0;
 move(x:number,y:number,dx:number,dy:number,time:number){
  const length=Math.hypot(dx,dy);
  if(!Number.isFinite(length)||length<.002)return;
  this.direction.set(dx/length,dy/length);
  const strength=Math.min(1,length/.075);
  const distance=Math.hypot(x-this.lastX,y-this.lastY);
  if(time-this.lastTime>.16||distance>.085){
   this.samples.unshift({x,y,time,strength});
   if(this.samples.length>this.water.value.length)this.samples.pop();
   this.lastX=x;this.lastY=y;this.lastTime=time;
  }else if(this.samples[0]){
   Object.assign(this.samples[0],{x,y,time,strength});
  }
 }
 update(time:number,enabled=true){
  const latest=this.samples[0],fade=enabled&&latest?Math.max(0,1-(time-latest.time)/.48):0;
  if(latest)this.vegetation.value.set(latest.x,latest.y,this.direction.x*latest.strength*fade,this.direction.y*latest.strength*fade);
  else this.vegetation.value.set(0,0,0,0);
  for(let i=0;i<this.water.value.length;i++){
   const sample=this.samples[i],age=sample?Math.max(0,time-sample.time):1;
   this.water.value[i]!.set(sample?.x??0,sample?.y??0,enabled&&sample?sample.strength*Math.max(0,1-age/1.2):0,age);
  }
  if(this.samples.length&&time-this.samples[this.samples.length-1]!.time>1.2)this.samples=this.samples.filter(s=>time-s.time<=1.2);
 }
 clear(){this.samples=[];this.lastTime=-Infinity;this.update(0,false);}
}
