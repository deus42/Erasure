extends "res://scripts/fixtures.gd"


func _ready() -> void:
	name = "Civic"
	finish("oxide", "453b39", .48, .22)
	finish("oxide_ridge", "292d30", .38, .44)
	finish("transit", "e1b788", .29, .12, .56)
	finish("acrylic_route", "a6cede", .31, .06, .83)
	finish("registration", "938e81", .35, .21)
	finish("frosted", "d4e8ff", .27, .0, 4.5)
	finish("lettering", "b6c4c6", .31, .54, .31)
	finish("hazard", "b58643", .45, .34)
	finish("louver", "72818b", .63, .53)
	finish("cast_iron", "48505a", .26, .78)
	finish("slate", "424951", .86)
	var glass := ShaderMaterial.new()
	glass.shader = preload("res://shaders/laminated_glass.gdshader")
	finishes["windscreen"] = glass
	finish("tinted", "1c3948", .17, .39, .075)
	var g := group(Vector3.ZERO)
	light(g, Vector3(-9.85, 2.05, -5.4), "88b9d1", 1.27, 3.45).light_specular = 0.
	light(g, Vector3(-5.3, 1.69, 5.4), "4cd9ef", 2.5, 4.3)
	light(g, Vector3(4.27, 3.4, -5.92), "66baff", 3.6, 6.)
	light(g, Vector3(-7.48, 2.24, -6.35), "9adaff", 1.29, 3.1).light_specular = 0.
	light(g, Vector3(-5.03, 2.38, -5.38), "ffd49c", .73, 2.54).light_specular = 0.
	light(g, Vector3(-5.36, 5.1, -13.), "55bbf8", 2., 6.).light_specular = 0.
	light(g, Vector3(-13.51, 5.56, -1.32), "99b9df", 3.4, 6.4).light_specular = .0
	light(g, Vector3(-11.48, 2.3, -5.53), "90c4d3", 1.45, 3.46).light_specular = 0.
	transit(g)
	service_gate(g)
	street(g)
	shop_row(g)
	checkpoint(g)
	curb_furniture(g)
	runoff(g)
	build()


