class_name Interactable3D
extends Area3D
## Pick-only geometry. Hiding the indicator never disables the area or the real prop.

const PICK_LAYER := 16
const HIGHLIGHT := preload("res://shaders/clue_highlight.gdshader")

var interact_id: String
var kind: String
var approach_position: Vector3
var focus_point: Vector3
var inspected: bool = false
var _highlighted := false
var _hovered := false
var _indicator := Node3D.new()
var _ring := ShaderMaterial.new()
var _pin := ShaderMaterial.new()


func _init() -> void:
	collision_layer = PICK_LAYER
	collision_mask = 0
	input_ray_pickable = true
	monitoring = false
	monitorable = false
	_indicator.name = "Indicator"
	_indicator.visible = false
	add_child(_indicator)


func configure(id: String, target_kind: String, world_pos: Vector3, approach_pos: Vector3,
		focus_pos: Vector3, pick_size: Vector3) -> void:
	interact_id = id
	kind = target_kind
	approach_position = approach_pos
	focus_point = focus_pos
	name = id
	position = world_pos
	var shape := CollisionShape3D.new()
	if kind == "npc":
		# Rounded shoulders leave the nearby reader pickable above Ban.
		var capsule := CapsuleShape3D.new()
		capsule.radius = minf(pick_size.x, pick_size.z) * 0.5
		capsule.height = pick_size.y
		shape.shape = capsule
		shape.position.y = pick_size.y * 0.5
	else:
		var box := BoxShape3D.new()
		box.size = pick_size
		shape.shape = box
	add_child(shape)

	var diameter := 0.96 if kind == "npc" else 0.48
	var halo := _quad("Halo", _ring, Vector2.ONE * diameter)
	# Offset from the actual support instead of disabling depth testing.
	if id in ["clue_gate_scanner", "clue_clinic_notice"]:
		halo.rotation_degrees.y = -37.0 if id == "clue_gate_scanner" else 0.0
		halo.position = halo.basis.z * 0.016
	else:
		halo.rotation_degrees.x = -90.0
		# Clear both the clipboard clip and the high end of the folded paper.
		halo.position.y = 0.018 if kind == "npc" else 0.052
	var pin := _quad("Pinpoint", _pin, Vector2(0.09, 0.29))
	_pin.set_shader_parameter("pinpoint", true)
	pin.position = focus_point - world_pos + Vector3.UP * (0.50 if kind == "npc" else 0.28)
	_refresh()


func _quad(label: String, ink: ShaderMaterial, size: Vector2) -> MeshInstance3D:
	ink.shader = HIGHLIGHT
	var quad := QuadMesh.new()
	quad.size = size
	quad.material = ink
	var marker := MeshInstance3D.new()
	marker.name = label
	marker.mesh = quad
	marker.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	marker.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	_indicator.add_child(marker)
	return marker


func _refresh() -> void:
	_indicator.visible = _highlighted or _hovered
	for ink: ShaderMaterial in [_ring, _pin]:
		ink.set_shader_parameter("cool", _hovered or interact_id == "clue_gate_scanner")
		ink.set_shader_parameter("inspected", inspected)


func set_highlighted(active: bool) -> void:
	_highlighted = active
	_refresh()


func set_hovered(active: bool) -> void:
	_hovered = active
	_refresh()


func set_inspected(done: bool) -> void:
	inspected = done
	_refresh()


func get_screen_anchor() -> Vector3:
	return focus_point
