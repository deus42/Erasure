shader_type spatial;
render_mode cull_disabled;
uniform float strength = .45;
instance uniform bool cool_only = false;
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
    float warm=cool_only ? 0.0 : step(.71,suite);
    vec3 room=mix(vec3(.21,.32,.38),vec3(1.,.55,.26),warm);
    ALBEDO=vec3(.035,.05,.077);
    ROUGHNESS=.28;
    METALLIC=.3;
    EMISSION=room*strength*(.07+.88*step(.61,suite))*(.79+.21*variation)*(.43+.56*blind)*edge;
}