func transit(g: Node3D) -> void:
	# Three panes fit the clear span between the imported rear columns.
	finish("smoked", "304959", .08, .12)
	var glass: StandardMaterial3D = finishes.smoked
	glass.albedo_color.a = .63
	glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	glass.clearcoat_enabled = true
	glass.clearcoat = .9
	glass.clearcoat_roughness = .095
	glass.uv1_scale = Vector3(1.84, .12, 1.84)
	glass.uv1_world_triplanar = true
	glass.uv1_triplanar = true
	glass.normal_enabled = true
	glass.normal_texture = preload("res://assets/env/corner_KB3D_NTT_MetalStriated_normal.jpg")
	glass.normal_scale = 1.25
	glass.roughness_texture = preload("res://assets/env/corner_KB3D_NTT_StoneFloor_orm.png")
	glass.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN
	for bay in 3:
		var mid := Vector3(-10.85 + bay, 1.243, -6.4)
		box(g, "smoked", mid, Vector3(.961, 1.976, .012))
		for y in [-.95, .95]:
			box(g, "metal", mid + Vector3(0, y, .016), Vector3(.96, .025, .02))
	for x in [-10.35, -9.35]:
		box(g, "iron", Vector3(x, 1.246, -6.4), Vector3(.048, 2.01, .064))
	box(g, "cool", Vector3(-9.85, 2.38, -5.27), Vector3(3.21, .032, .051))
	box(g, "iron", Vector3(-9.85, 2.46, -5.018), Vector3(3.3, .238, .084))
	label(g, "18      /      N O R T H", Vector3(-9.85, 2.47, -4.971), .125, "acrylic_route")
	# Parked bus, reflected roofline and the backlit destination blind.
	var front := group(Vector3(-10.348, 0, -2.88), 90.)
	box(front, "rubber", Vector3(0, 2.91, .039), Vector3(2.07, .382, .063))
	label(front, "18    N O R T H", Vector3(0, 2.92, .073), .177, "transit")
	box(front, "smoked", Vector3(0, 2.91, .086), Vector3(2.01, .323, .009))
	# Laminated windscreen with swept wipers and a central rubber mullion.
	for side: float in [-1., 1.]:
		var x := .598 * side
		box(front, "windscreen", Vector3(x, 1.92, .021), Vector3(1.134, 1.488, .025))
		box(front, "iron", Vector3(x, 2.56, .04), Vector3(1.14, .032, .024))
		box(front, "metal", Vector3(x, 2.644, .04), Vector3(1.09, .014, .026))
		box(front, "iron", Vector3(x, 1.182, .04), Vector3(1.15, .063, .071))
		wire(front, "iron", Vector3(x - .25, 1.16, .071), Vector3(x + .14, 1.54, .088), .014)
		wire(front, "rubber", Vector3(x - .31, 1.42, .09), Vector3(x + .45, 1.625, .09), .021)
		wire(
			front, "iron", Vector3(side * 1.14, 2.60, .046), Vector3(side * 1.371, 2.49, .192), .026
		)
		box(front, "iron", Vector3(side * 1.36, 2.294, .188), Vector3(.158, .356, .088))
		box(front, "metal", Vector3(side * 1.36, 2.30, .239), Vector3(.112, .293, .016))
	box(front, "iron", Vector3(0, 1.927, .039), Vector3(.055, 1.521, .045))
	box(front, "metal", Vector3(0, 1.038, .047), Vector3(2.42, .035, .057))
	box(front, "rubber", Vector3(0, .633, .067), Vector3(.77, .247, .037))
	label(front, "48 – 12", Vector3(0, .642, .088), .101, "registration")
	coachwork(front)
	light(front, Vector3(.91, 2.04, 1.22), "96b7cc", .7, 2.91).light_specular = 0.
	# Diffuse road bounce beside the near front tyre, below the wheel arch.
	var bounce := light(g, Vector3(-12.72, .36, -1.08), "6b88a8", .45, 3.4)
	bounce.light_specular = 0.
	bounce.light_volumetric_fog_energy = 0.
	for x in [-.895, .895]:
		box(front, "cool", Vector3(x, .688, .085), Vector3(.357, .091, .028))
		var lens := Vector3(x, .688, .10)
		var aim := Vector3(x, -.02, 3.84)
		var beam := SpotLight3D.new()
		beam.position = lens
		beam.light_color = Color("c4e1f4")
		beam.light_energy = 3.6
		beam.light_specular = .04
		beam.light_volumetric_fog_energy = .35
		beam.spot_range = 5.2
		beam.spot_angle = 14.
		beam.spot_attenuation = .63
		front.add_child(beam)
		beam.look_at(front.to_global(aim))
	for i in 7:
		box(g, "iron", Vector3(-11.34 - 1.566 * i, 1.928, -1.56), Vector3(1.533, 1.61, .045))
		box(g, "tinted", Vector3(-11.34 - 1.566 * i, 1.928, -1.53), Vector3(1.444, 1.45, .025))
		box(g, "cool", Vector3(-11.34 - 1.566 * i, 2.555, -1.51), Vector3(1.34, .026, .016))


