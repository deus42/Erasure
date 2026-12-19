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
	"Panels": "38322b",
	"BlackPanelsLong": "545253",
	"DecorGPanels": "7f7a80",
	"SolarPanels": "6f6f88"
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
	"red": "MetalStriated",
	"tile": "StoneFloor",
	"slate": "Panels",
	"spandrel": "BlackPanelsLong",
	"porcelain": "DecorGPanels",
	"collector": "SolarPanels",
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
	if key in ["bench", "bench_steel", "cedar"]:
		m.clearcoat_enabled = true
		m.clearcoat = .27 if key == "cedar" else .72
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


func solid(g: Node3D, p: Vector3, dims: Vector3) -> StaticBody3D:
	var body := StaticBody3D.new()
	var shape := CollisionShape3D.new()
	var volume := BoxShape3D.new()
	volume.size = dims
	shape.shape = volume
	body.position = p
	g.add_child(body)
	body.add_child(shape)
	return body


func build() -> void:
	if name == &"VinylUmbrella":
		# The study builds the film separately from its batched metal ribs.
		var film := get_child(0) as MeshInstance3D
		var vinyl := ShaderMaterial.new()
		vinyl.shader = preload("res://shaders/umbrella_vinyl.gdshader")
		film.material_override = vinyl
		film.name = "Canopy"
	if finishes.has("windscreen"):
		_dress_vehicles()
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
			elif key == "card/foliage":
				# Pivot at the stem. The shader bends the four strips toward the tip.
				var spray := QuadMesh.new()
				spray.center_offset = Vector3.UP * .5
				spray.subdivide_depth = 3
				mesh = spray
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
			if key == "box/windscreen":
				batch.name = "Route18Glass"
				batch.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			if key == "card/foliage":
				batch.name = "WetFoliage"
				batch.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED
			if (
				mat is StandardMaterial3D
				and (
					mat.emission_enabled or mat.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED
				)
			):
				batch.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			g.add_child(batch)
	batches.clear()


func shrub(g: Node3D, at: Vector3, scale_factor: float, sprays := 17) -> void:
	if not finishes.has("foliage"):
		var leaves := ShaderMaterial.new()
		leaves.shader = preload("res://shaders/august_leaves.gdshader")
		leaves.set_shader_parameter("cluster", leaf_cluster())
		finishes.foliage = leaves
	# Stagger upright new shoots among the heavier, drooping outer stems.
	var phase := rng.randf_range(0., TAU)
	for j in sprays:
		var yaw := phase + j * 2.4 + rng.randf_range(-.21, .21)
		var spread := sqrt(float(j) / sprays)
		var pitch := spread * 1.24 + rng.randf_range(-.15, .12)
		var length := rng.randf_range(.235, .38) * scale_factor * (1. - .25 * spread)
		var stem := Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, pitch)
		var twist := Basis(Vector3.UP, rng.randf_range(-1.25, 1.25))
		var size := Vector3(length * rng.randf_range(.65, .95), length, length)
		var root := at + Vector3(sin(yaw), 0., cos(yaw)) * (.043 * spread * scale_factor)
		part(g, "card", "foliage", root, size, (stem * twist).get_euler() * 180. / PI)


func planter(g: Node3D, p: Vector3, width: float) -> void:
	var span := Vector3(width, .37, .45)
	solid(g, p + Vector3.UP * .19, span)
	box(g, "tile", p + Vector3.UP * .19, span)
	box(g, "iron", p + Vector3.UP * .37, Vector3(width + .03, .062, .49))
	box(g, "bark", p + Vector3.UP * .406, Vector3(width - .06, .011, .41))
	var count := ceili(width / .36)
	for j in count:
		var x := width * ((j + .5) / count - .5)
		shrub(g, p + Vector3(x, .41, 0), rng.randf_range(.87, 1.12))


func sapling(g: Node3D, p: Vector3) -> void:
	pole(g, "iron", p + Vector3.UP * .23, .32, .46)
	pole(g, "tile", p + Vector3.UP * .45, .34, .067)
	solid(g, p + Vector3.UP * .25, Vector3(.6, .5, .6))
	wire(g, "bark", p, p + Vector3(.08, 1.83, -.06), .053)
	for i in 12:
		var theta := i * 2.4
		var tip := Vector3(cos(theta) * .53, rng.randf_range(1.65, 2.77), sin(theta) * .52)
		wire(g, "bark", p + Vector3(.05, 1. + i * .052, -.045), p + tip, .016)
		shrub(g, p + tip, 1.36, 10)
		shrub(g, p + tip * .86, 1., 7)


