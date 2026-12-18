shader_type spatial;
render_mode unshaded, cull_back;

uniform bool moving = true;

float hash(vec2 seed) {
	vec3 v = fract(seed.xyx * vec3(.1031, .11369, .13787));
	v += dot(v, v.yzx + 19.19);
	return fract((v.x + v.y) * v.z);
}

// Windows in different towers share a warmth and a floor pitch. Their light
// falls out of focus behind the glass, with an occasional brighter sign.
vec3 skyline(vec2 uv, float scale) {
	vec2 cell = uv * vec2(37., 24.) * scale;
	float block = floor(cell.x / 5.);
	float district = hash(vec2(block, scale));
	cell.y += district * 7.;
	vec2 id = floor(cell);
	float n = hash(id);
	vec2 local = (fract(cell) - .5) * vec2(.93, 1.16);
	float radius = length(local);
	float mask = smoothstep(.91 - district * .68, 1.03 - district * .68, uv.y);
	float intensity = smoothstep(.63, .99, n) * mask;
	float disc = 1. - smoothstep(.07, .49, radius);
	vec3 tint = mix(vec3(.10, .64, .89), vec3(1., .48, .14), step(.61, district + .22 * n));
	return tint * (disc * intensity + .012 * mask);
}

vec3 bokeh(vec2 uv, float freq) {
	vec2 cell = uv * vec2(2., 1.) * freq;
	vec2 id = floor(cell);
	float n = hash(id + freq);
	vec2 p = fract(cell) - .5 + .24 * (vec2(n, hash(id.yx + 7.)) - .5);
	float d = length(p) / (.134 + n * .155);
	float strength = smoothstep(.71, 1., n) * smoothstep(.14, .7, uv.y);
	vec3 tint = mix(vec3(.055, .71, 1.1), vec3(1.7, .54, .12), step(.46, hash(id)));
	return tint * strength * (1. - smoothstep(.35, 1.15, d) + .36 * exp(-d * d * .7) * (1. - smoothstep(.94, 1.30, d)));
}

// Each lane carries a stream at its own speed. The tail stays fixed against
// the pane while the bead gathers, runs past, and leaves a wet, tapering track.
vec3 rivulet(vec2 uv, float t, float count) {
	float lane = floor(uv.x * count);
	float seed = hash(vec2(lane, count));
	float progress = t * (.046 + seed * .153) + .023 * sin(t * 1.87 + lane);
	float y = fract(uv.y * 1.48 + seed * 12. - progress);
	float x = fract(uv.x * count) - .5 + .54 * (seed - .5);
	x += .047 * sin(uv.y * 38. + lane) + .018 * sin(uv.y * 182. + seed * 102.);
	float tail = smoothstep(.03 + .39 * hash(vec2(seed, lane)), .66, y) * (1. - smoothstep(.65, .68, y));
	float streak = (1. - smoothstep(.009, .079, abs(x))) * tail;
	vec2 p = vec2(x, (y - .675) * count * .18);
	float drop = 1. - smoothstep(.053, .145, length(p));
	float glint = drop * smoothstep(-.02, .09, p.y) + streak * smoothstep(-.04, .025, x) * .34;
	return vec3(x * (drop + streak), glint, max(streak, drop)) * smoothstep(.27, .61, seed);
}

void fragment() {
	float t = moving ? TIME : 0.;
	vec3 water = rivulet(UV, t, 83.) + rivulet(UV + .039, t, 129.);
	vec2 fine = UV * vec2(208., 113.);
	vec2 id = floor(fine);
	vec2 p = fract(fine) - .5 + (vec2(hash(id), hash(id.yx)) - .5) * .54;
	float bead = (1. - smoothstep(.059, .19, length(p))) * smoothstep(.47, .98, hash(id + 17.));
	vec2 lens = vec2(water.x, water.z * .03) + p * bead;
	vec2 uv = UV + lens * .22;
	vec3 city = mix(vec3(.003, .011, .032), vec3(.007, .063, .095), uv.y);
	city += .65 * skyline(uv, 1.) + .19 * skyline(uv + .27, 1.66);
	city += 1.13 * bokeh(uv, 5.3) + .53 * bokeh(uv + .4, 8.7);
	// A soft tungsten reflection opposite the reading light.
	vec2 lamp = (uv - vec2(.302, .71)) * vec2(9., 4.8);
	city += vec3(.39, .142, .023) * exp(-dot(lamp, lamp));
	float fog = hash(vec2(floor(UV.x * 590.), 0.)) * .021 + .042 * smoothstep(.71, 1., UV.y);
	vec3 rim = mix(vec3(.24, .69, .95), city * 2.2, .42);
	ALBEDO = city * (1. - .31 * (water.z + bead)) + rim * (fog + 1.45 * water.y + bead * (.55 + p.y * 4.));
}
