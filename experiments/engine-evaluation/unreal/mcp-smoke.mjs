// Requires the local Unreal editor started with -ModelContextProtocolStartServer.
import assert from 'node:assert/strict';
const url=process.env.HEX_UNREAL_MCP??'http://127.0.0.1:47936/mcp';
let session;
async function rpc(method,params){
 const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json',accept:'application/json, text/event-stream',...(session?{'mcp-session-id':session}:{})},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
 assert.equal(r.status,200);session=r.headers.get('mcp-session-id')??session;
 const data=await r.json();if(data.error)throw Error(JSON.stringify(data.error));return data.result;
}
await rpc('initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'hexland-smoke',version:'1'}});
async function tool(toolset_name,tool_name,args){
 const r=await rpc('tools/call',{name:'call_tool',arguments:{toolset_name,tool_name,arguments:args}});
 if(r.isError)throw Error(JSON.stringify(r.content));
 return r.structuredContent??JSON.parse(r.content[0].text);
}
const lighting=await tool('Engine.ConsoleSubsystem','GetCVarValue',{name:'r.DynamicGlobalIlluminationMethod'});
assert.equal(lighting.returnValue,'1');
const nodes=await tool('PCGEditor.PCGEditorSubsystem','ListNativeNodes',{});
assert.ok(nodes.returnValue.length>0);
const actors=await tool('EditorToolset.LevelToolset','FindActors',{});
assert.ok(actors.returnValue.length>0);
console.log({lumenSetting:lighting.returnValue,pcgNodeTypes:nodes.returnValue.length,actors:actors.returnValue.length});
// This temporary actor is removed even if inspection or modification fails.
let actor;
try{
 const created=await tool('EditorToolset.LevelToolset','AddToSceneFromClass',{
  actorType:{refPath:'/Script/Engine.PointLight'},name:'HexLandMcpSmoke',
  xform:{translation:{x:0,y:0,z:3000},rotation:{pitch:0,yaw:0,roll:0},scale3D:{x:1,y:1,z:1}}
 });
 actor=created.returnValue;
 const transform=await tool('EditorToolset.ActorToolset','GetActorTransform',{actor});
 assert.equal(transform.returnValue.translation.z,3000);
 await tool('EditorToolset.ActorToolset','SetLabel',{actor,label:'HexLandMcpSmokeModified'});
}finally{
 if(actor)assert.equal((await tool('EditorToolset.LevelToolset','RemoveFromScene',{actor})).returnValue,true);
}
