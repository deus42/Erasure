extends "res://scripts/fixtures.gd"
## Place a glass-fronted counter against the diagonal kit facade.
const ENTRANCE := Vector3(-6.19, 0, -10.495)
const SideFixtures = preload("res://scripts/fixtures.gd")
const Contracts = preload("res://scripts/evening_contracts.gd")
# Just south of the west wing hull (z = -7.41), beside the café planter.
const SIDE_ENTRY := Vector3(-7.63, .12, -7.37)
const DOOR_PICK := SIDE_ENTRY + Vector3(0, 1.14, .115)
const BENCH := ENTRANCE + Basis(Vector3.UP, PI / 4.) * Vector3(-1.32, .623, 1.575)
var _shutters: Node3D
var _daylight_energy: Dictionary[Light3D, float] = {}
var _daylight_glow: Dictionary[StandardMaterial3D, float] = {}
var _steam: GPUParticles3D


func _ready() -> void:
	var g := group(ENTRANCE, 45.)
	name = "Kissa"
	finish("liner", "542916", .65, .0, .22)
	finish("gold", "ffb760", .4, .0, 1.3)
	finish("blade", "272f35", .95, .18)
	finish("acrylic", "e3dfc5", .32, .04, .85)
	finish("fascia", "ffd6a2", .41, .0, 1.28)
	finish("bench", "583522", .20)
	finish("espresso", "8b9697", .22, .82)
	finish("jar", "918a76", .95)
	finish("bottle", "26342f", .11, .13)
	finishes.bottle.clearcoat_enabled = true
	finishes.bottle.clearcoat = .84
	box(g, "liner", Vector3(0, 1.43, .20), Vector3(3.84, 2.60, .14))
	box(g, "rubber", Vector3(0, .22, .73), Vector3(3.92, .17, 1.09))
	solid(g, Vector3(0, 1.45, .70), Vector3(3.93, 2.65, 1.14))
	# A glazed entry on the right, a coffee bar on the left.
	box(g, "timber", Vector3(-.69, .55, 1.14), Vector3(2.42, .65, .16))
	for j in 17:
		box(g, "cedar", Vector3(-1.85 + j * .142, .56, 1.23), Vector3(.108, .53, .032))
	box(g, "teal", Vector3(1.19, .53, 1.14), Vector3(1.23, .57, .15))
	for x: float in [-1.89, -1.088, -.28, .53, 1.86]:
		box(g, "iron", Vector3(x, 1.47, 1.19), Vector3(.068, 2.51, .115))
		box(g, "brass", Vector3(x + .018, 1.49, 1.25), Vector3(.012, 2.32, .018))
	box(g, "brass", Vector3(.73, 1.21, 1.29), Vector3(.038, .39, .066))
	for y: float in [.83, 2.29, 2.64]:
		box(g, "iron", Vector3(0, y, 1.19), Vector3(3.86, .066, .12))
	for i in 12:
		box(g, "timber", Vector3(-1.8 + .33 * i, 2.47, 1.19), Vector3(.027, .29, .07))
	for x: float in [-1.91, 1.91]:
		box(g, "teal", Vector3(x, 1.43, .69), Vector3(.12, 2.56, 1.08))
	box(g, "timber", Vector3(-.68, .78, .72), Vector3(2.36, .63, .52))
	box(g, "cedar", Vector3(-.68, 1.09, .77), Vector3(2.37, .06, .63))
	box(g, "iron", Vector3(-.68, .88, 1.25), Vector3(2.5, .07, .29))
	for i in 3:
		var y := 1.29 + .35 * i
		box(g, "timber", Vector3(-.63, y, .39), Vector3(2.37, .048, .29))
		box(g, "warm", Vector3(-.63, y - .038, .505), Vector3(2.23, .014, .025))
		for j in 14:
			if rng.randf() < .23:
				continue
			var h := rng.randf_range(.105, .174)
			var x := -1.69 + j * .157
			var base := Vector3(x, y + .024, .417 + rng.randf_range(-.029, .036))
			if j % 4 == 1 or j % 5 == 2:
				pole(g, "jar", base + Vector3.UP * h * .5, .054, h)
				pole(g, "timber", base + Vector3.UP * (h + .009), .056, .018)
			else:
				pole(g, "bottle", base + Vector3.UP * h * .5, .038, h)
				pole(g, "bottle", base + Vector3.UP * h, .032, .027)
				pole(g, "bottle", base + Vector3.UP * (h + .037), .016, .061)
				pole(g, "brass", base + Vector3.UP * (h + .069), .019, .015)
				if j % 3:
					pole(g, "jar", base + Vector3.UP * h * .45, .039, .043)
	for x in [-1.57, -1.32, -.94]:
		cup(g, Vector3(x, 1.13, .92))
	steam(g, Vector3(-1.32, 1.22, .92))
	for x: float in [-1.42, -.57, .28, 1.31]:
		pole(g, "iron", Vector3(x, 2.32, .81), .009, .61)
		pole(g, "brass", Vector3(x, 2.09, .81), .11, .073)
		pole(g, "lamp", Vector3(x, 2.02, .81), .071, .085)
		light(g, Vector3(x, 1.925, .81), "ffb66c", .76, 1.85).light_specular = 0.
	# Reeded glass door and a small notice below the sight line.
	box(g, "iron", Vector3(1.19, 1.55, 1.11), Vector3(1.24, 1.43, .04))
	for i in 29:
		box(
			g,
			"umber" if i % 10 else "timber",
			Vector3(.674 + i * .037, 1.56, 1.144),
			Vector3(.026, 1.27, .015)
		)
	for y in [.93, 1.87, 2.18]:
		box(g, "timber", Vector3(1.19, y, 1.172), Vector3(1.17, .045, .065))
	for y in [1.035, 1.39]:
		pole(g, "brass", Vector3(.73, y, 1.213), .025, .16, Vector3(90, 0, 0))
	for x in [.65, 1.75]:
		box(g, "brass", Vector3(x, .52, 1.222), Vector3(.026, .51, .015))
	box(g, "brass", Vector3(1.19, .31, 1.223), Vector3(1.09, .089, .017))
	box(g, "rubber", Vector3(1.24, 1.68, 1.172), Vector3(.53, .21, .019))
	label(g, "OPEN", Vector3(1.24, 1.68, 1.183), .095, "acrylic")
	canvas_awning(g)
	# Retain the rigid sign band and bronze drip edge below the fabric.
	box(g, "iron", Vector3(0, 2.76, 2.25), Vector3(4.24, .34, .12))
	box(g, "brass", Vector3(0, 2.905, 2.32), Vector3(4.22, .023, .02))
	box(g, "warm", Vector3(0, 2.585, 2.23), Vector3(3.97, .018, .036))
	pole(g, "brass", Vector3(0, 2.92, 2.267), .034, 4.24, Vector3(0, 0, 90))
	fascia(g)
	for x: float in [-1.88, 1.88]:
		pole(g, "iron", Vector3(x, 2.38, 1.85), .009, .6)
		pole(g, "warm", Vector3(x, 1.968, 1.85), .127, .37)
		for i in 6:
			pole(g, "timber", Vector3(x, 1.789 + i * .072, 1.85), .131, .009)
		light(g, Vector3(x, 1.86, 1.89), "ffab5d", 1.45, 3.8).light_specular = .002
	light(g, Vector3(.0, 2.275, 1.62), "ffb66c", 2.1, 4.1).light_specular = 0.
	downlight(g, Vector3(-1.35, 2.54, 2.08), Vector3(-1.68, .12, 3.32), "ffbc77", 4.2, 60.)
	upstairs(g)
	pavement(g)
	counter_details(g)
	build()
	_clear_bench_rail(g)
	_install_shutters(g)
	# Independent fixtures so the upstairs entry never shares the curfew dimmer.
	var entry := SideFixtures.new()
	entry.name = "Safehouse"
	add_child(entry)
	_side_entry(entry)


