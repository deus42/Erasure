shader_type spatial;

uniform sampler2D stone : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D relief : hint_normal, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D wear : hint_default_white, repeat_enable, filter_linear_mipmap_anisotropic;

float band(float distance_m, float radius) {
	float aa = max(fwidth(distance_m) * .55, .0005);
	return 1. - smoothstep(radius - aa, radius + aa, abs(distance_m));
}

void fragment() {
	// Full slabs, flush brass inlays and a ribbed insert at the street door.
	vec2 p = (UV - .5) * vec2(9., 7.);
	vec2 uv = p * .235;
	vec2 joint = abs(fract((p + .5) * 2.) - .5) * .5;
	float grout = max(band(joint.x - .25, .003), band(joint.y - .25, .003));
	vec2 tile = floor((p + .5) * 2.);
	float tone = fract(dot(tile, vec2(.39871, .8371)));
	vec3 albedo = texture(stone, uv).rgb;
	vec2 grad = texture(relief, uv).rg - .5;
	vec2 polish = texture(wear, uv).rg;
	vec3 base = albedo * vec3(.54, .77, .97) * (.83 + tone * .22);
	base *= 1. - .58 * grout;
	float edge = min(4.5 - abs(p.x), 3.5 - abs(p.y));
	float inlay = band(edge - .29, .011) + band(edge - .33, .004);
	// The worn standing line marks the public side of the glass.
	float counter = abs(p.x - .56);
	inlay += band(p.y - 1.16, .016) * step(counter, 1.68);
	inlay += band(counter - 1.68, .016) * step(abs(p.y - 1.0), .16);
	float rim = clamp(inlay, 0., 1.);
	vec2 inset = abs(p - vec2(-3.59, 2.37)) - vec2(.77, .82);
	float mat = 1. - smoothstep(-.004, .004, max(inset.x, inset.y));
	float rib = band(fract(p.x * 36.) - .5, .15);
	float rail = band(max(inset.x, inset.y), .019);
	// A trace of water from the rain on the visitor side of the threshold.
	float damp = smoothstep(.34, .82, polish.g + grad.y * .37) *
			exp(-dot(p - vec2(-3.22, 2.3), p - vec2(-3.22, 2.3)) * .42);
	base = mix(base, vec3(.016, .027, .036) * (.68 + rib * .7), mat);
	base = mix(base, vec3(.39, .24, .088), rim);
	ALBEDO = mix(base, vec3(.19, .23, .25), rail);
	NORMAL_MAP = vec3(.5 + grad * .31, 1.);
	ROUGHNESS = clamp(.28 + .26 * polish.g + mat * .16 - .28 * damp - .17 * rim, .14, .8);
	SPECULAR = .54;
	METALLIC = max(.5 * rim, .57 * rail);
	AO = polish.r;
}
