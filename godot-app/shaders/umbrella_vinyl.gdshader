shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_back, specular_schlick_ggx;

uniform bool folded = false;
varying vec3 local;
varying vec3 across;
varying vec3 along;

void vertex() {
    local = VERTEX;
    // Eight gathered folds follow the original ribs down to the ferrule.
    if (folded) {
        float angle = atan(VERTEX.z, VERTEX.x);
        VERTEX.xz *= .91 + .09 * cos(8. * angle + VERTEX.y * 5.);
    }
    across = (MODELVIEW_MATRIX * vec4(1., 0., 0., 0.)).xyz;
    along = (MODELVIEW_MATRIX * vec4(0., 0., 1., 0.)).xyz;
}

void fragment() {
    // Metre-space droplets remain fixed to the film as the player turns.
    vec2 grid = (folded ? local.xy : local.xz) * 55.;
    vec3 n = fract(floor(grid).xyx * vec3(.1031, .103, .0973));
    n += dot(n, n.yzx + 33.33);
    vec2 seed = fract((n.xx + n.yz) * n.zy);
    vec2 d = fract(grid) - .5 + (seed - .5) * .54;
    float footprint = length(fwidth(grid));
    float drop = (1. - smoothstep(.055, .155 + footprint * .18, length(d)))
               * step(.38, seed.y) * (1. - smoothstep(.5, 1.3, footprint));
    NORMAL = normalize(NORMAL + (across * d.x + along * d.y) * (.78 * drop));
    float rim = pow(1. - clamp(dot(NORMAL, VIEW), 0., 1.), 3.);
    ALBEDO = vec3(.085, .155, .185);
    ROUGHNESS = .205 - .04 * drop + .012 * rim;
    SPECULAR = .185;
    EMISSION = vec3(.052, .085, .11) * (rim + .36 * drop);
    ALPHA = (folded ? .64 : .154) + .21 * rim + .105 * drop;
}
