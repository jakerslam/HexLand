shader_type spatial;
render_mode blend_mix, depth_draw_always, diffuse_burley, specular_schlick_ggx, cull_disabled;
uniform sampler2D screen_texture : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform vec4 deep_color : source_color = vec4(0.035,0.26,0.35,1.0);
uniform vec4 shallow_color : source_color = vec4(0.13,0.56,0.53,1.0);
varying vec3 wp;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p) {
 vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
void vertex() {
 wp=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz;
 VERTEX.y += sin(wp.x*1.8+wp.z*0.7+TIME*0.6)*0.004;
}
void fragment() {
 vec2 p=wp.xz*vec2(1.6,3.8)+vec2(TIME*0.16,TIME*0.09);
 float n=noise(p)*0.65+noise(p*2.4+TIME*0.08)*0.35;
 float dx=noise(p+vec2(0.06,0))-noise(p-vec2(0.06,0));
 float dz=noise(p+vec2(0,0.06))-noise(p-vec2(0,0.06));
 vec3 normal_world=normalize(vec3(dx*0.75,1.0,dz*0.75));
 NORMAL=normalize((VIEW_MATRIX*vec4(normal_world,0.0)).xyz);
 float fres=pow(1.0-clamp(dot(NORMAL,VIEW),0.0,1.0),3.0);
 vec3 refr=textureLod(screen_texture,SCREEN_UV+vec2(dx,dz)*0.001,1.0).rgb;
 vec3 water=mix(deep_color.rgb,shallow_color.rgb,0.28+n*0.16);
 ALBEDO=mix(mix(water,refr,0.09),vec3(0.55,0.72,0.76),fres*0.25);
 ROUGHNESS=0.31; METALLIC=0.06; SPECULAR=0.55; ALPHA=0.96;
}
