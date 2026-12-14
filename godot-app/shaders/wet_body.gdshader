shader_type spatial;

uniform vec4 tint : source_color = vec4(1.);
uniform sampler2D albedo_map : source_color, hint_default_white, filter_linear_mipmap_anisotropic;
uniform sampler2D normal_map : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D roughness_map : hint_default_white, filter_linear_mipmap_anisotropic;
uniform float metal = 0.3;
uniform float base_roughness = 0.5;
uniform float normal_depth = 1.;
instance uniform vec4 wheel_arch = vec4(0.);
uniform sampler2D panel_normal : hint_normal, repeat_enable, filter_linear_mipmap;
uniform sampler2D panel_orm : hint_default_white, repeat_enable, filter_linear_mipmap;
varying vec3 world;
varying vec3 world_normal;

void vertex() {
    world = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz;
    world_normal = normalize(MODEL_NORMAL_MATRIX * NORMAL);
}

float hash(vec2 p) {
    vec3 v = fract(p.xyx * vec3(.1031, .103, .0973));
    v += dot(v, v.yzx + 33.33);
    return fract((v.x + v.y) * v.z);
}

float noise_at(vec2 p) {
    vec2 i = floor(p);
    vec2 t = smoothstep(vec2(0.), vec2(1.), fract(p));
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), t.x),
               mix(hash(i + vec2(0., 1.)), hash(i + 1.), t.x), t.y);
}

void fragment() {
    if (wheel_arch.w > 0.) {
        vec2 axle = abs(world.xx - wheel_arch.xy);
        vec2 offset = vec2(min(axle.x, axle.y), world.y - wheel_arch.z);
        if (dot(offset, offset) < wheel_arch.w * wheel_arch.w) {
            discard;
        }
    }
    vec3 color = tint.rgb * texture(albedo_map, UV).rgb;
    float finish = texture(roughness_map, UV).g * base_roughness;
    float top = smoothstep(.55, .92, world_normal.y);
    vec3 weights = pow(abs(world_normal), vec3(5.));
    weights /= max(.001, dot(weights, vec3(1.)));
    vec3 uvw = world * .29;
    vec2 side = texture(panel_normal, uvw.zy).rg * 2. - 1.;
    vec2 roof = texture(panel_normal, uvw.xz).rg * 2. - 1.;
    vec2 flank = texture(panel_normal, uvw.xy).rg * 2. - 1.;
    vec3 slope = weights.x * vec3(0., side.y, side.x)
               + weights.y * vec3(roof.x, 0., roof.y)
               + weights.z * vec3(flank.x, flank.y, 0.);
    vec2 orm = texture(panel_orm, uvw.zy).rg * weights.x
             + texture(panel_orm, uvw.xz).rg * weights.y
             + texture(panel_orm, uvw.xy).rg * weights.z;
    NORMAL = normalize(NORMAL + (VIEW_MATRIX * vec4(slope * .285, 0.)).xyz);
    // Project in metres so a drip continues across the adjoining panels.
    vec2 panel = vec2(world.x + world.z, world.y);
    vec2 surface = mix(panel, world.xz, top);
    float runs = noise_at(surface * vec2(37., 1.8)) * .64 + noise_at(surface * vec2(9., .8)) * .36;
    float drip = smoothstep(.42, .84, runs) * (1. - top) * smoothstep(.65, 1., world.y);
    float mottling = noise_at(surface * 3.8) * .68 + noise_at(surface * 64.) * .32;
    float edge = .27 + .45 * mottling;
    float dirt = (1. - smoothstep(edge - .27, edge, world.y)) * (.67 + .33 * mottling);
    color *= (1. - drip * .27) * (.69 + .38 * mottling) * (.34 + .66 * orm.x);
    color *= 1. + top * (.28 * (mottling - .5) - .15 * smoothstep(.46, .83, runs));
    ALBEDO = mix(color, color * .28 + vec3(.024, .019, .014), dirt);
    float panel_gloss = mix(.24, .12, drip) + .08 * (finish - .25);
    float sheen = mix(panel_gloss, .22 + .06 * mottling, top);
    AO = orm.x;
    ROUGHNESS = mix(clamp(sheen + .33 * (orm.y - .46), .09, .61), .72 + .13 * mottling, dirt);
    METALLIC = metal * (1. - dirt);
    SPECULAR = .42 + top * .13;
    NORMAL_MAP = texture(normal_map, UV).rgb;
    NORMAL_MAP_DEPTH = normal_depth;
}
