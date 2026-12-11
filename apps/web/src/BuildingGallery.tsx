import {useMemo,useState} from 'react';
import {createGame} from '@hexlands/engine';
import type {Structure} from '@hexlands/engine';
import {WorldView,type ForestRenderStats} from '@hexlands/renderer';

type Layout='village'|'city'|'comparison'|'board';
const layoutRadius:Record<Layout,number>={village:1,city:1,comparison:1,board:2};

function createBuildingState(layout:Layout,seed:number){
 const game=createGame({seed,radius:layoutRadius[layout],players:[{name:'Gallery Blue',controller:'human'},{name:'Gallery Red',controller:'ai'},{name:'Gallery Purple',controller:'ai'},{name:'Gallery Gold',controller:'ai'}]});
 game.phase='playing';
 const centers=Object.values(game.world.nodes).filter(node=>node.type==='center').sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y)||a.id.localeCompare(b.id));
 const add=(index:number,level:1|2,ownerIndex:number)=>{const node=centers[index];if(!node)return;const structure:Structure={id:`gallery:${node.id}`,nodeId:node.id,ownerId:`p${ownerIndex+1}`,level};game.structures[node.id]=structure;};
 if(layout==='village')add(0,1,0);
 if(layout==='city')add(0,2,0);
 if(layout==='comparison'){add(0,2,0);add(1,1,1);}
 if(layout==='board'){add(0,2,0);add(1,1,1);add(2,1,2);add(3,2,3);add(4,1,0);}
 return game;
}

export function BuildingGallery({onBack}:{onBack:()=>void}){
 const[layout,setLayout]=useState<Layout>('comparison'),[seed,setSeed]=useState('42851'),[tilt,setTilt]=useState(40),[rotation,setRotation]=useState(18),[light,setLight]=useState(315),[zoom,setZoom]=useState<number|null>(null),[stats,setStats]=useState<ForestRenderStats>({fps:0,drawCalls:0,triangles:0,geometries:0,textures:0});
 const numericSeed=Number(seed)||42851,game=useMemo(()=>createBuildingState(layout,numericSeed),[layout,numericSeed]),options={gallery:true,zoom:zoom??(layout==='board'?1.05:1.6),cameraTilt:tilt,cameraRotation:rotation,lightDirection:light,showProductivity:false,showBoundaries:true,showInfrastructure:true};
 return <main className="forest-gallery-shell"><WorldView state={game} mode="inspect" onPick={()=>{}} forestOptions={options} onRenderStats={setStats}/><header className="forest-gallery-header"><button onClick={onBack}>‹ Main Menu</button><div><b>BUILDING ART LAB</b><span>3D villages and cities · seed {numericSeed}</span></div></header><aside className="forest-gallery-controls"><h1>Village &amp; City Gallery</h1><p>Inspect the 3D building models used on the game board.</p>
  <label className="gallery-field">Composition<select value={layout} onChange={event=>{setLayout(event.target.value as Layout);setZoom(null);}}><option value="village">Village</option><option value="city">City upgrade</option><option value="comparison">Village beside city</option><option value="board">Several settlements</option></select></label>
  <label className="gallery-field">Seed<input type="number" value={seed} onChange={event=>setSeed(event.target.value)}/></label>
  <div className="gallery-controls-divider"/><GalleryRange label="Camera tilt" min={0} max={52} step={1} value={tilt} suffix="°" onChange={setTilt}/><GalleryRange label="Camera rotation" min={0} max={360} step={1} value={rotation} suffix="°" onChange={setRotation}/><GalleryRange label="Zoom" min={.45} max={3.2} step={.05} value={zoom??(layout==='board'?1.05:1.6)} onChange={setZoom}/><button className="gallery-fit" onClick={()=>setZoom(null)}>Fit composition</button><GalleryRange label="Sun direction" min={0} max={360} step={1} value={light} suffix="°" onChange={setLight}/>
  <section className="gallery-stats"><b>Live renderer stats</b><div><span>FPS</span><strong>{stats.fps||'—'}</strong><span>Draw calls</span><strong>{stats.drawCalls}</strong><span>Triangles</span><strong>{stats.triangles.toLocaleString()}</strong><span>GPU geometries</span><strong>{stats.geometries}</strong><span>Textures</span><strong>{stats.textures}</strong></div></section>
  <small>Village groups three small cottages; City groups four larger buildings. Placement ghosts use the same matte 3D models.</small>
 </aside></main>;
}

function GalleryRange({label,min,max,step,value,suffix='',onChange}:{label:string;min:number;max:number;step:number;value:number;suffix?:string;onChange:(value:number)=>void}){return <label className="gallery-range"><span>{label}<b>{value.toFixed(step<1?2:0)}{suffix}</b></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={event=>onChange(Number(event.target.value))}/></label>;}