func canvas_awning(g: Node3D) -> void:
	# Pitch falls toward the existing gutter. Eight intervals per panel let the
	# cloth dip between seams without moving the supported front and back edges.
	const PANELS := 8
	const PITCH := 5.
	var canvas := PlaneMesh.new()
	canvas.size = Vector2(4.17, 2.44)
	canvas.subdivide_width = PANELS * 8 - 1
	canvas.subdivide_depth = 11
	var fabric := ShaderMaterial.new()
	fabric.shader = preload("res://shaders/wet_canvas.gdshader")
	fabric.set_shader_parameter("panels", float(PANELS))
	canvas.material = fabric
	var hood := MeshInstance3D.new()
	hood.name = "CanvasAwning"
	hood.mesh = canvas
	hood.position = Vector3(0, 2.994, 1.035)
	hood.rotation_degrees.x = PITCH
	hood.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED
	g.add_child(hood)
	for side: float in [-1., 1.]:
		var rail := hood.position + Vector3.RIGHT * side * 2.092
		box(g, "iron", rail, Vector3(.077, .087, 2.46), hood.rotation_degrees)
		for i in 4:
			var cap := rail + hood.basis * Vector3(0., .046, -.87 + .53 * i)
			pole(g, "brass", cap, .018, .013, hood.rotation_degrees)


