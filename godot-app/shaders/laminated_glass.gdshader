shader_type spatial;
varying vec3 world;

void vertex() {
    world = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz;
}

vec2 jitter(vec2 cell) {
    vec3 n = fract(cell.xyx * vec3(.1031, .103, .0973));
    n += dot(n, n.yzx + 33.33);
    return fract((n.xx + n.yz) * n.zy);
}

void fragment() {
    vec2 p = vec2(-world.z - 2.88, world.y - 1.18);
    vec2 pane = vec2(mod(p.x, 1.196) - .598, p.y);
    // Each blade clears a sector above its bottom hinge.
    vec2 arm = pane - vec2(-.24, -.02);
    float arc = (1. - smoothstep(.91, .94, length(arm)))
              * smoothstep(.16, .21, arm.y - arm.x * .27)
              * smoothstep(-.055, -.02, arm.x + arm.y * .37);
    vec2 grid = p * vec2(45., 29.);
    vec2 seed = jitter(floor(grid));
    vec2 d = fract(grid) - .5 + (seed - .5) * .55;
    float radius = .11 + .105 * seed.y;
    float bead = (1. - smoothstep(radius * .58, radius, length(d))) * step(.54, seed.x);
    float column = p.x * 26. + sin(p.y * 11. + p.x * 9.) * .043;
    vec2 run = jitter(vec2(floor(column), 2.));
    float edge = fract(column) - .18 - .64 * run.x;
    float streak = (1. - smoothstep(.018, .095, abs(edge))) * smoothstep(.23, .95, run.y);
    vec2 slope = (d * bead * 1.9 + vec2(edge * 1.1, -.014) * streak) * (1. - arc);
    vec3 n = normalize(vec3(1., .09 + p.y * .08 + slope.y, -p.x * .19 - slope.x));
    vec3 incident = normalize(world - CAMERA_POSITION_WORLD);
    vec3 r = reflect(incident, n);
    vec3 through = refract(incident, n, .66);
    float sky = smoothstep(.12, .83, r.y);
    float band = exp(-abs(r.z + .54) * 32.) * smoothstep(.25, .6, p.y);
    float shade = smoothstep(.03, .4, p.y) * (1. - smoothstep(1.13, 1.56, p.y));
    ALBEDO = vec3(.021, .049, .064) * (1. - .32 * arc) * (.8 + .35 * abs(through.y));
    EMISSION = vec3(.024, .053, .085) * sky * (.35 + shade)
             + vec3(.17, .082, .041) * band * shade;
    NORMAL = (VIEW_MATRIX * vec4(n, 0.)).xyz;
    METALLIC = .34;
    ROUGHNESS = mix(.21 - .09 * streak - .07 * bead, .105, arc);
}
