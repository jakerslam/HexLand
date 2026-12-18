import type {GameState,ExpeditionState,ExpeditionReplay} from '@hexlands/engine';

export const MAX_GAME_SAVES=10;
export const SAVE_STORAGE_VERSION=1;

interface SaveDetails {
 id:string;
 name:string;
 updatedAt:number;
}
export interface ExpeditionProfile {name:string;color:string;controller?:'human'|'ai'}
export type GameSave=SaveDetails&(
 | {game:GameState; replayInitial?:GameState; replayPartial?:boolean; expedition?:never}
 | {expedition:ExpeditionState; expeditionProfiles?:ExpeditionProfile[]; expeditionReplay?:ExpeditionReplay; game?:never}
);

/** Legacy records had no storage version. Preserve their game state during migration. */
export function decodeGameSave(value:unknown):GameSave|null{
 if(!value||typeof value!=='object')return null;
 const record=value as Record<string,unknown>;
 if(record.storageVersion!==undefined&&record.storageVersion!==SAVE_STORAGE_VERSION)return null;
 if(typeof record.id!=='string'||typeof record.name!=='string'||!Number.isFinite(record.updatedAt))return null;
 const game=record.game as Partial<GameState>|undefined;
 const expedition=record.expedition as Partial<ExpeditionState>|undefined;
 if(game&&expedition)return null;
 if(game&&(!game.world?.nodes||!Array.isArray(game.players)||!Array.isArray(game.commandLog)))return null;
 if(expedition&&(!expedition.board?.known||!Array.isArray(expedition.players)||!expedition.wallets||!expedition.ships))return null;
 if(!game&&!expedition)return null;
 return record as unknown as GameSave;
}

let database:Promise<IDBDatabase>|undefined;
function openSaves(){
 if(!database)database=new Promise((resolve,reject)=>{
  const request=indexedDB.open('hexlands-games',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('saves',{keyPath:'id'});
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>{database=undefined;reject(request.error);};
 });
 return database;
}
export async function listGameSaves(onUnreadable?:(count:number)=>void):Promise<GameSave[]>{
 const db=await openSaves();
 return new Promise((resolve,reject)=>{
  const transaction=db.transaction('saves','readonly'),request=transaction.objectStore('saves').getAll();
  request.onsuccess=()=>{
   const records=request.result as unknown[],saves=records.map(decodeGameSave).filter((save):save is GameSave=>save!==null);
   if(records.length!==saves.length)onUnreadable?.(records.length-saves.length);
   resolve(saves.sort((a,b)=>b.updatedAt-a.updatedAt));
  };
  request.onerror=()=>reject(request.error);
 });
}
export async function writeGameSave(save:GameSave):Promise<void>{
 const db=await openSaves();
 return new Promise((resolve,reject)=>{
  const transaction=db.transaction('saves','readwrite');
  const store=transaction.objectStore('saves'),existing=store.get(save.id);
  let full=false,unsupported=false;
  existing.onsuccess=()=>{
   if(existing.result!==undefined){
    if(!decodeGameSave(existing.result)){unsupported=true;transaction.abort();return;}
    store.put({...save,storageVersion:SAVE_STORAGE_VERSION});return;
   }
   const count=store.count();
   count.onsuccess=()=>{if(count.result>=MAX_GAME_SAVES){full=true;transaction.abort();}else store.put({...save,storageVersion:SAVE_STORAGE_VERSION});};
  };
  transaction.oncomplete=()=>resolve();
  transaction.onerror=()=>reject(transaction.error);
  transaction.onabort=()=>reject(unsupported?new Error('This save belongs to an unsupported version and has been preserved.'):full?new Error('Save limit reached. Delete a saved game to make room.'):transaction.error);
 });
}
export async function deleteGameSave(id:string):Promise<void>{
 const db=await openSaves();
 return new Promise((resolve,reject)=>{
  const transaction=db.transaction('saves','readwrite');
  transaction.objectStore('saves').delete(id);
  transaction.oncomplete=()=>resolve();
  transaction.onerror=()=>reject(transaction.error);
  transaction.onabort=()=>reject(transaction.error);
 });
}
export function newSaveId(){return globalThis.crypto?.randomUUID?.()??`save-${Date.now()}-${Math.random().toString(36).slice(2)}`;}
export function defaultSaveName(saves:readonly Pick<GameSave,'name'>[]=[]){
 const used=new Set(saves.map(save=>save.name.trim().toLowerCase()));
 let number=1;while(used.has(`save ${number}`))number++;
 return `Save ${number}`;
}
