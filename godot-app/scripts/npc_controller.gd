class_name NpcController
extends Node3D
## Turn only the imported rig. The solid Body and baked Clearance stay stationary.

const CROSSFADE := 0.25
const TURN_RATE := 6.5

var home_yaw: float
var _visual: Node3D
var _player: AnimationPlayer
var _target_yaw: float


func bind(actor: Node3D) -> void:
	_visual = actor.get_node("Skeleton")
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
