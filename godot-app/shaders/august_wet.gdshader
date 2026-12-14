shader_type spatial;
render_mode cull_disabled;
uniform sampler2D stone : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D relief : hint_normal, repeat_enable, filter_linear_mipmap;
uniform sampler2D wear : hint_default_white, repeat_enable, filter_linear_mipmap;
uniform sampler2D tar_color : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D tar_normal : hint_normal, repeat_enable, filter_linear_mipmap;
uniform bool paving = false;
uniform bool markings = false;
uniform vec3 tint : source_color = vec3(1.);
varying vec3 world;

void vertex() {
    world = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz;
}

float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    p3 += dot(p3, p3.yzx+33.33);
    return fract((p3.x + p3.y) * p3.z);
}

float field(vec2 p) {
    vec2 i = floor(p);
    vec2 f = smoothstep(vec2(0.), vec2(1.), fract(p));
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x), mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}

// Isolated impacts fade inside their own cells. Vary the drift, radius and
// lifetime independently so the shower does not pulse on a common clock.
vec2 impact(vec2 p) {
    vec2 cell = floor(p);
    float enable = step(.62, hash(cell + 9.1));
    float size = hash(cell + 2.8);
    float phase = fract(TIME * (.68 + .93 * hash(cell - .34)) + hash(cell));
    vec2 d = fract(p) - .5 + (vec2(hash(cell + .7), hash(cell - .2)) - .5) * .44;
    float r = length(d);
    float crest = r - phase * (.14 + size * .12);
    // Let a weaker second ring trail the expanding front in deep water.
    float envelope = smoothstep(-.095, -.012, crest) * (1. - smoothstep(.0, .031, crest));
    float wave = sin(crest * 134.) * envelope * smoothstep(.0, .025, r);
    return d / max(r, .001) * wave * enable * (1. - phase * phase);
}

// Narrow practicals disappear from the SSR buffer as the camera moves. Resolve
// their vertical extent along the reflected ray, in metres above the road.
float highlight(vec3 ray, vec3 source, float width, float height) {
    vec3 delta = source - world;
    float travel = dot(delta.xz, ray.xz) / max(dot(ray.xz, ray.xz), .04);
    if (travel <= 0.) {
        return 0.;
    }
    vec3 miss = delta - travel * ray;
    float blur = .018 * travel;
    vec2 spread = vec2(width + blur, height + 5.2 * blur);
    vec2 error_sq = vec2(dot(miss.xz, miss.xz), miss.y * miss.y) / (spread * spread);
    return exp2(-error_sq.x - error_sq.y) * smoothstep(0., .65, travel) / (1. + .021 * travel * travel);
}

vec3 practicals(vec3 ray) {
    // Match the awning lanterns, upper room and blade in Kissa's local frame.
    float lanterns = highlight(ray, vec3(-6.21, 1.97, -7.86), .14, .63)
                   + highlight(ray, vec3(-3.55, 1.97, -10.52), .14, .63);
    float window = highlight(ray, vec3(-5.34, 1.69, -9.65), 1.32, .62);
    float room = highlight(ray, vec3(-5.97, 4.22, -10.27), .91, .61);
    vec3 light = vec3(1., .48, .135) * (1.2 * lanterns + .38 * window + .17 * room);
    light += vec3(.93, .86, .62) * .18 * highlight(ray, vec3(-3.97, 4.14, -10.89), .11, .65);
    light += vec3(1., .055, .022) * 1.32 * highlight(ray, vec3(-3.57, 2.52, -12.55), .13, .86);
    light += vec3(.83, .61, .38) * highlight(ray, vec3(-2.41, 4.017, -11.33), .17, 1.06);
    light += vec3(.42, .62, .78) * highlight(ray, vec3(2.41, 4.017, -9.29), .16, 1.12);
    // Keep headlamp spill in the path of the low beams. An isotropic reflection
    // of the bulbs used to create detached discs well outside those paths.
    float travel = world.x + 10.25;
    float lateral = abs(abs(world.z + 2.88) - .895);
    float streak = (1. - smoothstep(.012, .12 + .035 * max(travel, 0.), lateral))
                 * smoothstep(.0, .45, travel) * (1. - smoothstep(.65, 3.76, travel));
    return light + vec3(.044, .069, .089) * streak;
}

float rut(vec2 p) {
    vec2 offset = abs(p - vec2(0., -1.46));
    vec2 tracks = 1. - smoothstep(vec2(.04), vec2(.39), min(abs(offset - .83), abs(offset - 2.28)));
    return max(tracks.x, tracks.y);
}

float surface_water(vec2 p, float gutter, float tracks, vec2 warp) {
    vec2 q = p + .49 * warp + .22 * (field(p * 2.73) - .5);
    vec2 channel = mix(q, q.yx, smoothstep(2.6, 3.65, abs(p.x)));
    float basin = .52 * field(q * .68) + .32 * field(channel * vec2(3.21, .71))
                + .16 * field(q * 5.3);
    float drain = 1. - smoothstep(.15, 1.46, length((q - vec2(-1.69, -5.03)) * vec2(1., 1.43)));
    return smoothstep(.491, .672, basin + .18 * gutter + .081 * tracks + .15 * drain);
}

