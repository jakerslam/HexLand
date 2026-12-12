import {useMemo,useRef,useState} from 'react';
import {createGame} from '@hexlands/engine';
import type {Structure} from '@hexlands/engine';
import {ART_LIGHTING_PRESETS,WorldView,type ArtLightingPreset,type BuildingStyle,type CityModelPreview,type ForestRenderStats} from '@hexlands/renderer';

type Layout='village'|'city'|'comparison'|'board'|'windmill'|'town-hall'|'marketplace'|'brewery'|'furnace';
type GalleryTerrain='forest'|'mountain'|'clay'|'farmland'|'pasture'|'lake';
const layoutRadius:Record<Layout,number>={village:1,city:1,comparison:1,board:2,windmill:1,'town-hall':1,marketplace:1,brewery:1,furnace:1};
const ownerColors=[['blue','#376db6'],['red','#c1493e'],['purple','#8152b7'],['orange','#d89135']] as const;

function createBuildingState(layout:Layout,seed:number,ownerColor:string,siteTerrain:GalleryTerrain){
 const game=createGame({seed,radius:layoutRadius[layout],players:[{name:'Gallery Blue',controller:'human'},{name:'Gallery Red',controller:'ai'},{name:'Gallery Purple',controller:'ai'},{name:'Gallery Gold',controller:'ai'}]});
 game.phase='playing';
 game.players[0].color=ownerColor;
 const focus=Object.values(game.world.tiles).find(tile=>tile.q===0&&tile.r===0);if(focus)focus.terrainId=siteTerrain;
 const centers=Object.values(game.world.nodes).filter(node=>node.type==='center').sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y)||a.id.localeCompare(b.id));
 const add=(index:number,level:1|2,ownerIndex:number)=>{const node=centers[index];if(!node)return;const structure:Structure={id:`gallery:${node.id}`,nodeId:node.id,ownerId:`p${ownerIndex+1}`,level};game.structures[node.id]=structure;};
 if(layout==='village')add(0,1,0);
 if(['city','windmill','town-hall','marketplace','brewery','furnace'].includes(layout))add(0,2,0);
 if(layout==='comparison'){add(0,2,0);add(1,1,1);}
 if(layout==='board'){add(0,2,0);add(1,1,1);add(2,1,2);add(3,2,3);add(4,1,0);}
 return game;
}

