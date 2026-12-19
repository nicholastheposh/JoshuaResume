shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_always;

// Anime-style wind wall: bright swirling streaks on a pale blue body that is
// opaque enough to hide the outside world.

uniform vec3 base_color : source_color = vec3(0.22, 0.42, 0.78);
uniform float speed = 0.35;
uniform float opacity = 0.97;
uniform float swirl_twist = 6.0;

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
	float around = UV.x * 14.0;
	float height = UV.y * 26.0;
	float swirl = around + UV.y * swirl_twist - TIME * speed * 9.0;
	float streak = smoothstep(0.62, 0.95, value_noise(vec2(swirl, height * 1.6 - TIME * speed * 4.0)));
	float body = value_noise(vec2(UV.x * 5.0 + UV.y * 3.0 - TIME * speed * 2.0, UV.y * 6.0));
	vec3 col = mix(base_color * 0.5, base_color * 1.1, body);
	col += vec3(streak) * 0.55;
	float fine = smoothstep(0.8, 0.98, value_noise(vec2(swirl * 2.3, height * 4.0 - TIME * speed * 7.0)));
	col += vec3(fine) * 0.3;
	ALBEDO = col;
	ALPHA = opacity;
}
