extends CharacterBody3D
## Motion is in world XZ. The imported rig faces +Z, independent of the capsule.

signal footstep(jogging: bool)
signal umbrella_toggled(is_open: bool)
signal arrived_at_target(world_pos: Vector3)

const August = preload("res://scripts/august.gd")
const Fixtures = preload("res://scripts/fixtures.gd")
# Local apex of August's eight-rib canopy before posing.
const HUB := Vector3(-.14, 2.137, .078)
# Sweep the 88 cm cane back clear of the pavement at the lowest Jog pose.
const FOLDED_TILT := Vector3(.81, 0., -.12)
const WALK_SPEED: float = 1.45
const JOG_SPEED: float = 3.0
const TURN_RATE: float = 10.5
const ACCELERATION: float = 12.0
const CLICK_INTERVAL_MS: int = 350
const CLICK_RADIUS: float = 0.9
# Planted toe travel measured on the imported rig, in metres per complete cycle.
const WALK_STRIDE: float = 1.065
const JOG_STRIDE: float = 1.595
# First grounded samples of the skinned boot soles, right then left.
const WALK_PLANTS := Vector2(4.0 / 30.0, 18.0 / 30.0)
const JOG_PLANTS := Vector2(2.0 / 24.0, 14.0 / 24.0)
const GAIT_PHASE := &"parameters/1/current_position"

@onready var agent: NavigationAgent3D = $NavigationAgent3D
@onready var visual: Node3D = $Visual
@onready var tree: AnimationTree = $AnimationTree
@onready var rig: Skeleton3D = $Visual/Model/Skeleton/Skeleton3D
@onready var _head: int = rig.find_bone("mixamorig_Head")
@onready var _elbow: int = rig.find_bone("mixamorig_RightForeArm")
@onready var _wrist: int = rig.find_bone("mixamorig_RightHand")
@onready var _index: int = rig.find_bone("mixamorig_RightHandIndex1")
@onready var _thumb: int = rig.find_bone("mixamorig_RightHandThumb3")

var pick_exclusions: Array[RID] = []
var handle_umbrella_key: bool = true
# Optional first refusal in the same physics tick as the ground ray.
var interaction_pick: Callable
var _double_click: bool
var _input_blocked: bool
var _facing_target := Vector3.INF
var _umbrella: Node3D
var _folded: Node3D
var _lowered_elbow: Quaternion
var _lowered_wrist: Quaternion
var _shaft: Vector3
var _hold: Dictionary[int, Quaternion] = {}
var _grip: Vector3
var _manual: Vector2
var _manual_jog: bool
var _following: bool
var _jog: bool
var _speed: float
var _blend: float
var _last_target: Vector3
var _last_click: int = -CLICK_INTERVAL_MS - 1
var _click: Vector2
var _click_time: int = -1


func _ready() -> void:
	var player: AnimationPlayer = $Visual/Model/AnimationPlayer
	player.play("Idle")
	player.advance(0.75)
	player.pause()
	NpcController.dress_actor($Visual/Model)
	August.umbrella(visual)
	_umbrella = visual.get_node("VinylUmbrella")
	_grip = _hand_position()
	_shaft = (HUB - _grip).normalized()
	_prepare_carry()
	_folded = _make_folded_umbrella()
	tree.active = true
	_animate(0.0, 0.0)


func _hand_position() -> Vector3:
	var index: Vector3 = rig.get_bone_global_pose(_index).origin
	var thumb: Vector3 = rig.get_bone_global_pose(_thumb).origin
	return visual.to_local(rig.to_global(index.lerp(thumb, 0.45)))


