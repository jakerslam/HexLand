/** Presentation metadata only. No character definition creates gameplay entities. */
export type CharacterCategory='standard'|'significant';
export type CharacterRole='civilian'|'worker'|'soldier'|'hero'|'leader'|'antagonist'|'boss';
export type CharacterScaleMode='physical'|'strategic';
export type CharacterSlot='head'|'torso'|'back'|'waist'|'leftHand'|'rightHand'|'leftShoulder'|'rightShoulder'|'mount'|'cargo'|'banner';
export type ScaleRatios=Record<'civilian'|'soldier'|'hero'|'boss',number>;
export const CHARACTER_SCALE_DEFAULTS:Readonly<ScaleRatios>={civilian:.65,soldier:1,hero:1.35,boss:1.65};
export const CHARACTER_SLOTS:readonly CharacterSlot[]=['head','torso','back','waist','leftHand','rightHand','leftShoulder','rightShoulder','mount','cargo','banner'];
export interface CharacterDefinition {
 id:string; label:string; family:string; category:CharacterCategory; role:CharacterRole;
 physicalHeight:number; strategicClass:keyof ScaleRatios; closeUpScale:number;
 model:string; source:string; skeleton:string; animations:readonly string[];
 slots:Partial<Record<CharacterSlot,string>>; mount?:string; tintRegions:readonly string[];
 lods:Partial<Record<0|1|2,string>>; lodIndices:Partial<Record<1|2,string>>; selectionRadius:number;
 materials:string; audio:string; provenance:string; presentation:'worker'|'bandit'|'mounted'|'model';
}
const city='/assets/cities-knights/models/';
const original='Original HexLand Blender asset';
const quaterniusWorker='Worker by Quaternius via Poly Pizza, CC0 1.0 (model published 2022-02-22)';
const worker={model:'/assets/environment/worker.glb',source:'assets/blender/hexland-worker.blend',skeleton:'quaternius-humanoid',animations:['Idle_Neutral','Walk','Run','Interact'],slots:{cargo:'hands'},tintRegions:[],provenance:quaterniusWorker,presentation:'worker' as const};
const bandit=(id:string)=>({model:'/assets/robbers/'+id+'.glb',source:'assets/blender/robbers/'+id+'.blend',skeleton:'bandit-pivots',animations:['Idle','Walk','Run','Lift','Place','Rummage','Surprise'],slots:{rightShoulder:'SackShoulderR',leftShoulder:'SackShoulderL',cargo:'SackHands'} as Partial<Record<CharacterSlot,string>>,tintRegions:[],presentation:'bandit' as const});
function define(data:Pick<CharacterDefinition,'id'|'label'|'family'|'category'|'role'|'strategicClass'|'model'|'source'|'skeleton'|'animations'|'slots'|'tintRegions'|'presentation'> & Partial<CharacterDefinition>):CharacterDefinition{
 return {...data,physicalHeight:data.physicalHeight??1.75,closeUpScale:1,lods:{0:data.model,1:data.model,2:data.model},lodIndices:{1:characterLodIndexUrl(data.model),2:characterLodIndexUrl(data.model)},selectionRadius:data.selectionRadius??.35,materials:'HexLand stylized PBR',audio:'Existing presentation audio',provenance:data.provenance??original};
}
const model=(file:string)=>({model:city+file+'.glb',source:'assets/blender/cities-knights/'+file+'.blend',skeleton:'cities-character',animations:[] as string[],slots:{},tintRegions:[],presentation:'model' as const});
export const CHARACTER_ASSETS:readonly CharacterDefinition[]=[
 define({...worker,model:'/assets/characters/farmer.glb',source:'assets/blender/characters/farmer.blend',id:'farmer',label:'Farmer',family:'civilian',category:'standard',role:'worker',strategicClass:'civilian'}),
 define({...worker,model:'/assets/characters/builder.glb',source:'assets/blender/characters/builder.blend',id:'builder',label:'Construction worker',family:'civilian',category:'standard',role:'worker',strategicClass:'civilian'}),
 define({...bandit('guard'),id:'bandit-guard',label:'Bandit guard',family:'bandit',category:'standard',role:'soldier',strategicClass:'soldier'}),
 define({...bandit('scout'),id:'bandit-scout',label:'Bandit scout',family:'bandit',category:'standard',role:'soldier',strategicClass:'soldier'}),
 define({...bandit('looter'),id:'bandit-looter',label:'Bandit carrier',family:'bandit',category:'standard',role:'worker',strategicClass:'civilian'}),
 define({...bandit('robber'),id:'robber',label:'Robber leader',family:'bandit',category:'significant',role:'boss',strategicClass:'boss',selectionRadius:.45}),
 ...([1,2,3] as const).map((tier)=>define({...model('rider-tier-'+tier),id:'knight-'+tier,label:['Basic Knight','Strong Knight','Mighty Knight'][tier-1]!,family:'cavalry',category:'significant',role:'hero',strategicClass:'hero',presentation:'mounted',mount:city+'horse-batched.glb',skeleton:'cavalry',animations:['Rider_Idle','Rider_Dismounted','Horse_Idle'],tintRegions:['Ownership cloth'],selectionRadius:.5})),
 define({...model('barbarian-warrior'),id:'barbarian-warrior',label:'Barbarian warrior',family:'barbarian',category:'standard',role:'soldier',strategicClass:'soldier'}),
 define({...model('barbarian-crew'),id:'barbarian-crew',label:'Barbarian crew',family:'barbarian',category:'standard',role:'worker',strategicClass:'civilian'}),
 define({...model('barbarian-leader'),id:'barbarian-leader',label:'Barbarian chieftain',family:'barbarian',category:'significant',role:'boss',strategicClass:'boss'}),
 define({id:'pirate-crew',label:'Pirate crew',family:'pirate',category:'standard',role:'worker',strategicClass:'civilian',model:'/assets/characters/pirate-crew.glb',source:'assets/blender/characters/pirate-crew.blend',skeleton:'quaternius-humanoid',animations:['Idle_Neutral','Walk','Run','Interact'],slots:{cargo:'hands'},tintRegions:[],provenance:quaterniusWorker,presentation:'worker'}),
 define({id:'pirate-captain',label:'Pirate captain',family:'pirate',category:'significant',role:'leader',strategicClass:'hero',model:'/assets/characters/pirate-captain.glb',source:'assets/blender/characters/pirate-captain.blend',skeleton:'quaternius-humanoid',animations:['Idle_Neutral','Walk','Run','Interact'],slots:{cargo:'hands'},tintRegions:[],provenance:quaterniusWorker,presentation:'worker'}),
 define({...model('merchant-traveler'),id:'merchant-leader',label:'Traveling merchant',family:'merchant',category:'significant',role:'leader',strategicClass:'hero',mount:city+'merchant-packhorse.glb'}),
];
export function characterAsset(id:string):CharacterDefinition{
 const found=CHARACTER_ASSETS.find(a=>a.id===id);
 if(!found)throw new Error('Unknown character asset '+id);
 return found;
}
export function characterPresentationScale(asset:CharacterDefinition,mode:CharacterScaleMode,ratios:Readonly<ScaleRatios>=CHARACTER_SCALE_DEFAULTS):number{
 if(mode==='physical')return asset.closeUpScale;
 const value=ratios[asset.strategicClass];
 return Number.isFinite(value)&&value>0?value:CHARACTER_SCALE_DEFAULTS[asset.strategicClass];
}
/** Choose only a registered LOD, falling back to the nearest available higher detail. */
export function characterLod(asset:CharacterDefinition,level:0|1|2):string{
 return asset.lods[level]??(level===2?asset.lods[1]:undefined)??asset.lods[0]??asset.model;
}
/** Ease strategic exaggeration toward physical proportions as the board camera zooms in. */
export function characterScaleAtZoom(asset:CharacterDefinition,relativeZoom:number,ratios:Readonly<ScaleRatios>=CHARACTER_SCALE_DEFAULTS):number{
 const zoom=Number.isFinite(relativeZoom)?relativeZoom:1;
 const t=Math.max(0,Math.min(1,(zoom-1.2)/1.3));
 const blend=t*t*(3-2*t);
 return characterPresentationScale(asset,'strategic',ratios)*(1-blend)+asset.closeUpScale*blend;
}
/** Index-only LODs preserve the source vertex, skin and material attributes. */
export function characterLodIndexUrl(modelUrl:string):string{
 return '/assets/characters/lods/'+modelUrl.replace(/^\/assets\//,'').replace(/[^a-zA-Z0-9-]/g,'_')+'.json';
}
