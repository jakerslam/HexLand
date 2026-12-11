import {useMemo,useState} from 'react';
import {createGame} from '@hexlands/engine';
import type {ResourceId,TerrainId} from '@hexlands/world';
import {WorldView,type ForestRenderStats,type LakeRenderOptions} from '@hexlands/renderer';

type Layout='single'|'shoreline'|'archipelago'|'stress19'|'stress37'|'stress61';
const radiusByLayout:Record<Layout,number>={single:0,shoreline:1,archipelago:2,stress19:2,stress37:3,stress61:4};
const zoomByRadius:Record<number,number>={0:3.1,1:1.7,2:1.17,3:.96,4:.82};
const resources:Record<TerrainId,ResourceId>={forest:'wood',clay:'brick',mountain:'ore',farmland:'wheat',pasture:'wool',lake:'water'};
const shoreTerrains:TerrainId[]=['pasture','farmland','clay','mountain'];

function makeLakeGame(layout:Layout,seed:number){
 const game=createGame({seed,radius:radiusByLayout[layout],players:[{name:'Gallery Blue',controller:'human'},{name:'Gallery Red',controller:'ai'}]}),tiles=Object.values(game.world.tiles).sort((a,b)=>a.q-b.q||a.r-b.r);
 for(const [index,tile] of tiles.entries()){
  const lake=layout==='shoreline'?(tile.q===0&&tile.r===0||tile.q===1&&tile.r===-1):layout==='archipelago'?(Math.abs(tile.q*5+tile.r*3+index)%4===0):true,terrain:TerrainId=lake?'lake':shoreTerrains[Math.abs(tile.q*7+tile.r*11+index)%shoreTerrains.length];
  tile.terrainId=terrain;tile.deposits[0].resourceId=resources[terrain];
 }
 game.phase='playing';return game;
}

export function LakeGallery({onBack}:{onBack:()=>void}){
 const[layout,setLayout]=useState<Layout>('single'),[seed,setSeed]=useState('42851'),[waveIntensity,setWaveIntensity]=useState(1),[waveDensity,setWaveDensity]=useState(1),[tilt,setTilt]=useState(42),[rotation,setRotation]=useState(18),[light,setLight]=useState(315),[zoom,setZoom]=useState<number|null>(null),[showProductivity,setShowProductivity]=useState(true),[showBoundaries,setShowBoundaries]=useState(true),[stats,setStats]=useState<ForestRenderStats>({fps:0,drawCalls:0,triangles:0,geometries:0,textures:0});
 const numericSeed=Number(seed)||42851,game=useMemo(()=>makeLakeGame(layout,numericSeed),[layout,numericSeed]),cameraZoom=zoom??zoomByRadius[radiusByLayout[layout]],lakeOptions:LakeRenderOptions={waveIntensity,waveDensity};
 return <main className="forest-gallery-shell"><WorldView state={game} mode="inspect" onPick={()=>{}} forestOptions={{gallery:true,zoom:cameraZoom,cameraTilt:tilt,cameraRotation:rotation,lightDirection:light,showProductivity,showBoundaries,showInfrastructure:true}} lakeOptions={lakeOptions} onRenderStats={setStats}/><header className="forest-gallery-header"><button onClick={onBack}>‹ Main Menu</button><div><b>LAKE ART LAB</b><span>Shallows, wave crests, and shoreline · seed {numericSeed}</span></div></header><aside className="forest-gallery-controls"><h1>Lake Tile Gallery</h1><p>Water color and relief use the same renderer as the game board.</p>
  <label className="gallery-field">Composition<select value={layout} onChange={event=>{setLayout(event.target.value as Layout);setZoom(null);}}><option value="single">Single lake tile</option><option value="shoreline">Lake beside other terrain</option><option value="archipelago">Scattered lakes</option><option value="stress19">19-hex water stress test</option><option value="stress37">37-hex water stress test</option><option value="stress61">61-hex water stress test</option></select></label>
  <label className="gallery-field">Seed<input type="number" value={seed} onChange={event=>setSeed(event.target.value)}/></label>
  <GalleryRange label="Wave relief" min={.35} max={1.65} step={.05} value={waveIntensity} onChange={setWaveIntensity}/><GalleryRange label="Wave density" min={.45} max={1.8} step={.05} value={waveDensity} onChange={setWaveDensity}/>
  <div className="gallery-controls-divider"/><GalleryRange label="Camera tilt" min={0} max={52} step={1} value={tilt} suffix="°" onChange={setTilt}/><GalleryRange label="Camera rotation" min={0} max={360} step={1} value={rotation} suffix="°" onChange={setRotation}/><GalleryRange label="Zoom" min={.45} max={3.2} step={.05} value={cameraZoom} onChange={setZoom}/><button className="gallery-fit" onClick={()=>setZoom(null)}>Fit composition</button><GalleryRange label="Sun direction" min={0} max={360} step={1} value={light} suffix="°" onChange={setLight}/>
  <div className="gallery-toggles"><label><input type="checkbox" checked={showProductivity} onChange={event=>setShowProductivity(event.target.checked)}/> Production indicators</label><label><input type="checkbox" checked={showBoundaries} onChange={event=>setShowBoundaries(event.target.checked)}/> Hex boundaries</label></div>
  <section className="gallery-stats"><b>Live renderer stats</b><div><span>FPS</span><strong>{stats.fps||'—'}</strong><span>Draw calls</span><strong>{stats.drawCalls}</strong><span>Triangles</span><strong>{stats.triangles.toLocaleString()}</strong><span>GPU geometries</span><strong>{stats.geometries}</strong><span>Textures</span><strong>{stats.textures}</strong></div></section>
  <small>These layouts are art fixtures. Terrain appearance does not change resources or gameplay rules.</small>
 </aside></main>;
}

function GalleryRange({label,min,max,step,value,suffix='',onChange}:{label:string;min:number;max:number;step:number;value:number;suffix?:string;onChange:(value:number)=>void}){return <label className="gallery-range"><span>{label}<b>{value.toFixed(step<1?2:0)}{suffix}</b></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={event=>onChange(Number(event.target.value))}/></label>;}