func roundel(g: Node3D, at: Vector3, f: String, r: float, gauge: float, upright := true) -> MeshInstance3D:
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
	return mi


# One shared RGBA spray. Keep its silhouette out of the texture border and
# bleed the edge colour before mip generation so small leaves stay green.
static func leaf_cluster() -> ImageTexture:
	var image := Image.create(256, 256, false, Image.FORMAT_RGBA8)
	var stalk := [Vector2(128, 255), Vector2(119, 170), Vector2(134, 108), Vector2(125, 59)]
	for j in stalk.size() - 1:
		var a: Vector2 = stalk[j]
		var b: Vector2 = stalk[j + 1]
		var steps := ceili(a.distance_to(b))
		for i in steps:
			var p := Vector2i(a.lerp(b, float(i) / steps))
			image.fill_rect(Rect2i(p.x - 1, p.y, 4 - j, 1), Color("797339"))
	# Successive pairs alternate in length, roll and colour along the stalk.
	var tips := [
		Vector2(31, 191), Vector2(214, 172), Vector2(49, 126), Vector2(244, 117),
		Vector2(12, 96), Vector2(204, 70), Vector2(48, 47), Vector2(187, 20),
		Vector2(112, 6)
	]
	var tones := [Color("365737"), Color("486338"), Color("266146"), Color("365e42")]
	for j in tips.size():
		var segment := mini(floori(j / 3.), 2)
		var base: Vector2 = stalk[segment].lerp(stalk[segment + 1], (j % 3 + .8) / 3.)
		draw_leaf(image, base, tips[j], tones[j % tones.size()])
	image.fix_alpha_edges()
	image.generate_mipmaps()
	return ImageTexture.create_from_image(image)


static func draw_leaf(image: Image, base: Vector2, tip: Vector2, tone: Color) -> void:
	var axis := tip - base
	var side := axis.orthogonal().normalized()
	var width := axis.length() * .196
	# Rasterize along the midrib, with a folded blade and fine lateral veins.
	var steps := ceili(axis.length() * 1.6)
	for i in steps:
		var t := float(i) / steps
		var bow := sin(PI * t)
		var center := base + axis * t + side * (bow * width * .27)
		var radius := maxf(1., width * pow(bow, .82) * (1.18 - .44 * t))
		for k in range(-ceili(radius * 1.5), ceili(radius * 1.5) + 1):
			var d := k / 1.5
			var u := absf(d) / radius
			var vein := absf(fposmod(t * 7. - .72 * u, 1.) - .5)
			var brightness := (.76 if d < 0. else .95) + .21 * t - .16 * u
			brightness += .16 * (1. - smoothstep(.01, .09, vein)) * (1. - u)
			brightness += .48 * (1. - smoothstep(.35, 1.5, absf(d))) * (1. - .65 * t)
			var p := Vector2i(center + side * d)
			image.set_pixelv(p, Color(tone.r * brightness, tone.g * brightness, tone.b * brightness))


# Only the civic batch owns the Route 18 windscreen. Assemble the two cabs
# after the GLB and street finishes exist, before their detail batches freeze.
func _dress_vehicles() -> void:
	var corner: Node3D = get_parent().get_node("Corner")
	finish("upholstery", "394651", .79)
	finish("fascia", "242e38", .54)
	finish("dial", "92d7dc", .39, .03, .55)
	finish("pilot_amber", "e4a866", .43, .0, .48)
	finish("alloy", "8b949b", .36, .54)
	var tyre := surface("tyre", "202730", .52, .0)
	tyre.metallic_specular = .29
	tyre.clearcoat_enabled = true
	tyre.clearcoat = .14
	tyre.clearcoat_roughness = .33
	var glass := ShaderMaterial.new()
	glass.shader = preload("res://shaders/cab_glass.gdshader")
	var split := glass.duplicate() as ShaderMaterial
	split.set_shader_parameter("split_screen", true)
	finishes.windscreen = split
	var side_glass := glass.duplicate() as ShaderMaterial
	side_glass.set_shader_parameter("coach_backing", true)
	for part_node in corner.get_children():
		var mesh := part_node as MeshInstance3D
		if not mesh:
			continue
		var tag := str(mesh.name)
		if tag.begins_with("Van_Glazing") or tag.begins_with("Bus_Glazing and ends - Glazing"):
			mesh.material_override = glass if tag.begins_with("Van_") else side_glass
			mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		elif tag.begins_with("Van_Body - Body paint"):
			# Use the same maps and wet finish as Route 18, retaining the fleet silver.
			var paint := mesh.get_active_material(0) as StandardMaterial3D
			mesh.material_override = get_parent().rain_material(paint, preload("res://shaders/wet_body.gdshader"))
			# Axle Xs, centre Y and radius of the rolled lip in the supplied mesh.
			mesh.set_instance_shader_parameter("wheel_lip", Vector4(9.131, 12.131, .35, .45))
		elif tag.begins_with("Bus_Body"):
			mesh.set_instance_shader_parameter("wheel_lip", Vector4(-13.1725, -19.2725, .48, .54))
		elif tag.begins_with("Van_Wheel") or tag.begins_with("Bus_Wheels"):
			if tag.ends_with("Tyres"):
				mesh.material_override = tyre
			elif "silver alloy" in tag or "Wheel rims" in tag:
				mesh.material_override = finishes.alloy
		# Imported charcoal swatches are almost black (2–12/255). Match the
		# assembled upholstery under the same instrument and ceiling lighting.
		elif tag.begins_with("Van_Interior - Seats"):
			mesh.material_override = finishes.upholstery
		elif tag.begins_with("Van_Interior - Dash") or tag.begins_with("Van_Body - Bumpers"):
			mesh.material_override = finishes.fascia
		elif tag.begins_with("Van_Interior - Trim"):
			mesh.material_override = finishes.rubber
	_bus_cab()
	_van_cab()


