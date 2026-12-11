import {useMemo,useState} from 'react';
import {createGame,type Road,type Structure} from '@hexlands/engine';
import type {ResourceId,TerrainId} from '@hexlands/world';
import {WorldView,type ForestRenderStats,type PastureRenderOptions} from '@hexlands/renderer';

type Layout='single'|'mixed'|'village'|'road'|'stress19'|'stress37'|'stress61';
const radiusByLayout:Record<Layout,number>={single:0,mixed:1,village:0,road:0,stress19:2,stress37:3,stress61:4},zoomByRadius:Record<number,number>={0:4.3,1:1.72,2:1.17,3:.96,4:.82};
const resources:Record<TerrainId,ResourceId>={forest:'wood',clay:'brick',mountain:'ore',farmland:'wheat',pasture:'wool',lake:'water'},fillers:TerrainId[]=['forest','farmland','mountain','clay','lake'];

function makePastureGame(layout:Layout,seed:number){
 const game=createGame({seed,radius:radiusByLayout[layout],players:[{name:'Meadow Blue',controller:'human'},{name:'Meadow Red',controller:'ai'}]}),tiles=Object.values(game.world.tiles).sort((a,b)=>a.q-b.q||a.r-b.r);
 for(const [index,tile] of tiles.entries()){
  const pasture=layout!=='mixed'||(tile.q===0&&tile.r===0)||Math.abs(tile.q*5+tile.r*3+index)%3===0,terrain:TerrainId=pasture?'pasture':fillers[Math.abs(tile.q*7+tile.r*11+index)%fillers.length];tile.terrainId=terrain;tile.deposits[0].resourceId=resources[terrain];
 }
 game.phase='playing';
 if(layout==='village'){const node=Object.values(game.world.nodes).find(item=>item.type==='center');if(node){const structure:Structure={id:`pasture-gallery:${node.id}`,nodeId:node.id,ownerId:'p1',level:1};game.structures[node.id]=structure;}}
 if(layout==='road'){const connection=Object.values(game.world.connections).find(item=>item.kind==='interior');if(connection){const road:Road={id:`pasture-gallery:${connection.id}`,connectionId:connection.id,ownerId:'p1'};game.roads[connection.id]=road;}}
 return game;
}

export function PastureGallery({onBack}:{onBack:()=>void}){
 const[layout,setLayout]=useState<Layout>('single'),[seed,setSeed]=useState('42851'),[sheepDensity,setSheepDensity]=useState(1),[grassDensity,setGrassDensity]=useState(1),[tilt,setTilt]=useState(42),[rotation,setRotation]=useState(18),[light,setLight]=useState(315),[zoom,setZoom]=useState<number|null>(null),[showProductivity,setShowProductivity]=useState(true),[showBoundaries,setShowBoundaries]=useState(true),[showInfrastructure,setShowInfrastructure]=useState(true),[stats,setStats]=useState<ForestRenderStats>({fps:0,drawCalls:0,triangles:0,geometries:0,textures:0});
 const numericSeed=Number(seed)||42851,game=useMemo(()=>makePastureGame(layout,numericSeed),[layout,numericSeed]),pastureOptions:PastureRenderOptions={sheepDensity,grassDensity,showInfrastructure},cameraZoom=zoom??zoomByRadius[radiusByLayout[layout]];
 return <main className="forest-gallery-shell"><WorldView state={game} mode="inspect" onPick={()=>{}} forestOptions={{gallery:true,zoom:cameraZoom,cameraTilt:tilt,cameraRotation:rotation,lightDirection:light,showProductivity,showBoundaries,showInfrastructure}} pastureOptions={pastureOptions} onRenderStats={setStats}/><header className="forest-gallery-header"><button onClick={onBack}>‹ Main Menu</button><div><b>PASTURE ART LAB</b><span>3D sheep and meadow · seed {numericSeed}</span></div></header><aside className="forest-gallery-controls"><h1>Pasture Hex Gallery</h1><p>Small 3D flocks graze in a textured meadow. Roads and villages stay clear.</p>
  <label className="gallery-field">Composition<select value={layout} onChange={event=>{setLayout(event.target.value as Layout);setZoom(null);}}><option value="single">Single pasture hex</option><option value="mixed">Pasture beside other terrain</option><option value="village">Village in the meadow</option><option value="road">Road through pasture</option><option value="stress19">19-hex pasture stress test</option><option value="stress37">37-hex pasture stress test</option><option value="stress61">61-hex pasture stress test</option></select></label>
  <label className="gallery-field">Seed<input type="number" value={seed} onChange={event=>setSeed(event.target.value)}/></label><GalleryRange label="Flock size" min={.4} max={1.8} step={.05} value={sheepDensity} onChange={setSheepDensity}/><GalleryRange label="Grass and flowers" min={.4} max={2} step={.05} value={grassDensity} onChange={setGrassDensity}/>
  <div className="gallery-controls-divider"/><GalleryRange label="Camera tilt" min={0} max={52} step={1} value={tilt} suffix="°" onChange={setTilt}/><GalleryRange label="Camera rotation" min={0} max={360} step={1} value={rotation} suffix="°" onChange={setRotation}/><GalleryRange label="Zoom" min={.45} max={5} step={.05} value={cameraZoom} onChange={setZoom}/><button className="gallery-fit" onClick={()=>setZoom(null)}>Fit composition</button><GalleryRange label="Sun direction" min={0} max={360} step={1} value={light} suffix="°" onChange={setLight}/>
  <div className="gallery-toggles"><label><input type="checkbox" checked={showProductivity} onChange={event=>setShowProductivity(event.target.checked)}/> Production indicators</label><label><input type="checkbox" checked={showBoundaries} onChange={event=>setShowBoundaries(event.target.checked)}/> Hex boundaries</label><label><input type="checkbox" checked={showInfrastructure} onChange={event=>setShowInfrastructure(event.target.checked)}/> Roads and villages</label></div>
  <section className="gallery-stats"><b>Live renderer stats</b><div><span>FPS</span><strong>{stats.fps||'—'}</strong><span>Draw calls</span><strong>{stats.drawCalls}</strong><span>Triangles</span><strong>{stats.triangles.toLocaleString()}</strong><span>GPU geometries</span><strong>{stats.geometries}</strong><span>Textures</span><strong>{stats.textures}</strong></div></section>
  <small>Terrain art does not change resource production or construction rules.</small>
 </aside></main>;
}

function GalleryRange({label,min,max,step,value,suffix='',onChange}:{label:string;min:number;max:number;step:number;value:number;suffix?:string;onChange:(value:number)=>void}){return <label className="gallery-range"><span>{label}<b>{value.toFixed(step<1?2:0)}{suffix}</b></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={event=>onChange(Number(event.target.value))}/></label>;}
