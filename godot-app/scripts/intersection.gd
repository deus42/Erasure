extends "res://scripts/inspection.gd"
## Optional HIDZU layout. Keep the imported inspection scene and materials intact.
## Coordinates are in metres, with positive Z pointing south.
const CENTER_Z := -1.46
const HALF_MAIN := 3.30
const HALF_SIDE := 2.84
const CURVE := 1.15
const ROAD := -0.02
const WALK := 0.12
const CURB_SEAM := Vector3.UP * .0015
const CURB_FRACTION := .13
const STRIPE_START := 1.45
const STRIPE_END := 3.45
const FLARE := STRIPE_START - CURVE
const STOP := STRIPE_END + 0.60

const CORNER_STEPS := 16
const OBSTACLE := 1
const SIDEWALK := 4

var paving: SurfaceTool
var kerb: SurfaceTool
var warning: SurfaceTool
var paint: SurfaceTool
var gutter: SurfaceTool


func _ready() -> void:
	super()
	compose($Corner, $Cast)
	var camera: Camera3D = $Camera
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	camera.fov = 27.
	camera.rotation_degrees = Vector3(-35., 43., 0.)
	camera.position = Vector3(-.72, 1.48, -2.35) + camera.basis.z * 37.


func layer(mat: Material) -> SurfaceTool:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_material(mat)
	return st


