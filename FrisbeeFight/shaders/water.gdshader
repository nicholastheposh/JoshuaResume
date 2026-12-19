shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled;

uniform vec4 deep_color : source_color = vec4(0.04, 0.34, 0.5, 0.9);
uniform vec4 shallow_color : source_color = vec4(0.3, 0.8, 0.78, 0.85);
uniform float flow_speed = 0.5;

varying vec2 world_uv;

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float value_noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
		f.y);
}

void vertex() {
	world_uv = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	vec2 uv = world_uv * 0.06;
	float flow = TIME * flow_speed * 0.1;
	float n = value_noise(uv * vec2(1.0, 0.5) + vec2(0.0, flow));
	float ripples = smoothstep(0.66, 0.74, value_noise(uv * vec2(4.0, 1.4) + vec2(0.0, flow * 3.0)));
	vec3 col = mix(deep_color.rgb, shallow_color.rgb, n);
	col += ripples * 0.12;
	ALBEDO = col;
	ALPHA = mix(deep_color.a, shallow_color.a, n);
	ROUGHNESS = 0.1;
	METALLIC = 0.15;
	SPECULAR = 0.9;
}
