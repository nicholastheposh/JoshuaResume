shader_type canvas_item;

// Impact frame: a hard, posterised, inverted flash with radial burst lines,
// shown for a couple of frames when a hit lands.

uniform float amount : hint_range(0.0, 1.0) = 0.0;
uniform float seed_value = 0.0;
uniform sampler2D screen_tex : hint_screen_texture, filter_linear;

void fragment() {
	vec3 c = texture(screen_tex, SCREEN_UV).rgb;
	float l = dot(c, vec3(0.299, 0.587, 0.114));
	float hard = step(0.45, 1.0 - l);
	vec2 d = SCREEN_UV - vec2(0.5);
	float radius = length(d);
	float angle = atan(d.y, d.x);
	float lines = step(0.6, fract(angle * 7.0 + seed_value));
	float burst = lines * smoothstep(0.12, 0.5, radius);
	vec3 col = mix(vec3(hard), vec3(1.0 - hard), burst);
	COLOR = vec4(col, amount);
}
