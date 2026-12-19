import * as THREE from 'three';

type Sample={x:number;y:number;time:number;strength:number};

/** Short-lived world-space vegetation, drag wakes and tap ripples. */
export class TerrainInteraction {
 readonly vegetation={value:new THREE.Vector4()};
 readonly water={value:Array.from({length:12},()=>new THREE.Vector4())};
 readonly ripples={value:Array.from({length:4},()=>new THREE.Vector4())};
 private latest:Sample|undefined;
 private lastStimulus:Sample|undefined;
 private direction=new THREE.Vector2();
 private wakes:Sample[]=[];
 private taps:{x:number;y:number;time:number}[]=[];

 move(x:number,y:number,dx:number,dy:number,time:number,dragging=false){
  const length=Math.hypot(dx,dy);
  if(!Number.isFinite(length)||length<.0005)return;
  this.direction.set(dx/length,dy/length);
  const strength=Math.min(1,length/.025);
  this.latest={x,y,time,strength};
  this.lastStimulus=this.latest;
  if(!dragging)return;
  const last=this.wakes[0];
  if(!last){
   this.wakes.unshift({x:x-dx,y:y-dy,time,strength},{x,y,time,strength});
   this.wakes.reverse();
  }else if(time-last.time>.10||Math.hypot(x-last.x,y-last.y)>.055){
   this.wakes.unshift({x,y,time,strength});
  }
  if(this.wakes.length>this.water.value.length)this.wakes.length=this.water.value.length;
 }
 tap(x:number,y:number,time:number){
  this.taps.unshift({x,y,time});
  this.lastStimulus={x,y,time,strength:1};
  if(this.taps.length>this.ripples.value.length)this.taps.pop();
 }
 update(time:number,enabled=true){
  const latest=this.latest,fade=enabled&&latest?Math.max(0,1-(time-latest.time)/.48):0;
  if(latest)this.vegetation.value.set(latest.x,latest.y,this.direction.x*latest.strength*fade,this.direction.y*latest.strength*fade);
  else this.vegetation.value.set(0,0,0,0);
  for(let i=0;i<this.water.value.length;i++){
   const sample=this.wakes[i],age=sample?Math.max(0,time-sample.time):2;
   this.water.value[i]!.set(sample?.x??0,sample?.y??0,enabled&&sample?sample.strength*Math.max(0,1-age/1.3):0,age);
  }
  for(let i=0;i<this.ripples.value.length;i++){
   const tap=this.taps[i],age=tap?Math.max(0,time-tap.time):2;
   this.ripples.value[i]!.set(tap?.x??0,tap?.y??0,enabled?Math.max(0,1-age/1.5):0,age);
  }
  this.wakes=this.wakes.filter(s=>time-s.time<=1.3);
  this.taps=this.taps.filter(s=>time-s.time<=1.5);
 }
 wildlifeStimulus(time:number){
  const sample=this.lastStimulus;if(!sample)return undefined;
  const age=Math.max(0,time-sample.time),strength=sample.strength*Math.max(0,1-age/1.6)**2;
  return strength>0?{x:sample.x,y:sample.y,strength}:undefined;
 }
 clear(){this.lastStimulus=undefined;this.latest=undefined;this.wakes=[];this.taps=[];this.update(0,false);}
}