func _clear_bench_rail(g: Node3D) -> void:
	# A buried MediumE handrail and low plinth lip stick through the paving.
	# Remove only low triangles (all vertices <= 0.37 m) touching its footprint.
	# The export proxy includes the rail removed below. Its convex projection
	# ran 51 cm beyond the counter, through the bench. Align that part of
	# the instance's proxy with the existing solid counter face (0.70 + 0.57).
	var collider: CollisionShape3D = get_node("../Corner/Building_hidzu_MediumE").get_child(0)
	var to_counter := g.global_transform.affine_inverse() * collider.global_transform
	var hull: PackedVector3Array = to_counter * collider.shape.get_debug_mesh().get_faces()
	for i in hull.size():
		if hull[i].x >= -1.97 and hull[i].x <= 1.97:
			hull[i].z = minf(hull[i].z, 1.27)
	var fitted := ConvexPolygonShape3D.new()
	fitted.points = to_counter.affine_inverse() * hull
	collider.shape = fitted
	var rail: AABB = AABB(Vector3(-3.65, -0.35, 0.65), Vector3(3.55, 0.72, 1.25))
	for finish_name: String in ["MetalBlack", "Props", "WhitePanels"]:
		var facade: MeshInstance3D = get_node("../Corner/HIDZU_EPISODE_hidzu_MediumE_" + finish_name)
		var data: Array = facade.mesh.surface_get_arrays(0)
		var local: Transform3D = g.global_transform.affine_inverse() * facade.global_transform
		var points: PackedVector3Array = local * data[Mesh.ARRAY_VERTEX]
		var indices: PackedInt32Array = data[Mesh.ARRAY_INDEX]
		var kept: PackedInt32Array = PackedInt32Array()
		for i: int in range(0, indices.size(), 3):
			var ia: int = indices[i]
			var ib: int = indices[i + 1]
			var ic: int = indices[i + 2]
			var a: Vector3 = points[ia]
			var b: Vector3 = points[ib]
			var c: Vector3 = points[ic]
			var low: bool = a.y <= 0.37 and b.y <= 0.37 and c.y <= 0.37
			if not (low and (rail.has_point(a) or rail.has_point(b) or rail.has_point(c))):
				kept.append(ia)
				kept.append(ib)
				kept.append(ic)
		data[Mesh.ARRAY_INDEX] = kept
		var trimmed: ArrayMesh = ArrayMesh.new()
		trimmed.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, data)
		trimmed.surface_set_material(0, facade.mesh.surface_get_material(0))
		facade.mesh = trimmed


