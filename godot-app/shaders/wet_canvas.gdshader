shader_type spatial;
render_mode cull_disabled;

uniform float panels;

void vertex() {
    float across = UV.x * panels * PI;
    float span = sin(UV.y * PI);
    float sag = sin(across);
    VERTEX.y -= .028 * sag * sag * span;
    NORMAL = normalize(vec3(.028 * PI * panels / 4.17 * sin(2. * across) * span,
                            1., .028 * PI / 2.44 * sag * sag * cos(UV.y * PI)));
}

void fragment() {
    float panel = UV.x * panels;
    float offset = fract(panel + .5) - .5;
    float seam = 1. - smoothstep(.007, .028, abs(offset));
    float welt = 1. - smoothstep(.003, .012, abs(abs(offset) - .023));
    // Filter the crossed yarns out at overview scale before they form moiré.
    vec2 thread = UV * vec2(396., 245.);
    vec2 resolved = 1. - smoothstep(vec2(.22), vec2(.52), fwidth(thread));
    vec2 weave = sin(thread * TAU) * resolved;
    float grain = weave.x * weave.y;
    float run = sin(UV.x * 139. + sin(UV.y * 6.)) * sin(UV.x * 37.);
    float edge = smoothstep(.858, .94, UV.y + .017 * run);
    float drip = smoothstep(.958, .981, UV.y + .006 * run);
    float damp = .34 + .14 * run + .38 * edge + .10 * drip;
    float fade = .95 + .05 * sin(floor(panel) * 7.72);
    vec3 cloth = vec3(.016, .052, .058) * fade * (1. + .085 * grain);
    cloth *= (1. + .31 * seam - .23 * welt) * (1. - .43 * damp);
    ALBEDO = cloth;
    NORMAL_MAP = vec3(.5 + .042 * weave + vec2(.095 * sign(offset) * seam, 0.), 1.);
    ROUGHNESS = clamp(.59 - .29 * damp + .04 * grain - .06 * drip, .24, .65);
    SPECULAR = .31;
    CLEARCOAT = .05 + .19 * edge;
    CLEARCOAT_ROUGHNESS = .35 - .08 * drip;
    if (!FRONT_FACING) {
        EMISSION = vec3(.038, .016, .005) * (1. - .6 * UV.y) * (1. - .26 * seam);
    }
}
