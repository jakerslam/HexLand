import {Component,lazy,Suspense,type ComponentProps,type ReactNode} from 'react';

const WorldView=lazy(()=>import('@hexlands/renderer').then(module=>({default:module.WorldView})));
const BuildingModelPreview=lazy(()=>import('./BuildingModelPreview').then(module=>({default:module.BuildingModelPreview})));
const RoadModelPreview=lazy(()=>import('./RoadModelPreview').then(module=>({default:module.RoadModelPreview})));
const WarshipPreview=lazy(()=>import('./WarshipPreview').then(module=>({default:module.WarshipPreview})));

class WorldLoadBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){
  if(this.state.failed)return <div className="world-load-error" role="alert">The world could not load. <button onClick={()=>window.location.reload()}>Reload</button></div>;
  return this.props.children;
 }
}

export function LazyWorldView(props:ComponentProps<typeof import('@hexlands/renderer').WorldView>){
 return <WorldLoadBoundary><Suspense fallback={null}><WorldView {...props}/></Suspense></WorldLoadBoundary>;
}
export function LazyBuildingModelPreview(props:ComponentProps<typeof import('./BuildingModelPreview').BuildingModelPreview>){
 return <Suspense fallback={<span className="model-viewport-spinner" aria-hidden="true"/>}><BuildingModelPreview {...props}/></Suspense>;
}
export function LazyRoadModelPreview(props:ComponentProps<typeof import('./RoadModelPreview').RoadModelPreview>){
 return <Suspense fallback={<span className="model-viewport-spinner" aria-hidden="true"/>}><RoadModelPreview {...props}/></Suspense>;
}
export function LazyWarshipPreview(props:ComponentProps<typeof import('./WarshipPreview').WarshipPreview>){
 return <Suspense fallback={<span className="model-viewport-spinner" aria-hidden="true"/>}><WarshipPreview {...props}/></Suspense>;
}