func service_gate(g: Node3D) -> void:
	# A barrier and reader face the service lane to the right of the cafe.
	var gate := group(Vector3(-5.96, 0, -17.29))
	box(gate, "slate", Vector3(0, 2., .0), Vector3(4.93, 3.8, .24))
	for j in 17:
		box(gate, "metal", Vector3(1.93, 2.1 + j * .079, .15), Vector3(.62, .033, .068))
	box(gate, "metal", Vector3(.0, 3.84, .22), Vector3(4.53, .085, .076))
	label(gate, "H I D Z U", Vector3(-.18, 2.55, .175), .54, "lettering")
	# Keep the checkpoint off the carriageway and frame it against the block.
	for j in 6:
		box(gate, "iron", Vector3(-2.39 + j * .94, 2., .135), Vector3(.014, 3.78, .013))
		for y in [.47, 1.83, 3.48]:
			pole(gate, "metal", Vector3(-2.27 + j * .88, y, .139), .027, .01, Vector3(90, 0, 0))
	var wing := group(Vector3(-3.57, 0, -14.87), 90.)
	solid(wing, Vector3(0, 1.02, 0), Vector3(4.75, 1.92, .21))
	box(wing, "oxide", Vector3(0, 1.02, 0), Vector3(4.75, 1.92, .21))
	for j in 17:
		box(wing, "oxide_ridge", Vector3(-2.28 + .28 * j, 1.03, .12), Vector3(.04, 1.87, .035))
	for x in [-2.32, 2.32]:
		box(wing, "iron", Vector3(x, 1.27, 0), Vector3(.21, 2.52, .31))
		box(wing, "ruby", Vector3(x, 2.52, 0), Vector3(.182, .088, .18))
	box(wing, "rubber", Vector3(0, 1.35, .18), Vector3(2.12, .82, .07))
	label(wing, "07   /    EAST", Vector3(0, 1.35, .23), .24, "lettering")
	light(wing, Vector3(-1.92, 2.32, .59), "ff433d", 1.64, 2.6)
	box(wing, "iron", Vector3(0, 2.06, 0), Vector3(4.82, .11, .34))
	light(wing, Vector3(.68, 2.39, 1.38), "ffcfaf", 1.55, 4.81).light_specular = 0.
	for i in 6:
		box(gate, "metal", Vector3(2.3, 1.22 + i * .099, .18), Vector3(.16, .035, .08))
	light(g, Vector3(-3.01, 2.15, -12.43), "ff2935", 2.55, 3.08).light_volumetric_fog_energy = .56
	label(gate, "LOGISTICS        /       07", Vector3(-.25, 2.08, .175), .16, "lettering")
	box(gate, "metal", Vector3(2.36, 1.35, .17), Vector3(.032, 1.49, .082))
	light(gate, Vector3(2.1, 3.32, 1.1), "76a0c4", 1.2, 4.0)
	light(gate, Vector3(.2, 3.34, 2.2), "7db7ff", 2.8, 5.)
	solid(gate, Vector3(0, 2., .0), Vector3(4.93, 3.8, .24))
	# Bundled risers and a service disconnect on the concrete return.
	for x in [-2.18, -2.02, -1.86]:
		pole(gate, "metal", Vector3(x, 2., .205), .045, 3.72)
	for h in [.42, 1.18, 2.36, 3.38]:
		box(gate, "iron", Vector3(-2.02, h, .216), Vector3(.51, .062, .13))
	box(gate, "iron", Vector3(-2.02, 1.72, .27), Vector3(.61, .83, .23))
	box(gate, "enamel", Vector3(-2.02, 1.72, .396), Vector3(.54, .75, .033))
	for j in 4:
		box(gate, "iron", Vector3(-2.02, 1.49 + j * .044, .42), Vector3(.38, .016, .024))
	# The arm is parked parallel to the gate, west of the x = -3.30 road edge.
	box(wing, "rubber", Vector3(0, .26, .126), Vector3(4.49, .24, .053))
	for i in 19:
		box(
			wing,
			"hazard",
			Vector3(-2.1 + .23 * i, .26, .16),
			Vector3(.102, .245, .014),
			Vector3(0, 0, -31)
		)
	var base := Vector3(-2.69, .47, 0.)
	box(wing, "slate", base, Vector3(.43, .70, .4))
	solid(wing, base, Vector3(.43, .70, .4))
	box(wing, "iron", base + Vector3.UP * .41, Vector3(.39, .24, .36))
	pole(wing, "metal", base + Vector3(0, .34, .18), .112, .085, Vector3(90, 0, 0))
	box(wing, "registration", Vector3(-.44, .81, .212), Vector3(4.50, .115, .052))
	solid(wing, Vector3(-.44, .81, .212), Vector3(4.50, .115, .052))
	for j in 9:
		box(
			wing,
			"oxide_ridge",
			Vector3(-2.39 + j * .47, .81, .241),
			Vector3(.195, .116, .012),
			Vector3(0, 0, -16)
		)
	# Fixed camera and rain hood bolted to the lane face.
	var bracket := Vector3(-1.64, 2.06, 0.)
	pole(wing, "iron", bracket + Vector3.UP * .46, .052, .96)
	wire(wing, "metal", bracket + Vector3.UP * .88, bracket + Vector3(.0, .88, .37), .041)
	pole(wing, "metal", bracket + Vector3(0, .96, .37), .065, .18)
	var camera := group(wing.to_global(bracket + Vector3(0, 1.11, .37)), 54.)
	camera.rotation_degrees.x = 23.
	box(camera, "enamel", Vector3.ZERO, Vector3(.215, .19, .45))
	box(camera, "metal", Vector3(0, .107, .044), Vector3(.247, .032, .56))
	pole(camera, "iron", Vector3(0, 0, .238), .082, .09, Vector3(90, 0, 0))
	pole(camera, "tinted", Vector3(0, 0, .287), .056, .015, Vector3(90, 0, 0))


