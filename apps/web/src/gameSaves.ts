import type {GameState,ExpeditionState,ExpeditionReplay} from '@hexlands/engine';

export const MAX_GAME_SAVES=10;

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
export async function listGameSaves():Promise<GameSave[]>{
 const db=await openSaves();
 return new Promise((resolve,reject)=>{
  const transaction=db.transaction('saves','readonly'),request=transaction.objectStore('saves').getAll();
  request.onsuccess=()=>resolve((request.result as GameSave[]).sort((a,b)=>b.updatedAt-a.updatedAt));
  request.onerror=()=>reject(request.error);
 });
}
export async function writeGameSave(save:GameSave):Promise<void>{
 const db=await openSaves();
 return new Promise((resolve,reject)=>{
  const transaction=db.transaction('saves','readwrite');
  const store=transaction.objectStore('saves'),existing=store.getKey(save.id);
  let full=false;
  existing.onsuccess=()=>{
   if(existing.result!==undefined){store.put(save);return;}
   const count=store.count();
   count.onsuccess=()=>{if(count.result>=MAX_GAME_SAVES){full=true;transaction.abort();}else store.put(save);};
  };
  transaction.oncomplete=()=>resolve();
  transaction.onerror=()=>reject(transaction.error);
  transaction.onabort=()=>reject(full?new Error('Save limit reached. Delete a saved game to make room.'):transaction.error);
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
