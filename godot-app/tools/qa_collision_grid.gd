extends SceneTree
## Integration run against the actual corner and physics space. No teleportation.
const Player = preload("res://scripts/player_controller.gd")
const CAP: int = 48000
const MAX_LEG: int = 1800
const LANDMARKS: Dictionary = {
	"Kissa counter": Vector3(-5.65, 0.12, -7.88),
	"Kissa entrance": Vector3(-4.15, 0.12, -10.02),
	"Lira": Vector3(-5.22, 0.12, -7.81),
	"boarding": Vector3(-10.52, 0.12, -4.76),
	"west N": Vector3(-5.75, 0.06, -4.94),
	"west S": Vector3(-5.75, 0.06, 2.02),
	"south W": Vector3(-3.94, 0.06, 3.83),
	"south E": Vector3(3.94, 0.06, 3.83),
	"east S": Vector3(5.75, 0.06, 2.02),
	"east N": Vector3(5.75, 0.06, -4.94),
	"north E": Vector3(3.94, 0.06, -6.75),
	"north W": Vector3(-3.94, 0.06, -6.75),
	"Ban checkpoint": Vector3(4.5, 0.12, -10.84),
}
# Include clicks above street level (vehicle roofs), beyond all four walls,
# and the narrow approach behind the glass. Coordinates are world metres.
const TARGETS: Dictionary = {
	"shelter": [Vector3(-10.5,0,-6.4), Vector3(-11,0,-5.5), Vector3(-8.35,0,-5.66),
		Vector3(-9.85,2.52,-5.66), Vector3(-10.23,0,-6.86), Vector3(-11.35,0,-5.65)],
	"bus": [Vector3(-11.2,0,-2.8), Vector3(-12.2,3.8,-3.3), Vector3(-10.5,0,-1.7),
		Vector3(-16.42,0,-2.88), Vector3(-10.6,0,-4), Vector3(-13.2,0,-2.2)],
	"van": [Vector3(8.35,0,-3.9), Vector3(8.5,1.94,-2.9), Vector3(10.56,0,-2.92),
		Vector3(8.6,0,-1.8), Vector3(9.3,0,-3.75)],
	"Kissa": [Vector3(-6.19,0,-10.495), Vector3(-8,0,-13), Vector3(-10.8,0,-9),
		Vector3(-6.64,0,-7.87), Vector3(-3.72,0,-11.1), Vector3(-4.14,0,-11.64),
		Vector3(-5.77,0,-8.82), Vector3(-4.73,0,-9.43), Vector3(-5.95,0,-9.8)],
	"HIDZU": [Vector3(4.85,0,-14.19), Vector3(3.56,1.1,-14.65), Vector3(3.56,0,-13.36),
		Vector3(5.76,0,-10.55), Vector3(4.18,0,-12.43), Vector3(5.76,0,-7.39),
		Vector3(7.5,0,-11.35), Vector3(-3.57,0,-12.18), Vector3(-3.57,0,-14.87)],
	"fixtures": [Vector3(3.82,0,-9.05), Vector3(3.82,0,-10.81), Vector3(3.82,0,-12.57),
		Vector3(3.77,0,-9.94), Vector3(-3.74,0,-11.51), Vector3(-7.59,0,-4.78),
		Vector3(5.18,0,-9.24), Vector3(-5.34,0,6.02), Vector3(-7.59,0,2.99),
		Vector3(5.24,0,5.85), Vector3(5.13,0,-8.07)],
	"outside": [Vector3(-28,0,-1), Vector3(26,0,0), Vector3(0,0,-25), Vector3(1,0,28),
		Vector3(-22,0,-27), Vector3(18,0,-20), Vector3(15,0,20), Vector3(-22,0,20)]
}
var world: Node3D
var hero: Player
var map: RID
var space: PhysicsDirectSpaceState3D
var probe: PhysicsShapeQueryParameters3D = PhysicsShapeQueryParameters3D.new()
var ray: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.new()
var frames: int
var samples: int
var polygons: int
var reachable: int
var targets: int
var penetrations: int
var npc_penetrations: int
var stuck_events: int
var oob_events: int
var max_ground_gap: float
var max_nav_error: float
var failures: int
var checking: bool
var states: Dictionary = {}


func _initialize() -> void:
	_run.call_deferred()


func _physics_process(_delta: float) -> bool:
	frames += 1
	if frames > CAP:
		printerr("RESULT FAIL frame cap ", frames)
		quit(1)
		return true
	if checking:
		_sample()
	return false