func coachwork(front: Node3D) -> void:
	# Four battery packs and one taller front housing share the same service cover.
	for i in 5:
		var depth := 2.1245 + i * 1.7
		var cover := Vector3(0., 3.48 if i == 0 else 3.44, -depth)
		box(front, "rubber", cover + Vector3.UP * .006, Vector3(1.67, .023, 1.18))
		for side in [-1., 1.]:
			box(front, "metal", cover + Vector3(.841 * side, .032, 0), Vector3(.042, .07, 1.24))
			box(front, "metal", cover + Vector3(0, .032, .60 * side), Vector3(1.68, .067, .038))
			for z in [-.54, 0., .54]:
				pole(front, "iron", cover + Vector3(.84 * side, .074, z), .017, .014)
			# Leave open gaps even from the low, foreshortened bus view.
			for row in 11:
				var slat := cover + Vector3(.408 * side, .037, -.50 + row * .10)
				box(front, "louver", slat, Vector3(.761, .013, .040), Vector3(9, 0, 0))
		box(front, "metal", cover + Vector3.UP * .036, Vector3(.045, .059, 1.16))
	for side in [-1., 1.]:
		wire(
			front,
			"metal",
			Vector3(side * 1.046, 3.24, -1.37),
			Vector3(side * 1.046, 3.24, -9.62),
			.034
		)
		for clamp_idx in 9:
			box(
				front,
				"iron",
				Vector3(side * 1.046, 3.223, -1.48 - clamp_idx),
				Vector3(.083, .11, .069)
			)
	# Front service grille, gasketed headlights and rounded bumper over-riders.
	box(front, "iron", Vector3(0, .878, .044), Vector3(2.42, .24, .074))
	for row in 4:
		box(front, "enamel", Vector3(0, .802 + .048 * row, .085), Vector3(1.47, .015, .02))
	for side in [-1., 1.]:
		box(front, "iron", Vector3(.9 * side, .67, .044), Vector3(.483, .205, .054))
		box(front, "warm", Vector3(1.119 * side, .687, .085), Vector3(.041, .073, .027))
		pole(front, "metal", Vector3(.826 * side, .478, .073), .039, .61, Vector3(0, 0, 90))
		pole(front, "rubber", Vector3(1.17 * side, .632, .03), .067, .41)
		pole(front, "enamel", Vector3(1.188 * side, 1.929, .007), .046, 1.53)
		box(front, "iron", Vector3(.986 * side, 3.168, -.85), Vector3(.069, .084, 1.87))
		box(front, "cream", Vector3(.57 * side, 1.54, .046), Vector3(.099, .032, .014))
	for j in 9:
		box(front, "enamel", Vector3(0, 3.191, -.29 - .145 * j), Vector3(1.85, .021, .03))
	box(front, "rubber", Vector3(0, 3.125, .052), Vector3(2.21, .033, .144))
	label(front, "T M  –  4 8", Vector3(-.91, .89, .083), .057, "registration")


