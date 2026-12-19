/** Weather is cosmetic. A failed component is reported and can be disabled independently. */
export function tryWeatherPresentation<T>(label:string,work:()=>T,report:(message:string,error:unknown)=>void=(message,error)=>console.error(message,error)):T|null{
 try{return work();}
 catch(error){report('HexLand weather '+label+' failed',error);return null;}
}
