import * as THREE from 'three';
import {createCoastalDetails} from './coastalDetails';
import type {WorldGraph,HexTile} from '@hexlands/world';
import {coastlineForWorld,coastalProfile} from '../terrain/transitions/coastline';
import {DEFAULT_WAVES,normalizeWaves,WAVE_GLSL,WAVE_VELOCITY_GLSL,OCEAN_WAVELET_SCALE_GLSL,sampleOceanWave,type WaveSettings} from '../nautical/oceanWaves';
export const WATER_DEBUG_VIEWS=['off','height','normal','depth','foam','direction','velocity','coast','reflection','vessels','wake','wind'] as const;
export type WaterQuality='low'|'medium'|'high'|'ultra';
export interface OceanSettings{
 quality:WaterQuality;waves:WaveSettings;reflection:boolean;reflectionIntensity:number;reflectionRoughness:number;
 skyIntensity:number;fresnel:number;normalStrength:number;shallowDistance:number;foam:number;foamWidth:number;surfLace?:number;
 coastalAttenuation:number;caustics:number;sunGlint:number;deepColor:string;shallowColor:string;
 wakeIntensity:number;wakeLifetime:number;buoyancy:number;reflectionHz:number;reflectionResolution:number;transparency:number;refraction:number;shoreSpeed:number;windIntensity:number;debug:typeof WATER_DEBUG_VIEWS[number];
}
export const WATER_PROFILES={
 coastal:{amplitude:.7,speed:.85,steepness:.35},
 ocean:{amplitude:1,speed:1,steepness:.45},
 harbor:{amplitude:.4,speed:.8,steepness:.25},
 windy:{amplitude:1.7,speed:1.25,steepness:.7}
} as const;
export const DEFAULT_OCEAN:OceanSettings={quality:'high',waves:{...DEFAULT_WAVES},reflection:true,reflectionIntensity:.8,reflectionRoughness:.25,skyIntensity:.8,fresnel:1,normalStrength:1,shallowDistance:2.2,foam:.48,foamWidth:.22,coastalAttenuation:.45,caustics:.035,sunGlint:.8,deepColor:'#236d91',shallowColor:'#64c3c4',wakeIntensity:1,wakeLifetime:16,buoyancy:1,reflectionHz:10,reflectionResolution:0,transparency:.68,refraction:.5,shoreSpeed:1,windIntensity:.72,debug:'off'};
export function normalizeOcean(input:Partial<Omit<OceanSettings,'waves'>>&{waves?:Partial<WaveSettings>}={}):OceanSettings{
 const d=DEFAULT_OCEAN,clamp=(v:unknown,f:number,a:number,b:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(a,Math.min(b,v)):f;
 const result={...d,...input,waves:normalizeWaves(input.waves)};
 if(!['low','medium','high','ultra'].includes(result.quality))result.quality=d.quality;
 for(const key of ['reflectionIntensity','reflectionRoughness','skyIntensity','fresnel','normalStrength','foam','coastalAttenuation','caustics','sunGlint','wakeIntensity','buoyancy','refraction','shoreSpeed','windIntensity'] as const)result[key]=clamp(result[key],d[key],0,2);
 result.reflectionRoughness=clamp(result.reflectionRoughness,d.reflectionRoughness,0,1);result.reflectionIntensity=clamp(result.reflectionIntensity,d.reflectionIntensity,0,1);
 if(!WATER_DEBUG_VIEWS.includes(result.debug))result.debug='off';
 result.coastalAttenuation=clamp(result.coastalAttenuation,d.coastalAttenuation,0,1);result.reflection=typeof result.reflection==='boolean'?result.reflection:d.reflection;
 result.shallowDistance=clamp(result.shallowDistance,d.shallowDistance,.4,6);result.foamWidth=clamp(result.foamWidth,d.foamWidth,.05,1);result.surfLace=clamp(result.surfLace,0,0,1);
 result.transparency=clamp(result.transparency,d.transparency,0,1);
 result.reflectionHz=clamp(result.reflectionHz,d.reflectionHz,1,30);
 result.reflectionResolution=[0,128,256,512,768,1024].includes(result.reflectionResolution)?result.reflectionResolution:0;
 result.wakeLifetime=clamp(result.wakeLifetime,d.wakeLifetime,2,40);
 for(const key of ['deepColor','shallowColor'] as const)if(!/^#[0-9a-f]{6}$/i.test(result[key]))result[key]=d[key];
 return result;
}

type CoastField={texture:THREE.DataTexture;bounds:THREE.Vector4};
/** Rasterize the same rounded coast used by navigation, with a narrow distance band.
 * Texture coordinates remain fixed in world space throughout camera movement. */
export function createCoastField(world:WorldGraph):CoastField{
 const sections=coastlineForWorld(world).sections,points=sections.flat();
 const extent=Math.max(8,...points.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))+5)),size=384,span=extent*2,step=span/size,maxDistance=6;
 const distances=new Float32Array(size*size);distances.fill(maxDistance);
 const rock=new Uint8Array(size*size),widths=new Float32Array(size*size),classicDistances=distances,classicWidths=widths;
 for(const section of sections)for(let j=0;j<section.length-1;j++){
  const a=section[j]!,b=section[j+1]!,dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy||1;
  const pa=coastalProfile(world,a),pb=coastalProfile(world,b);
  const x0=Math.max(0,Math.floor((Math.min(a.x,b.x)-maxDistance+extent)/step)),x1=Math.min(size-1,Math.ceil((Math.max(a.x,b.x)+maxDistance+extent)/step));
  const y0=Math.max(0,Math.floor((Math.min(a.y,b.y)-maxDistance+extent)/step)),y1=Math.min(size-1,Math.ceil((Math.max(a.y,b.y)+maxDistance+extent)/step));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const wx=(x+.5)*step-extent,wy=(y+.5)*step-extent,t=Math.max(0,Math.min(1,((wx-a.x)*dx+(wy-a.y)*dy)/len)),dist=Math.hypot(wx-a.x-dx*t,wy-a.y-dy*t),i=y*size+x;
   if(dist<distances[i]!){distances[i]=dist;rock[i]=Math.round(THREE.MathUtils.lerp(pa.rock,pb.rock,t)*255);widths[i]=THREE.MathUtils.lerp(pa.width,pb.width,t);}
  }
 }
 const data=new Uint8Array(size*size*4);
 for(let i=0;i<distances.length;i++){data[i*4]=Math.round(Math.min(1,Math.max(0,distances[i]!-widths[i]!)/maxDistance)*255);data[i*4+1]=rock[i]!;data[i*4+2]=Math.round(Math.min(1,Math.max(0,classicDistances[i]!-classicWidths[i]!)/maxDistance)*255);data[i*4+3]=255;}
 const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);texture.magFilter=texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;
 return {texture,bounds:new THREE.Vector4(-extent,-extent,span,span)};
}