func street(g: Node3D) -> void:
	# Illumination from the high street and security checkpoint continues off frame.
	light(g, Vector3(.22, 5.04, -9.41), "97c8ff", 6.4, 10.)
	light(g, Vector3(-1., 5., -.47), "8aa9ed", 4.4, 11.)
	light(g, Vector3(-3.33, 2.93, -7.2), "99c2d7", 1.52, 4.1)
	var post := Vector3(-3.74, .12, -11.51)
	pole(g, "iron", post + Vector3.UP * 2.08, .042, 4.16)
	pole(g, "metal", post + Vector3.UP * .43, .078, .86)
	for y in [.18, .8, 2.76, 3.64]:
		pole(g, "brass", post + Vector3.UP * y, .082, .038)
	var arm := post + Vector3(1.33, 4.09, .18)
	wire(g, "iron", post + Vector3.UP * 4.1, arm, .047)
	wire(g, "iron", post + Vector3.UP * 3.59, arm, .021)
	pole(g, "iron", arm - Vector3.UP * .105, .213, .137)
	pole(g, "lamp", arm - Vector3.UP * .193, .173, .038)
	downlight(g, arm - Vector3.UP * .33, Vector3(-1.4, 0, -9.73), "ffe5b8", 3.8, 53.)
	solid(g, post + Vector3.UP * 1.7, Vector3(.16, 3.4, .16))
	for end in [Vector3(-4.93, 6.51, -13.6), Vector3(6., 6.3, -11.43)]:
		var prev := post + Vector3.UP * 4.15
		for i in range(1, 17):
			var t := i / 16.
			var b: Vector3 = (
				(post + Vector3.UP * 4.15).lerp(end, t) - Vector3.UP * t * (1. - t) * 2.8
			)
			wire(g, "rubber", prev, b, .012)
			prev = b
	manhole(g)
	east_lamp(g)
	for z in [-9.64, -11.72]:
		box(g, "iron", Vector3(-3.084, -.014, z), Vector3(.294, .009, .54))
		for i in 8:
			box(g, "metal", Vector3(-3.084, -.009, z + .06 * i - .21), Vector3(.265, .008, .016))


func shop_row(g: Node3D) -> void:
	# Thin pipes, junction boxes, and a service balcony over the adjacent entrance.
	var wing := group(Vector3(-10.82, 0, -8.60))
	for x: float in [-1.52, -1.34, .99]:
		pole(wing, "metal", Vector3(x, 3.21, .16), .042, 5.88)
		for j in 6:
			pole(wing, "iron", Vector3(x, .69 + j, .16), .06, .049)
	for j in 2:
		var p := Vector3(.63, 1.34 + j * .77, .23)
		box(wing, "enamel", p, Vector3(.47, .52, .24))
		box(wing, "metal", p + Vector3(0, 0, .139), Vector3(.39, .44, .03))
		box(wing, "mint", p + Vector3(.11, .14, .164), Vector3(.044, .014, .017))
	box(wing, "teal", Vector3(0, 2.69, .36), Vector3(3.13, .14, 1.31), Vector3(9, 0, 0))
	for j in 14:
		box(
			wing,
			"iron",
			Vector3(-1.5 + j * .23, 2.78, .36),
			Vector3(.027, .051, 1.32),
			Vector3(9, 0, 0)
		)
	box(wing, "warm", Vector3(-.1, 2.55, .78), Vector3(1.47, .038, .058))
	light(wing, Vector3(-.25, 2.11, 1.24), "ff9956", 1.19, 3.12).light_specular = 0.
	box(wing, "timber", Vector3(-.03, 1.57, .14), Vector3(1.05, 1.28, .13))
	for i in 5:
		for j in 3:
			box(
				wing,
				"umber",
				Vector3(-.45 + .21 * i, 1.19 + .38 * j, .23),
				Vector3(.164, .334, .036)
			)
	box(wing, "rubber", Vector3(-1., 3.84, .5), Vector3(.51, 1.74, .47))
	for j in 3:
		label(wing, "TAP"[j], Vector3(-1., 4.31 - .445 * j, .755), .37, "cream")
	light(wing, Vector3(-1.27, 3.73, 1.66), "ffd49c", .66, 3.19).light_specular = 0.
	for j in 3:
		var p := Vector3(-.41 + j * .65, 3.61, .38)
		box(wing, "tile", p, Vector3(.61, .58, .64))
		pole(wing, "iron", p + Vector3(0, 0, .33), .23, .03, Vector3(90, 0, 0))
		for k in range(-4, 5):
			box(wing, "metal", p + Vector3(0, .048 * k, .363), Vector3(.53, .012, .013))
	light(g, Vector3(-13.35, 3.36, -6.27), "e59256", 1.24, 4.65).light_specular = 0.
	light(g, Vector3(-12.15, 5.6, -6.41), "7ecce7", 1.1, 5.26).light_specular = 0.
	transit_map(g)
	for x in [-10.03, -9.51, -8.94]:
		box(g, "warm", Vector3(x, 1.69, -6.299), Vector3(.32, .021, .027))


