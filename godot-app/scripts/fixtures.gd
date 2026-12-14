extends Node3D
## Architectural details are batched by finish, in each fixture's local coordinates.
const MAP := "res://assets/env/corner_KB3D_NTT_"
# Albedo is multiplied by the finish in linear space. Compensate for the scanned
# base tone to keep the specified colour while retaining stains and edge wear.
const BASE_TONES := {
	"MetalBlack": "232323",
	"MetalPanels": "8a8582",
	"MetalStriated": "898989",
	"BrownPanels": "948475",
	"StoneFloor": "777477",
	"Panels": "38322b"
}
const FINISH_MAPS := {
	"iron": "MetalBlack",
	"blade": "MetalBlack",
	"louver": "MetalStriated",
	"cast_iron": "MetalBlack",
	"bench_steel": "MetalBlack",
	"metal": "MetalPanels",
	"oxide": "MetalPanels",
	"oxide_ridge": "MetalPanels",
	"brass": "MetalStriated",
	"espresso": "MetalStriated",
	"enamel": "MetalPanels",
	"teal": "MetalStriated",
	"wet_teal": "MetalStriated",
	"red": "MetalStriated",
	"tile": "StoneFloor",
	"slate": "Panels",
	"jar": "StoneFloor",
	"timber": "BrownPanels",
	"cedar": "BrownPanels",
	"bench": "BrownPanels"
}
var finishes: Dictionary = {}
var batches: Dictionary = {}
var rng := RandomNumberGenerator.new()


