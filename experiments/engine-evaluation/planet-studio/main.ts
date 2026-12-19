import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {generatePlanet,type Planet,type PlanetBiome} from '../../../packages/world/src/spherical';
import {createRegionalView} from '../../../packages/world/src/regionalView';
import {axialToWorld} from '../../../packages/world/src/index';
const canvas=document.querySelector<HTMLCanvasElement>('canvas')!;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x132635);
const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(2.7,1.8,3.5);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.minDistance=1.6;controls.maxDistance=9;
scene.add(new THREE.AmbientLight(0xc2d8ec,1.5));
const sun=new THREE.DirectionalLight(0xffe2ae,2.5);sun.position.set(3,4,5);scene.add(sun);
// A restrained atmospheric rim makes the globe legible against the sky.
const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(1.035,64,32),new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,
 uniforms:{},vertexShader:`varying vec3 n; varying vec3 v;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.0); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 n; varying vec3 v;
 void main(){float a=pow(1.0-abs(dot(normalize(n),normalize(v))),4.0);gl_FragColor=vec4(0.20,0.55,0.8,a*0.32);}`
}));scene.add(atmosphere);
const stars:number[]=[];let random=9182;
for(let i=0;i<1800;i++){random=(Math.imul(random,1664525)+1013904223)>>>0;const z=random/4294967296*2-1;
 random=(Math.imul(random,1664525)+1013904223)>>>0;const a=random/4294967296*Math.PI*2,r=Math.sqrt(1-z*z)*45;
 stars.push(Math.cos(a)*r,Math.sin(a)*r,z*45);}