func flat(tone: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = tone
	mat.roughness = 0.82
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	return mat


func triangle(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3) -> void:
	var normal: Vector3 = (c - a).cross(b - a).normalized()
	if normal.is_zero_approx():
		return
	if normal.y < 0:
		var tmp := b
		b = c
		c = tmp
		normal = -normal
	for point in [a, b, c]:
		st.set_normal(normal)
		if st == kerb:
			st.set_uv(kerb_uv(point, normal.y == 0.))
		elif st != paint:
			st.set_uv(Vector2(point.x, point.z) / 3.2)
		st.add_vertex(point)


func quad(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
	triangle(st, a, b, c)
	triangle(st, c, d, a)


func rect(st: SurfaceTool, x: float, z: float, w: float, h: float, y: float) -> void:
	# Metres from the near edges and full span of each individual paint stripe.
	var corners := [Vector2.ZERO, Vector2(w, 0), Vector2(w, h), Vector2(0, h)]
	for i in [0, 1, 2, 2, 3, 0] if w * h > 0 else [0, 3, 2, 2, 1, 0]:
		var offset: Vector2 = corners[i]
		st.set_normal(Vector3.UP)
		st.set_uv(offset.abs())
		st.set_uv2(Vector2(absf(w), absf(h)))
		st.add_vertex(Vector3(x + offset.x, y, z + offset.y))


func attach(parent: Node3D, st: SurfaceTool, label: String, mask := 0) -> void:
	st.index()
	if st == paving or st == kerb:
		st.generate_tangents()
	var mi := MeshInstance3D.new()
	mi.name = label
	mi.mesh = st.commit()
	parent.add_child(mi)
	if mask == 0:
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		return
	var body := StaticBody3D.new()
	body.collision_layer = mask
	var shape := CollisionShape3D.new()
	shape.shape = mi.mesh.create_trimesh_shape()
	mi.add_child(body)
	body.add_child(shape)


# Both edges descend to road height for the entire width of each crossing.
func lip(t: float) -> float:
	return lerpf(ROAD, WALK, clampf(maxf(STRIPE_START - t, t - STRIPE_END) / FLARE, 0., 1.))


# Unwrap each return as four voussoirs and continue with straight 65 cm
# blocks. Project the same joint down the face, including on the ramp cuts.
func kerb_uv(point: Vector3, face: bool) -> Vector2:
	const BLOCK_LENGTH := .65
	const ARC_BLOCKS := 4.
	var corner := Vector2(HALF_MAIN, HALF_SIDE) + Vector2.ONE * CURVE
	var delta := Vector2(absf(point.x), absf(point.z - CENTER_Z)) - corner
	var station: float
	if delta.x > 0.:
		station = ARC_BLOCKS + delta.x / BLOCK_LENGTH
	elif delta.y > 0.:
		station = -delta.y / BLOCK_LENGTH
	else:
		station = atan2(-delta.y, -delta.x) * ARC_BLOCKS / (PI * .5)
	var depth := CURVE - delta.min(Vector2.ZERO).length()
	return Vector2(station, point.y - WALK - CURB_SEAM.y if face else depth)


func curb_face(a: Vector3, b: Vector3, outward: Vector3) -> void:
	# Winding reverses on opposite corners. Both triangles must face the road.
	var bottom_a := Vector3(a.x, ROAD, a.z)
	var bottom_b := Vector3(b.x, ROAD, b.z)
	if (bottom_b - a).cross(b - a).dot(outward) > 0.:
		quad(kerb, a, b, bottom_b, bottom_a)
	else:
		quad(kerb, b, a, bottom_a, bottom_b)


func segment(origin: Vector3, along: Vector3, inner: Vector3, start: float, end: float) -> void:
	var a := origin + along * start + Vector3.UP * lip(start)
	var b := origin + along * end + Vector3.UP * lip(end)
	var u := Vector3(a.x, WALK, a.z) + inner * CURVE
	var v := Vector3(b.x, WALK, b.z) + inner * CURVE
	quad(paving, a, b, v, u)
	if start < STRIPE_START or end > STRIPE_END:
		# Follow the paving's a-v diagonal through the flare at each ramp.
		var ap := a.lerp(u, CURB_FRACTION) + CURB_SEAM
		var bp := b.lerp(v, CURB_FRACTION) + CURB_SEAM
		var split := a.lerp(v, CURB_FRACTION) + CURB_SEAM
		quad(kerb, a + CURB_SEAM, b + CURB_SEAM, bp, split)
		triangle(kerb, a + CURB_SEAM, split, ap)
		curb_face(a + CURB_SEAM, b + CURB_SEAM, -inner)
	else:
		var left := a.lerp(b, 0.008)
		var right := b.lerp(a, 0.008)
		var s := Vector3.UP * 0.006
		quad(
			warning,
			left.lerp(u, 0.42) + s,
			right.lerp(v, 0.42) + s,
			right.lerp(v, 0.76) + s,
			left.lerp(u, 0.76) + s
		)
	var drain := Vector3.UP * (ROAD + .002)
	var g := a * Vector3(1, 0, 1) + drain
	var h := b * Vector3(1, 0, 1) + drain
	quad(gutter, g, h, h - inner * .11, g - inner * .11)


func curb_run(origin: Vector3, along: Vector3, inward: Vector3, length: float) -> void:
	var flat_start := STRIPE_END + FLARE
	var knots: Array[float] = [CURVE, STRIPE_START]
	for i in range(1, 5):
		knots.append(lerpf(STRIPE_START, STRIPE_END, float(i) / 4.))
	knots.append(flat_start)
	var count := ceili((length - flat_start) / .86)
	for i in count:
		knots.append(lerpf(flat_start, length, float(i + 1) / count))
	for k in knots.size() - 1:
		segment(origin, along, inward, knots[k], knots[k + 1])


func block(sx: float, sz: float) -> void:
	var x := Vector3(sx, 0, 0)
	var z := Vector3(0, 0, sz)
	var corner := Vector3(sx * HALF_MAIN, 0, CENTER_Z + sz * HALF_SIDE)
	# Continue beyond the frame so neither street ends in the overview.
	var across := 36.
	var depth := 32.
	curb_run(corner, x, z, across)
	curb_run(corner, z, x, depth)
	var center := corner + (x + z) * CURVE + Vector3.UP * WALK
	quad(
		paving,
		center,
		center + x * (across - CURVE),
		center + x * (across - CURVE) + z * (depth - CURVE),
		center + z * (depth - CURVE)
	)
	var step := PI / (2. * CORNER_STEPS)
	for i in CORNER_STEPS:
		var a := i * step
		var b := (i + 1) * step
		var p := center - (x * cos(a) + z * sin(a)) * CURVE
		var q := center - (x * cos(b) + z * sin(b)) * CURVE
		triangle(paving, p, q, center)
		var rim_p := p.lerp(center, CURB_FRACTION) + CURB_SEAM
		var rim_q := q.lerp(center, CURB_FRACTION) + CURB_SEAM
		quad(kerb, p + CURB_SEAM, q + CURB_SEAM, rim_q, rim_p)
		curb_face(p + CURB_SEAM, q + CURB_SEAM, (p + q) * .5 - center)


func markings() -> void:
	var y := ROAD + .004
	# Left-hand traffic. The stop bars only cover inbound lanes.
	for side in [-1., 1.]:
		var zedge: float = CENTER_Z + side * HALF_SIDE
		var xedge: float = side * HALF_MAIN
		var width := STRIPE_END - STRIPE_START
		var dz: float = zedge + side * STRIPE_START
		var dx: float = xedge + side * STRIPE_START
		for i in 8:
			rect(paint, -2.8 + .75 * i, dz, .35, side * width, y)
		for i in 7:
			rect(paint, dx, CENTER_Z - 2.37 + .73 * i, side * width, .36, y)
		rect(paint, -side * .1, zedge + side * STOP, -side * (HALF_MAIN - .4), side * .26, y)
		rect(
			paint, xedge + side * STOP, CENTER_Z + side * .1, side * .26, side * (HALF_SIDE - .4), y
		)
		for j in 9:
			rect(paint, -.05, zedge + side * (STOP + 3 * j), .10, side * 1.52, y)
			rect(paint, xedge + side * (STOP + 3 * j), CENTER_Z - .05, side * 1.52, .10, y)
		# White edge lines resume beyond the crossing.
		for shoulder in [-1., 1.]:
			rect(
				paint, shoulder * (HALF_MAIN - .24), zedge + side * (STOP - .19), .07, side * 26., y
			)
			rect(
				paint,
				xedge + side * (STOP - .19),
				CENTER_Z + shoulder * (HALF_SIDE - .24),
				side * 31.,
				.07,
				y
			)


func roadbed(corner: Node3D) -> void:
	# The parked bus extends beyond the source's 32 m collision patch.
	# Continue only the western road surface beneath the visible approach.
	var extension := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(10., .20, HALF_SIDE * 2.)
	extension.shape = box
	var street: StaticBody3D = corner.get_node("RoadSurface")
	street.add_child(extension)
	extension.global_position = corner.to_global(Vector3(-21., ROAD - .1, CENTER_Z))
	paving = layer(corner.get_node("Walk_Transit_sidewalk").get_active_material(0))
	paint = layer(corner.get_node("Crossing paint").get_active_material(0))
	kerb = layer(flat(Color("898681")))
	gutter = layer(flat(Color("4a4741")))
	warning = layer(flat(Color("d3a643")))
	for child in corner.get_children():
		var n := str(child.name)
		if (
			n == "Crossing paint"
			or n.begins_with("Curb_")
			or (n.begins_with("Walk_") and not n.ends_with("threshold"))
		):
			child.free()
	for sx in [-1., 1.]:
		for sz in [-1., 1.]:
			block(sx, sz)
	markings()
	attach(corner, paving, "Walk_Pavement", SIDEWALK)
	attach(corner, kerb, "Curbs", OBSTACLE)
	attach(corner, gutter, "Gutter")
	attach(corner, warning, "Tactile")
	attach(corner, paint, "Crossing paint")


# The GLB is exported in world coordinates. Meshes and separate collision
# proxies share a stem, but only imported meshes have the episode prefix.
func compose(corner: Node3D, cast: Node3D) -> void:
	const CAFE := Vector3(-1.65, 0., -4.25)
	const SHOP := Vector3(1.42, 0., 3.35)
	const WALL := Vector3(2.84, 0, -3.38)
	const BOOTH := Vector3(3.73, 0.14, -2.11)
	const OFFSETS := {
		"hidzu_MediumE": CAFE,
		"MediumF": CAFE,
		"Wing_entry": CAFE,
		"Walk_Wing": CAFE,
		"Corner_entry": CAFE,
		"Walk_Corner": CAFE,
		"life_SmallF": SHOP,
		"Life_shop_entry": SHOP,
		"Walk_Life": SHOP,
		"west-return_SmallB": Vector3(-3.86, 0., -6.46),
		"SmallB": Vector3(0., 0., -4.),
		"outer-east-north_MediumB": Vector3(1.56, 0., 1.94),
		"south-return_SmallE": Vector3(3, 0, 2.0),
		"outer-south_SmallA": Vector3(5., 0., 9.),
		"service_SmallJ": Vector3(2.45, 0., -1.),
		"outer-west-return_MediumA": Vector3(-3.2, 0, 0),
		"Bollard": Vector3(3.21, 0, -2.62),
		"East_frontage": WALL,
		"Recessed_street_notice": WALL,
		"Wall_pier": WALL,
		"Booth": BOOTH,
		"GateBooth": BOOTH,
		"Vending": Vector3(.96, -.082, -.36)
	}
	# Keep doors facing the pavement in the left-hand lane. The imported van
	# already has 6 degrees of yaw baked into its mesh and collision hull.
	var bus := Transform3D(
		Basis(Vector3.UP, PI / 2) * Basis.from_scale(Vector3(-1, 1, 1)), Vector3.ZERO
	)
	bus.origin = Vector3(-16.42, 0, -2.88) - bus.basis * Vector3(-.5, 0, 6.44)
	var van := Transform3D(Basis(Vector3.UP, deg_to_rad(-6)), Vector3.ZERO)
	van.origin = Vector3(10.56, 0., -2.92) - van.basis * Vector3(5.85, 0, -.58)
	# Face the shelter towards the boarding doors. Keep the barrier parked
	# alongside the booth, off the through lane.
	var shelter := Transform3D(Basis(Vector3.UP, -PI / 2), Vector3.ZERO)
	shelter.origin = Vector3(-9.85, 0, -5.66) - shelter.basis * Vector3(-4.70, 0, 3.5)
	var gate := Transform3D(Basis.IDENTITY, Vector3(3.76, WALK, -2.56))
	const POTS := [
		Vector3(-7.54, 0, -6.88),
		Vector3(5.24, 0, 5.85),
		Vector3(-7.59, 0, 2.99),
		Vector3(5.13, 0, -8.07)
	]
	const SOURCES := [
		Vector3(-6.1, 0, -4.8),
		Vector3(-10, 0, -3.1),
		Vector3(-10.4, 0, 1.60),
		Vector3(3.30, 0, -8.)
	]
	for child: Node3D in corner.get_children():
		var n := str(child.name).trim_prefix("HIDZU_EPISODE_").trim_prefix("Building_")
		if n.begins_with("Bus_") or n == "BusBlock":
			child.transform = bus * child.transform
		elif n.begins_with("Van_") or n == "VanBlock":
			child.transform = van * child.transform
		elif n.begins_with("Shelter"):
			child.transform = shelter * child.transform
		elif n.begins_with("Barrier") or n.begins_with("Red_stripe"):
			child.transform = gate * child.transform
		elif n.begins_with("Threshold_planter"):
			# Each pot has a shell, soil, foliage and individually named twigs.
			var idx := int(n.get_slice("-", 0).split("_")[-1])
			child.position += POTS[idx] - SOURCES[idx]
		else:
			for prefix in OFFSETS:
				if n.begins_with(prefix):
					child.position += OFFSETS[prefix]
					break
	roadbed(corner)
	cast.get_node("Hero").position = Vector3(-5.96, WALK, -5.77)
	cast.get_node("Hero").rotation_degrees.y = 107.
	cast.get_node("Lira").position = Vector3(-4.68, WALK, -6.16)
	cast.get_node("Lira").rotation_degrees.y = -73.
	cast.get_node("Ban").position = Vector3(4.77, WALK, -5.88)
	cast.get_node("Ban").rotation_degrees.y = -60.