# Rotate the wrist about the forearm until the knuckle line follows the
# shaft, then bend the fingers around the 32 mm grip. Only the carry pose
# is overridden. The animation resources and lower-body gait stay untouched.
func _prepare_carry() -> void:
	var pinky := rig.find_bone("mixamorig_RightHandPinky1")
	var axis := (rig.get_bone_global_pose(_wrist).origin - rig.get_bone_global_pose(_elbow).origin).normalized()
	var knuckles := rig.get_bone_global_pose(_index).origin - rig.get_bone_global_pose(pinky).origin
	var roll := knuckles.slide(axis).signed_angle_to(_shaft.slide(axis), axis)
	var hand := rig.get_bone_global_pose(_wrist)
	hand.basis = Basis(axis, roll * .86) * hand.basis
	rig.set_bone_global_pose(_wrist, hand)
	for finger in ["Index", "Middle", "Ring", "Pinky"]:
		for joint in 3:
			var id := rig.find_bone("mixamorig_RightHand%s%d" % [finger, joint + 1])
			var bend := Quaternion(Vector3.RIGHT, [.27, .61, .38][joint])
			_hold[id] = rig.get_bone_pose_rotation(id) * bend
	for bone in ["RightArm", "RightForeArm", "RightHand", "RightHandThumb1", "RightHandThumb2", "RightHandThumb3"]:
		var id := rig.find_bone("mixamorig_" + bone)
		_hold[id] = rig.get_bone_pose_rotation(id)
	# Relax the elbow alongside the coat when carrying the closed umbrella.
	var arm := rig.get_bone_global_pose(_elbow)
	var lower := Vector3(-.32, .94, .19) - arm.origin
	arm.basis = Basis(Quaternion(axis, lower.normalized())) * arm.basis
	rig.set_bone_global_pose(_elbow, arm)
	_lowered_elbow = rig.get_bone_pose_rotation(_elbow)
	hand = rig.get_bone_global_pose(_wrist)
	knuckles = rig.get_bone_global_pose(_index).origin - rig.get_bone_global_pose(pinky).origin
	hand.basis = Basis(Quaternion(knuckles.normalized(), Basis.from_euler(FOLDED_TILT).y)) * hand.basis
	rig.set_bone_global_pose(_wrist, hand)
	_lowered_wrist = rig.get_bone_pose_rotation(_wrist)


func _make_folded_umbrella() -> Node3D:
	var frame := Fixtures.new()
	frame.name = "FoldedUmbrella"
	frame.rotation = FOLDED_TILT
	visual.add_child(frame)
	# Hand at the origin, cane down. The hook curls away from the jacket.
	frame.pole(frame, "iron", Vector3.ZERO, .016, .2)
	var last := Vector3.UP * .1
	for i in range(1, 13):
		var angle := PI * i / 12.
		var point := Vector3(-.044 * (1. - cos(angle)), .1 + .044 * sin(angle), 0.)
		frame.wire(frame, "iron", last, point, .013)
		last = point
	frame.wire(frame, "iron", last, last + Vector3.DOWN * .043, .013)
	frame.pole(frame, "metal", Vector3.DOWN * .48, .008, .78)
	frame.pole(frame, "iron", Vector3.DOWN * .851, .013, .055)
	var film := CylinderMesh.new()
	film.top_radius = .043
	film.bottom_radius = .015
	film.height = .654
	film.radial_segments = 64
	film.rings = 9
	var vinyl := ShaderMaterial.new()
	vinyl.shader = preload("res://shaders/umbrella_vinyl.gdshader")
	vinyl.set_shader_parameter("folded", true)
	film.material = vinyl
	var pleats := MeshInstance3D.new()
	pleats.mesh = film
	pleats.position.y = -.505
	frame.add_child(pleats)
	frame.pole(frame, "iron", Vector3.DOWN * .33, .0375, .026)
	for i in 8:
		var direction := Vector3(cos(i * PI / 4.), 0., sin(i * PI / 4.))
		frame.wire(frame, "metal", direction * .036 - Vector3.UP * .174, direction * .012 - Vector3.UP * .83, .002)
	frame.build()
	for part: GeometryInstance3D in frame.get_children():
		part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	frame.visible = false
	return frame


func _carry_umbrella() -> void:
	for id: int in _hold:
		rig.set_bone_pose_rotation(id, _hold[id])
	if not _umbrella.visible:
		rig.set_bone_pose_rotation(_elbow, _lowered_elbow)
		rig.set_bone_pose_rotation(_wrist, _lowered_wrist)
		_folded.position = _hand_position()
		return
	var palm := _hand_position()
	var head := visual.to_local(rig.to_global(rig.get_bone_global_pose(_head).origin))
	# Keep the rigid frame pivoted at the hand even as the head bobs or turns.
	var crown := head + Vector3(-.035, .59, .035)
	_umbrella.basis = Basis(Quaternion(_shaft, (crown - palm).normalized()))
	_umbrella.position = palm - _umbrella.basis * _grip


