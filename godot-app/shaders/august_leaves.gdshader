shader_type spatial;
render_mode cull_disabled;

uniform sampler2D cluster : source_color, repeat_disable, filter_linear_mipmap_anisotropic;
varying float variety;

void vertex() {
    variety = fract(float(INSTANCE_ID + 1) * .75487767);
    float reach = 1.0 - UV.y;
    float bend = .11 + .12 * variety;
    VERTEX.z += bend * reach * reach;
    NORMAL = normalize(vec3(0., -2. * bend * reach, 1.));
}

void fragment() {
    vec4 leaf = texture(cluster, UV);
    ALPHA = leaf.a;
    ALPHA_SCISSOR_THRESHOLD = .42;
    vec3 tint = mix(vec3(.54, .71, .72), vec3(.96, .91, .61), variety);
    vec3 blade = leaf.rgb * tint * (1. - .43 * UV.y);
    ALBEDO = blade;
    // Let the actual practicals light the reverse faces of the thin leaves.
    BACKLIGHT = blade * vec3(.68, .47, .24);
    ROUGHNESS = mix(.46, .28, smoothstep(.025, .15, leaf.g));
    SPECULAR = .23;
    CLEARCOAT = .16;
    CLEARCOAT_ROUGHNESS = .36;
}
