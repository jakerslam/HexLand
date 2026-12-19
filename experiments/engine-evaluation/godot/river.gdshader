shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
varying vec3 world_pos;
void vertex() { world_pos=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz; }
void fragment() {
 float bank=smoothstep(0.65,0.97,abs(UV.x*2.0-1.0));
 float stream=sin(UV.y*133.0-TIME*1.4+sin(UV.x*11.0+UV.y*22.0)*2.3+sin(UV.y*51.0+UV.x*8.0))*0.5+0.5;
 float glint=smoothstep(0.86,0.99,stream)*0.065;
 vec3 water=mix(vec3(0.045,0.24,0.27),vec3(0.12,0.38,0.36),stream*0.35);
 ALBEDO=mix(water+glint,vec3(0.43,0.36,0.21),bank*0.8);
 ROUGHNESS=mix(0.26,0.88,bank);
 SPECULAR=0.48;
}
