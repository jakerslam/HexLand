import {useMemo,useState} from 'react';
import {createGame} from '@hexlands/engine';
import type {GameState,Structure,Road} from '@hexlands/engine';
import type {TerrainId} from '@hexlands/world';
import {setPreviewTerrain} from './galleryWorld';
import {WorldView,type ForestRenderOptions,type ForestRenderStats,type ForestVariant} from '@hexlands/renderer';

type Layout='single'|'variants'|'woodland'|'mixed'|'center'|'vertex'|'interior'|'perimeter'|'stress19'|'stress37'|'stress61';
const mixedTerrains:TerrainId[]=['pasture','farmland','clay','mountain','lake'];
const layoutRadius:Record<Layout,number>={single:0,variants:1,woodland:1,mixed:2,center:0,vertex:0,interior:0,perimeter:0,stress19:2,stress37:3,stress61:4};
const initialZoom:Record<number,number>={0:3.2,1:1.7,2:1.17,3:.96,4:.82};

function createGalleryState(layout:Layout,seed:number){
 const radius=layoutRadius[layout],game=createGame({seed,radius,preview:true,players:[{name:'Gallery Blue',controller:'human'},{name:'Gallery Red',controller:'ai'}]});
 const sortedTiles=Object.values(game.world.tiles).sort((a,b)=>a.q-b.q||a.r-b.r);
 for(const [index,tile] of sortedTiles.entries()){
  let terrain:TerrainId='forest';
  if(layout==='mixed'&&!(tile.q===0&&tile.r===0)&&((tile.q*3+tile.r+9)%3!==0))terrain=mixedTerrains[Math.abs(tile.q*7+tile.r*11+index)%mixedTerrains.length];
  setPreviewTerrain(tile,terrain);
 }
 game.phase='playing';
 const addStructure=(nodeId:string)=>{const structure:Structure={id:`gallery:${nodeId}`,nodeId,ownerId:'p1',level:1};game.structures[nodeId]=structure;};
 if(layout==='center')addStructure(Object.values(game.world.nodes).find(node=>node.type==='center')?.id??'c:0,0');
 if(layout==='vertex')addStructure(Object.values(game.world.nodes).find(node=>node.type==='vertex')?.id??'v:2,0');
 if(layout==='interior'||layout==='perimeter'){
  const kind=layout==='interior'?'interior':'perimeter',connection=Object.values(game.world.connections).find(item=>item.kind===kind);if(connection){const road:Road={id:`gallery:${connection.id}`,connectionId:connection.id,ownerId:'p1'};game.roads[connection.id]=road;}
 }
 return game;
}