func _bus_cab() -> void:
	# Same coordinate system as the destination blind. +Z points out of the bus.
	var cab := group(Vector3(-10.348, 0, -2.88), 90.)
	cab.name = "Route18Cab"
	for side in [-1., 1.]:
		box(cab, "rubber", Vector3(side * 1.146, 1.91, -.085), Vector3(.055, 1.48, .23))
		box(cab, "fascia", Vector3(side * 1.19, 1.88, -.89), Vector3(.056, 1.62, 1.50))
	box(cab, "rubber", Vector3(0, 2.627, -.085), Vector3(2.31, .092, .23))
	box(cab, "fascia", Vector3(0, 1.12, -.27), Vector3(2.29, .22, .61))
	box(cab, "rubber", Vector3(0, 1.238, -.16), Vector3(2.26, .048, .36))
	box(cab, "fascia", Vector3(-.54, 1.285, -.37), Vector3(.76, .13, .32), Vector3(13, 0, 0))
	_instruments(cab, Vector3(-.54, 1.346, -.338))
	# High-back driver's seat, split headrest posts and a partition with a handrail.
	box(cab, "fascia", Vector3(-.54, 1.63, -1.51), Vector3(1.17, 1.89, .065))
	pole(cab, "metal", Vector3(.075, 1.63, -1.51), .021, 1.89)
	box(cab, "upholstery", Vector3(-.54, .91, -.97), Vector3(.53, .13, .51))
	box(cab, "upholstery", Vector3(-.54, 1.32, -1.17), Vector3(.49, .78, .135), Vector3(-8, 0, 0))
	for side in [-1., 1.]:
		pole(cab, "metal", Vector3(-.54 + .10 * side, 1.758, -1.22), .012, .15)
		pole(cab, "upholstery", Vector3(-.54 + .23 * side, 1.32, -1.12), .065, .70, Vector3(-8, 0, 0))
	box(cab, "upholstery", Vector3(-.54, 1.91, -1.22), Vector3(.33, .215, .148), Vector3(-7, 0, 0))
	var wheel := Vector3(-.54, 1.45, -.624)
	var tilt := Basis(Vector3.RIGHT, deg_to_rad(28.))
	wire(cab, "rubber", wheel, wheel - tilt.y * .425, .048)
	var hoop := roundel(cab, wheel, "rubber", .219, .019, false)
	hoop.name = "SteeringWheel"
	hoop.basis = tilt
	for spoke in [Vector3.LEFT, Vector3.RIGHT, Vector3.BACK]:
		wire(cab, "fascia", wheel, wheel + tilt * spoke * .219, .023)
	pole(cab, "fascia", wheel, .077, .058, Vector3(28, 0, 0))
	_cabin_light(cab, Vector3(-.31, 2.28, -.51), 1.27, 1.69)
	# Cool indirect light reaches the wet road under the bumper, clear of the headlamp beams.
	var bounce := light(cab, Vector3(-.25, .48, -.42), "8dacc2", .85, 3.14)
	bounce.omni_attenuation = .84
	# Only the actual headlamps should form highlights in the asphalt.
	bounce.light_specular = 0.
	bounce.light_volumetric_fog_energy = 0.