func upstairs(g: Node3D) -> void:
	# Lit room above the counter. Offset blinds break the rhythm of the office windows.
	box(g, "iron", Vector3(0, 4.23, .045), Vector3(3.13, 2.16, .52))
	for i in 4:
		var x := -1.125 + .75 * i
		box(
			g, "gold" if i in [1, 2] else "umber", Vector3(x, 4.22, .316), Vector3(.685, 1.78, .036)
		)
		for j in 15:
			var h := 4.98 - j * .107
			var pitch := 12. if i == 1 and j > 4 else 34.
			box(g, "timber", Vector3(x, h, .364), Vector3(.695, .071, .065), Vector3(pitch, 0, 0))
		box(g, "iron", Vector3(x, 4.55, .411), Vector3(.72, .058, .046))
	for h in [3.26, 5.20]:
		box(g, "tile", Vector3(.0, h, .28), Vector3(3.41, .13, .61))
	for i in 13:
		pole(g, "iron", Vector3(-1.5 + i * .25, 3.61, .62), .014, .82)
	box(g, "iron", Vector3(0, 4., .62), Vector3(3.16, .053, .058))
	for i in 3:
		var p := Vector3(-1.18 + i * .34, 3.46, .473)
		box(g, "tile", p, Vector3(.29, .26, .26))
		box(g, "iron", p + Vector3.UP * .12, Vector3(.31, .035, .28))
		shrub(g, p + Vector3.UP * .15, .78)
	# Recess the acrylic behind the folded lip of the steel case.
	for y in [3.46, 4.82]:
		box(g, "iron", Vector3(1.85, y, .54), Vector3(.06, .066, 1.28))
	box(g, "blade", Vector3(1.85, 4.14, 1.19), Vector3(.42, 1.72, .19))
	for y in [3.31, 4.97]:
		box(g, "metal", Vector3(1.85, y, 1.2), Vector3(.435, .032, .242))
	for i in 5:
		label(g, "KISSA"[i], Vector3(1.85, 4.72 - .29 * i, 1.29), .278, "acrylic")
	light(g, Vector3(2.01, 4.12, 1.63), "d9e8d5", .62, 2.55).light_specular = 0.
	light(g, Vector3(.0, 4.31, .84), "ffb77b", .73, 3.).light_specular = 0.


func pavement(g: Node3D) -> void:
	planter(g, Vector3(-2.17, .12, 1.54), .76)
	planter(g, Vector3(2.17, .12, 1.32), .68)
	sapling(g, Vector3(2.26, .12, .64))
	# Chalkboard leaning on an A-frame, and a rain-darkened bench.
	var p := Vector3(.28, .12, 1.79)
	solid(g, p + Vector3.UP * .44, Vector3(.58, .88, .4))
	box(g, "cedar", p + Vector3.UP * .49, Vector3(.56, .91, .071), Vector3(-11, 0, 0))
	box(g, "chalk", p + Vector3(0, .492, .04), Vector3(.498, .827, .025), Vector3(-11, 0, 0))
	var menu := group(g.to_global(p), 45.)
	menu.rotation_degrees.x = -11.
	# Its pivot is at the foot of the frame.
	menu.position += g.basis.z * .134
	label(menu, "KISSA", Vector3(0, .703, .016), .091, "cream")
	box(menu, "brass", Vector3(0, .639, .016), Vector3(.34, .009, .009))
	for i in 3:
		label(
			menu,
			["DRIP     380", "LATTE   480", "ICED     420"][i],
			Vector3(0, .551 - .112 * i, .016),
			.051,
			"cream"
		)
	for x in [-.23, .23]:
		wire(g, "timber", p + Vector3(x, 0, -.37), p + Vector3(x, .928, -.09), .024)
	# Seat and collision tuck under the counter lip, clear of Lira's stance.
	const BENCH_Z := 1.475
	for j in 4:
		box(g, "bench", Vector3(-.89, .59, BENCH_Z - .15 + .089 * j), Vector3(1.16, .054, .078))
	for x in [-1.34, -.44]:
		box(g, "iron", Vector3(x, .34, BENCH_Z), Vector3(.06, .45, .32))
	solid(g, Vector3(-.89, .36, BENCH_Z), Vector3(1.16, .47, .36))