export function ForestGallery({onBack}:{onBack:()=>void}){
 const[layout,setLayout]=useState<Layout>('single'),[seed,setSeed]=useState('42851'),[variant,setVariant]=useState<ForestVariant|'auto'>('auto'),[treeModelStyle,setTreeModelStyle]=useState<'procedural'|'kaykit'>('procedural'),[treeModelPreview,setTreeModelPreview]=useState('mix'),[density,setDensity]=useState(1),[detailDensity,setDetailDensity]=useState(1),[tilt,setTilt]=useState(42),[rotation,setRotation]=useState(18),[light,setLight]=useState(315),[zoom,setZoom]=useState<number|null>(null),[showProductivity,setShowProductivity]=useState(true),[showBoundaries,setShowBoundaries]=useState(true),[showInfrastructure,setShowInfrastructure]=useState(true),[stats,setStats]=useState<ForestRenderStats>({fps:0,drawCalls:0,triangles:0,geometries:0,textures:0});
 const numericSeed=Number(seed)||42851,game=useMemo(()=>createGalleryState(layout,numericSeed),[layout,numericSeed]),variantByTile=useMemo(()=>{if(layout!=='variants')return undefined;const ids=Object.keys(game.world.tiles).sort(),forced:Record<string,ForestVariant>={};(['dense','open','mixed'] as const).forEach((name,index)=>{if(ids[index])forced[ids[index]]=name;});return forced;},[game,layout]);
 const options:ForestRenderOptions={gallery:true,zoom:zoom??initialZoom[layoutRadius[layout]],cameraTilt:tilt,cameraRotation:rotation,lightDirection:light,density,detailDensity,variant,treeModelStyle,treeModelPreview,variantByTile,showProductivity,showBoundaries,showInfrastructure};
 return <main className="forest-gallery-shell"><WorldView state={game} mode="inspect" onPick={()=>{}} forestOptions={options} onRenderStats={setStats}/><header className="forest-gallery-header"><button onClick={onBack}>‹ Main Menu</button><div><b>FOREST ART LAB</b><span>Reusable terrain preview · seed {numericSeed}</span></div></header><aside className="forest-gallery-controls"><h1>Forest Hex Gallery</h1><p>Inspect the same forest models used on the game board.</p>
  <label className="gallery-field">Composition<select value={layout} onChange={event=>{setLayout(event.target.value as Layout);setZoom(null);}}><option value="single">Single forest hex</option><option value="variants">Dense · Open · Mixed variants</option><option value="woodland">Adjacent forest hexes</option><option value="mixed">Forest beside other terrain</option><option value="center">Center village clearing</option><option value="vertex">Vertex village clearing</option><option value="interior">Interior road clearing</option><option value="perimeter">Perimeter road clearing</option><option value="stress19">19-hex forest stress test</option><option value="stress37">37-hex forest stress test</option><option value="stress61">61-hex forest stress test</option></select></label>
  <label className="gallery-field">Seed<input type="number" value={seed} onChange={event=>setSeed(event.target.value)}/></label>
  <label className="gallery-field">Variant<select value={variant} onChange={event=>setVariant(event.target.value as ForestVariant|'auto')}><option value="auto">Seeded mix</option><option value="dense">Dense woodland</option><option value="open">Open woodland</option><option value="mixed">Mixed woodland</option></select></label>
  <label className="gallery-field">Tree models<select value={treeModelStyle} onChange={event=>setTreeModelStyle(event.target.value as 'procedural'|'kaykit')}><option value="procedural">HexLand procedural</option><option value="kaykit">KayKit Forest · CC0</option></select></label>
  {treeModelStyle==='kaykit'&&<label className="gallery-field">KayKit sample<select value={treeModelPreview} onChange={event=>setTreeModelPreview(event.target.value)}><option value="mix">Forest mix</option>{['Tree_1_A_Color1','Tree_1_B_Color1','Tree_1_C_Color1','Tree_2_A_Color1','Tree_2_B_Color1','Tree_2_C_Color1','Tree_2_D_Color1','Tree_2_E_Color1','Tree_3_A_Color1','Tree_3_B_Color1','Tree_3_C_Color1','Tree_4_A_Color1','Tree_4_B_Color1','Tree_4_C_Color1'].map(id=><option key={id} value={id}>{id.replace('Tree_','').replace('_Color1','').replace('_',' · ')}</option>)}</select></label>}
  <GalleryRange label="Tree density" min={.5} max={1.6} step={.05} value={density} onChange={setDensity}/><GalleryRange label="Ground details" min={0} max={1.8} step={.05} value={detailDensity} onChange={setDetailDensity}/>
  <div className="gallery-controls-divider"/><GalleryRange label="Camera tilt" min={0} max={52} step={1} value={tilt} suffix="°" onChange={setTilt}/><GalleryRange label="Camera rotation" min={0} max={360} step={1} value={rotation} suffix="°" onChange={setRotation}/><GalleryRange label="Zoom" min={.45} max={3.2} step={.05} value={zoom??initialZoom[layoutRadius[layout]]} onChange={setZoom}/><button className="gallery-fit" onClick={()=>setZoom(null)}>Fit composition</button><GalleryRange label="Sun direction" min={0} max={360} step={1} value={light} suffix="°" onChange={setLight}/>
  <div className="gallery-toggles"><label><input type="checkbox" checked={showProductivity} onChange={event=>setShowProductivity(event.target.checked)}/> Production indicators</label><label><input type="checkbox" checked={showBoundaries} onChange={event=>setShowBoundaries(event.target.checked)}/> Hex boundaries</label><label><input type="checkbox" checked={showInfrastructure} onChange={event=>setShowInfrastructure(event.target.checked)}/> Roads and villages</label></div>
  <section className="gallery-stats"><b>Live renderer stats</b><div><span>FPS</span><strong>{stats.fps||'—'}</strong><span>Draw calls</span><strong>{stats.drawCalls}</strong><span>Triangles</span><strong>{stats.triangles.toLocaleString()}</strong><span>GPU geometries</span><strong>{stats.geometries}</strong><span>Textures</span><strong>{stats.textures}</strong></div></section>
  <small>All forest layouts are presentation fixtures. Visual seeds do not alter game randomness or terrain rules.</small>
 </aside></main>;
}

function GalleryRange({label,min,max,step,value,suffix='',onChange}:{label:string;min:number;max:number;step:number;value:number;suffix?:string;onChange:(value:number)=>void}){return <label className="gallery-range"><span>{label}<b>{value.toFixed(step<1?2:0)}{suffix}</b></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={event=>onChange(Number(event.target.value))}/></label>;}