func _van_cab() -> void:
	# The supplied cab already has a wheel, a headrest and a cargo partition.
	# Fit the binnacle to the 1.20 m dash behind the sloping windscreen.
	var cab := group(Vector3(12.021, 0, -2.92), 90.)
	cab.name = "Hidzu04Cab"
	box(cab, "fascia", Vector3(.427, 1.234, -.29), Vector3(.424, .073, .192), Vector3(12, 0, 0))
	_instruments(cab, Vector3(.427, 1.274, -.29))
	for side in [-1., 1.]:
		wire(cab, "rubber", Vector3(.78 * side, 1.12, .024), Vector3(.72 * side, 1.84, -.72), .027)
		wire(cab, "rubber", Vector3(.85 * side, 1.12, -1.36), Vector3(.79 * side, 1.84, -1.36), .023)
	_cabin_light(cab, Vector3(.22, 1.67, -.68), 1.17, 1.36)
	var spill := light(cab, Vector3(2.26, 1.71, -.85), "8eb0cf", 1.09, 4.1)
	spill.light_specular = .006
	spill.light_volumetric_fog_energy = 0.


func _instruments(cab: Node3D, at: Vector3) -> void:
	box(cab, "rubber", at, Vector3(.365, .029, .104), Vector3(14, 0, 0))
	for i in 8:
		var offset := Vector3(-.14 + i * .04, .016, -.008)
		box(cab, "pilot_amber" if i == 6 else "dial", at + offset, Vector3(.024, .012, .022))
	box(cab, "dial", at + Vector3(.039, .015, .024), Vector3(.19, .008, .009))


func _cabin_light(cab: Node3D, at: Vector3, energy: float, reach: float) -> void:
	var lamp := light(cab, at, "a0bacc", energy, reach)
	lamp.light_specular = 0.
	lamp.light_volumetric_fog_energy = 0.
	lamp.omni_attenuation = .91


# Return the exposed perimeter around the last wall pier (5.5, -7.275)
# to the chamfer of MediumE. The service bay looks south over the apron.
const SERVICE_FACE := Vector3(6.60, .12, -6.29)
const TERMINAL := SERVICE_FACE + Vector3(-.69, 1.27, .146)
const HATCH := SERVICE_FACE + Vector3(.35, 1.11, .073)
const VENDING := Vector3(-4.986, 1.26, 5.85)
const AUDIT_DOOR := Vector3(8.35, 1.22, -6.07)


func service_frontage() -> void:
	var g := group(SERVICE_FACE)
	g.name = "ServiceBay"
	finish("slate", "40515c", .41, .32)
	finish("louver", "697c84", .46, .52)
	finish("pilot", "95deda", .37, .1, 1.35)
	# Cool spill from the shelter end panel and the checkpoint window.
	light(self, Vector3(-7.02, 2.12, -4.74), "a1c9df", 1.58, 2.47)
	light(self, Vector3(4.94, 2.26, -11.78), "bedff1", 1.31, 2.58)
	# Taper the return past the diagonal building hull, with its own solid
	# collision in front of it. The cutaway of the east towers is independent.
	for i in 4:
		var depth := .97 - .296 * i
		var center := Vector3(-.82 + .54 * i, 1.24, -depth * .5)
		var size := Vector3(.54, 2.48, depth)
		box(g, "slate", center, size)
		solid(g, center, size)
	for i in 6:
		box(g, "louver", Vector3(-1.10, .25 + .365 * i, -.48), Vector3(.03, .022, .94))
	box(g, "iron", Vector3(.0, 2.49, .067), Vector3(2.18, .10, .245))
	box(g, "metal", Vector3(.0, 2.54, .067), Vector3(2.20, .025, .26))
	box(g, "cool", Vector3(.17, 2.43, .11), Vector3(1.47, .025, .035))
	light(g, Vector3(.12, 2.28, .36), "b8e4ed", 1.43, 3.2)
	# Flush steel leaf inside a raised reveal, weather seal and two dog hinges.
	var leaf := HATCH - SERVICE_FACE
	box(g, "rubber", leaf - Vector3.BACK * .055, Vector3(1.26, 2.22, .038))
	box(g, "metal", leaf - Vector3.BACK * .021, Vector3(1.10, 2.09, .038))
	for side in [-.60, .60]:
		box(g, "louver", Vector3(.35 + side, 1.13, .06), Vector3(.09, 2.26, .12))
	for y in [.34, 1.77]:
		pole(g, "iron", Vector3(.91, y, .115), .037, .24)
	for i in 7:
		box(g, "slate", Vector3(.36, 1.62 + i * .05, .09), Vector3(.76, .027, .048), Vector3(20, 0, 0))
	box(g, "iron", Vector3(.35, 2.22, .071), Vector3(1.26, .1, .14))
	box(g, "slate", Vector3(.35, .29, .078), Vector3(1.07, .35, .012))
	box(g, "iron", Vector3(-.10, 1.05, .092), Vector3(.106, .32, .078))
	box(g, "brass", Vector3(-.024, 1.09, .16), Vector3(.21, .035, .066))
	# Separate keypad and feed. Small backlit keys stay legible in the rain.
	for x in [-1.0, -.94]:
		pole(g, "metal", Vector3(x, 1.24, .045), .022, 2.46)
		for y in [.38, .96, 1.78, 2.12]:
			pole(g, "iron", Vector3(x, y, .045), .031, .044)
	var pad := TERMINAL - SERVICE_FACE
	box(g, "iron", pad - Vector3.BACK * .078, Vector3(.43, .72, .14))
	box(g, "louver", pad + Vector3(0, .35, -.029), Vector3(.47, .044, .24))
	box(g, "pilot", pad + Vector3(0, .144, .003), Vector3(.346, .174, .013))
	for row in 4:
		for col in 3:
			box(g, "mint" if row == 3 and col == 2 else "metal",
				pad + Vector3((col - 1) * .092, -.042 - .068 * row, .015), Vector3(.073, .045, .031))
	light(g, pad + Vector3(0, .19, .09), "79e7de", .34, 1.12)
	var coffee := group(VENDING, 90.)
	coffee.name = "CoffeeSelector"
	box(coffee, "iron", Vector3.ZERO, Vector3(.31, .29, .039))
	box(coffee, "warm", Vector3(0, .089, .02), Vector3(.25, .02, .014))
	for x in [-.071, .071]:
		pole(coffee, "metal", Vector3(x, -.028, .031), .052, .036, Vector3(90, 0, 0))
		roundel(coffee, Vector3(x, -.028, .05), "warm", .039, .005)
	build()