func _animate(speed: float, delta: float) -> void:
	var before: float = tree.get(GAIT_PHASE)
	var old_mix := clampf(inverse_lerp(WALK_SPEED, JOG_SPEED, _blend), 0.0, 1.0)
	_blend = move_toward(_blend, speed, 8.0 * delta)
	tree.set("parameters/blend_position", _blend)
	# Both gait timelines are one cycle long. Advance by distance, keeping
	# the two legs in phase even when changing pace halfway through a step.
	var mix := clampf(inverse_lerp(WALK_SPEED, JOG_SPEED, _blend), 0.0, 1.0)
	var stride: float = lerpf(WALK_STRIDE, JOG_STRIDE, mix)
	var cadence: float = lerpf(1.0, speed / stride, smoothstep(0.0, WALK_SPEED, _blend))
	tree.advance(delta * cadence)
	if speed > 0.05:
		# The synced Walk node also advances during Jog and Idle. Read the
		# actual timeline, including wraparound and the moving blend boundary.
		var after: float = tree.get(GAIT_PHASE)
		var previous := WALK_PLANTS.lerp(JOG_PLANTS, old_mix)
		var plants := WALK_PLANTS.lerp(JOG_PLANTS, mix)
		if after < before:
			before -= 1.0
		if (before < previous.x and after >= plants.x) or (before < previous.y and after >= plants.y):
			footstep.emit(mix > 0.5)
	_carry_umbrella()


func toggle_umbrella() -> void:
	_umbrella.visible = not _umbrella.visible
	_folded.visible = not _umbrella.visible
	_carry_umbrella()
	_umbrella.reset_physics_interpolation()
	_folded.reset_physics_interpolation()
	umbrella_toggled.emit(_umbrella.visible)


func is_umbrella_open() -> bool:
	return _umbrella.visible


func set_input_blocked(blocked: bool) -> void:
	if blocked and not _input_blocked:
		stop_movement()
	_input_blocked = blocked


func face_toward(world_pos: Vector3) -> void:
	_facing_target = world_pos


func command_move_to(world_pos: Vector3, jog: bool = false) -> Vector3:
	var target: Vector3 = NavigationServer3D.map_get_closest_point(agent.get_navigation_map(), world_pos)
	_manual = Vector2.ZERO
	_jog = jog
	agent.target_position = target
	_following = true
	return target


func set_manual_input(world_dir_xz: Vector2, jog: bool = false) -> void:
	_manual = world_dir_xz.normalized()
	_manual_jog = jog
	if not _manual.is_zero_approx():
		_following = false


func stop_movement() -> void:
	_click_time = -1
	_manual = Vector2.ZERO
	_following = false
	_speed = 0.0
	velocity = Vector3.ZERO


func is_moving() -> bool:
	return _following or _speed > 0.01 or not _manual.is_zero_approx()


func get_motion_state() -> String:
	if _blend < 0.05:
		return "idle"
	return "jog" if _blend > (WALK_SPEED + JOG_SPEED) * 0.5 else "walk"


func _unhandled_input(event: InputEvent) -> void:
	if _input_blocked:
		return
	if handle_umbrella_key and event is InputEventKey and event.pressed and not event.echo and (event.physical_keycode == KEY_1 or event.keycode == KEY_1):
		toggle_umbrella()
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		# Query physics only in the next physics tick.
		_click = event.position
		_click_time = Time.get_ticks_msec()
		_double_click = event.double_click
		if interaction_pick.is_valid():
			get_viewport().set_input_as_handled()


func _pick(camera: Camera3D) -> void:
	if interaction_pick.is_valid() and interaction_pick.call(_click, _double_click):
		_click_time = -1
		_last_click = -CLICK_INTERVAL_MS - 1
		return
	var origin: Vector3 = camera.project_ray_origin(_click)
	var end: Vector3 = origin + camera.project_ray_normal(_click) * camera.far
	var ray: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(origin, end, collision_mask, pick_exclusions)
	var hit: Dictionary = get_world_3d().direct_space_state.intersect_ray(ray)
	if not hit.is_empty():
		var target: Vector3 = command_move_to(hit.position)
		_jog = _click_time - _last_click <= CLICK_INTERVAL_MS and target.distance_to(_last_target) < CLICK_RADIUS
		_last_target = target
		_last_click = _click_time
		_mark(target)
	_click_time = -1