static func surface(key: String, tone: String, rough: float, metal: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(tone)
	m.roughness = rough
	m.metallic = metal
	if key not in FINISH_MAPS and key != "chalk":
		return m
	m.uv1_triplanar = true
	m.uv1_world_triplanar = true
	m.uv1_triplanar_sharpness = 5.
	m.uv1_scale = Vector3.ONE * .48
	if key == "chalk":
		var dust := FastNoiseLite.new()
		dust.seed = 82036
		dust.frequency = .054
		dust.fractal_octaves = 5
		var strokes := dust.get_seamless_image(256, 256)
		strokes.generate_mipmaps()
		m.albedo_texture = ImageTexture.create_from_image(strokes)
		m.roughness_texture = m.albedo_texture
		m.uv1_scale = Vector3(1.6, 3.2, 1.6)
		return m
	var family: String = FINISH_MAPS[key]
	var base := MAP + family
	m.albedo_texture = load(base + ("_diffuse.jpg" if family == "MetalBlack" else "_basecolor.jpg"))
	var base_tone := Color(BASE_TONES[family]).srgb_to_linear()
	m.albedo_color = (m.albedo_color.srgb_to_linear() / base_tone).linear_to_srgb()
	m.normal_enabled = true
	m.normal_texture = load(base + "_normal.jpg")
	m.normal_scale = .36 if family == "MetalPanels" else .85
	m.roughness_texture = load(base + "_orm.png")
	m.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN
	m.ao_enabled = true
	m.ao_texture = m.roughness_texture
	m.ao_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED
	m.ao_light_affect = .46
	if family == "BrownPanels":
		m.uv1_scale = Vector3(.38, 1.25, .38)
	elif family == "MetalStriated":
		m.uv1_scale = Vector3.ONE * .88
		m.normal_scale = 1.6
	if key in ["wet_teal", "bench", "bench_steel", "cedar"]:
		m.clearcoat_enabled = true
		m.clearcoat = .9 if key == "wet_teal" else (.27 if key == "cedar" else .72)
		m.clearcoat_roughness = .12
	return m


func finish(key: String, tone: String, rough := .48, metal := .0, glow := .0) -> void:
	var m := surface(key, tone, rough, metal)
	if glow > 0:
		m.emission_enabled = true
		m.emission = m.albedo_color
		m.emission_energy_multiplier = glow
	finishes[key] = m


func _init() -> void:
	rng.seed = 8012036
	finish("iron", "202832", .32, .68)
	finish("rubber", "101924", .56)
	finish("brass", "b78954", .29, .72)
	finish("enamel", "405c63", .54, .18)
	finish("metal", "6a7780", .24, .74)
	finish("timber", "3d2419", .63)
	finish("cedar", "583522", .47)
	finish("red", "802e23", .37)
	finish("tile", "474b4e", .73)
	finish("cream", "ebddbd", .6)
	finish("teal", "1c464a", .5)
	finish("mint", "66fff0", .23, .1, 3.)
	finish("cool", "9cdfff", .31, .1, 2.2)
	finish("warm", "ffb261", .43, .05, 3.8)
	finish("lamp", "ffda90", .3, .05, 7.)
	finish("umber", "ff833b", .45, .0, .58)
	finish("ruby", "ff3028", .4, .08, 5.)
	finish("leaf", "1a3324", .22)
	finish("green", "12261c", .22)
	finish("pine", "0d1e17", .22)
	for foliage: StandardMaterial3D in [finishes.leaf, finishes.green, finishes.pine]:
		foliage.clearcoat_enabled = true
		foliage.clearcoat = .5
		foliage.clearcoat_roughness = .38
		foliage.metallic_specular = .14
		# Soft leaf transmission keeps the interior green in the gate's red spill.
		foliage.emission_enabled = true
		foliage.emission = foliage.albedo_color * Color("54ff88")
		foliage.emission_energy_multiplier = .52
	finish("plum", "802d42", .32)
	finish("bark", "463b31", .69)
	finish("chalk", "38413f", .94)


func group(at: Vector3, yaw := 0.) -> Node3D:
	var g := Node3D.new()
	g.position = at
	g.rotation_degrees.y = yaw
	add_child(g)
	return g


func part(
	g: Node3D, kind: String, f: String, at: Vector3, dims: Vector3, rot_deg := Vector3.ZERO
) -> void:
	if not batches.has(g):
		batches[g] = {}
	var key := kind + "/" + f
	if not batches[g].has(key):
		batches[g][key] = []
	var axes := Basis.from_euler(rot_deg * PI / 180.) * Basis.from_scale(dims)
	batches[g][key].append(Transform3D(axes, at))


func box(g: Node3D, f: String, at: Vector3, dims: Vector3, rot_deg := Vector3.ZERO) -> void:
	part(g, "box", f, at, dims, rot_deg)


func pole(g: Node3D, f: String, at: Vector3, r: float, h: float, rot_deg := Vector3.ZERO) -> void:
	part(g, "round", f, at, Vector3(r * 2, h, r * 2), rot_deg)


func wire(g: Node3D, f: String, a: Vector3, b: Vector3, r: float) -> void:
	var axis := Quaternion(Vector3.UP, (b - a).normalized())
	pole(g, f, (a + b) * .5, r, a.distance_to(b), axis.get_euler() * 180. / PI)


func label(g: Node3D, word: String, p: Vector3, height: float, f: String, yaw := 0.) -> void:
	var mesh := TextMesh.new()
	mesh.text = word
	mesh.font_size = 96
	mesh.pixel_size = height / 96.
	mesh.depth = .009
	mesh.material = finishes[f]
	var sign_mesh := MeshInstance3D.new()
	sign_mesh.mesh = mesh
	sign_mesh.position = p
	sign_mesh.rotation_degrees.y = yaw
	sign_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	g.add_child(sign_mesh)


func light(g: Node3D, p: Vector3, color: String, energy: float, radius: float) -> OmniLight3D:
	var l := OmniLight3D.new()
	l.position = p
	l.light_color = Color(color)
	l.light_energy = energy
	l.omni_range = radius
	l.omni_attenuation = 1.48
	l.light_volumetric_fog_energy = .25
	l.light_size = .24
	l.light_specular = .012
	g.add_child(l)
	return l


## A single shadow map per downward practical. The target is in fixture space.
func downlight(
	g: Node3D, origin: Vector3, target: Vector3, tone: String, energy: float, angle: float
) -> void:
	var lamp := SpotLight3D.new()
	lamp.position = origin
	lamp.light_color = Color(tone)
	lamp.light_energy = energy
	lamp.light_size = .13
	lamp.light_specular = .008
	lamp.light_volumetric_fog_energy = .66
	lamp.spot_range = origin.distance_to(target) + 3.2
	lamp.spot_angle = angle
	lamp.spot_attenuation = .78
	lamp.spot_angle_attenuation = 1.32
	lamp.shadow_enabled = true
	lamp.shadow_bias = .021
	lamp.shadow_normal_bias = .42
	g.add_child(lamp)
	lamp.look_at(g.to_global(target))


func solid(g: Node3D, p: Vector3, dims: Vector3) -> void:
	var body := StaticBody3D.new()
	var shape := CollisionShape3D.new()
	var volume := BoxShape3D.new()
	volume.size = dims
	shape.shape = volume
	body.position = p
	g.add_child(body)
	body.add_child(shape)


func build() -> void:
	for g: Node3D in batches:
		for key: String in batches[g]:
			var parts: Array = batches[g][key]
			var mesh: Mesh
			if key.begins_with("round/"):
				var drum := CylinderMesh.new()
				drum.radial_segments = 12
				drum.rings = 1
				drum.height = 1.
				mesh = drum
			elif key.begins_with("leaf/"):
				mesh = leaf_mesh()
			else:
				mesh = BoxMesh.new()
			var mat: Material = finishes[key.get_slice("/", 1)]
			if mesh is PrimitiveMesh:
				mesh.material = mat
			else:
				mesh.surface_set_material(0, mat)
			var instances := MultiMesh.new()
			instances.transform_format = MultiMesh.TRANSFORM_3D
			instances.mesh = mesh
			instances.instance_count = parts.size()
			for i in parts.size():
				instances.set_instance_transform(i, parts[i])
			var batch := MultiMeshInstance3D.new()
			batch.multimesh = instances
			if (
				mat is StandardMaterial3D
				and (
					mat.emission_enabled or mat.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED
				)
			):
				batch.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			g.add_child(batch)
	batches.clear()


func shrub(g: Node3D, at: Vector3, scale_factor: float) -> void:
	for j in 67:
		var theta := j * 2.4
		var size := rng.randf_range(.11, .33) * scale_factor
		var offset := Vector3(
			cos(theta) * size * .48,
			rng.randf_range(.04, .18) * scale_factor,
			sin(theta) * size * .48
		)
		var tilt := Vector3(
			rng.randf_range(-74, -6), 90. - rad_to_deg(theta), rng.randf_range(-36, 36)
		)
		part(
			g,
			"leaf",
			["leaf", "green", "pine"][j % 3],
			at + offset,
			Vector3(.077 * scale_factor, .04, size),
			tilt
		)


func planter(g: Node3D, p: Vector3, width: float) -> void:
	var span := Vector3(width, .37, .45)
	solid(g, p + Vector3.UP * .19, span)
	box(g, "tile", p + Vector3.UP * .19, span)
	box(g, "iron", p + Vector3.UP * .37, Vector3(width + .03, .062, .49))
	box(g, "bark", p + Vector3.UP * .406, Vector3(width - .06, .011, .41))
	for j in ceili(width / .36):
		shrub(g, p + Vector3(-width * .5 + .17 + j * .36, .42, 0), rng.randf_range(.7, 1.05))


func sapling(g: Node3D, p: Vector3) -> void:
	pole(g, "iron", p + Vector3.UP * .23, .32, .46)
	pole(g, "tile", p + Vector3.UP * .45, .34, .067)
	solid(g, p + Vector3.UP * .25, Vector3(.6, .5, .6))
	wire(g, "bark", p, p + Vector3(.08, 1.83, -.06), .053)
	for i in 12:
		var theta := i * 2.4
		var tip := Vector3(cos(theta) * .53, rng.randf_range(1.65, 2.77), sin(theta) * .52)
		wire(g, "bark", p + Vector3(.05, 1. + i * .052, -.045), p + tip, .016)
		shrub(g, p + tip, 1.33)
		shrub(g, p + tip * .86, 1.)


func roundel(g: Node3D, at: Vector3, f: String, r: float, gauge: float, upright := true) -> void:
	var hoop := TorusMesh.new()
	hoop.inner_radius = r - gauge
	hoop.outer_radius = r + gauge
	hoop.rings = 32
	hoop.ring_segments = 6
	hoop.material = finishes[f]
	var mi := MeshInstance3D.new()
	mi.mesh = hoop
	mi.position = at
	mi.rotation_degrees.x = 90. if upright else 0.
	g.add_child(mi)


# A curved blade with a central crease, shared by each planter's foliage.
func leaf_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for sign_x: float in [-1., 1.]:
		var base := Vector3(0, -.35, -.5)
		var tip := Vector3(0, -.24, .5)
		var side := Vector3(.45 * sign_x, -.01, -.12)
		var ridge := Vector3(0, .36, -.09)
		for tri in [[base, side, ridge], [ridge, side, tip]]:
			for face in [[0, 1, 2], [0, 2, 1]]:
				for index in face:
					st.add_vertex(tri[index])
	st.generate_normals()
	return st.commit()