func cup(g: Node3D, base: Vector3) -> void:
	pole(g, "cream", base, .076, .012)
	pole(g, "cream", base + Vector3.UP * .049, .046, .078)
	pole(g, "timber", base + Vector3.UP * .089, .04, .002)
	roundel(g, base + Vector3(.049, .052, 0), "cream", .023, .006)


func steam(g: Node3D, at: Vector3) -> void:
	# Backlit steam rises from a fresh cup and disperses under the shelf.
	var mist := GradientTexture2D.new()
	mist.fill = GradientTexture2D.FILL_RADIAL
	mist.fill_from = Vector2(.5, .5)
	mist.fill_to = Vector2(1., .5)
	mist.gradient = Gradient.new()
	mist.gradient.colors = PackedColorArray([Color(1., .93, .77, .14), Color(1., .93, .77, 0.)])
	var vapor := StandardMaterial3D.new()
	vapor.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	vapor.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	vapor.albedo_texture = mist
	vapor.vertex_color_use_as_albedo = true
	var puff := QuadMesh.new()
	puff.size = Vector2(.105, .18)
	puff.material = vapor
	var fade := GradientTexture1D.new()
	fade.gradient = Gradient.new()
	fade.gradient.colors = PackedColorArray([Color.WHITE, Color(1., 1., 1., 0.)])
	var drift := ParticleProcessMaterial.new()
	drift.direction = Vector3(.09, 1., .04)
	drift.initial_velocity_min = .21
	drift.initial_velocity_max = .34
	drift.spread = 11.
	drift.gravity = Vector3(.044, .018, 0.)
	drift.color_ramp = fade
	var plume := GPUParticles3D.new()
	_steam = plume
	plume.position = at
	plume.amount = 18
	plume.lifetime = 1.25
	plume.preprocess = 1.25
	plume.process_material = drift
	plume.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	plume.draw_pass_1 = puff
	g.add_child(plume)