func checkpoint(g: Node3D) -> void:
	var post := group(Vector3(4.18, 0, -12.43), -37.)
	# An illuminated reader faces out of the side entrance.
	box(post, "iron", Vector3(0, 1.21, 0), Vector3(.4, 2.15, .42))
	box(post, "metal", Vector3(0, 1.39, .19), Vector3(.48, .81, .21))
	box(post, "rubber", Vector3(0, 1.39, .304), Vector3(.39, .73, .021))
	box(post, "cool", Vector3(0, 1.52, .32), Vector3(.31, .201, .01))
	box(post, "cool", Vector3(0, 1.21, .32), Vector3(.24, .027, .02))
	box(post, "enamel", Vector3(0, 2.34, 0), Vector3(.34, .132, .36))
	solid(post, Vector3(0, 1.24, 0), Vector3(.44, 2.31, .49))
	light(post, Vector3(.08, 1.62, .65), "8da8c2", .57, 2.1)
	light(g, Vector3(4.32, 2.94, -10.49), "84beeb", 2.76, 4.9)


func manhole(g: Node3D) -> void:
	var center := Vector3(-1.69, -.02, -5.03)
	for collar in [true, false]:
		var drum := CylinderMesh.new()
		drum.radial_segments = 32
		drum.rings = 1
		drum.bottom_radius = .41 if collar else .36
		drum.top_radius = .389 if collar else .351
		drum.height = .015
		drum.material = finishes.iron if collar else finishes.cast_iron
		var disc := MeshInstance3D.new()
		disc.mesh = drum
		disc.position = center + Vector3.UP * (.001 if collar else .008)
		g.add_child(disc)
	roundel(g, center + Vector3.UP * .011, "cast_iron", .378, .008, false)
	roundel(g, center + Vector3.UP * .016, "iron", .326, .006, false)
	roundel(g, center + Vector3.UP * .016, "cast_iron", .31, .005, false)
	for j in range(-5, 6):
		var z := .053 * j
		var width := 2. * sqrt(.09 - z * z)
		box(g, "cast_iron", center + Vector3(0, .019, z), Vector3(width, .008, .016))