float paint_coverage(vec2 p, vec2 edge, float tracks, float relief_ao, float grain) {
    float margin = min(edge.x, edge.y);
    float edge_loss = 1. - smoothstep(.002, .043, margin);
    vec2 along = abs(p.x) < 3.3 ? p : p.yx;
    float scuff = field(along * vec2(14., 1.86));
    float chips = field(p * 27.);
    float loss = .22 * tracks * (.46 + scuff) + .32 * edge_loss + .39 * chips
               + .23 * field(p * 4.5) + .41 * grain + .32 * (1. - relief_ao);
    return (.47 - .17 * tracks) * (1. - smoothstep(.56, .82, loss));
}

void fragment() {
    vec2 p = world.xz;
    vec2 uv = paving ? p * .28 : p * .52;
    vec3 orm = texture(wear, uv).rgb;
    vec3 color = texture(stone, uv).rgb;
    vec2 slope = texture(relief, uv).xy * 2. - 1.;
    vec2 inset = vec2(3.30, 2.84) - abs(p - vec2(0., -1.46));
    float gutter = 1. - smoothstep(.07, 1.03, abs(max(inset.x, inset.y)));
    float water;
    float rough;
    vec2 gradient;
    if (paving) {
        vec2 t = p * vec2(1.6, 2.4);
        t.x += .5 * mod(floor(t.y), 2.);
        if (markings) {
            // Centre the 30 cm tenji row on each sloping curb cut.
            vec2 curb = abs(p - vec2(0., -1.46)) - vec2(3.30, 2.84);
            t = (curb - .68) / .30 + .5;
        }
        float slab = hash(floor(t));
        vec2 q = fract(t) - .5;
        vec2 seam = smoothstep(vec2(.471), vec2(.499), abs(q));
        float grout = max(seam.x, seam.y);
        water = smoothstep(.23, .78, .43 * slab + .57 * field(p * 1.18)) * (1. - grout);
        rough = mix(.48, .15, water) + grout * .11;
        gradient = slope * mix(.16, .05, water) + q * seam * .45;
        if (markings) {
            vec2 stud = fract(t * 5.) - .5;
            float radius = length(stud);
            float cap = 1. - smoothstep(.135, .205, radius);
            float bevel = smoothstep(.055, .155, radius) * (1. - smoothstep(.155, .23, radius));
            gradient = gradient * .19 + stud * bevel * 3.1;
            float traffic = 1. - smoothstep(.13, .82, min(abs(abs(p.x) - 5.75), abs(abs(p.y + 1.46) - 5.29)));
            float dirt = .47 * bevel + .23 * field(p * 13.4) + .14 * (1. - cap);
            color = mix(tint, vec3(.126, .093, .05), .48 * traffic)
                  * (.92 + .16 * slab + .18 * cap - dirt);
            rough -= .065 * cap;
        } else {
            color *= .62 + .35 * slab;
            color *= .79 + .38 * field(p * 4.3);
        }
        color *= (1. - .96 * grout) * (1. - gutter * (.20 + .37 * field(p * 3.5)));
        rough += .17 * grout;
        color *= mix(.81, .55, water);
    } else {
        vec2 tar_uv = p * .163 + vec2(.43, .14);
        vec2 crack = texture(tar_normal, tar_uv).xy * 2. - 1.;
        float tar_sample = texture(tar_color, tar_uv).r;
        vec2 micro = texture(relief, p * 2.4).rg * 2. - 1.;
        float grit = hash(floor(p * 94.));
        float aggregate = clamp((orm.g - .595) * 3.8 + (color.g - .032) * 6. + .53 * (grit - .5), 0., 1.);
        float tar = 1. - smoothstep(.006, .030, tar_sample);
        float tracks = rut(p);
        water = surface_water(p, gutter, tracks, crack);
        color = max(vec3(.008), (color - .03) * 1.39 + vec3(.042, .045, .05));
        color *= (.66 + .79 * aggregate) * (1. - .44 * tar);
        if (markings) {
            vec2 edge = min(UV, UV2 - UV);
            float paint = paint_coverage(p, edge, tracks, orm.r, aggregate);
            color = mix(color, tint * (.74 + .30 * grit), paint);
        }
        color *= mix(.88, .37, water);
        rough = mix(.36 + orm.g * .23 + .108 * grit - .10 * tar, .107 + .044 * orm.g, water);
        gradient = (slope * .78 + micro * .52 + crack * .126) * (1. - .95 * water);
        gradient += vec2(grit - .5, aggregate - .5) * .068 * (1. - water);
    }
    if (water > .35) {
        vec2 waves = impact(p * 1.69) + .62 * impact(p * 2.72 + 2.7);
        vec2 drift = TIME * vec2(.14, -.056);
        vec2 ripple = vec2(field(p * vec2(10., 19.) + drift), field(p.yx * vec2(18., 8.) - drift)) - .5;
        float impact_strength = paving ? .043 : mix(.043, .081, smoothstep(.71, 1., water));
        gradient += (ripple * .041 + waves * impact_strength) * smoothstep(.35, .93, water);
    }
    NORMAL = normalize(NORMAL + (VIEW_MATRIX * vec4(gradient.x, 0., gradient.y, 0.)).xyz);
    vec3 ray = reflect(normalize(world - CAMERA_POSITION_WORLD), normalize(vec3(gradient.x, 1., gradient.y)));
    EMISSION = practicals(ray) * mix(.035, .81, water) * (paving ? .46 : 1.);
    ALBEDO = color;
    METALLIC = 0.;
    SPECULAR = .41;
    ROUGHNESS = rough;
}