func counter_details(g: Node3D) -> void:
	# Brushed steel brew groups, grated tray and articulated steam wand.
	box(g, "espresso", Vector3(-.11, 1.275, .86), Vector3(.56, .36, .33))
	box(g, "iron", Vector3(-.11, 1.219, 1.04), Vector3(.52, .208, .052))
	box(g, "espresso", Vector3(-.11, 1.12, 1.104), Vector3(.55, .022, .172))
	for j in 18:
		box(g, "iron", Vector3(-.352 + j * .028, 1.132, 1.112), Vector3(.012, .003, .127))
	wire(g, "espresso", Vector3(.14, 1.39, 1.056), Vector3(.238, 1.31, 1.103), .009)
	wire(g, "espresso", Vector3(.238, 1.31, 1.103), Vector3(.257, 1.169, 1.12), .008)
	pole(g, "rubber", Vector3(.245, 1.261, 1.109), .014, .053, Vector3(-6, 0, 8))
	pole(g, "metal", Vector3(-.11, 1.412, 1.048), .063, .55, Vector3(0, 0, 90))
	for x in [-.367, .147]:
		pole(g, "brass", Vector3(x, 1.26, 1.036), .029, .292)
	pole(g, "cream", Vector3(-.11, 1.414, 1.111), .034, .009, Vector3(90, 0, 0))
	wire(g, "iron", Vector3(-.11, 1.414, 1.118), Vector3(-.124, 1.435, 1.118), .004)
	for j in range(2):
		var x := -.231 + .225 * j
		cup(g, Vector3(x, 1.13, 1.088))
		pole(g, "brass", Vector3(x, 1.332, 1.069), .039, .074)
		wire(g, "timber", Vector3(x, 1.313, 1.083), Vector3(x - .078, 1.295, 1.143), .012)
		pole(g, "warm", Vector3(x, 1.42, 1.11), .012, .013, Vector3(90, 0, 0))
	# Bean grinder with a brass dial, feed hopper and the dosing tray below.
	pole(g, "teal", Vector3(-.63, 1.27, .88), .101, .292)
	pole(g, "metal", Vector3(-.63, 1.305, .977), .042, .039, Vector3(90, 0, 0))
	pole(g, "brass", Vector3(-.63, 1.305, 1.002), .023, .013, Vector3(90, 0, 0))
	box(g, "metal", Vector3(-.63, 1.154, 1.), Vector3(.18, .013, .105))
	pole(g, "brass", Vector3(-.63, 1.422, .88), .091, .022)
	pole(g, "timber", Vector3(-.63, 1.509, .88), .083, .154)
	pole(g, "iron", Vector3(-.63, 1.589, .88), .092, .019)
	for y in [1.15, 1.5, 1.83]:
		box(g, "timber", Vector3(-1.852, y, 1.068), Vector3(.057, .041, .19))
	for x in [-1.56, -1.23, -.76, -.38, .1]:
		box(g, "cream", Vector3(x, 1.26, .545), Vector3(.12, .078, .012))
		box(g, "timber", Vector3(x, 1.271, .553), Vector3(.077, .013, .006))
	# Two short fabric drops hung over the entrance, clear of the OPEN notice.
	for j in 2:
		var x := 1.19 + (j - .5) * .51
		box(g, "teal", Vector3(x, 2.159, 1.32), Vector3(.48, .49, .022))
		box(g, "cedar", Vector3(x, 1.943, 1.333), Vector3(.48, .011, .01))
		roundel(g, Vector3(x, 2.122, 1.341), "cream", .092, .014)
	for i in range(4):
		pole(g, "brass", Vector3(-1.78 + .737 * i, .37, 1.383), .017, .14)
	wire(g, "brass", Vector3(-1.79, .44, 1.382), Vector3(.451, .44, 1.382), .022)
	label(g, "08", Vector3(.89, 2.463, 1.269), .173, "warm")
	# Rolled cotton sunshade and copper downpipe with stand-off brackets.
	pole(g, "red", Vector3(-.689, 2.32, 1.35), .069, 2.29, Vector3(0, 0, 90))
	for x in [-1.63, .24]:
		pole(g, "iron", Vector3(x, 2.32, 1.35), .074, .039, Vector3(0, 0, 90))
	pole(g, "brass", Vector3(-1.984, 1.474, 1.219), .039, 2.65)
	for y in [.38, 1.35, 2.37]:
		pole(g, "iron", Vector3(-1.984, y, 1.219), .055, .046)


# Bent tubes spell コーヒー on the street side of the awning.
func fascia(g: Node3D) -> void:
	var origin := Vector3(-.84, 2.766, 2.317)
	var strokes := [
		Vector4(0, .085, .169, .085),
		Vector4(.169, .085, .169, -.086),
		Vector4(.169, -.086, 0, -.086),
		Vector4(.26, 0, .446, 0),
		Vector4(.55, .103, .55, -.075),
		Vector4(.55, .012, .711, .069),
		Vector4(.55, -.075, .573, -.092),
		Vector4(.573, -.092, .716, -.092),
		Vector4(.805, .0, .986, .0)
	]
	for s: Vector4 in strokes:
		wire(g, "fascia", origin + Vector3(s.x, s.y, 0), origin + Vector3(s.z, s.w, 0), .009)
	label(g, "/   0 8", origin + Vector3(1.43, 0, 0), .188, "fascia")