func east_lamp(g: Node3D) -> void:
	var foot := Vector3(3.77, .12, -9.94)
	var arm := foot + Vector3(-1.36, 4.09, .65)
	pole(g, "iron", foot + Vector3.UP * 2.08, .046, 4.16)
	pole(g, "metal", foot + Vector3.UP * .43, .088, .86)
	solid(g, foot + Vector3.UP * 1.7, Vector3(.18, 3.4, .18))
	for h in [.14, .8, 3.64, 4.06]:
		pole(g, "iron", foot + Vector3.UP * h, .098, .049)
	wire(g, "iron", foot + Vector3.UP * 4.1, arm, .05)
	wire(g, "iron", foot + Vector3.UP * 3.61, arm, .024)
	var axis := Vector3(.14, -.92, .36).normalized()
	var tilt := Quaternion(Vector3.DOWN, axis).get_euler() * 180. / PI
	pole(g, "iron", arm + axis * .105, .24, .14, tilt)
	pole(g, "frosted", arm + axis * .233, .215, .125, tilt)
	pole(g, "metal", arm + axis * .298, .181, .016, tilt)
	# A broad pool on the open carriageway needs no additional shadow map.
	var lamp := SpotLight3D.new()
	lamp.position = arm + axis * .34
	lamp.light_color = Color("bed9ec")
	lamp.light_energy = 5.3
	lamp.light_specular = .008
	lamp.light_volumetric_fog_energy = 1.18
	lamp.spot_range = 8.6
	lamp.spot_angle = 46.
	lamp.spot_attenuation = .71
	g.add_child(lamp)
	lamp.look_at(g.to_global(Vector3(1.38, -.02, -6.74)))


func transit_map(g: Node3D) -> void:
	# Print all routes into a single sheet behind the clearcoat and recessed bezel.
	var sheet := Image.create_empty(192, 300, false, Image.FORMAT_RGBA8)
	sheet.fill(Color("1d3540"))
	for x in range(10, 192, 17):
		sheet.fill_rect(Rect2i(x, 12, 1, 268), Color("294750"))
	for y in range(12, 284, 17):
		sheet.fill_rect(Rect2i(10, y, 170, 1), Color("294750"))
	var routes := [
		[Vector2i(29, 21), Vector2i(29, 100), Vector2i(108, 179), Vector2i(108, 276)],
		[Vector2i(155, 16), Vector2i(155, 76), Vector2i(59, 172), Vector2i(59, 282)],
		[Vector2i(13, 226), Vector2i(125, 226), Vector2i(175, 176)],
		[Vector2i(73, 16), Vector2i(73, 74), Vector2i(141, 142), Vector2i(175, 142)],
	]
	var inks := [Color("76bfc8"), Color("d3934c"), Color("7896ae"), Color("669a96")]
	for i in routes.size():
		var route: Array = routes[i]
		for j in route.size() - 1:
			var start: Vector2 = route[j]
			var end: Vector2 = route[j + 1]
			var length := ceili(start.distance_to(end))
			for step in length:
				var point := Vector2i(start.lerp(end, float(step) / length))
				sheet.fill_rect(Rect2i(point - Vector2i(2, 2), Vector2i(4, 4)), inks[i])
				if step % 31 == 9:
					sheet.fill_rect(Rect2i(point - Vector2i(4, 4), Vector2i(8, 8)), inks[i])
					sheet.fill_rect(Rect2i(point + Vector2i(7, 0), Vector2i(12, 2)), inks[i])
	sheet.generate_mipmaps()
	finish("map", "d5e8eb", .19, .08, .84)
	var panel: StandardMaterial3D = finishes.map
	panel.albedo_texture = ImageTexture.create_from_image(sheet)
	panel.emission_texture = panel.albedo_texture
	panel.emission_operator = BaseMaterial3D.EMISSION_OP_MULTIPLY
	panel.clearcoat_enabled = true
	panel.clearcoat = .84
	panel.clearcoat_roughness = .11
	var center := Vector3(-10.89, 1.29, -6.32)
	box(g, "iron", center, Vector3(.93, 1.43, .094))
	var print_mesh := QuadMesh.new()
	print_mesh.size = Vector2(.83, 1.33)
	print_mesh.material = panel
	var display := MeshInstance3D.new()
	display.mesh = print_mesh
	display.position = center + Vector3(0, 0, .056)
	g.add_child(display)
	for side in [-1., 1.]:
		box(g, "rubber", center + Vector3(.433 * side, 0, .061), Vector3(.04, 1.38, .034))
		box(g, "rubber", center + Vector3(0, .684 * side, .061), Vector3(.84, .04, .034))


