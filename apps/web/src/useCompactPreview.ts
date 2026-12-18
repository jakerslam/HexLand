import {useEffect,useState} from 'react';

const compact=()=>typeof window!=='undefined'&&(window.matchMedia('(any-pointer: coarse)').matches||window.innerWidth<=700);
export function useCompactPreview(){
 const [value,setValue]=useState(compact);
 useEffect(()=>{const update=()=>setValue(compact());window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update);},[]);
 return value;
}