const VERTEX=`
${WAVE_GLSL}
uniform sampler2D uCoast;
uniform vec4 uBounds;
uniform float uAttenuation, uGeometry;
uniform mat4 uReflectionMatrix;
varying vec3 vWorld;
varying vec4 vReflection;
float coastDistance(vec2 p){
 vec2 uv=(p-uBounds.xy)/uBounds.zw;
 if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return 6.0;
 return texture2D(uCoast,uv).r*6.0;
}
void main(){
 vec3 p=position;
 float dist=coastDistance(p.xy);
 float attenuation=mix(1.0-uAttenuation,1.0,smoothstep(0.0,2.0,dist));
 p.z+=oceanWave(p.xy).x*attenuation*uGeometry;
 vWorld=p;
 vReflection=uReflectionMatrix*vec4(p,1.0);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);
}`;
const FRAGMENT=`
${WAVE_GLSL}
${WAVE_VELOCITY_GLSL}
uniform sampler2D uCoast, uReflection;
uniform vec4 uBounds;
uniform vec3 uDeep,uShallow,uSun,uSky,uSunColor;
uniform float uRippleDirection,uWindStrength;
uniform vec4 uVessels[8],uWakeSamples[16],uWakeTravel[16];
uniform float uVesselSpeed[8],uVesselCount,uWakeCount;
uniform vec4 uPointerWakes[12],uPointerRipples[4];
uniform float uReflectionOn,uReflectionIntensity,uRoughness,uSkyIntensity,uFresnel,uNormal,uShallowDistance,uFoam,uFoamWidth,uCaustics,uGlint,uAttenuation,uGrid,uDebug,uTransparency,uShoreSpeed,uSurfLace;
varying vec3 vWorld;
varying vec4 vReflection;
float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise21(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1)),f.x),f.y);
}
void main(){
 vec2 uv=(vWorld.xy-uBounds.xy)/uBounds.zw;
 vec3 coast=texture2D(uCoast,clamp(uv,0.0,1.0)).rgb;
 float dist=(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))?6.0:coast.r*6.0;
 float appearanceDist=(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))?6.0:coast.b*6.0;
 float shallow=1.0-smoothstep(0.0,uShallowDistance,appearanceDist);
 float atten=mix(1.0-uAttenuation,1.0,smoothstep(0.0,2.0,dist));
 float shoreDetail=mix(.35,1.0,smoothstep(0.0,1.4,dist));
 vec3 wave=oceanWave(vWorld.xy);
 vec2 wind=vec2(cos(uRippleDirection),sin(uRippleDirection)),crossWind=vec2(-wind.y,wind.x);
 float a=dot(vWorld.xy,wind)*12.0-uTime*1.3;
 float b=dot(vWorld.xy,wind*.8+crossWind*.6)*19.0-uTime*1.8;
 float c=dot(vWorld.xy,wind*.9-crossWind*.3)*7.7-uTime*.9;
 // Fade fine detail at distant, subpixel footprints.
 float detail=1.0-smoothstep(.015,.075,length(fwidth(vWorld.xy)));
 vec2 ripple=(wind*cos(a)*.032+(wind*.8+crossWind*.6)*cos(b)*.019+crossWind*cos(c)*.012)*uNormal*.45*detail*shoreDetail*clamp(uWindStrength,0.0,2.0)*smoothstep(.28,.75,abs(viewMatrix[2][2]));
 // Vessel wakes are drawn by the historical, directional wake ribbons.
 // Avoid radial disturbances around individual samples, which form rings.
 float wakeMask=0.0;
 float pointerFoam=0.0;
 vec2 pointerRipple=vec2(0.0);
 // A narrow centerline and two diverging arms follow the drag history.
 for(int i=0;i<11;i++){
  vec4 a=uPointerWakes[i],b=uPointerWakes[i+1];
  if(a.z>0.001&&b.z>0.001){
   vec2 segment=a.xy-b.xy;
   float len=length(segment);
   if(len>.001){
    vec2 dir=segment/len,side=vec2(-dir.y,dir.x);
    float t=clamp(dot(vWorld.xy-b.xy,segment)/(len*len),0.0,1.0);
    vec2 offset=vWorld.xy-mix(b.xy,a.xy,t);
    float lateral=dot(offset,side),along=dot(offset,dir);
    float tail=clamp((float(i)+1.0-t)/11.0,0.0,1.0);
    float strength=mix(b.z,a.z,t)*(1.0-tail*.65);
    float endFade=1.0-smoothstep(.025,.12,abs(along));
    float width=.065+tail*.42;
    float edge=1.0-smoothstep(.025,.115,abs(abs(lateral)-width));
    float center=(1.0-smoothstep(.025,.13,abs(lateral)))*.65;
    float band=(edge+center)*endFade*strength;
    pointerRipple+=side*sign(lateral)*band*.48;
    pointerFoam=max(pointerFoam,band*.58);
   }
  }
 }
 // Clicks and taps produce expanding circular rings.
 for(int i=0;i<4;i++){
  vec4 tap=uPointerRipples[i];
  if(tap.z>0.001){
   vec2 d=vWorld.xy-tap.xy;
   float radius=length(d),front=radius-tap.w*.32;
   float outer=(1.0-smoothstep(.045,.17,abs(front)))*tap.z;
   float inner=(1.0-smoothstep(.035,.13,abs(front+.20)))*tap.z*.75;
   float third=(1.0-smoothstep(.03,.10,abs(front+.37)))*tap.z*.45;
   float ring=outer+inner+third;
   pointerRipple+=d/max(radius,.001)*cos(front*32.0)*ring*.12;
   pointerFoam+=ring*.12;
  }
 }
 vec3 N=normalize(vec3(-wave.yz*atten-ripple-pointerRipple,1.0));
 vec3 V=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
 float nv=clamp(dot(N,V),0.0,1.0);
 float fresnel=clamp((.12+.88*pow(1.0-nv,5.0))*uFresnel,0.0,.92);
 vec3 base=mix(uDeep,uShallow,shallow*.9);
 float broad=noise21(vWorld.xy*.55+wind*uTime*.018);
 float swell=clamp(.5+wave.x*10.0,0.0,1.0);
 base*=mix(.92,1.08,swell)*(.97+.06*broad)+.65*dot(wave.yz,wind);
 base+=vec3(.008,.022,.026)*smoothstep(.70,.94,swell)*(.45+.55*broad);
 float filament=sin(dot(vWorld.xy,wind)*5.8-uTime*.8+noise21(vWorld.xy*.9)*2.5+wave.x*15.0);
 float crest=smoothstep(.94,.999,filament)*smoothstep(.52,.82,noise21(vWorld.xy*1.8+wind*uTime*.05));
 base+=vec3(.006,.014,.017)*crest*detail*shoreDetail;
 // Short wavelets stay in world-space cells and grow and fade independently.
 // Halving the cell area doubles their density without changing ocean physics.
 vec2 waveletSpace=vec2(dot(vWorld.xy,crossWind),dot(vWorld.xy,wind));
 vec2 cellSize=vec2(.622,.424);
 vec2 cell=floor(waveletSpace/cellSize);
 vec2 local=fract(waveletSpace/cellSize)-.5;
 float seed=hash21(cell);
 vec2 shift=vec2(hash21(cell+13.7),hash21(cell+41.3))-.5;
 float lifetime=1.5+hash21(cell+7.8)*2.0;
 float life=fract(uTime/lifetime+hash21(cell+23.1));
 float born=sin(3.14159265359*life);
 float waveScale=${OCEAN_WAVELET_SCALE_GLSL};
 local-=shift*vec2(.32,.30);
 local.y-=(life-.5)*.12;
 local/=waveScale;
 float span=mix(.12,.29,seed);
 float taper=1.0-smoothstep(span*.55,span,abs(local.x));
 float curve=local.y-.035*cos(local.x/span*2.0+seed*3.0);
 float aa=max(fwidth(curve),.004);
 float stroke=(1.0-smoothstep(.009,.009+aa,abs(curve)))*taper;
 float shimmer=.82+.18*sin(uTime*.8+seed*18.0);
 float waveletDetail=1.0-smoothstep(.025,.12,length(fwidth(vWorld.xy)));
 base=mix(base,base+vec3(.10,.16,.17),stroke*born*shimmer*waveletDetail*step(.28,seed)*.42*shoreDetail);

 vec2 cp=vWorld.xy*2.8+vec2(noise21(vWorld.xy*1.8),noise21(vWorld.xy*1.8+12.3))*1.8;
 float caustic=pow(max(0.0,1.0-abs(sin(cp.x*2.1+uTime*.45)*sin(cp.y*2.4-uTime*.38))),12.0);
 base+=vec3(.38,.58,.45)*caustic*shallow*shallow*uCaustics;
 vec3 sky=mix(uSky*.64,uSky*1.1,clamp(N.z*.55+nv*.45,0.0,1.0));
 vec2 reflUv=vReflection.xy/max(.0001,vReflection.w)+N.xy*(.012+.018*uRoughness);
 vec3 reflection=sky*uSkyIntensity;
 // Reflections only cover the mirror camera's view. Feather that edge into
 // the sky reflection so the render target cannot leave a straight seam.
 vec2 reflectionInset=min(reflUv,1.0-reflUv);
 float reflectionEdge=min(reflectionInset.x,reflectionInset.y);
 if(uReflectionOn>.5 && reflectionEdge>0.0){
  vec2 blur=vec2(.0015*uRoughness);
  vec3 planar=(texture2D(uReflection,reflUv).rgb*2.0+texture2D(uReflection,reflUv+blur).rgb+texture2D(uReflection,reflUv-blur).rgb)*.25;
  float coverage=smoothstep(0.0,.045,reflectionEdge);
  reflection=mix(reflection,planar,uReflectionIntensity*coverage);
 }
 vec3 L=normalize(uSun);
 float spec=pow(max(dot(N,normalize(L+V)),0.0),mix(180.0,24.0,uRoughness));
 vec3 color=mix(base,reflection,fresnel)+uSunColor*spec*uGlint*.65;
 float noise=noise21(vWorld.xy*3.2-wind*uTime*.15);
 float surge=.5+.5*sin(uTime*.9*uShoreSpeed+dot(vWorld.xy,crossWind)*1.5);
 float line=1.0-smoothstep(.02,uFoamWidth*(.55+.65*surge),abs(dist-(.06+.18*surge)));
 float exposure=mix(1.0,.68,coast.g);
 float foam=line*smoothstep(.35,.82,noise)*uFoam*(.35+.45*surge)*.55*exposure;

 // The wash follows the same coastline field as the existing surf. Two
 // narrow crests break apart at different scales rather than tinting the beach.
 float surfPixelWidth=max(.022,fwidth(dist));
 if(uSurfLace>.001&&dist<.28+surfPixelWidth){
  vec2 p=vWorld.xy;
  float breakup=noise21(p*12.0+crossWind*uTime*.09);
  float wobble=(noise21(p*5.0)-.5)*.052;
  float edge=abs(dist-(.008+.025*surge+wobble));
  float lip=1.0-smoothstep(.008,.008+surfPixelWidth,edge);
  float outer=1.0-smoothstep(.007,.007+surfPixelWidth,abs(dist-(.10+.06*surge+wobble)));
  float lace=lip*mix(.12,.73,breakup)+outer*smoothstep(.51,.82,breakup)*.32;
  foam=max(foam,lace*uSurfLace*exposure);
 }
 color=mix(color,vec3(.72,.88,.82),clamp(foam+pointerFoam,0.0,.85));
 // Optional logical hex grid, evaluated in world coordinates.
 if(uGrid>.5){
  float q=vWorld.x/1.5,r=vWorld.y/1.7320508-q*.5;
  vec3 cube=vec3(q,-q-r,r),rounded=floor(cube+.5),delta=abs(rounded-cube);
  if(delta.x>delta.y&&delta.x>delta.z)rounded.x=-rounded.y-rounded.z;
  else if(delta.y>delta.z)rounded.y=-rounded.x-rounded.z;
  else rounded.z=-rounded.x-rounded.y;
  vec2 local=abs(vWorld.xy-vec2(1.5*rounded.x,1.7320508*(rounded.z+rounded.x*.5)));
  float edge=.8660254-max(local.y,.8660254*local.x+.5*local.y);
  float grid=1.0-smoothstep(.006,.006+max(fwidth(edge),.003),edge);
  color=mix(color,color*vec3(.46,.63,.74),grid*.5);
 }
 if(uDebug>0.5&&uDebug<1.5)color=vec3(.5+wave.x*6.0);
 if(uDebug>1.5&&uDebug<2.5)color=N*.5+.5;
 if(uDebug>2.5&&uDebug<3.5)color=vec3(shallow);
 if(uDebug>3.5&&uDebug<4.5)color=vec3(foam);
 if(uDebug>4.5&&uDebug<5.5)color=vec3(wave.yz*2.0+.5,.5);
 if(uDebug>5.5&&uDebug<6.5)color=vec3(.5+oceanVelocity(vWorld.xy)*2.0);
 if(uDebug>6.5&&uDebug<7.5)color=vec3(dist/6.0);
 if(uDebug>7.5&&uDebug<8.5)color=vec3(reflUv,0.0);
 if(uDebug>8.5&&uDebug<9.5)color=N*.5+.5;
 if(uDebug>9.5&&uDebug<10.5)color=vec3(wakeMask);
 if(uDebug>10.5)color=vec3(wind*.5+.5,0.0);
 gl_FragColor=vec4(color,mix(.985,uTransparency,shallow)*(1.0-foam*.1)+foam*.1);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export function createOceanSurface(world:WorldGraph,input:OceanSettings=DEFAULT_OCEAN,concealed?:Record<string,HexTile>){
 const settings=normalizeOcean(input),coast=createCoastField(world),quality=settings.quality;
 const size=settings.reflectionResolution||(quality==='ultra'?768:quality==='high'?512:256);
 const target=settings.reflection&&quality!=='low'?new THREE.WebGLRenderTarget(size,size,{type:THREE.UnsignedByteType,depthBuffer:true}):null;
 const waves=settings.waves;
 const uniforms={
  uPointerWakes:{value:Array.from({length:12},()=>new THREE.Vector4())},uPointerRipples:{value:Array.from({length:4},()=>new THREE.Vector4())},
  uVessels:{value:Array.from({length:8},()=>new THREE.Vector4())},uWakeSamples:{value:Array.from({length:16},()=>new THREE.Vector4())},uWakeTravel:{value:Array.from({length:16},()=>new THREE.Vector4())},uVesselSpeed:{value:new Float32Array(8)},uVesselCount:{value:0},uWakeCount:{value:0},
  uRippleDirection:{value:waves.direction},uWindStrength:{value:1},uTime:{value:0},uAmplitude:{value:waves.amplitude},uLength:{value:waves.wavelength},uSpeed:{value:waves.speed},uSteepness:{value:waves.steepness},uDirection:{value:waves.direction},uWaveCount:{value:waves.count},
  uCoast:{value:coast.texture},uBounds:{value:coast.bounds},uAttenuation:{value:settings.coastalAttenuation},uGeometry:{value:1},
  uReflection:{value:target?.texture??null},uReflectionMatrix:{value:new THREE.Matrix4()},uReflectionOn:{value:target?1:0},uReflectionIntensity:{value:settings.reflectionIntensity},
  uRoughness:{value:settings.reflectionRoughness},uSkyIntensity:{value:settings.skyIntensity},uFresnel:{value:settings.fresnel},uNormal:{value:settings.normalStrength},
  uShallowDistance:{value:settings.shallowDistance},uFoam:{value:settings.foam},uFoamWidth:{value:settings.foamWidth},uSurfLace:{value:settings.surfLace??0},uCaustics:{value:settings.caustics},uGlint:{value:settings.sunGlint},
  uDeep:{value:new THREE.Color(settings.deepColor)},uShallow:{value:new THREE.Color(settings.shallowColor)},uTransparency:{value:settings.transparency},uShoreSpeed:{value:settings.shoreSpeed},uDebug:{value:WATER_DEBUG_VIEWS.indexOf(settings.debug)},uSun:{value:new THREE.Vector3(0,0,1)},uSunColor:{value:new THREE.Color(1,.89,.65)},uSky:{value:new THREE.Color('#b0dce9')},uGrid:{value:1}
 };
 const segments=quality==='low'?80:quality==='ultra'?240:180;
 const geometry=new THREE.PlaneGeometry(160,160,segments,segments);
 // Concentrate vertices around the playable board while keeping one seamless mesh.
 const positions=geometry.getAttribute('position') as THREE.BufferAttribute;
 for(let i=0;i<positions.count;i++){
  const remap=(v:number)=>{const t=v/80;return 12*t+68*t*t*t;};
  positions.setXY(i,remap(positions.getX(i)),remap(positions.getY(i)));
 }
 positions.needsUpdate=true;geometry.computeBoundingSphere();
 // Keep positions in world coordinates for the shared CPU/GPU field.
 geometry.translate(0,0,-.18);
 const material=new THREE.ShaderMaterial({uniforms,vertexShader:VERTEX,fragmentShader:FRAGMENT,side:THREE.FrontSide,transparent:true,depthWrite:false});
 const mesh=new THREE.Mesh(geometry,material);const coastalDetails=createCoastalDetails(world,concealed);mesh.add(coastalDetails.group);mesh.name='ContinuousOcean';mesh.frustumCulled=false;mesh.renderOrder=-2;
 // Leave enough depth for a whale's full swim pose below the wave troughs.
 const bedGeometry=new THREE.PlaneGeometry(160,160);bedGeometry.translate(0,0,-1.18);
 const bedMaterial=new THREE.ShaderMaterial({uniforms:{...uniforms,uRefraction:{value:settings.refraction}},vertexShader:`
 varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0);}
 `,fragmentShader:`
 uniform sampler2D uCoast;uniform vec4 uBounds;uniform float uTime,uRefraction,uAmplitude,uLength,uSpeed,uSteepness,uDirection,uWaveCount;varying vec2 p;