func curb_furniture(g: Node3D) -> void:
	# Beyond the west flare and east landing, away from the stop and approach.
	var bin_base := Vector3(-7.59, .12, -4.78)
	box(g, "iron", bin_base + Vector3.UP * .44, Vector3(.53, .88, .43))
	solid(g, bin_base + Vector3.UP * .49, Vector3(.55, .98, .46))
	box(g, "enamel", bin_base + Vector3.UP * .928, Vector3(.56, .13, .47))
	for side in [-1., 1.]:
		var slot := bin_base + Vector3(.121 * side, .79, .22)
		pole(g, "metal", slot, .086, .022, Vector3(90, 0, 0))
		pole(g, "rubber", slot + Vector3(0, 0, .013), .066, .01, Vector3(90, 0, 0))
		box(g, "metal", slot + Vector3(0, -.14, 0), Vector3(.136, .031, .014))
	for i in 6:
		box(g, "rubber", bin_base + Vector3(-.2 + i * .08, .32, .219), Vector3(.019, .38, .01))
	var cabinet := group(Vector3(5.18, .12, -9.24), -90.)
	solid(cabinet, Vector3(0, .63, 0), Vector3(.85, 1.26, .49))
	box(cabinet, "slate", Vector3(0, .12, 0), Vector3(.86, .24, .52))
	box(cabinet, "iron", Vector3(0, .72, 0), Vector3(.8, 1., .45))
	box(cabinet, "enamel", Vector3(0, 1.25, 0), Vector3(.86, .068, .5))
	for side in [-1., 1.]:
		var door := Vector3(.194 * side, .72, .233)
		box(cabinet, "metal", door, Vector3(.37, .93, .028))
		box(cabinet, "iron", door + Vector3(-.13 * side, 0, .026), Vector3(.026, .16, .036))
		for j in 5:
			box(cabinet, "iron", door + Vector3(0, .19 + .041 * j, .02), Vector3(.27, .019, .02))


func runoff(g: Node3D) -> void:
	var noise := FastNoiseLite.new()
	noise.seed = 713
	noise.frequency = .054
	var stain := Image.create_empty(128, 128, false, Image.FORMAT_RGBA8)
	for y in 128:
		for x in 128:
			var radius := Vector2(x - 64, y - 64).length() / 64.
			var patch := noise.get_noise_2d(x, y)
			var opacity := 1. - smoothstep(.23, .79, radius + patch * .2)
			stain.set_pixel(x, y, Color(.033, .04, .05, opacity * (.57 + .25 * patch)))
	stain.generate_mipmaps()
	var texture := ImageTexture.create_from_image(stain)
	# Two axle patches, grate outflows, iron collar, and three curb streaks.
	for patch: Vector4 in [
		Vector4(-13.17, -1.86, 2.45, 1.18),
		Vector4(-19.27, -1.86, 2.12, 1.36),
		Vector4(-2.87, -9.64, 1.9, 1.14),
		Vector4(-2.8, -11.72, 1.65, 1.26),
		Vector4(-1.69, -5.03, 1.74, 1.58),
		Vector4(-3.23, -8.78, .65, 2.85),
		Vector4(-7.79, -4.19, 2.91, .71),
		Vector4(3.21, -9.29, .75, 3.3),
	]:
		var decal := Decal.new()
		decal.position = Vector3(patch.x, .026, patch.y)
		decal.size = Vector3(patch.z, .34, patch.w)
		decal.texture_albedo = texture
		decal.normal_fade = .68
		g.add_child(decal)
	# Splashback on the two exposed faces of the pillar next to the awning.
	var damp := Decal.new()
	damp.position = Vector3(-8.09, .43, -8.42)
	damp.rotation_degrees = Vector3(90., 45., 0.)
	damp.size = Vector3(1.88, 1.48, 2.25)
	damp.texture_albedo = texture
	damp.normal_fade = .6
	g.add_child(damp)
