import './styled-dropdown.css';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';

export interface DropdownOption<T extends string>{
 value:T;label:string;description?:string;disabled?:boolean;
}

/** Keyboard and touch accessible select with a shared HexLand appearance. */
export function StyledDropdown<T extends string>({label,value,options,onChange,renderOption}:{
 label:string;value:T;options:readonly DropdownOption<T>[];onChange:(value:T)=>void;
 renderOption?:(option:DropdownOption<T>)=>ReactNode;
}){
 const id=useId(),root=useRef<HTMLDivElement>(null),button=useRef<HTMLButtonElement>(null);
 const [open,setOpen]=useState(false),[active,setActive]=useState(0);
 const search=useRef({text:'',time:0});
 const selected=options.findIndex(option=>option.value===value);
 const enabled=options.map((option,index)=>option.disabled?-1:index).filter(index=>index>=0);
 const show=()=>{setActive(selected>=0&&!options[selected]?.disabled?selected:enabled[0]??0);setOpen(true);};
 const choose=(index:number)=>{const option=options[index];if(!option||option.disabled)return;onChange(option.value);setOpen(false);button.current?.focus();};
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside);
  return()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 useEffect(()=>{if(open)document.getElementById(id+'-option-'+active)?.scrollIntoView({block:'nearest'});},[open,active,id]);
 const step=(direction:number)=>{
  if(!enabled.length)return;
  const at=enabled.indexOf(active);
  setActive(enabled[(at+direction+enabled.length)%enabled.length]!);
 };
 return <div className={'styled-dropdown'+(open?' is-open':'')} ref={root}>
  <button ref={button} type="button" className="styled-dropdown-trigger" role="combobox" aria-label={label}
   aria-expanded={open} aria-haspopup="listbox" aria-controls={id+'-list'}
   aria-activedescendant={open?id+'-option-'+active:undefined}
   onClick={()=>open?setOpen(false):show()}
   onBlur={event=>{if(!root.current?.contains(event.relatedTarget as Node|null))setOpen(false);}}
   onKeyDown={event=>{
    if(event.key==='Escape'){if(open){event.preventDefault();event.stopPropagation();setOpen(false);}return;}
    if(event.key==='Tab'){setOpen(false);return;}
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
     event.preventDefault();if(!open)show();else step(event.key==='ArrowDown'?1:-1);return;
    }
    if(event.key==='Home'||event.key==='End'){
     event.preventDefault();if(!open)show();setActive(event.key==='Home'?enabled[0]??0:enabled.at(-1)??0);return;
    }
    if(event.key==='Enter'||event.key===' '){
     event.preventDefault();if(open)choose(active);else show();return;
    }
    if(event.key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
     const now=Date.now(),text=(now-search.current.time<700?search.current.text:'')+event.key.toLowerCase();
     search.current={text,time:now};
     const match=enabled.find(i=>options[i]!.label.toLowerCase().startsWith(text));
     if(match!==undefined){event.preventDefault();setActive(match);setOpen(true);}
    }
   }}>
   <span>{options[selected]?.label??'Select an option'}</span><svg aria-hidden="true" viewBox="0 0 16 16"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </button>
  {open&&<div id={id+'-list'} className="styled-dropdown-list" role="listbox" aria-label={label}>
   {options.map((option,index)=><div key={option.value} id={id+'-option-'+index} role="option"
    aria-selected={value===option.value} aria-disabled={option.disabled||undefined}
    className={'styled-dropdown-option'+(active===index?' is-active':'')+(value===option.value?' is-selected':'')}
    onPointerMove={()=>{if(!option.disabled)setActive(index);}} onPointerDown={event=>event.preventDefault()}
    onClick={()=>choose(index)}>
    {renderOption?renderOption(option):<><span>{option.label}</span>{option.description&&<small>{option.description}</small>}</>}
   </div>)}
  </div>}
 </div>;
}
