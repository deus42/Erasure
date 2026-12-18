class_name NpcController
extends Node3D
## Turn just the rig during conversation. Schedule changes move the whole actor.

const CROSSFADE := 0.25
const TURN_RATE := 6.5
const WET_BODY := preload("res://shaders/wet_body.gdshader")
enum Surface { PANEL, SKIN, SUIT }

var home_yaw: float
var _visual: Node3D
var _player: AnimationPlayer
var _target_yaw: float


## Use the original texture even if the rain study has already dressed the rig.
## Eyes, cutout hair, brows and boots keep their existing materials.
static func dress_actor(actor: Node3D) -> void:
	for mesh: MeshInstance3D in actor.find_children("*", "MeshInstance3D", true, false):
		for i in mesh.mesh.get_surface_count():
			var source := mesh.mesh.surface_get_material(i) as StandardMaterial3D
			if not source:
				continue
			var tag := source.resource_name.to_lower()
			if not tag.ends_with("_skin") and "suit" not in tag:
				continue
			var skin := tag.ends_with("_skin")
			var mat := ShaderMaterial.new()
			mat.shader = WET_BODY
			mat.set_shader_parameter("cast_surface", Surface.SKIN if skin else Surface.SUIT)
			mat.set_shader_parameter("albedo_map", source.albedo_texture)
			var tint := source.albedo_color
			if skin:
				tint *= Color("cda995")
			mat.set_shader_parameter("tint", tint)
			mesh.set_surface_override_material(i, mat)


func bind(actor: Node3D) -> void:
	_visual = actor.get_node("Skeleton")
	dress_actor(_visual)
	_visual.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	home_yaw = _visual.global_rotation.y
	_target_yaw = home_yaw
	_player = actor.find_child("AnimationPlayer", true, false) as AnimationPlayer
	for clip: StringName in [&"Idle", &"Talk"]:
		if not _player or not _player.has_animation(clip):
			push_error("%s is missing %s" % [actor.name, clip])
			return
		var animation := _player.get_animation(clip)
		if animation.length <= 0.0 or animation.loop_mode != Animation.LOOP_LINEAR:
			push_error("%s requires a looping %s clip" % [actor.name, clip])
			return
	set_talking(false)


func set_on_shift(actor: Node3D, active: bool) -> void:
	actor.visible = active
	var body: StaticBody3D = actor.get_node("Body")
	body.collision_layer = 1 if active else 0
	body.get_child(0).disabled = not active
	var obstacle: NavigationObstacle3D = actor.get_node("Clearance")
	obstacle.affect_navigation_mesh = active
	obstacle.avoidance_enabled = active
	_player.active = active
	set_process(active)


func look_at_target(world_pos: Vector3) -> void:
	var direction := (world_pos - _visual.global_position).slide(Vector3.UP)
	if not direction.is_zero_approx():
		_target_yaw = atan2(direction.x, direction.z)


func set_talking(active: bool) -> void:
	var clip := &"Talk" if active else &"Idle"
	if _player.current_animation != clip or not _player.is_playing():
		_player.play(clip, CROSSFADE)


func restore_facing() -> void:
	_target_yaw = home_yaw
	set_talking(false)


func _process(delta: float) -> void:
	if not is_instance_valid(_visual):
		return
	var current := _visual.global_rotation.y
	if not is_equal_approx(current, _target_yaw):
		_visual.global_rotation.y = lerp_angle(current, _target_yaw, 1.0 - exp(-TURN_RATE * delta))
