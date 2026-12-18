shader_type spatial;

uniform sampler2D concrete : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D relief : hint_normal, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D orm : hint_default_white, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D stain : repeat_enable, filter_linear_mipmap_anisotropic;

float stripe(float distance_m, float half_width) {
    float edge = max(fwidth(distance_m) * .55, .001);
    return 1. - smoothstep(half_width - edge, half_width + edge, abs(distance_m));
}

void fragment() {
    vec2 p = (UV - .5) * vec2(14., 10.);
    vec2 uv = p / 4.8 + vec2(.15, .41);
    vec3 stone = texture(concrete, uv).rgb;
    vec2 detail = texture(relief, uv).rg * 2. - 1.;
    vec2 wear = texture(orm, uv).rg;
    float grain = texture(stain, p * .61).r;
    float tide = texture(stain, p * .073).r * .7 + texture(stain, p * .24).g * .3;
    float traffic = abs(p.y + 2.15);
    float track = abs(traffic - .76);
    float wheels = (1. - smoothstep(.05, .19, track)) * (1. - smoothstep(-2., 1., p.x));
    float water = smoothstep(.515, .565, tide + .15 * (grain - .5) - .03 * wheels);

    // Abraded lane boundaries, cross-hatching at the shutter and a dotted stop line.
    float lanes = stripe(traffic - 1.39, .037) * step(p.x, -1.5);
    float hatching = stripe(fract((p.x + p.y) * 2.3) - .5, .19)
        * step(p.x, -6.26) * step(traffic, 1.34);
    float stop = stripe(p.x + 1.5, .044) * step(traffic, 1.41) * step(.32, fract(p.y * 2.5));
    float trim = stripe(p.y - .91, .028) * step(abs(p.x + .53), 2.);
    float pigment = max(max(hatching, lanes), max(stop, trim)) * smoothstep(.47, .59, grain + detail.x * .06);
    vec3 base = stone * vec3(2.45, 2.82, 3.05) * (.52 + grain) * (1. - wheels * .23);
    base = mix(base, vec3(.54, .33, .09), pigment * .9);
    ALBEDO = base * (1. - .31 * water);
    AO = wear.r;
    NORMAL_MAP = vec3(.5 + detail * mix(.26, .028, water), 1.);
    ROUGHNESS = mix(.36 + .24 * wear.g, .12 + .1 * grain, water);
    SPECULAR = .54;
}