func _install_shutters(g: Node3D) -> void:
	for lamp: Light3D in g.find_children("*", "Light3D", true, false):
		if lamp.position.y < 3.:
			_daylight_energy[lamp] = lamp.light_energy
	for key in ["warm", "lamp", "fascia", "liner"]:
		var material: StandardMaterial3D = finishes[key]
		_daylight_glow[material] = material.emission_energy_multiplier
	_shutters = Node3D.new()
	_shutters.name = "Rollers"
	g.add_child(_shutters)
	finish("louver", "67747b", .40, .49)
	for bay: Vector3 in [Vector3(-.69, .816, 2.47), Vector3(1.225, .205, 1.32)]:
		var height := 2.44 - bay.y
		var rows := ceili(height / .088)
		var pitch := height / rows
		box(_shutters, "iron", Vector3(bay.x, bay.y + height * .5, 1.419), Vector3(bay.z, height, .023))
		for row in rows:
			var center := Vector3(bay.x, bay.y + (row + .5) * pitch, 1.45)
			box(_shutters, "louver", center, Vector3(bay.z, pitch - .004, .028), Vector3(15, 0, 0))
		box(_shutters, "metal", Vector3(bay.x, bay.y, 1.45), Vector3(bay.z, .071, .07))
	for x in [-1.935, .555, 1.907]:
		box(_shutters, "iron", Vector3(x, 1.35, 1.47), Vector3(.055, 2.29, .064))
	build()
	_shutters.hide()


func apply_schedule_state(clock_minutes: int) -> void:
	var closed := clock_minutes >= Contracts.TIME_CURFEW
	if closed == _shutters.visible:
		return
	_shutters.visible = closed
	_steam.emitting = not closed
	for lamp in _daylight_energy:
		lamp.light_energy = _daylight_energy[lamp] * (.09 if closed else 1.)
	for material in _daylight_glow:
		material.emission_energy_multiplier = _daylight_glow[material] * (.075 if closed else 1.)


func _side_entry(kit: SideFixtures) -> void:
	var g: Node3D = kit.group(SIDE_ENTRY)
	g.name = "WestReturn"
	# Carry the reveal back to the existing cedar wall behind the street
	# hull. These jambs and roof are trim only, on the building side.
	for edge in [-.694, .694]:
		kit.box(g, "teal", Vector3(edge, 1.22, -.59), Vector3(.052, 2.44, 1.18))
	kit.box(g, "iron", Vector3(0, 2.43, -.59), Vector3(1.47, .12, 1.19))
	kit.box(g, "iron", Vector3(0, 1.24, .032), Vector3(1.44, 2.48, .064))
	kit.solid(g, Vector3(0, 1.23, .061), Vector3(1.44, 2.46, .122))
	kit.box(g, "timber", Vector3(0, 1.11, .081), Vector3(1.06, 2.2, .049))
	for x in [-.605, .605]:
		kit.box(g, "cedar", Vector3(x, 1.17, .08), Vector3(.117, 2.34, .135))
		kit.box(g, "brass", Vector3(x, 1.14, .153), Vector3(.012, 2.23, .012))
	for i in 9:
		kit.box(g, "cedar", Vector3(-.46 + .115 * i, .57, .108), Vector3(.093, 1.01, .025))
		kit.box(g, "umber", Vector3(-.46 + .115 * i, 1.64, .111), Vector3(.097, .965, .016))
	for y in [1.12, 1.65, 2.17]:
		kit.box(g, "timber", Vector3(0, y, .122), Vector3(1.05, .052, .04))
	kit.box(g, "brass", Vector3(.386, 1.03, .15), Vector3(.041, .38, .061))
	kit.box(g, "teal", Vector3(0, 2.43, .225), Vector3(1.54, .09, .49))
	kit.box(g, "brass", Vector3(0, 2.39, .468), Vector3(1.54, .03, .03))
	kit.box(g, "lamp", Vector3(0, 2.346, .204), Vector3(.74, .065, .134))
	var lamp: OmniLight3D = kit.light(g, Vector3(.24, 2.11, .56), "ffbb72", 2.10, 3.65)
	lamp.name = "DoorLamp"
	kit.build()