func _mark(target: Vector3) -> void:
	var ray: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(
		target + Vector3.UP * 0.3, target - Vector3.UP * 0.5, 6
	)
	var hit: Dictionary = get_world_3d().direct_space_state.intersect_ray(ray)
	if hit.is_empty():
		return
	var ring: MeshInstance3D = MeshInstance3D.new()
	var shape: TorusMesh = TorusMesh.new()
	shape.inner_radius = 0.225
	shape.outer_radius = 0.24
	shape.rings = 48
	shape.ring_segments = 6
	var ink: StandardMaterial3D = StandardMaterial3D.new()
	ink.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	ink.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ink.albedo_color = Color(1.0, 0.82, 0.56, 0.85)
	shape.material = ink
	ring.mesh = shape
	ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	ring.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	add_child(ring)
	ring.top_level = true
	ring.global_transform = Transform3D(Basis(Quaternion(Vector3.UP, hit.normal)), hit.position + hit.normal * 0.016)
	ring.scale = Vector3.ONE * 0.56
	var tween: Tween = ring.create_tween().set_parallel()
	tween.tween_property(ring, "scale", Vector3.ONE, 0.45).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	tween.tween_property(ink, "albedo_color:a", 0.0, 0.45)
	tween.chain().tween_callback(ring.queue_free)


func _keyboard(camera: Camera3D) -> Vector2:
	var keys: Vector2 = Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	keys.x += float(Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_A))
	keys.y += float(Input.is_physical_key_pressed(KEY_S)) - float(Input.is_physical_key_pressed(KEY_W))
	var right: Vector3 = camera.global_basis.x
	return keys.normalized().rotated(atan2(right.z, right.x))


func _physics_process(delta: float) -> void:
	var map: RID = agent.get_navigation_map()
	if NavigationServer3D.map_get_iteration_id(map) == 0:
		return
	var camera: Camera3D = get_viewport().get_camera_3d()
	if camera and _click_time >= 0:
		_pick(camera)
	var keys: Vector2 = _keyboard(camera) if camera and not _input_blocked else Vector2.ZERO
	var input: Vector2 = _manual if keys.is_zero_approx() else keys
	var jog: bool = _manual_jog if keys.is_zero_approx() else (Input.is_physical_key_pressed(KEY_SHIFT) or Input.is_key_pressed(KEY_SHIFT))
	var direction: Vector3 = Vector3(input.x, 0, input.y)
	var arrived := false
	if not input.is_zero_approx():
		_following = false
	elif _following:
		var next: Vector3 = agent.get_next_path_position()
		_following = not agent.is_navigation_finished()
		arrived = not _following and agent.is_target_reached()
		if _following:
			direction = (next - global_position).slide(Vector3.UP).normalized()
			jog = _jog

	var speed: float = JOG_SPEED if jog else WALK_SPEED
	if _following:
		var remaining: float = global_position.distance_to(agent.target_position)
		speed = minf(speed, sqrt(2.0 * ACCELERATION * remaining))
	if direction.is_zero_approx():
		speed = 0.0
		direction = velocity.slide(Vector3.UP).normalized()
	_speed = move_toward(_speed, speed, ACCELERATION * delta)
	var step: Vector3 = direction * _speed * delta
	if not step.is_zero_approx():
		# Project the next step, so diagonal pressure slides along the polygon
		# edge. Physics owns vertical motion, including the sloped curb cuts.
		var point: Vector3 = NavigationServer3D.map_get_closest_point(map, global_position + step)
		var projected: Vector3 = (point - global_position).slide(Vector3.UP)
		# The agent advances 18 cm before a waypoint. At a tight inside turn,
		# finish the corner first if the new segment points through a wall.
		if _following and projected.dot(step) < 0.65 * step.length_squared():
			var index: int = agent.get_current_navigation_path_index()
			if index > 0:
				var corner: Vector3 = agent.get_current_navigation_path()[index - 1]
				var offset: Vector3 = (corner - global_position).slide(Vector3.UP)
				if offset.length() <= agent.path_desired_distance and offset.length() > 0.002:
					projected = offset
		step = projected.limit_length(step.length())
	velocity = step / delta
	velocity.y = -0.5
	move_and_slide()
	var actual: Vector3 = get_position_delta().slide(Vector3.UP) / delta
	var facing := actual
	if actual.length_squared() > 0.001:
		_facing_target = Vector3.INF
	elif _facing_target.is_finite() and not is_moving():
		facing = (_facing_target - global_position).slide(Vector3.UP)
	if facing.length_squared() > 0.001:
		var yaw: float = atan2(facing.x, facing.z)
		visual.rotation.y = lerp_angle(visual.rotation.y, yaw, 1.0 - exp(-TURN_RATE * delta))
	_animate(actual.length(), delta)
	if arrived:
		arrived_at_target.emit(agent.target_position)
