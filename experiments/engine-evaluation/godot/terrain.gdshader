shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;
uniform vec4 base_color : source_color = vec4(0.4,0.6,0.3,1.0);
uniform float rock_amount = 0.0;
uniform vec2 tile_center;
uniform int coast_mask = 0;
varying vec3 wp;
varying vec3 wn;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7))) * 43758.5453); }
float noise2(vec2 p) {
 vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
void vertex() { wp=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz; wn=normalize(MODEL_NORMAL_MATRIX*NORMAL); }
void fragment() {
 float broad=noise2(wp.xz*2.2)*0.6+noise2(wp.xz*7.0)*0.4;
 float fine=noise2(wp.xz*46.0);
 vec3 c=base_color.rgb*(0.78+0.30*broad+0.10*fine);
 float slope=1.0-clamp(wn.y,0.0,1.0);
 float rock=clamp(rock_amount*(smoothstep(0.13,0.55,slope)+smoothstep(0.55,1.15,wp.y)),0.0,1.0);
 c=mix(c,vec3(0.25,0.28,0.27)*(0.72+0.42*broad),rock);
 float shore=0.0;
 vec2 local=wp.xz-tile_center;
 for(int i=0;i<6;i++) {
  if ((coast_mask & (1 << i)) != 0) {
   float a=0.5235988+float(i)*1.0471976;
   float edge=dot(local,vec2(cos(a),-sin(a)));
   shore=max(shore,smoothstep(0.64,0.87,edge));
  }
 }
 shore *= 1.0-smoothstep(0.06,0.24,wp.y);
 c=mix(c,vec3(0.69,0.52,0.27)*(0.9+0.14*broad),shore*0.85);
 ALBEDO=c; ROUGHNESS=0.85; SPECULAR=0.24;
}
