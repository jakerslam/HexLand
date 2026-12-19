import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {generatePlanet,type Planet,type PlanetBiome} from '../../../packages/world/src/spherical';
import {terrainTileGeometry} from '../../../packages/renderer/src/terrain/terrainSurface';
import {createTerrainPigmentSampler} from '../../../packages/renderer/src/terrain/transitions/organicGround';
import {createRegionalView} from '../../../packages/world/src/regionalView';
import {axialToWorld,generateWorld,applyGeographicalLayers,GEOGRAPHY_PRESETS,GEOGRAPHICAL_TERRAINS,geographyPreset,validateGeographyConfig,TOPOGRAPHIES,SURFACES,type GeographyConfig,type GeographyPreset} from '../../../packages/world/src/index';
let config:GeographyConfig=geographyPreset('classicBalanced');
const preset=document.querySelector<HTMLSelectElement>('#preset')!;
const editor=document.querySelector<HTMLTextAreaElement>('#config')!;
const status=document.querySelector<HTMLElement>('#config-status')!;
for(const name of [...GEOGRAPHY_PRESETS,'custom'])preset.add(new Option(name.replace(/([A-Z])/g,' $1'),name));
const showConfig=()=>{editor.value=JSON.stringify(config,null,2);renderMatrix();};
preset.addEventListener('change',()=>{if(preset.value==='custom')return;config=geographyPreset(preset.value as GeographyPreset);showConfig();regenerate();});
function applyConfig(value:unknown){
 try{validateGeographyConfig(value as GeographyConfig);config=value as GeographyConfig;preset.value='custom';showConfig();status.textContent='Configuration applied.';regenerate();}
 catch(e){status.textContent=String(e);}
}
document.querySelector('#apply-config')!.addEventListener('click',()=>{try{applyConfig(JSON.parse(editor.value));}catch(e){status.textContent=String(e);}});
document.querySelector<HTMLInputElement>('#import-config')!.addEventListener('change',async e=>{const file=(e.target as HTMLInputElement).files?.[0];if(file)try{applyConfig(JSON.parse(await file.text()));}catch(err){status.textContent=String(err);}});
document.querySelector('#export-config')!.addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(config,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='hexland-geography.json';a.click();URL.revokeObjectURL(url);});

const matrixKind=document.querySelector<HTMLSelectElement>('#matrix-kind')!;
const matrix=document.querySelector<HTMLElement>('#matrix')!;
const matrixStatus=document.querySelector<HTMLElement>('#matrix-status')!;
function matrixAxes(){
 switch(matrixKind.value){
  case 'bands':return [Array.from(GEOGRAPHICAL_TERRAINS),['0','1','2','3','4']];
  case 'forms':return [Array.from(GEOGRAPHICAL_TERRAINS),Array.from(TOPOGRAPHIES)];
  case 'surface':return [Array.from(GEOGRAPHICAL_TERRAINS),Array.from(SURFACES)];
  case 'terrainNeighbor':return [Array.from(GEOGRAPHICAL_TERRAINS),Array.from(GEOGRAPHICAL_TERRAINS)];
  case 'formNeighbor':return [Array.from(TOPOGRAPHIES),Array.from(TOPOGRAPHIES)];
  default:return [['Distance'],['0','1','2','3','4']];
 }
}
function matrixValue(row:string,col:string):number{
 const t=row as typeof GEOGRAPHICAL_TERRAINS[number],f=row as typeof TOPOGRAPHIES[number];
 switch(matrixKind.value){
  case 'bands':return config.elevationWeights[t][Number(col)]!;
  case 'forms':return config.formWeights[t][TOPOGRAPHIES.indexOf(col as typeof f)]!;
  case 'surface':return config.surfaces[t][col as typeof SURFACES[number]]??0;
  case 'terrainNeighbor':return config.neighbors.terrain[t]?.[col as typeof t]??1;
  case 'formNeighbor':return config.neighbors.forms?.[f]?.[col as typeof f]??Math.pow(Math.max(.001,config.neighbors.formAffinity),-Math.abs(TOPOGRAPHIES.indexOf(f)-TOPOGRAPHIES.indexOf(col as typeof f))/2);
  default:return config.neighbors.bandStepWeights[Number(col)]!;
 }
}
function renderMatrix(){
 matrix.replaceChildren();
 const [rows,cols]=matrixAxes() as [string[],string[]],table=document.createElement('table');
 const head=table.insertRow();head.append(document.createElement('th'));
 for(const col of cols){const th=document.createElement('th');th.textContent=col;head.append(th);}
 for(const row of rows){const tr=table.insertRow(),th=document.createElement('th');th.textContent=row;tr.append(th);
  for(const col of cols){const input=document.createElement('input');input.type='number';input.min='0';input.max='1000';input.step='any';input.value=String(matrixValue(row,col));input.dataset.row=row;input.dataset.col=col;input.setAttribute('aria-label',row+' / '+col);tr.insertCell().append(input);}
 }matrix.append(table);
}
matrixKind.addEventListener('change',renderMatrix);
document.querySelector('#apply-matrix')!.addEventListener('click',()=>{
 const next=structuredClone(config);
 for(const input of matrix.querySelectorAll('input')){
  const row=input.dataset.row!,col=input.dataset.col!,v=Number(input.value),t=row as typeof GEOGRAPHICAL_TERRAINS[number],f=row as typeof TOPOGRAPHIES[number];
  if(matrixKind.value==='bands')next.elevationWeights[t][Number(col)]=v;
  else if(matrixKind.value==='forms')next.formWeights[t][TOPOGRAPHIES.indexOf(col as typeof f)]=v;
  else if(matrixKind.value==='surface')next.surfaces[t][col as typeof SURFACES[number]]=v;
  else if(matrixKind.value==='terrainNeighbor')(next.neighbors.terrain[t]??={})[col as typeof t]=v;
  else if(matrixKind.value==='formNeighbor')((next.neighbors.forms??={})[f]??={})[col as typeof f]=v;
  else next.neighbors.bandStepWeights[Number(col)]=v;
 }
 try{validateGeographyConfig(next);config=next;preset.value='custom';showConfig();matrixStatus.textContent='Weights applied.';regenerate();}catch(e){matrixStatus.textContent=String(e);}
});
showConfig();