export function BuildingGallery({onBack}:{onBack:()=>void}){
 const[layout,setLayout]=useState<Layout>('comparison'),[buildingStyle,setBuildingStyle]=useState<BuildingStyle>('kaykit'),[seed,setSeed]=useState('42851'),[tilt,setTilt]=useState(40),[rotation,setRotation]=useState(18),[light,setLight]=useState(315),[zoom,setZoom]=useState<number|null>(null),[ownerColor,setOwnerColor]=useState<string>(ownerColors[0][1]),[siteTerrain,setSiteTerrain]=useState<GalleryTerrain>('forest'),[lightingPreset,setLightingPreset]=useState<ArtLightingPreset>('daylight'),[wireframe,setWireframe]=useState(false),[animationPaused,setAnimationPaused]=useState(false),[stats,setStats]=useState<ForestRenderStats>({fps:0,drawCalls:0,triangles:0,geometries:0,textures:0});
 const captureRef=useRef<(()=>string)|null>(null);
 const saveBoardScreenshot=()=>{const capture=captureRef.current;if(!capture)return;const link=document.createElement('a');link.href=capture();link.download=`hexland-${layout}-${numericSeed}.png`;link.click();};
 const numericSeed=Number(seed)||42851,game=useMemo(()=>createBuildingState(layout,numericSeed,ownerColor,siteTerrain),[layout,numericSeed,ownerColor,siteTerrain]),cityModelPreview:CityModelPreview=layout==='windmill'?'windmill':layout==='town-hall'?'town-hall':layout==='marketplace'?'marketplace':layout==='brewery'?'brewery':layout==='furnace'?'furnace':'city',lighting=ART_LIGHTING_PRESETS[lightingPreset],singleAsset=['windmill','town-hall','marketplace','brewery','furnace'].includes(layout),options={gallery:true,zoom:zoom??(layout==='board'?1.05:singleAsset?2.6:1.6),cameraTilt:tilt,cameraRotation:rotation,lightDirection:light,lightIntensity:lighting.intensity,ambientIntensity:lighting.ambient,lightColor:lighting.light,hemisphereSkyColor:lighting.sky,hemisphereGroundColor:lighting.ground,shadowIntensity:lighting.shadowIntensity,shadows:lighting.shadows,backgroundColor:lighting.background,wireframe,showProductivity:false,showBoundaries:true,showInfrastructure:true};
 return <main className="forest-gallery-shell"><WorldView state={game} mode="inspect" onPick={()=>{}} onCapture={capture=>captureRef.current=capture} forestOptions={options} buildingStyle={buildingStyle} cityModelPreview={cityModelPreview} animationPaused={animationPaused} onRenderStats={setStats}/><header className="forest-gallery-header"><button onClick={onBack}>‹ Main Menu</button><div><b>BUILDING ART LAB</b><span>3D villages and cities · seed {numericSeed}</span></div></header><aside className="forest-gallery-controls"><h1>Village &amp; City Gallery</h1><p>Inspect the production building assets on a seeded game board.</p>
  <label className="gallery-field">Village model<select value={buildingStyle} onChange={event=>setBuildingStyle(event.target.value as BuildingStyle)}><option value="kaykit">Blender cottage village</option><option value="procedural">Procedural comparison</option></select></label>
  <label className="gallery-field">Composition<select value={layout} onChange={event=>{setLayout(event.target.value as Layout);setZoom(null);}}><option value="village">Village</option><option value="city">Complete city</option><option value="comparison">Village beside city</option><option value="board">Several settlements</option><option value="windmill">Windmill landmark</option><option value="town-hall">Town hall</option><option value="marketplace">Marketplace</option><option value="brewery">Brewery asset</option><option value="furnace">Furnace asset</option></select></label>
  <label className="gallery-field">Owner color<select value={ownerColor} onChange={event=>setOwnerColor(event.target.value)}>{ownerColors.map(([name,color])=><option key={color} value={color}>{name[0].toUpperCase()+name.slice(1)}</option>)}</select></label>
  <label className="gallery-field">Site terrain<select value={siteTerrain} onChange={event=>setSiteTerrain(event.target.value as GalleryTerrain)}><option value="forest">Forest</option><option value="mountain">Mountain</option><option value="clay">Clay hills</option><option value="farmland">Farmland</option><option value="pasture">Pasture</option><option value="lake">Lake</option></select></label>
  <label className="gallery-field">Lighting preset<select value={lightingPreset} onChange={event=>setLightingPreset(event.target.value as ArtLightingPreset)}><option value="daylight">Bright daylight</option><option value="softDaylight">Soft daylight</option><option value="warmAfternoon">Warm afternoon</option><option value="materialInspection">Material inspection</option></select></label>
  <label className="gallery-field">Seed<input type="number" value={seed} onChange={event=>setSeed(event.target.value)}/></label>
  <button className="gallery-motion-toggle" type="button" aria-pressed={animationPaused} onClick={()=>setAnimationPaused(value=>!value)}>{animationPaused?'Resume windmill':'Pause windmill'}</button><small className="gallery-motion-note">Rotor loop: one turn every 12 seconds. System reduced-motion settings also pause it.</small>
  <label className="gallery-inspection-toggle"><input type="checkbox" checked={wireframe} onChange={event=>setWireframe(event.target.checked)}/> Wireframe inspection</label>
  <div className="gallery-controls-divider"/><GalleryRange label="Camera tilt" min={0} max={52} step={1} value={tilt} suffix="°" onChange={setTilt}/><GalleryRange label="Camera rotation" min={0} max={360} step={1} value={rotation} suffix="°" onChange={setRotation}/><GalleryRange label="Zoom" min={.45} max={3.2} step={.05} value={zoom??(layout==='board'?1.05:1.6)} onChange={setZoom}/><button className="gallery-fit" onClick={()=>setZoom(null)}>Fit composition</button><GalleryRange label="Sun direction" min={0} max={360} step={1} value={light} suffix="°" onChange={setLight}/>
  <section className="gallery-stats"><b>Live renderer stats</b><div><span>FPS</span><strong>{stats.fps||'—'}</strong><span>Draw calls</span><strong>{stats.drawCalls}</strong><span>Triangles</span><strong>{stats.triangles.toLocaleString()}</strong><span>GPU geometries</span><strong>{stats.geometries}</strong><span>Textures</span><strong>{stats.textures}</strong><span>Render p95</span><strong>{stats.cpuRenderP95Ms?.toFixed(2)??'—'} ms</strong><span>Animation p95</span><strong>{stats.animationUpdateP95Ms?.toFixed(3)??'—'} ms</strong></div></section><button className="gallery-save-capture" type="button" onClick={saveBoardScreenshot}>Save board PNG</button>
  <small>City composition: civic hall, three homes, marketplace, windmill and connecting street. Construction preview and completed upgrades use this same GLB.</small>
 </aside></main>;
}

function GalleryRange({label,min,max,step,value,suffix='',onChange}:{label:string;min:number;max:number;step:number;value:number;suffix?:string;onChange:(value:number)=>void}){return <label className="gallery-range"><span>{label}<b>{value.toFixed(step<1?2:0)}{suffix}</b></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={event=>onChange(Number(event.target.value))}/></label>;}
