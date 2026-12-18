shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_back;

// The imported bus has a second pane buried behind the two gasketed panes.
uniform bool coach_backing = false;
uniform bool split_screen = false;
varying vec3 world;

void vertex() {
    world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

vec2 jitter(vec2 cell) {
    vec3 n = fract(cell.xyx * vec3(.1031, .103, .0973));
    n += dot(n, n.yzx + 33.33);
    return fract((n.xx + n.yz) * n.zy);
}

void fragment() {
    if (coach_backing && world.x > -10.55) {
        discard;
    }
    vec3 pane_normal = (INV_VIEW_MATRIX * vec4(NORMAL, 0.)).xyz;
    float width = abs(pane_normal.z) > .7 ? world.x : -world.z;
    vec2 p = vec2(split_screen ? -world.z - 2.88 : width, world.y - 1.18);
    float swept = 0.0;
    if (split_screen) {
        // Match the twin wipers and the 1.196 m pitch of their hinges.
        vec2 arm = vec2(mod(p.x, 1.196) - .358, p.y + .02);
        swept = (1.0 - smoothstep(.91, .94, length(arm)))
              * smoothstep(.16, .21, arm.y - arm.x * .27)
              * smoothstep(-.055, -.02, arm.x + arm.y * .37);
    }
    vec2 grid = p * vec2(49., 36.);
    vec2 seed = jitter(floor(grid));
    vec2 d = fract(grid) - .5 + (seed - .5) * .54;
    float aa = max(.025, length(fwidth(grid)) * .34);
    float bead = (1.0 - smoothstep(.085, .15 + aa, length(d))) * step(.60, seed.x);
    float column = p.x * 32. + sin(p.y * 11. + p.x * 9.) * .043;
    vec2 run = jitter(vec2(floor(column), 2.));
    float edge = fract(column) - .18 - .64 * run.x;
    float streak = (1. - smoothstep(.01, .07 + fwidth(column), abs(edge))) * smoothstep(.32, .94, run.y);
    float rain = (1. - .82 * swept) * (1. - smoothstep(.5, 1.5, aa));
    vec2 ripple = (d * bead * 1.3 + vec2(edge * .4, -.017) * streak) * rain;
    NORMAL = normalize(NORMAL + TANGENT * ripple.x + BINORMAL * ripple.y);
    float fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0., 1.), 3.);
    float water = (bead + .55 * streak) * rain;
    ALBEDO = vec3(.025, .064, .084);
    ROUGHNESS = clamp(.24 - .08 * swept - .085 * water, .12, .26);
    SPECULAR = .36;
    ALPHA = clamp((coach_backing ? .76 : .39) + .36 * fresnel + .13 * water - .065 * swept, .3, .92);
    EMISSION = vec3(.018, .046, .078) * (.44 + .65 * fresnel + .7 * water);
}
