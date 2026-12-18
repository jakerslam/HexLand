import {StyledDropdown} from './StyledDropdown';
import {ScenarioBrief} from './ScenarioBrief';
import {SEAFARERS_PRESETS,seafarersPresetModules,validateSeafarersModules,type SeafarersModules,type SeafarersPreset} from '@hexlands/content';
const labels:Record<keyof SeafarersModules,string>={
 maritime:'Maritime construction',shipRelocation:'Ship relocation',overseasRewards:'Overseas rewards',
 exploration:'Exploration',gold:'Gold fields',pirate:'Pirate interference',wonders:'Wonders',
 neutralVillages:'Neutral villages',cloth:'Cloth trading',
};
export function SeafarersSetup({preset,modules,onChange,clothSetup,onClothSetup}:{preset:SeafarersPreset;modules:SeafarersModules;clothSetup:'fixed'|'variable';onClothSetup:(v:'fixed'|'variable')=>void;onChange:(p:SeafarersPreset,m:SeafarersModules)=>void}){
 const errors=validateSeafarersModules(modules);
 function toggle(key:keyof SeafarersModules,value:boolean){
  const next={...modules,[key]:value};
  if(key==='maritime'&&!value){next.shipRelocation=false;next.cloth=false;}
  if(key==='cloth'&&value){next.maritime=true;next.neutralVillages=true;}
  if(key==='neutralVillages'&&!value)next.cloth=false;
  onChange('custom',next);
 }
 return <fieldset className="seafarers-setup"><legend>Seafarers scenario</legend>
  <StyledDropdown<SeafarersPreset> label="Seafarers scenario" value={preset}
   options={[...Object.entries(SEAFARERS_PRESETS).map(([id,p])=>({value:id as SeafarersPreset,label:p.label})),{value:'custom',label:'Custom'}]}
   onChange={p=>onChange(p,p==='custom'?modules:seafarersPresetModules(p))}/>
  {preset==='cloth'&&<StyledDropdown<'fixed'|'variable'> label="Cloth for Catan setup" value={clothSetup}
   options={[{value:'fixed',label:'Recommended layout'},{value:'variable',label:'Variable mainland'}]} onChange={onClothSetup}/>}
  <ScenarioBrief mode="seafarers" scenario={preset} modules={modules}/>
  {preset==='custom'&&<div className="seafarers-module-list">
   {(Object.keys(labels) as (keyof SeafarersModules)[]).map(key=><label key={key}><input type="checkbox" checked={modules[key]} onChange={e=>toggle(key,e.target.checked)}/>{labels[key]}</label>)}
   <small>Relocation and cloth require ships. Cloth also requires neutral villages. Custom configurations use the standard 14-point victory.</small>
   {errors.map(error=><p role="alert" key={error}>{error}</p>)}
  </div>}
 </fieldset>;
}
