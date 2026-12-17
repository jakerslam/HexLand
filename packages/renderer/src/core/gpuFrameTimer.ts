type TimerExtension={TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number};

/** Asynchronous WebGL2 timing. Unsupported or disjoint samples remain unavailable. */
export function createGpuFrameTimer(gl:WebGL2RenderingContext){
 const extension=gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExtension|null;
 let pending:WebGLQuery|null=null,active=false,frames=0,lastMs:number|undefined;
 const begin=()=>{
  if(!extension||gl.isContextLost())return;
  if(pending&&gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE)){
   if(!gl.getParameter(extension.GPU_DISJOINT_EXT)){
    const ns=gl.getQueryParameter(pending,gl.QUERY_RESULT) as number;
    if(Number.isFinite(ns)&&ns>=0)lastMs=ns/1e6;
   }else lastMs=undefined;
   gl.deleteQuery(pending);pending=null;
  }
  if(pending||++frames%20!==0)return;
  const query=gl.createQuery();if(!query)return;
  pending=query;gl.beginQuery(extension.TIME_ELAPSED_EXT,query);active=true;
 };
 const end=()=>{if(extension&&active){gl.endQuery(extension.TIME_ELAPSED_EXT);active=false;}};
 const dispose=()=>{end();if(pending)gl.deleteQuery(pending);pending=null;lastMs=undefined;};
 return {begin,end,dispose,read:()=>lastMs,supported:!!extension};
}
