import {useMemo,useState} from 'react';
import {createGame,type Road,type Structure} from '@hexlands/engine';
import type {ResourceId,TerrainId} from '@hexlands/world';
import {WorldView,type ForestRenderStats,type MountainRenderOptions} from '@hexlands/renderer';

type Layout='single'|'range'|'mixed'|'village'|'road'|'stress19'|'stress37'|'stress61';
const radiusByLayout:Record<Layout,number>={single:0,range:1,mixed:1,village:0,road:0,stress19:2,stress37:3,stress61:4};
const zoomByRadius:Record<number,number>={0:3.1,1:1.7,2:1.17,3:.96,4:.82};
const resources:Record<TerrainId,ResourceId>={forest:'wood',clay:'brick',mountain:'ore',farmland:'wheat',pasture:'wool',lake:'water'};
const fillers:TerrainId[]=['pasture','farmland','clay','lake'];

function makeMountainGame(layout:Layout,seed:number){
 const game=createGame({seed,radius:radiusByLayout[layout],players:[{name:'Gallery Blue',controller:'human'},{name:'Gallery Red',controller:'ai'}]}),tiles=Object.values(game.world.tiles).sort((a,b)=>a.q-b.q||a.r-b.r);
 for(const [index,tile] of tiles.entries()){
  const mountain=layout!=='mixed'||(tile.q===0&&tile.r===0)||Math.abs(tile.q*2+tile.r*3+index)%3===0,terrain:TerrainId=mountain?'mountain':fillers[Math.abs(tile.q*7+tile.r*11+index)%fillers.length];
  tile.terrainId=terrain;tile.deposits[0].resourceId=resources[terrain];
 }
 game.phase='playing';
 if(layout==='village'){
  const node=Object.values(game.world.nodes).find(item=>item.type==='center');if(node){const structure:Structure={id:`mountain-gallery:${node.id}`,nodeId:node.id,ownerId:'p1',level:1};game.structures[node.id]=structure;}
 }
 if(layout==='road'){
  const connection=Object.values(game.world.connections).find(item=>item.kind==='interior');if(connection){const road:Road={id:`mountain-gallery:${connection.id}`,connectionId:connection.id,ownerId:'p1'};game.roads[connection.id]=road;}
 }
 return game;
}

export function MountainGallery({onBack}:{onBack:()=>void}){
 const[layout,setLayout]=useState<Layout>('single'),[seed,setSeed]=useState('42851'),[peakScale,setPeakScale]=useState(1.08),[snowCoverage,setSnowCoverage]=useState(.42),[detailDensity,setDetailDensity]=useState(1.1),[tilt,setTilt]=useState(42),[rotation,setRotation]=useState(18),[light,setLight]=useState(315),[zoom,setZoom]=useState<number|null>(null),[showProductivity,setShowProductivity]=useState(true),[showBoundaries,setShowBoundaries]=useState(true),[showInfrastructure,setShowInfrastructure]=useState(true),[stats,setStats]=useState<ForestRenderStats>({fps:0,drawCalls:0,triangles:0,geometries:0,textures:0});
 const numericSeed=Number(seed)||42851,game=useMemo(()=>makeMountainGame(layout,numericSeed),[layout,numericSeed]),mountainOptions:MountainRenderOptions={peakScale,snowCoverage,detailDensity,showInfrastructure},cameraZoom=zoom??zoomByRadius[radiusByLayout[layout]];
 return <main className="forest-gallery-shell"><WorldView state={game} mode="inspect" onPick={()=>{}} forestOptions={{gallery:true,zoom:cameraZoom,cameraTilt:tilt,cameraRotation:rotation,lightDirection:light,showProductivity,showBoundaries,showInfrastructure}} mountainOptions={mountainOptions} onRenderStats={setStats}/><header className="forest-gallery-header"><button onClick={onBack}>‹ Main Menu</button><div><b>MOUNTAIN ART LAB</b><span>Connected alpine ridges · seed {numericSeed}</span></div></header><aside className="forest-gallery-controls"><h1>Mountain Tile Gallery</h1><p>Fractured ridges, broken snow patches, and scree across the slopes.</p>
  <label className="gallery-field">Composition<select value={layout} onChange={event=>{setLayout(event.target.value as Layout);setZoom(null);}}><option value="single">Single mountain tile</option><option value="range">Mountain range</option><option value="mixed">Mountains beside other terrain</option><option value="village">Center village clearing</option><option value="road">Interior road corridor</option><option value="stress19">19-hex mountain stress test</option><option value="stress37">37-hex mountain stress test</option><option value="stress61">61-hex mountain stress test</option></select></label>
  <label className="gallery-field">Seed<input type="number" value={seed} onChange={event=>setSeed(event.target.value)}/></label>
  <GalleryRange label="Peak scale" min={.7} max={1.45} step={.05} value={peakScale} onChange={setPeakScale}/><GalleryRange label="Snow coverage" min={0} max={1} step={.05} value={snowCoverage} onChange={setSnowCoverage}/><GalleryRange label="Scree details" min={0} max={1.8} step={.05} value={detailDensity} onChange={setDetailDensity}/>
  <div className="gallery-controls-divider"/><GalleryRange label="Camera tilt" min={0} max={52} step={1} value={tilt} suffix="°" onChange={setTilt}/><GalleryRange label="Camera rotation" min={0} max={360} step={1} value={rotation} suffix="°" onChange={setRotation}/><GalleryRange label="Zoom" min={.45} max={3.2} step={.05} value={cameraZoom} onChange={setZoom}/><button className="gallery-fit" onClick={()=>setZoom(null)}>Fit composition</button><GalleryRange label="Sun direction" min={0} max={360} step={1} value={light} suffix="°" onChange={setLight}/>
  <div className="gallery-toggles"><label><input type="checkbox" checked={showProductivity} onChange={event=>setShowProductivity(event.target.checked)}/> Production indicators</label><label><input type="checkbox" checked={showBoundaries} onChange={event=>setShowBoundaries(event.target.checked)}/> Hex boundaries</label><label><input type="checkbox" checked={showInfrastructure} onChange={event=>setShowInfrastructure(event.target.checked)}/> Roads and villages</label></div>
  <section className="gallery-stats"><b>Live renderer stats</b><div><span>FPS</span><strong>{stats.fps||'—'}</strong><span>Draw calls</span><strong>{stats.drawCalls}</strong><span>Triangles</span><strong>{stats.triangles.toLocaleString()}</strong><span>GPU geometries</span><strong>{stats.geometries}</strong><span>Textures</span><strong>{stats.textures}</strong></div></section>
  <small>These layouts are art fixtures. Terrain appearance does not change resources or gameplay rules.</small>
 </aside></main>;
}

function GalleryRange({label,min,max,step,value,suffix='',onChange}:{label:string;min:number;max:number;step:number;value:number;suffix?:string;onChange:(value:number)=>void}){return <label className="gallery-range"><span>{label}<b>{value.toFixed(step<1?2:0)}{suffix}</b></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={event=>onChange(Number(event.target.value))}/></label>;}