const starGeometry=new THREE.BufferGeometry();starGeometry.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));
scene.add(new THREE.Points(starGeometry,new THREE.PointsMaterial({color:0x91aabd,size:.045,sizeAttenuation:true})));
const colors:Record<PlanetBiome,number>={ocean:0x347e9d,coast:0xc5ad70,tundra:0xb7c5b3,desert:0xbe9256,grassland:0x85a35e,forest:0x497953,mountain:0x858785};
let planet:Planet,globe:THREE.Mesh|undefined,selection:THREE.LineLoop|undefined;
let cellIds:string[]=[],selectedId:string|undefined;
const regionButton=document.querySelector<HTMLButtonElement>('#inspect-region')!;
const regionPanel=document.querySelector<HTMLElement>('#region-panel')!;
regionButton.addEventListener('click',()=>{
 if(!selectedId)return;
 const region=createRegionalView(planet,selectedId,2),svg=regionPanel.querySelector('svg')!;
 svg.replaceChildren();
 const palette:Record<string,number>={lake:colors.ocean,forest:colors.forest,mountain:colors.mountain,farmland:colors.grassland,pasture:colors.grassland,clay:colors.desert,desert:colors.desert};
 for(const tile of Object.values(region.world.tiles)){
  const p=axialToWorld(tile.q,tile.r),poly=document.createElementNS('http://www.w3.org/2000/svg','polygon');
  poly.setAttribute('points',Array.from({length:6},(_,i)=>`${p.x+Math.cos(i*Math.PI/3)},${-p.y-Math.sin(i*Math.PI/3)}`).join(' '));
  poly.setAttribute('fill','#'+palette[tile.terrainId]!.toString(16).padStart(6,'0'));poly.setAttribute('stroke','#203544');poly.setAttribute('stroke-width','.035');
  const title=document.createElementNS('http://www.w3.org/2000/svg','title');title.textContent=tile.id+' · '+region.sourceCellByTile[tile.id];poly.append(title);
  poly.addEventListener('click',()=>{regionPanel.querySelector('p')!.textContent=`${tile.id} · ${tile.terrainId} · source ${region.sourceCellByTile[tile.id]}`;});svg.append(poly);
 }
 regionPanel.querySelector('p')!.textContent=region.region.id+' · select a tile';
 regionPanel.hidden=false;
});
document.querySelector('#close-region')!.addEventListener('click',()=>{regionPanel.hidden=true;});
const field=(id:string)=>document.getElementById(id) as HTMLInputElement;
const info=document.getElementById('info')!;
function regenerate(){
 selectedId=undefined;regionButton.disabled=true;regionPanel.hidden=true;
 planet=generatePlanet({seed:Number(field('seed').value),radiusMeters:Number(field('radius').value),resolution:Number(field('resolution').value),oceanCoverage:Number(field('ocean').value),mountainDensity:Number(field('mountain').value),climate:Number(field('climate').value)});
 if(globe){scene.remove(globe);globe.geometry.dispose();(globe.material as THREE.Material).dispose();}
 if(selection){scene.remove(selection);selection.geometry.dispose();(selection.material as THREE.Material).dispose();selection=undefined;}
 const positions:number[]=[],colorsOut:number[]=[],normals:number[]=[];cellIds=[];
 const cornerHeights=new Map<string,number[]>();
 const cellHeight=(id:string)=>{const g=planet.geography[id]!;return g.biome==='ocean'?0:g.biome==='mountain'?.025+Math.max(0,g.elevation-planet.seaLevel)*.16:.008;};
 for(const c of Object.values(planet.topology.cells))for(const v of c.vertices){
  const values=cornerHeights.get(v)??[];values.push(cellHeight(c.id));cornerHeights.set(v,values);
 }
 for(const c of Object.values(planet.topology.cells)){
  const g=planet.geography[c.id]!,height=cellHeight(c.id);
  const color=new THREE.Color(colors[g.biome]);
  const center=new THREE.Vector3(...c.position).multiplyScalar(1+height);
  for(let i=0;i<c.vertices.length;i++){
   const corner=(id:string)=>{const h=cornerHeights.get(id)!;return new THREE.Vector3(...planet.topology.vertices[id]!.position).multiplyScalar(1+h.reduce((a,b)=>a+b,0)/h.length);};
   const a=corner(c.vertices[i]!),b=corner(c.vertices[(i+1)%c.vertices.length]!);
   const face=new THREE.Vector3().subVectors(a,center).cross(new THREE.Vector3().subVectors(b,center)).normalize();
   for(const p of [center,a,b]){positions.push(p.x,p.y,p.z);const n=p.clone().normalize().lerp(face,.55).normalize();normals.push(n.x,n.y,n.z);colorsOut.push(color.r,color.g,color.b);}
   cellIds.push(c.id);
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colorsOut,3));
 globe=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide}));
 scene.add(globe);info.textContent=`${Object.keys(planet.topology.cells).length} cells · select a cell`;
}
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
let downX=0,downY=0;
canvas.addEventListener('pointerdown',e=>{downX=e.clientX;downY=e.clientY;});
canvas.addEventListener('pointerup',e=>{
 if(Math.hypot(e.clientX-downX,e.clientY-downY)>5||!globe)return;
 const rect=canvas.getBoundingClientRect();mouse.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
 ray.setFromCamera(mouse,camera);const hit=ray.intersectObject(globe)[0];if(!hit||hit.faceIndex===undefined)return;
 const id=cellIds[hit.faceIndex],cell=id&&planet.topology.cells[id],g=id&&planet.geography[id];if(!cell||!g)return;
 if(selection){scene.remove(selection);selection.geometry.dispose();(selection.material as THREE.Material).dispose();}
 selectedId=cell.id;regionButton.disabled=false;
 const pts=cell.vertices.map(v=>new THREE.Vector3(...planet.topology.vertices[v]!.position).multiplyScalar(1.006));
 selection=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffda62}));
 scene.add(selection);info.textContent=`${id} · ${g.biome} · elevation ${g.elevation.toFixed(3)} · temperature ${g.temperature.toFixed(2)} · moisture ${g.moisture.toFixed(2)} · ${cell.neighbors.length} neighbors · ${g.resource??'no resource'}`;
});
document.querySelector('form')!.addEventListener('submit',e=>{e.preventDefault();regenerate();});
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();regenerate();
function frame(){requestAnimationFrame(frame);controls.update();renderer.render(scene,camera);}frame();
