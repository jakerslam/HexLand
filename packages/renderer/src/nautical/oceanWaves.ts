export interface WaveSettings {
 amplitude:number; wavelength:number; speed:number; steepness:number; direction:number; count:number;
}
export const DEFAULT_WAVES:Readonly<WaveSettings>={amplitude:.65,wavelength:1,speed:1,steepness:.45,direction:28*Math.PI/180,count:3};
export const WAVE_COMPONENTS=[
 {angle:0,length:5.8,amplitude:.026,phase:.3},
 {angle:.42,length:3.7,amplitude:.014,phase:2.1},
 {angle:-.71,length:2.45,amplitude:.008,phase:4.4},
 {angle:1.16,length:1.55,amplitude:.004,phase:1.4},
 {angle:-1.35,length:8.9,amplitude:.012,phase:5.7},
] as const;
export function oceanWaveletScale(progress:number){return .5+.5*Math.sin(Math.PI*Math.max(0,Math.min(1,progress)));}
export const OCEAN_WAVELET_SCALE_GLSL='0.5+0.5*sin(3.14159265359*life)';
export function normalizeWaves(input:Partial<WaveSettings>={}):WaveSettings{
 input=input&&typeof input==='object'?input:{};
 const clamp=(n:number|undefined,f:number,lo:number,hi:number)=>Number.isFinite(n)?Math.max(lo,Math.min(hi,n!)):f;
 return {amplitude:clamp(input.amplitude,DEFAULT_WAVES.amplitude,0,3),wavelength:clamp(input.wavelength,1,.4,3),speed:clamp(input.speed,1,0,3),steepness:clamp(input.steepness,.45,0,1),direction:clamp(input.direction,DEFAULT_WAVES.direction,-Math.PI*4,Math.PI*4),count:Math.round(clamp(input.count,DEFAULT_WAVES.count,1,5))};
}
/** Height-field waves in board XY with Z up. Derivatives include the second harmonic.
 * The same component table generates the vertex shader below. */
export function sampleOceanWave(x:number,y:number,time:number,directionOrSettings:number|WaveSettings=DEFAULT_WAVES){
 const cfg=typeof directionOrSettings==='number'?{...DEFAULT_WAVES,direction:directionOrSettings}:directionOrSettings;
 let height=0,slopeX=0,slopeY=0,velocity=0;
 for(let i=0;i<cfg.count;i++){
  const w=WAVE_COMPONENTS[i]!,angle=cfg.direction+w.angle,dx=Math.cos(angle),dy=Math.sin(angle),k=2*Math.PI/(w.length*cfg.wavelength),omega=Math.sqrt(9.81*k)*.18*cfg.speed;
  const p=k*(x*dx+y*dy)-omega*time+w.phase,a=w.amplitude*cfg.amplitude,harmonic=cfg.steepness*.22;
  height+=a*(Math.sin(p)+harmonic*Math.sin(2*p));
  const derivative=a*(Math.cos(p)+2*harmonic*Math.cos(2*p));
  slopeX+=derivative*k*dx;slopeY+=derivative*k*dy;velocity-=derivative*omega;
 }
 const length=Math.hypot(slopeX,slopeY,1);
 return {height,slopeX,slopeY,velocity,normal:{x:-slopeX/length,y:-slopeY/length,z:1/length},intensity:Math.abs(height)};
}
export const WAVE_GLSL=`
uniform float uTime, uAmplitude, uLength, uSpeed, uSteepness, uDirection, uWaveCount;
vec3 oceanWave(vec2 xy) {
 float h=0.0; vec2 slope=vec2(0.0);
 ${WAVE_COMPONENTS.map((w,i)=>`
 if(uWaveCount > ${i+.5}) {
  float angle=uDirection+(${w.angle.toFixed(4)});
  vec2 dir=vec2(cos(angle),sin(angle));
  float k=6.28318530718/(${w.length.toFixed(4)}*uLength);
  float omega=sqrt(9.81*k)*0.18*uSpeed;
  float p=k*dot(xy,dir)-omega*uTime+${w.phase.toFixed(4)};
  float a=${w.amplitude.toFixed(4)}*uAmplitude;
  float harmonic=uSteepness*0.22;
  h+=a*(sin(p)+harmonic*sin(2.0*p));
  slope+=a*(cos(p)+2.0*harmonic*cos(2.0*p))*k*dir;
 }`).join('\n')}
 return vec3(h,slope);
}`;

/** Time derivative for diagnostic visualization. */
export const WAVE_VELOCITY_GLSL=`
float oceanVelocity(vec2 xy){
 float velocity=0.0;
 ${WAVE_COMPONENTS.map((w,i)=>`
 if(uWaveCount > ${i+.5}){
  float a=uDirection+(${w.angle.toFixed(4)});
  float k=6.28318530718/(${w.length.toFixed(4)}*uLength);
  float omega=sqrt(9.81*k)*.18*uSpeed;
  float p=k*dot(xy,vec2(cos(a),sin(a)))-omega*uTime+${w.phase.toFixed(4)};
  velocity-=${w.amplitude.toFixed(4)}*uAmplitude*(cos(p)+2.0*uSteepness*.22*cos(2.0*p))*omega;
 }`).join('\n')}
 return velocity;
}`;