document.querySelector('#overlay')!.addEventListener('change',()=>regenerate());
const bandColors=[0x347e9d,0x86ad69,0xb8ad69,0xb38963,0xd3c9ad];
const formColors=[0x79a965,0x9bb76b,0xc4b56a,0xc48e51,0xa36e55,0x87535a];
const surfaceColors=[0x78a65a,0x967347,0x956544,0xb56e48,0xd9be79,0x999082,0x777d82];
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
let grid:THREE.LineSegments|undefined;
let saved:{config:GeographyConfig;seed:string;preset:string}|undefined,showingSaved=false;
const compare=document.querySelector<HTMLButtonElement>('#compare')!;
const compareStatus=document.querySelector<HTMLElement>('#compare-status')!;
document.querySelector('#snapshot')!.addEventListener('click',()=>{
 saved={config:structuredClone(config),seed:field('seed').value,preset:preset.value};showingSaved=false;
 compare.disabled=false;compare.textContent='Show saved view';compareStatus.textContent='Snapshot saved for this session.';
});
let alternate:typeof saved;
compare.addEventListener('click',()=>{
 if(!saved)return;
 const next=showingSaved?alternate:saved;if(!next)return;
 if(!showingSaved)alternate={config:structuredClone(config),seed:field('seed').value,preset:preset.value};
 config=structuredClone(next.config);field('seed').value=next.seed;preset.value=next.preset;showConfig();
 showingSaved=!showingSaved;compare.textContent=showingSaved?'Show current view':'Show saved view';regenerate();
});
document.querySelector('#grid')!.addEventListener('change',()=>{if(grid)grid.visible=field('grid').checked;});
let planet:Planet,globe:THREE.Mesh|undefined,selection:THREE.LineLoop|undefined;
let cellIds:string[]=[],selectedId:string|undefined;
let closeRegionalScene:(()=>void)|undefined;
function showRegionalScene(world:ReturnType<typeof createRegionalView>['world']){
 closeRegionalScene?.();
 const canvas=document.querySelector<HTMLCanvasElement>('#region-canvas')!;
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x203544);
 const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.up.set(0,0,1);camera.position.set(6,-8,10);
 const orbit=new OrbitControls(camera,canvas);orbit.enableDamping=true;orbit.target.set(0,0,.2);orbit.maxDistance=28;orbit.minDistance=3;
 scene.add(new THREE.AmbientLight(0xc2d8ec,1.5));
 const light=new THREE.DirectionalLight(0xffe2ae,2.5);light.position.set(3,-5,8);scene.add(light);
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide}),geometries:THREE.BufferGeometry[]=[];
 const pigment=createTerrainPigmentSampler(world);
 for(const tile of Object.values(world.tiles)){
  const x=1.5*tile.q,y=Math.sqrt(3)*(tile.r+tile.q/2),shape=new THREE.Shape();
  for(let i=0;i<6;i++){const a=i*Math.PI/3;if(i===0)shape.moveTo(Math.cos(a),Math.sin(a));else shape.lineTo(Math.cos(a),Math.sin(a));}shape.closePath();
  const geometry=terrainTileGeometry(world,tile.id,shape),pos=geometry.getAttribute('position'),colors:number[]=[];
  for(let i=0;i<pos.count;i++){const c=pigment(x+pos.getX(i),y+pos.getY(i));colors.push(c.r,c.g,c.b);}
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,0);scene.add(mesh);geometries.push(geometry);
 }
 let frameId=0;
 const draw=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();orbit.update();renderer.render(scene,camera);}frameId=requestAnimationFrame(draw);};
 frameId=requestAnimationFrame(draw);
 closeRegionalScene=()=>{cancelAnimationFrame(frameId);orbit.dispose();geometries.forEach(g=>g.dispose());material.dispose();renderer.dispose();closeRegionalScene=undefined;};
}
const regionButton=document.querySelector<HTMLButtonElement>('#inspect-region')!;
const regionPanel=document.querySelector<HTMLElement>('#region-panel')!;
function displayRegion(region:ReturnType<typeof createRegionalView>){
 const svg=regionPanel.querySelector('svg')!;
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
 regionPanel.hidden=false;showRegionalScene(region.world);
}
regionButton.addEventListener('click',()=>{if(selectedId)displayRegion(createRegionalView(planet,selectedId,2));});
document.querySelector('#sample-region')!.addEventListener('click',()=>{
 const layout:Record<string,import('../../../packages/world/src/index').TerrainId>={};
 for(let q=-3;q<=3;q++)for(let r=Math.max(-3,-q-3);r<=Math.min(3,-q+3);r++){
  layout[q+','+r]=q<=-3||r>=3?'lake':q>=2&&r<=0?'mountain':
   q>=1&&r<=1?'clay':r<=-2?'forest':q<=-1?'farmland':'pasture';
 }
 const world=applyGeographicalLayers(generateWorld(Number(field('seed').value),3,{terrainCounts:{pasture:1},terrainLayout:layout,productivityWeights:{5:1},nonProducingTerrains:['lake']}),config);
 displayRegion({region:{id:'Terrain sample',kind:'region',coordinateSystem:'axial'},world,sourceCellByTile:Object.fromEntries(Object.keys(world.tiles).map(id=>[id,id]))});
});
document.querySelector('#close-region')!.addEventListener('click',()=>{regionPanel.hidden=true;closeRegionalScene?.();});
const field=(id:string)=>document.getElementById(id) as HTMLInputElement;
const info=document.getElementById('info')!;
function regenerate(){
 selectedId=undefined;regionButton.disabled=true;regionPanel.hidden=true;closeRegionalScene?.();
 planet=generatePlanet({geographyConfig:config,seed:Number(field('seed').value),radiusMeters:Number(field('radius').value),resolution:Number(field('resolution').value),oceanCoverage:Number(field('ocean').value),mountainDensity:Number(field('mountain').value),climate:Number(field('climate').value)});
 if(grid){scene.remove(grid);grid.geometry.dispose();(grid.material as THREE.Material).dispose();grid=undefined;}
 if(globe){scene.remove(globe);globe.geometry.dispose();(globe.material as THREE.Material).dispose();}
 if(selection){scene.remove(selection);selection.geometry.dispose();(selection.material as THREE.Material).dispose();selection=undefined;}
 const positions:number[]=[],colorsOut:number[]=[],normals:number[]=[];cellIds=[];
 const cornerHeights=new Map<string,number[]>(),cornerColors=new Map<string,THREE.Color[]>();
 const overlay=document.querySelector<HTMLSelectElement>('#overlay')!.value;
 const gridPoints:number[]=[];
 const cellHeight=(id:string)=>Math.max(0,planet.layers.cells[id]!.baseElevationMeters)*.001;
 for(const c of Object.values(planet.topology.cells))for(const v of c.vertices){
  const values=cornerHeights.get(v)??[];values.push(cellHeight(c.id));cornerHeights.set(v,values);
  const shades=cornerColors.get(v)??[];shades.push(new THREE.Color(colors[planet.geography[c.id]!.biome]));cornerColors.set(v,shades);
 }
 for(const c of Object.values(planet.topology.cells)){
  const g=planet.geography[c.id]!,height=cellHeight(c.id);
  const layer=planet.layers.cells[c.id]!;
  const dominant=SURFACES.reduce((a,b)=>layer.surfaces[a]>=layer.surfaces[b]?a:b);
  const slope=c.neighbors.reduce((max,id)=>Math.max(max,Math.abs(planet.layers.cells[id]!.baseElevationMeters-layer.baseElevationMeters)),0)/20;
  const warned=planet.layers.diagnostics.warnings.some(w=>w.split(' ').includes(c.id)||w.endsWith(c.id));
  const color=new THREE.Color(overlay==='band'?bandColors[layer.baseElevationBand]:
   overlay==='height'?0x446c92:
   overlay==='slope'?new THREE.Color(0x78a65a).lerp(new THREE.Color(0xb05b48),Math.min(1,slope)).getHex():
   overlay==='geology'?g.biome==='mountain'?0x83878a:g.biome==='desert'?0xbc8853:0x72865d:
   overlay==='water'?g.biome==='ocean'?0x347e9d:0x85a35e:
   overlay==='constraints'?warned?0xd07149:0x80a965:
   overlay==='boundary'?(Number(c.id.split(':').at(-1))%2?0x7292a3:0xa1b4bd):
   overlay==='form'?formColors[TOPOGRAPHIES.indexOf(layer.topography)]:
   overlay==='surface'?surfaceColors[SURFACES.indexOf(dominant)]:colors[g.biome]);
  if(overlay==='height')color.lerp(new THREE.Color(0xe1c781),THREE.MathUtils.clamp((layer.baseElevationMeters+8)/68,0,1));
  const center=new THREE.Vector3(...c.position).multiplyScalar(1+height);
  for(let i=0;i<c.vertices.length;i++){
   const corner=(id:string)=>{const h=cornerHeights.get(id)!;return new THREE.Vector3(...planet.topology.vertices[id]!.position).multiplyScalar(1+h.reduce((a,b)=>a+b,0)/h.length);};
   const a=corner(c.vertices[i]!),b=corner(c.vertices[(i+1)%c.vertices.length]!);
   const face=new THREE.Vector3().subVectors(a,center).cross(new THREE.Vector3().subVectors(b,center)).normalize();
   const cornerColor=(id:string)=>{const shades=cornerColors.get(id)!;return shades.reduce((sum,c)=>sum.add(c),new THREE.Color(0,0,0)).multiplyScalar(1/shades.length);};
   const vertexColors=overlay==='gameplay'?[color,cornerColor(c.vertices[i]!),cornerColor(c.vertices[(i+1)%c.vertices.length]!)]:[color,color,color];
   for(const [j,p] of [center,a,b].entries()){positions.push(p.x,p.y,p.z);const n=p.clone().normalize().lerp(face,overlay==='gameplay'?.12:.4).normalize();normals.push(n.x,n.y,n.z);const shade=vertexColors[j]!;colorsOut.push(shade.r,shade.g,shade.b);}
   const ga=a.clone().multiplyScalar(1.0006),gb=b.clone().multiplyScalar(1.0006);gridPoints.push(ga.x,ga.y,ga.z,gb.x,gb.y,gb.z);
   cellIds.push(c.id);
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colorsOut,3));
 globe=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide}));
 grid=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(gridPoints,3)),new THREE.LineBasicMaterial({color:0x293d4a,transparent:true,opacity:.5}));
 grid.visible=field('grid').checked;scene.add(grid);
 scene.add(globe);info.textContent=`${Object.keys(planet.topology.cells).length} cells · ${planet.layers.diagnostics.warnings.length} geography warnings · select a cell`;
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
 const layer=planet.layers.cells[cell.id]!;
 const issues=planet.layers.diagnostics.issues.filter(issue=>issue.cells.includes(cell.id));
 document.querySelector('#cell-details')!.textContent=JSON.stringify({cell:cell.id,position:cell.position,
  biome:g.biome,geography:layer,neighbors:cell.neighbors,issues,
  rules:config.rules.filter(r=>(!r.terrain||r.terrain===layer.gameplayType)&&layer.baseElevationBand>=(r.minBand??0)&&layer.baseElevationBand<=(r.maxBand??4)&&(!r.forms||r.forms.includes(layer.topography))),
  weights:{elevation:config.elevationWeights[layer.gameplayType],topography:config.formWeights[layer.gameplayType]}},null,2);
 const pts=cell.vertices.map(v=>new THREE.Vector3(...planet.topology.vertices[v]!.position).multiplyScalar(1.006));
 selection=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffda62}));
 scene.add(selection);info.textContent=`${id} · ${g.biome} · elevation ${g.elevation.toFixed(3)} · temperature ${g.temperature.toFixed(2)} · moisture ${g.moisture.toFixed(2)} · ${cell.neighbors.length} neighbors · ${layer.baseElevationMeters.toFixed(1)} m · ${layer.topography} · ${g.resource??'no resource'}`;
});
document.querySelector('form')!.addEventListener('submit',e=>{e.preventDefault();regenerate();});
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();regenerate();
function frame(){requestAnimationFrame(frame);controls.update();renderer.render(scene,camera);}frame();
