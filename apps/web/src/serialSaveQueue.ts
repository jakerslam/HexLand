/** Serialize writes so an older autosave cannot overwrite a newer manual save. */
export function createSerialSaveQueue(){
 let tail:Promise<void>=Promise.resolve();
 return (write:()=>Promise<void>):Promise<void>=>{
  const result=tail.then(write);
  tail=result.catch(()=>{});
  return result;
 };
}