func _sample() -> void:
	samples += 1
	var p: Vector3 = hero.global_position
	states[hero.get_motion_state()] = true
	probe.transform = hero.get_node("CollisionShape3D").global_transform
	for hit: Dictionary in space.intersect_shape(probe):
		penetrations += 1
		if hit.collider.get_parent() in [world.get_node("Cast/Lira"), world.get_node("Cast/Ban")]:
			npc_penetrations += 1
		if penetrations <= 5:
			print("HIT ", frames, " ", hit.collider.get_path(), " at ", p)
	if p.x < -13.5 or p.x > 9.5 or p.z < -15.5 or p.z > 6.5:
		oob_events += 1
	ray.from = p + Vector3.UP * 0.4
	ray.to = p - Vector3.UP * 0.5
	var hit: Dictionary = space.intersect_ray(ray)
	var gap: float = INF if hit.is_empty() else absf(p.y - hit.position.y)
	if gap > 0.08 and gap > max_ground_gap:
		print("GROUND ", gap, " at ", p)
	max_ground_gap = maxf(max_ground_gap, gap)
	var error: float = _distance(p, NavigationServer3D.map_get_closest_point(map, p))
	max_nav_error = maxf(max_nav_error, error)


func _distance(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()


func _landmarks() -> void:
	for label: String in LANDMARKS:
		var goal: Vector3 = LANDMARKS[label]
		var point: Vector3 = NavigationServer3D.map_get_closest_point(map, goal)
		var path: PackedVector3Array = NavigationServer3D.map_get_path(map, hero.position, point, true)
		var ok: bool = point.distance_to(goal) <= 0.17 and not path.is_empty() and path[-1].distance_to(point) < 0.05
		if ok:
			reachable += 1
		print("LANDMARK ", label, " ", point, " ", "OK" if ok else "FAIL")


func _leg(goal: Vector3, jog: bool) -> void:
	var target: Vector3 = hero.command_move_to(goal, jog)
	var last: Vector3 = hero.position
	var count: int = 0
	while count < MAX_LEG:
		await physics_frame
		count += 1
		if not hero.is_moving():
			if _distance(hero.position, target) <= 0.23:
				return
			break
		if count % 45 == 0:
			if _distance(hero.position, last) < 0.035:
				break
			last = hero.position
	stuck_events += 1
	print("STUCK goal=", goal, " snapped=", target, " actual=", hero.position, " frames=", count, " step=", hero.agent.get_current_navigation_path_index(), " path=", hero.agent.get_current_navigation_path())
	hero.stop_movement()


func _sweep(start: Vector3, obstacle: Vector3) -> void:
	await _leg(start, true)
	var toward: Vector2 = Vector2(obstacle.x - hero.position.x, obstacle.z - hero.position.z).normalized()
	for i: int in 270:
		var angle: float = TAU * clampf((i - 45) / 224.0, 0.0, 1.0)
		hero.set_manual_input(toward.rotated(angle), i < 45)
		await physics_frame
	hero.stop_movement()
	await physics_frame
	print("SWEEP ", start, " toward ", obstacle, " end=", hero.position)


func _check(ok: bool, label: String) -> void:
	if not ok:
		failures += 1
		printerr("CHECK_FAILED ", label)


func _click(camera: Camera3D, goal: Vector3) -> void:
	var event: InputEventMouseButton = InputEventMouseButton.new()
	event.button_index = MOUSE_BUTTON_LEFT
	event.position = camera.unproject_position(goal)
	event.pressed = true
	root.push_input(event, true)
	event.pressed = false
	root.push_input(event, true)


func _controls() -> void:
	var camera: Camera3D = root.get_camera_3d()
	var canopy: Node3D = hero.get_node("Visual/VinylUmbrella")
	_check(camera.get("follow_target") == hero, "camera target")
	_check(canopy.visible and canopy.find_children("*", "CollisionShape3D", true, false).is_empty(), "umbrella")
	for actor: Node3D in world.get_node("Cast").get_children():
		var player: AnimationPlayer = actor.find_child("AnimationPlayer", true, false)
		for clip: String in ["Idle", "Walk", "Jog", "Talk"]:
			_check(player.get_animation(clip).loop_mode == Animation.LOOP_LINEAR, str(actor.name) + clip)
		if actor != hero:
			_check(player.is_playing() and player.current_animation == "Idle", str(actor.name) + " idle")
	var key: InputEventKey = InputEventKey.new()
	key.keycode = KEY_1
	key.pressed = true
	root.push_input(key, true)
	_check(not canopy.visible, "umbrella key")
	hero.toggle_umbrella()
	var goal: Vector3 = Vector3(-2.2, -0.02, -6.5)
	# Double clicks use real milliseconds. Let initial Metal uploads finish
	# before sending the pair, even when simulating at a fixed frame rate.
	for i: int in 40:
		await process_frame
	var first_click: int = Time.get_ticks_msec()
	_click(camera, goal)
	for i: int in 6:
		await physics_frame
	_check(hero.get_motion_state() == "walk" and _distance(hero.agent.target_position, goal) < 0.1, "single click")
	_check(hero.find_children("*", "MeshInstance3D", false, false).size() == 1, "click ring")
	var interval: int = Time.get_ticks_msec() - first_click
	_click(camera, goal)
	print("CLICK interval_ms=", interval)
	_check(interval <= 350, "double-click stimulus outside 350ms")
	for i: int in 21:
		await physics_frame
	_check(hero.get_motion_state() == "jog", "double click")
	hero.set_manual_input(Vector2.LEFT)
	for i: int in 12:
		await physics_frame
	_check(hero.velocity.x < -1.0, "manual override")
	hero.set_manual_input(Vector2.ZERO)
	for i: int in 20:
		await physics_frame
	_check(not hero.is_moving(), "cancelled route")
	_check(hero.find_children("*", "MeshInstance3D", false, false).is_empty(), "ring expiry")
	print("CONTROLS failures=", failures)


func _run() -> void:
	var packed: PackedScene = load("res://scenes/corner_main.tscn")
	world = packed.instantiate() as Node3D
	packed = null
	root.add_child(world)
	await world.navigation_ready
	hero = world.get_node("Cast/Hero")
	map = hero.agent.get_navigation_map()
	space = world.get_world_3d().direct_space_state
	polygons = world.get_node("NavigationRegion3D").navigation_mesh.get_polygon_count()
	var capsule: CapsuleShape3D = hero.get_node("CollisionShape3D").shape.duplicate()
	capsule.radius -= 0.01
	capsule.height -= 0.02
	probe.shape = capsule
	probe.collision_mask = 1
	ray.collision_mask = 6
	checking = true
	_landmarks()
	await _controls()
	# Accelerate wall time while retaining a 1/60 s physics step.
	Engine.physics_ticks_per_second = 600
	Engine.time_scale = 10.0
	for label: String in LANDMARKS:
		await _leg(LANDMARKS[label], label not in ["Lira", "Kissa entrance", "north W"])
	for group: String in TARGETS:
		for goal: Vector3 in TARGETS[group]:
			targets += 1
			await _leg(goal, targets % 4 != 0)
		print("TESTED ", group, " total=", targets)
	for npc: Node3D in [world.get_node("Cast/Lira"), world.get_node("Cast/Ban")]:
		targets += 1
		await _leg(npc.global_position, false)
	await _sweep(Vector3(-4.1, 0.12, -9.65), Vector3(-5.2, 0.12, -10.7))
	await _sweep(Vector3(-2.6, -0.02, -10), Vector3(-4, 0.12, -10))
	await _sweep(Vector3(-9.5, -0.02, -2.9), Vector3(-12, 0, -2.9))
	await _sweep(Vector3(-5.22, 0.12, -7.6), world.get_node("Cast/Lira").position)
	checking = false
	var ok: bool = (
		polygons > 0 and reachable == LANDMARKS.size() and targets >= 50
		and penetrations == 0 and npc_penetrations == 0 and stuck_events == 0 and oob_events == 0
		and max_ground_gap <= 0.08 and max_nav_error <= 0.04 and states.size() == 3 and failures == 0
	)
	world.queue_free()
	await process_frame
	await process_frame
	print("RESULT ", "PASS" if ok else "FAIL", " polygons=", polygons,
		" reachable=", reachable, "/", LANDMARKS.size(), " targets=", targets, " frames=", samples,
		" penetrations=", penetrations, " npc_penetrations=", npc_penetrations,
		" stuck_events=", stuck_events, " oob_events=", oob_events, " max_ground_gap=", max_ground_gap,
		" max_nav_error=", max_nav_error, " failures=", failures, " states=", states.keys())
	quit(0 if ok else 1)