${WAVE_GLSL.replace("uniform float uTime, uAmplitude, uLength, uSpeed, uSteepness, uDirection, uWaveCount;","")}
 void main(){vec2 uv=(p-uBounds.xy)/uBounds.zw;vec3 coast=texture2D(uCoast,clamp(uv,0.0,1.0)).rgb;float d=coast.r;
 vec2 refracted=p+oceanWave(p).yz*uRefraction*.12;
 float grain=sin(refracted.x*17.0+sin(refracted.y*8.0))*sin(refracted.y*19.0)*.015;
 float beds=sin(refracted.x*2.3+sin(refracted.y*1.9))*cos(refracted.y*2.7-refracted.x*.7);
 float ridges=sin(refracted.y*11.0+sin(refracted.x*3.0)*2.0);
 vec3 sand=vec3(.38,.31,.16)+grain+vec3(.035,.027,.012)*beds+vec3(.009,.008,.004)*ridges;
 vec3 stone=vec3(.19,.22,.20)+grain+vec3(.035)*beds;
 vec3 bottom=mix(sand,stone,coast.g*smoothstep(-.8,.2,beds));
 gl_FragColor=vec4(mix(bottom,vec3(.015,.07,.12),smoothstep(.04,.55,d)),1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const seabed=new THREE.Mesh(bedGeometry,bedMaterial);seabed.name='OceanFloor';
 const mirror=new THREE.OrthographicCamera(),plane=new THREE.Plane(new THREE.Vector3(0,0,1),.18),bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const forward=new THREE.Vector3(),up=new THREE.Vector3(),lastMatrix=new THREE.Matrix4();let lastUpdate=-Infinity;
 let reflectionMs=0;
 // Keep this outside renderer.render(scene, camera). A nested reflection
 // render leaves Three's internal global clipping state set to the sea plane
 // during the parent draw, clipping submerged meshes on reflection frames.
 function renderReflection(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.Camera){
  if(!target||!mesh.visible||!(camera instanceof THREE.OrthographicCamera))return;
  const now=performance.now(),moved=!lastMatrix.equals(camera.matrixWorld);
  if(now-lastUpdate<(moved?Math.min(45,1000/settings.reflectionHz):1000/settings.reflectionHz))return;
  lastUpdate=now;lastMatrix.copy(camera.matrixWorld);
  mirror.copy(camera,false);mirror.layers.set(0);mirror.position.copy(camera.position);mirror.position.z=-.36-camera.position.z;
  camera.getWorldDirection(forward);forward.z*=-1;up.setFromMatrixColumn(camera.matrixWorld,1);up.z*=-1;mirror.up.copy(up);mirror.lookAt(mirror.position.clone().add(forward));mirror.updateMatrixWorld();
  uniforms.uReflectionMatrix.value.copy(bias).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
  const oldTarget=renderer.getRenderTarget(),planes=renderer.clippingPlanes,shadow=renderer.shadowMap.autoUpdate,needs=renderer.shadowMap.needsUpdate,xr=renderer.xr.enabled,start=performance.now();
  mesh.visible=false;seabed.visible=false;renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
  try{renderer.clippingPlanes=[plane];renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,mirror);}
  finally{renderer.setRenderTarget(oldTarget);renderer.clippingPlanes=planes;renderer.shadowMap.autoUpdate=shadow;renderer.shadowMap.needsUpdate=needs;renderer.xr.enabled=xr;mesh.visible=true;seabed.visible=true;}
  reflectionMs=performance.now()-start;
 };
 const sampleHeight=(x:number,y:number,time:number)=>{
  const {bounds,texture}=coast,uvx=(x-bounds.x)/bounds.z,uvy=(y-bounds.y)/bounds.w;
  let distance=6;
  if(uvx>=0&&uvx<=1&&uvy>=0&&uvy<=1){
   const image=texture.image as {data:Uint8Array;width:number;height:number},px=uvx*image.width-.5,py=uvy*image.height-.5;
   const ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy;
   const read=(a:number,b:number)=>image.data[(Math.max(0,Math.min(image.height-1,b))*image.width+Math.max(0,Math.min(image.width-1,a)))*4]!/255*6;
   distance=THREE.MathUtils.lerp(THREE.MathUtils.lerp(read(ix,iy),read(ix+1,iy),fx),THREE.MathUtils.lerp(read(ix,iy+1),read(ix+1,iy+1),fx),fy);
  }
  const t=THREE.MathUtils.smoothstep(distance,0,2),atten=THREE.MathUtils.lerp(1-settings.coastalAttenuation,1,t);
  return sampleOceanWave(x,y,time,settings.waves).height*atten;
 };
 return {mesh,seabed,settings,uniforms,renderReflection,sampleHeight,setPointerWakes(wakes:readonly THREE.Vector4[],ripples:readonly THREE.Vector4[]){
  for(let i=0;i<12;i++){if(wakes[i])uniforms.uPointerWakes.value[i]!.copy(wakes[i]!);else uniforms.uPointerWakes.value[i]!.set(0,0,0,0);}
  for(let i=0;i<4;i++){if(ripples[i])uniforms.uPointerRipples.value[i]!.copy(ripples[i]!);else uniforms.uPointerRipples.value[i]!.set(0,0,0,0);}
 },setVessels(vessels:readonly {x:number;y:number;heading:number;travelHeading?:number;speed:number;wake:readonly {x:number;y:number;time:number;speed:number}[]}[],time:number){
  const count=Math.min(8,vessels.length);uniforms.uVesselCount.value=count;let sampleCount=0;
  for(let i=0;i<count;i++){
   const v=vessels[i]!;uniforms.uVessels.value[i]!.set(v.x,v.y,Math.cos(v.heading),Math.sin(v.heading));
   uniforms.uVesselSpeed.value[i]=Math.min(1,v.speed/.17);
   for(const fraction of [.25,.7]){
    const point=v.wake[Math.floor((v.wake.length-1)*fraction)];if(!point)continue;
    uniforms.uWakeTravel.value[sampleCount]!.set(v.x,v.y,v.travelHeading??v.heading,0);
    uniforms.uWakeSamples.value[sampleCount++]!.set(point.x,point.y,Math.max(0,1-(time-point.time)/settings.wakeLifetime),Math.min(1,point.speed/.17));
   }
  }
  uniforms.uWakeCount.value=sampleCount;
 },get reflectionBytes(){return target?target.width*target.height*8:0;},applySettings(next:OceanSettings){
  Object.assign(settings,next);
  const w=next.waves;
  uniforms.uAmplitude.value=w.amplitude;uniforms.uLength.value=w.wavelength;uniforms.uSpeed.value=w.speed;uniforms.uSteepness.value=w.steepness;uniforms.uDirection.value=w.direction;uniforms.uWaveCount.value=w.count;
  bedMaterial.uniforms.uRefraction!.value=next.refraction;uniforms.uTransparency.value=next.transparency;uniforms.uShoreSpeed.value=next.shoreSpeed;
  if(target){const s=next.reflectionResolution||(quality==='ultra'?768:quality==='high'?512:256);if(target.width!==s)target.setSize(s,s);}
  uniforms.uDebug.value=WATER_DEBUG_VIEWS.indexOf(next.debug);uniforms.uAttenuation.value=next.coastalAttenuation;uniforms.uReflectionIntensity.value=next.reflectionIntensity;uniforms.uRoughness.value=next.reflectionRoughness;uniforms.uSkyIntensity.value=next.skyIntensity;uniforms.uFresnel.value=next.fresnel;uniforms.uNormal.value=next.normalStrength;
  uniforms.uShallowDistance.value=next.shallowDistance;uniforms.uFoam.value=next.foam;uniforms.uFoamWidth.value=next.foamWidth;uniforms.uSurfLace.value=next.surfLace??0;uniforms.uCaustics.value=next.caustics;uniforms.uGlint.value=next.sunGlint;
  uniforms.uDeep.value.set(next.deepColor);uniforms.uShallow.value.set(next.shallowColor);
 },get reflectionMs(){return reflectionMs;},update(time:number,sunDirection:number,grid:boolean,solar?:{x:number;y:number;z:number},sunColor?:string|THREE.Color,intensity=1,windDirection?:number,windStrength=1){
  uniforms.uTime.value=time;coastalDetails.update(time,sampleHeight);uniforms.uGrid.value=grid?1:0;if(solar)uniforms.uSun.value.set(solar.x,solar.y,solar.z).normalize();else uniforms.uSun.value.set(Math.cos(sunDirection)*9,Math.sin(sunDirection)*9,15).normalize();
  uniforms.uRippleDirection.value=windDirection??settings.waves.direction;uniforms.uWindStrength.value=windStrength;
  uniforms.uSunColor.value.set(sunColor??'#ffe3a6').multiplyScalar(intensity);
 },dispose(){coastalDetails.dispose();geometry.dispose();material.dispose();bedGeometry.dispose();bedMaterial.dispose();coast.texture.dispose();target?.dispose();}};
}
