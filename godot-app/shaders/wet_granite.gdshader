shader_type spatial;

uniform sampler2D stone : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D relief : hint_normal, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D wear : hint_default_white, repeat_enable, filter_linear_mipmap_anisotropic;

void fragment() {
    // UV.x counts individual stones. UV.y runs from the foot up over the arris.
    vec2 sample_uv = UV * vec2(.37, .63) + vec2(.19, .41);
    vec3 rock = texture(stone, sample_uv).rgb;
    vec2 grain = texture(relief, sample_uv).rg * 2. - 1.;
    vec2 orm = texture(wear, sample_uv).rg;
    float block = fract(sin(floor(UV.x) * 47.1 + 6.7) * 3412.3);
    float end = fract(UV.x + .5) - .5;
    float joint = 1. - smoothstep(.004, .016, abs(end) + .003 * grain.x);
    float bevel = 1. - smoothstep(.008, .034, abs(end));
    float soak = 1. - smoothstep(.01, .08, abs(end));
    float foot = 1. - smoothstep(-.14, -.04, UV.y);
    float edge = 1. - smoothstep(.001, .012, abs(UV.y) + .002 * grain.y);
    float damp = clamp(.13 + .45 * soak + .39 * foot + .18 * block, 0., 1.);
    vec3 base = mix(rock, vec3(.16, .17, .18), .23) * (.58 + .23 * block);
    ALBEDO = base * (1. - .32 * damp) * (1. - .75 * joint) * (1. + .18 * edge);
    vec2 slope = .2 * grain + vec2(-.28 * sign(end) * bevel, .30 * sign(UV.y) * edge);
    NORMAL_MAP = vec3(.5 + .5 * slope, 1.);
    ROUGHNESS = clamp(.42 + .17 * orm.g - .19 * damp - .06 * edge, .34, .58);
    SPECULAR = .27;
    AO = orm.r * (1. - .42 * joint);
}
