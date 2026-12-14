shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, fog_disabled;

uniform float density = .12;

void fragment() {
    // The cylinder wall occupies the top half of its UV atlas. Approximate
    // path length through the mist by the projected thickness at each edge.
    float travel = clamp(UV.y * 2., 0., 1.);
    float thickness = smoothstep(.08, .93, dot(NORMAL, VIEW));
    ALBEDO = vec3(.56, .74, .94);
    ALPHA = density * thickness * (1. - travel) * (1. - travel);
}
