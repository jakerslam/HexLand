import type {TerrainId} from '@hexlands/world';

export function TerrainMark({terrain}:{terrain:TerrainId}){
 switch(terrain){
  case 'forest':return <g fill="#29583a" stroke="#386644" strokeWidth=".035"><path d="M-.62 .29l.22-.59.22.59zM-.19 .15l.23-.68.23.68zM.16 .38l.22-.63.22.63z"/></g>;
  case 'mountain':return <g><path fill="#5d6c76" d="M-.65 .4l.4-.7.22.26.26-.55.43.99z"/><path fill="#c9d1cf" d="M.23-.59l-.19.4.2-.1.16.11zM-.25-.3l-.17.29.17-.08.12.06z"/></g>;
  case 'farmland':return <g stroke="#b1852d" strokeWidth=".075" strokeLinecap="round"><path d="M-.55 .31l.25-.58M-.27 .38l.25-.65M.02 .4l.24-.63M.3 .37l.23-.57"/></g>;
  case 'clay':return <g fill="#99573e"><path d="M-.58 .22l.26-.44.27.44zM-.12 .24l.25-.51.34.51zM.24 .36l.22-.35.2.35z"/></g>;
  case 'pasture':return <g fill="#e4e6bd"><ellipse cx="-.22" cy=".09" rx=".25" ry=".15"/><ellipse cx=".29" cy="-.12" rx=".22" ry=".14"/><circle cx="-.46" cy=".08" r=".07" fill="#4c5542"/><circle cx=".08" cy="-.12" r=".07" fill="#4c5542"/></g>;
  case 'desert':return <path d="M-.6 .2Q-.18-.3.18 .02T.64 .16Q.2 .35-.6 .2" fill="#bb9255"/>;
  case 'lake':return null;
 }
}