func audit_frontage() -> StaticBody3D:
	# Flush with the short return beside the hatch. Keep the pick plane
	# outside the steel leaf and the whole reveal behind the walking line.
	finish("audit_ink", "152732", .62)
	finish("audit_paper", "eed5a3", .55, .0, .68)
	finish("audit_glass", "7cabb7", .31, .16, .43)
	var g := group(AUDIT_DOOR)
	g.name = "AuditOffice"
	var wall := solid(g, Vector3(0, .105, -.085), Vector3(1.33, 2.41, .138))
	box(g, "iron", Vector3(0, .105, -.102), Vector3(1.33, 2.41, .112))
	box(g, "enamel", Vector3(0, 0, -.047), Vector3(1.12, 2.20, .06))
	box(g, "metal", Vector3(0, -.952, -.009), Vector3(1.10, .26, .016))
	for side in [-1., 1.]:
		box(g, "metal", Vector3(.615 * side, .105, -.056), Vector3(.085, 2.41, .123))
		box(g, "audit_glass", Vector3(side * .228, .58, -.009), Vector3(.425, .823, .022))
		for i in 4:
			box(g, "enamel", Vector3(side * .228, .34 + .041 * i, .005), Vector3(.426, .017, .005))
	box(g, "audit_ink", Vector3(0, 1.207, -.018), Vector3(1.28, .233, .082))
	label(g, "AUDIT OFFICE", Vector3(0, 1.205, .031), .157, "cool")
	box(g, "metal", Vector3(0, 1.35, -.008), Vector3(1.39, .061, .31))
	box(g, "cool", Vector3(0, 1.311, .096), Vector3(1.13, .021, .044))
	box(g, "iron", Vector3(-.413, -.057, .005), Vector3(.136, .369, .053))
	box(g, "mint", Vector3(-.413, .07, .034), Vector3(.079, .026, .009))
	box(g, "metal", Vector3(-.325, -.12, .074), Vector3(.246, .037, .081))
	light(g, Vector3(0, .85, .51), "a5d6e8", .68, 2.96).light_specular = 0.
	_audit_notice("BoothNotice", Vector3(4.935, 2.17, -13.138))
	_audit_notice("ShelterNotice", Vector3(-9.51, 1.47, -6.273))
	build()
	return wall


func _audit_notice(title: String, at: Vector3) -> void:
	var board := group(at)
	board.name = title
	box(board, "iron", Vector3.ZERO, Vector3(1.49, .275, .046))
	box(board, "audit_paper", Vector3(0, 0, .025), Vector3(1.444, .232, .008))
	for x in [-.678, -.644]:
		box(board, "audit_ink", Vector3(x, 0, .031), Vector3(.017, .189, .005))
	label(board, "TWO-SIGNATURE AUDIT", Vector3(.042, .004, .036), .113, "audit_ink")
