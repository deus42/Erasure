shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;

// #d99b4e and #67c3d6 in sRGB. Keep highlights below the street's glow threshold.
uniform vec3 amber : source_color = vec3(0.851, 0.608, 0.306);
uniform vec3 cyan : source_color = vec3(0.404, 0.765, 0.839);
uniform bool cool = false;
uniform bool inspected = false;
uniform bool pinpoint = false;

void vertex() {
	if (pinpoint) {
		// Only the fine glint faces the lens. The ring lies on the actual surface.
		MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1],
				INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
	}
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float pulse = 0.89 + 0.11 * sin(TIME * 2.2);
	float coverage;
	if (pinpoint) {
		p.y += 0.12 * sin(TIME * 2.2);
		float core = length(vec2(p.x, p.y * 3.2));
		coverage = 0.76 * (1.0 - smoothstep(0.18, 0.89, core))
				+ 0.45 * (1.0 - smoothstep(0.0, 0.94, length(vec2(4.0 * p.x, p.y))));
	} else {
		float r = length(p);
		float aa = max(fwidth(r), 0.009);
		float rim = 1.0 - smoothstep(0.014, 0.021 + aa, abs(r - 0.80));
		coverage = 0.73 * rim + 0.10 * (1.0 - smoothstep(0.48, 0.99, r));
	}
	vec3 ink = cool ? cyan : amber;
	ALBEDO = inspected ? mix(ink, vec3(0.32), 0.5) : ink;
	ALPHA = min(coverage, 1.0) * pulse * (inspected ? 0.36 : 1.0);
}
