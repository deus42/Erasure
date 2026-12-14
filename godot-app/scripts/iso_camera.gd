extends Camera3D
## Fixed lens. Dolly distance sets the scale at the focus plane.

const OVERVIEW_DISTANCE := 24.7
const HOME_YAW := 48.0
const PITCH := 32.5
const SPRING_RATE := 10.0
@export var home := Vector3(-4.58, 2.27, -7.55)

@export var follow_target: Node3D
var _pan_offset: Vector3
var _target: Vector3
var _focus: Vector3
var _target_zoom := 1.0
var _zoom := 1.0
var _target_yaw := HOME_YAW
var _yaw := HOME_YAW
var _velocity := Vector3.ZERO
var _zoom_velocity := 0.0
var _input_blocked := false
var _in_conversation := false
var _saved_zoom: float
var _saved_target: Vector3


func _ready() -> void:
	# The spring already samples the interpolated Hero on each render frame.
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	set_view(home, 1.0, true)


func set_view(focus: Vector3, zoom: float = 1.0, snap: bool = false) -> void:
	_target = focus
	_target_zoom = clampf(zoom, 1.0 if follow_target else 0.74, 3.0)
	if snap:
		_focus = _target
		_zoom = _target_zoom
		_velocity = Vector3.ZERO
		_zoom_velocity = 0.0
		_yaw = _target_yaw
		_place_camera()


func set_conversation_focus(world_point: Vector3, zoom: float = 2.05) -> void:
	if not _in_conversation:
		_saved_zoom = _target_zoom
		_saved_target = _target
	_in_conversation = true
	set_view(world_point, zoom)


func clear_conversation_focus() -> void:
	if not _in_conversation:
		return
	_in_conversation = false
	set_view(_follow_focus() if follow_target else _saved_target, _saved_zoom)


func set_input_blocked(blocked: bool) -> void:
	_input_blocked = blocked


func _place_camera() -> void:
	rotation_degrees = Vector3(-PITCH, _yaw, 0)
	global_position = _focus + global_basis.z * (OVERVIEW_DISTANCE / _zoom)


func _pan(screen_delta: Vector2) -> void:
	var right := global_basis.x
	var down := right.cross(Vector3.UP) / sin(deg_to_rad(PITCH))
	var shift: Vector3 = right * screen_delta.x + down * screen_delta.y
	if follow_target:
		_pan_offset = (_pan_offset + shift).limit_length(6.0)
		return
	_target += shift
	_target.x = clampf(_target.x, -11.0, 4.0)
	_target.z = clampf(_target.z, -12.0, 8.0)


func _unhandled_input(event: InputEvent) -> void:
	if _input_blocked or _in_conversation:
		return
	if event is InputEventMouseButton and event.pressed:
		if event.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
			var step := 1.0 if event.button_index == MOUSE_BUTTON_WHEEL_UP else -1.0
			set_view(_target, _target_zoom * pow(1.16, step * event.factor))
	elif (
		event is InputEventMouseMotion
		and event.button_mask & (MOUSE_BUTTON_MASK_MIDDLE | MOUSE_BUTTON_MASK_RIGHT)
	):
		var height := get_viewport().get_visible_rect().size.y
		var span := 2.0 * OVERVIEW_DISTANCE * tan(deg_to_rad(fov * 0.5)) / _zoom
		_pan(-event.relative * span / height)
	elif event is InputEventKey and event.pressed and event.keycode == KEY_HOME:
		_target_yaw = HOME_YAW
		_pan_offset = Vector3.ZERO
		set_view(_follow_focus() if follow_target else home)


func _follow_focus() -> Vector3:
	return follow_target.get_global_transform_interpolated().origin + Vector3.UP * 1.35 + _pan_offset


func _update_target(delta: float) -> void:
	if _in_conversation:
		return
	if follow_target:
		if _input_blocked or not (Input.is_mouse_button_pressed(MOUSE_BUTTON_MIDDLE) or Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT)):
			_pan_offset *= exp(-4.0 * delta)
		_target = _follow_focus()
	if _input_blocked:
		return
	if not follow_target:
		var pan := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
		pan.x += float(Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_A))
		pan.y += float(Input.is_physical_key_pressed(KEY_S)) - float(Input.is_physical_key_pressed(KEY_W))
		if not pan.is_zero_approx():
			_pan(pan.normalized() * 8.0 * delta / _zoom)
	var turn := float(Input.is_physical_key_pressed(KEY_E)) - float(Input.is_physical_key_pressed(KEY_Q))
	_target_yaw = clampf(_target_yaw + turn * 40.0 * delta, HOME_YAW - 24, HOME_YAW + 24)


func _process(delta: float) -> void:
	_update_target(delta)
	_yaw = lerpf(_yaw, _target_yaw, 1.0 - exp(-SPRING_RATE * delta))

	# Closed form of a critically damped spring, including velocity on retarget.
	var decay := exp(-SPRING_RATE * delta)
	var offset := _focus - _target
	var slope := _velocity + offset * SPRING_RATE
	_focus = _target + (offset + slope * delta) * decay
	_velocity = (_velocity - slope * SPRING_RATE * delta) * decay
	var error := _zoom - _target_zoom
	var rate := _zoom_velocity + error * SPRING_RATE
	var min_zoom := 1.0 if follow_target else 0.74
	_zoom = clampf(_target_zoom + (error + rate * delta) * decay, min_zoom, 3.0)
	_zoom_velocity = (_zoom_velocity - rate * SPRING_RATE * delta) * decay
	_place_camera()
