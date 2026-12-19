shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never;

uniform vec4 tint : source_color = vec4(0.3, 0.9, 1.0, 1.0);
uniform float speed = 1.2;
uniform float intensity = 1.0;
uniform float scroll_direction = 1.0;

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

void fragment() {
	vec2 p = vec2(UV.x * 16.0, UV.y * 5.0 - TIME * speed * scroll_direction);
	float streak = smoothstep(0.58, 0.92, value_noise(vec2(p.x, p.y * 3.0)));
	float rim = 1.0 - abs(dot(normalize(NORMAL), normalize(VIEW)));
	float ends = smoothstep(0.0, 0.14, UV.y) * smoothstep(1.0, 0.82, UV.y);
	float a = (streak * 0.7 + pow(rim, 2.0) * 0.25) * ends * intensity * 0.42;
	ALBEDO = tint.rgb * 1.15;
	ALPHA = clamp(a, 0.0, 1.0) * tint.a;
}
