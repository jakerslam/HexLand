import * as THREE from 'three';
import type {GameState} from '@hexlands/engine';

export function createAttackPresentation(scene:THREE.Scene,heightAt:(s:GameState,x:number,y:number)=>number){
 const group=new THREE.Group();group.name='Barbarian Attack';scene.add(group);
 const box=new THREE.BoxGeometry(1,1,1),round=new THREE.CylinderGeometry(1,1,1,8).rotateX(Math.PI/2),cone=new THREE.ConeGeometry(1,1,8).rotateX(Math.PI/2),sphere=new THREE.SphereGeometry(1,8,6),ring=new THREE.RingGeometry(.94,1,6);
 const stone=new THREE.MeshStandardMaterial({color:'#a99c83',roughness:.88}),roof=new THREE.MeshStandardMaterial({color:'#76533e',roughness:.85}),
  neutral=new THREE.MeshStandardMaterial({color:'#635a51',roughness:.9}),base=new THREE.MeshStandardMaterial({color:'#796d5d',roughness:1});
 const conquered=new THREE.MeshStandardMaterial({color:'#a35240',transparent:true,opacity:.75,side:THREE.DoubleSide});
 const colors=new Map<string,THREE.MeshStandardMaterial>();let signature='';
 function mesh(parent:THREE.Group,geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number){
  const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
 }
 function pawn(parent:THREE.Group,material:THREE.Material){
  mesh(parent,round,base,0,0,.018,.083,.083,.035);
  mesh(parent,round,material,0,0,.092,.055,.055,.13);
  mesh(parent,sphere,material,0,0,.18,.052,.052,.052);
 }
 function sync(state:GameState){
  const a=state.barbarianAttack;group.visible=!!a;if(!a)return;
  const key=JSON.stringify([a.barbarians,a.knights,state.players.map(p=>p.color)]);if(key===signature)return;signature=key;
  group.clear();
  const tile=state.world.tiles[a.castleId]!,x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2),castle=new THREE.Group();
  castle.position.set(x,y,heightAt(state,x,y)+.035);group.add(castle);
  mesh(castle,box,stone,0,0,.055,.65,.56,.11);
  mesh(castle,box,stone,0,0,.22,.32,.30,.34);
  mesh(castle,cone,roof,0,0,.47,.27,.27,.20);
  for(const dx of [-.26,.26])for(const dy of [-.21,.21]){
   mesh(castle,round,stone,dx,dy,.21,.10,.10,.32);
   mesh(castle,cone,roof,dx,dy,.42,.13,.13,.15);
  }
  for(const id of a.coastalIds){
   const t=state.world.tiles[id]!,tx=1.5*t.q,ty=Math.sqrt(3)*(t.r+t.q/2);
   if((a.barbarians[id]??0)>=3){
    const outline=new THREE.Mesh(ring,conquered);outline.position.set(tx,ty,heightAt(state,tx,ty)+.07);outline.scale.setScalar(.94);group.add(outline);
   }
   for(let i=0;i<(a.barbarians[id]??0);i++){
    const g=new THREE.Group(),px=tx+(i-1)*.22,py=ty-.34;g.position.set(px,py,heightAt(state,px,py)+.035);g.scale.setScalar(1.45);pawn(g,neutral);group.add(g);
   }
  }
  for(const k of Object.values(a.knights)){
   const e=state.world.connections[k.edgeId];if(!e)continue;
   const n=state.world.nodes[e.fromNodeId]!,m=state.world.nodes[e.toNodeId]!,px=(n.x+m.x)/2,py=(n.y+m.y)/2;
   const color=state.players.find(p=>p.id===k.ownerId)?.color??'#ffffff';
   let mat=colors.get(color);if(!mat){mat=new THREE.MeshStandardMaterial({color,roughness:.75});colors.set(color,mat);}
   const g=new THREE.Group();g.position.set(px,py,heightAt(state,px,py)+.035);pawn(g,mat);group.add(g);
  }
 }
 return {sync,dispose(){scene.remove(group);[box,round,cone,sphere,ring].forEach(g=>g.dispose());[stone,roof,neutral,base,conquered,...colors.values()].forEach(m=>m.dispose());}};
}
