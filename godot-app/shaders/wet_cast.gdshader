shader_type spatial;
render_mode cull_disabled, depth_prepass_alpha;

uniform vec4 tint : source_color = vec4(1.);
uniform sampler2D albedo_map : source_color, hint_default_white, filter_linear_mipmap_anisotropic;
uniform sampler2D normal_map : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D roughness_map : hint_default_white, filter_linear_mipmap_anisotropic;
uniform float base_roughness = .75;
uniform float normal_depth = 1.;
uniform float cutout = 0.0;
uniform bool cloth;
uniform bool hair;
varying float up;

void vertex() {
    up = normalize(MODEL_NORMAL_MATRIX * NORMAL).y;
}

void fragment() {
    vec4 fabric = texture(albedo_map, UV) * tint;
    float rain = smoothstep(.08, .83, up);
    float dry = base_roughness * texture(roughness_map, UV).g;
    vec2 slope = (texture(normal_map, UV).rg * 2. - 1.) * normal_depth;
    if (cloth) {
        // Fade the twill below pixel size. Its broader diagonal survives on the shoulders.
        vec2 weave = UV * vec2(108., 147.);
        vec2 visibility = 1. - smoothstep(vec2(.19), vec2(.64), fwidth(weave));
        vec2 thread = sin(6.283 * weave + 1.4 * sin(weave.yx * 3.14)) * visibility;
        slope += thread * .13;
        rain *= .86 + .14 * sin(weave.x + weave.y) * visibility.x;
        fabric.rgb *= .93 + .07 * thread.x * thread.y;
    } else if (hair) {
        float strand = sin(UV.x * 274. + 2.4 * sin(UV.y * 41.));
        slope.x += strand * .1;
        fabric.rgb *= .72 + .26 * strand;
        dry = .57;
    }
    ALBEDO = fabric.rgb * mix(1., .55, rain);
    ALPHA = fabric.a;
    ALPHA_SCISSOR_THRESHOLD = cutout;
    NORMAL_MAP = vec3(slope * .5 + .5, 1.);
    ROUGHNESS = mix(dry, hair ? .31 : .12 + .07 * dry, rain);
    SPECULAR = mix(.23, hair ? .36 : .56, rain);
    float rim = 1. - clamp(dot(NORMAL, VIEW), 0., 1.);
    EMISSION = vec3(.026, .047, .078) * rain * rim * rim;
}
