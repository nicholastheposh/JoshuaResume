shader_type sky;

uniform vec3 zenith_color : source_color = vec3(0.08, 0.3, 0.7);
uniform vec3 mid_color : source_color = vec3(0.32, 0.64, 0.95);
uniform vec3 horizon_color : source_color = vec3(1.0, 0.84, 0.66);
uniform vec3 ground_color : source_color = vec3(0.7, 0.76, 0.9);
uniform vec3 sun_direction = vec3(-0.5, 0.45, -0.7);
uniform vec3 sun_color : source_color = vec3(1.0, 0.92, 0.72);
uniform float cloud_coverage = 0.5;
uniform float cloud_speed = 0.006;
uniform vec3 cloud_light : source_color = vec3(1.0, 0.97, 0.92);
uniform vec3 cloud_shade : source_color = vec3(0.6, 0.7, 0.92);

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

float fbm(vec2 p) {
	float value = 0.0;
	float amplitude = 0.5;
	for (int i = 0; i < 5; i++) {
		value += amplitude * value_noise(p);
		p = p * 2.03 + vec2(17.3, 9.1);
		amplitude *= 0.5;
	}
	return value;
}

void sky() {
	vec3 dir = normalize(EYEDIR);
	float h = dir.y;
	vec3 col;
	if (h >= 0.0) {
		float t = pow(h, 0.45);
		col = mix(horizon_color, mid_color, smoothstep(0.0, 0.35, t));
		col = mix(col, zenith_color, smoothstep(0.3, 1.0, t));
	} else {
		col = mix(horizon_color, ground_color, smoothstep(0.0, 0.5, -h));
	}
	vec3 sd = normalize(sun_direction);
	float sun_dot = dot(dir, sd);
	col += sun_color * smoothstep(0.9985, 0.9996, sun_dot) * 2.5;
	col += sun_color * pow(max(sun_dot, 0.0), 22.0) * 0.4;

	if (h > 0.01) {
		vec2 uv = dir.xz / (h + 0.22) * 1.5 + vec2(TIME * cloud_speed, 0.0);
		float n = fbm(uv);
		float c = smoothstep(1.0 - cloud_coverage, 1.0 - cloud_coverage + 0.22, n);
		float shifted = fbm(uv + sd.xz * 0.1);
		float lit = step(0.5, clamp((n - shifted) * 7.0 + 0.5, 0.0, 1.0));
		vec3 cloud_color = mix(cloud_shade, cloud_light, lit);
		col = mix(col, cloud_color, c * smoothstep(0.01, 0.22, h));
	}
	COLOR = col;
}
