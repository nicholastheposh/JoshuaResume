shader_type canvas_item;

// Screen lens: widens the picture toward the bottom so a close chase camera makes
// the disc look broad and heavy. The HUD applies the same mapping to its markers.

uniform float strength = 0.3;
uniform float start = 0.42;
uniform sampler2D screen_tex : hint_screen_texture, filter_linear;

void fragment() {
	vec2 uv = SCREEN_UV;
	float t = smoothstep(start, 1.0, uv.y);
	float k = 1.0 - strength * t;
	uv.x = 0.5 + (uv.x - 0.5) * k;
	COLOR = vec4(texture(screen_tex, uv).rgb, 1.0);
}
