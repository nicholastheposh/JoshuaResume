shader_type spatial;
render_mode unshaded, cull_back;

uniform vec3 light_direction = vec3(-0.5, 0.7, -0.5);
uniform vec4 light_color : source_color = vec4(1.0, 0.98, 0.94, 1.0);
uniform vec4 shade_color : source_color = vec4(0.62, 0.72, 0.92, 1.0);

varying vec3 world_normal;

void vertex() {
	world_normal = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	float d = dot(normalize(world_normal), normalize(light_direction));
	float band = smoothstep(-0.12, 0.22, d);
	ALBEDO = mix(shade_color.rgb, light_color.rgb, band);
}
