import type {GameState} from '@hexlands/engine';

export interface GameSave {
 id:string;
 name:string;
 updatedAt:number;
 game:GameState;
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
  transaction.objectStore('saves').put(save);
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
