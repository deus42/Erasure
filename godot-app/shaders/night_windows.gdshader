shader_type spatial;
render_mode cull_disabled;
uniform float strength = .45;
instance uniform bool cool_only = false;
uniform bool bay = false;
uniform sampler2D glazing : source_color, repeat_enable, filter_linear_mipmap;
varying vec3 world;

void vertex() {
    world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}

void fragment() {
    float x=world.x-world.z;
    vec2 grid=vec2(x*.83,world.y*.61);
    float variation=fract(sin(dot(floor(grid),vec2(12.81,31.72)))*4213.37);
    float blind=smoothstep(.15,.55,fract(world.y*7.7+variation));
    float edge=smoothstep(.013,.052,fract(grid.x))*smoothstep(.0,.09,fract(grid.y));
    // Adjoining panes belong to the same room. Light only a few of these rooms.
    float suite=fract(sin(dot(floor(grid/vec2(4.,2.)),vec2(25.3,53.7)))*8721.5);
    float warm=(cool_only || bay) ? 0.0 : step(.71,suite);
    vec3 room=mix(vec3(.21,.32,.38),vec3(1.,.55,.26),warm);
    ALBEDO=vec3(.035,.05,.077);
    if (bay) {
        // Surface grime and independent banks of blinds behind the mullions.
        vec3 film=texture(glazing, UV*vec2(1.6,1.)).rgb;
        ALBEDO *= .47 + film;
        float bank=fract(sin(dot(floor(vec2(x*1.16,world.y*.535)),vec2(2.9,27.7)))*842.7);
        suite=bank;
        blind*=smoothstep(.2,.8,fract(world.y*7.7+bank));
        room=mix(vec3(.15,.38,.53),vec3(.53,.71,.76),bank);
        // Ease the cool upper storeys behind the café, leaving the lower return alone.
        room *= mix(1., .72, smoothstep(5.2, 5.8, world.y));
    }
    ROUGHNESS=.28;
    METALLIC=.3;
    EMISSION=room*strength*(.07+.88*step(.61,suite))*(.79+.21*variation)*(.43+.56*blind)*edge;
}
