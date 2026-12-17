import {Component,type ReactNode} from 'react';
export class AppErrorBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){
  if(this.state.failed)return <main className="studio-loading" role="alert"><h1>HexLand could not continue</h1><p>Reload to return to the menu. Existing saved games will remain on this device.</p><button onClick={()=>window.location.reload()}>Reload</button></main>;
  return this.props.children;
 }
}
