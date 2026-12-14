class_name WorldInteraction
extends Node
## Corner-specific interaction layer. The Hero owns mouse dispatch and navigation.
## HUD consumers receive world events and viewport coordinates only.

signal interaction_triggered(interact_id: String, kind: String)
signal hover_changed(interact_id: String, kind: String, screen_pos: Vector2)
signal highlight_changed(active: bool, targets: Array[Dictionary])

const Interactable3D = preload("res://scripts/interactable_3d.gd")
const NpcController = preload("res://scripts/npc_controller.gd")
const Player = preload("res://scripts/player_controller.gd")
const IsoCamera = preload("res://scripts/iso_camera.gd")
const Fixtures = preload("res://scripts/fixtures.gd")
const Cafe = preload("res://scripts/kissa.gd")
const QUICK_RANGE := 2.5
const EYE_HEIGHT := 1.56

# The folded slip sits between the first two cups on Kissa's diagonal cedar top.
const RECEIPT := Cafe.ENTRANCE + Basis(Vector3.UP, PI / 4.0) * Vector3(-1.17, 1.12, 0.96)
# Civic.transit_map prints 56 mm in front of its bezel centre.
const NOTICE := Vector3(-10.89, 1.29, -6.32) + Vector3(0.13, -0.19, 0.062)
# Flat roof above the rear wheel, 25 cm in from the curb-facing edge.
const MANIFEST := Vector3(8.80, 1.94, -3.60)
# Civic.checkpoint's illuminated upper slot, including the cover thickness.
const SCANNER := Vector3(4.18, 0, -12.43) + Basis(Vector3.UP, deg_to_rad(-37.0)) * Vector3(0, 1.52, 0.325)

var highlight_active := false
var handle_tab_key: bool = true
var _hero: Player
var _camera: IsoCamera
var _items: Array[Interactable3D] = []
var _npcs: Dictionary[String, NpcController] = {}
var _pending: Interactable3D
var _destination: Vector3
var _active: Interactable3D
var _hovered: Interactable3D
var _pointer := Vector2.INF
var _hover_screen := Vector2.INF
var _ui_blocking := false


func setup(world: Node3D, hero: CharacterBody3D, camera: Camera3D, lira: Node3D, ban: Node3D) -> void:
	if not get_parent():
		world.add_child(self)
	_hero = hero as Player
	_camera = camera as IsoCamera
	_pointer = get_viewport().get_mouse_position()
	# Project labels after the camera spring has placed the current frame.
	process_priority = _camera.process_priority + 1
	_hero.interaction_pick = _pick_click
	_hero.arrived_at_target.connect(_on_arrival)
	_add_npc("lira", lira, Vector3(-5.22, 0.12, -7.81))
	_add_npc("ban", ban, Vector3(4.50, 0.12, -10.84))
	_add_clue("clue_cafe_receipt", RECEIPT, Vector3(-5.65, 0.12, -7.88), Vector3(0.42, 0.28, 0.42))
	_add_clue("clue_clinic_notice", NOTICE, Vector3(-10.76, 0.12, -4.95), Vector3(0.52, 0.62, 0.16))
	_add_clue("clue_van_manifest", MANIFEST, Vector3(8.80, 0.12, -4.90), Vector3(0.58, 0.26, 0.46))
	_add_clue("clue_gate_scanner", SCANNER, Vector3(4.40, 0.12, -10.90), Vector3(0.46, 0.72, 0.46))
	_paperwork()


func _add_npc(id: String, actor: Node3D, approach: Vector3) -> void:
	var controller := NpcController.new()
	add_child(controller)
	controller.bind(actor)
	_npcs[id] = controller
	var feet := actor.global_position
	var item := Interactable3D.new()
	# Keep the pick surface just outside the NPC's 0.30 m movement capsule.
	item.configure(id, "npc", feet, approach, feet + Vector3.UP * EYE_HEIGHT, Vector3(0.62, 1.76, 0.62))
	add_child(item)
	_items.append(item)


func _add_clue(id: String, surface: Vector3, approach: Vector3, size: Vector3) -> void:
	var item := Interactable3D.new()
	item.configure(id, "clue", surface, approach, surface, size)
	if id == "clue_cafe_receipt":
		# The café's solid hull covers the glazed counter. Put only the pick
		# box on the street side, along the normal isometric sightline.
		var box := item.find_children("*", "CollisionShape3D", false, false)[0] as CollisionShape3D
		box.position = Vector3(0.0, 0.45, 0.70).rotated(Vector3.UP, PI / 4.0)
	add_child(item)
	_items.append(item)


func _paperwork() -> void:
	# Physical props stay in the scene even when the indicators are hidden.
	var props := Fixtures.new()
	props.name = "Paperwork"
	add_child(props)
	props.finish("ink", "33424a", 0.8)
	props.finish("paper", "e6dcc0", 0.83, 0.0, 0.08)
	props.finish("clinic", "467c79", 0.7)
	var slip := props.group(RECEIPT, 39.0)
	props.box(slip, "paper", Vector3(0, 0.001, 0), Vector3(0.10, 0.002, 0.17))
	var fold := Vector3(0, 0.025, 0.023)
	var tilt := Vector3(22, 0, 0)
	props.box(slip, "paper", fold, Vector3(0.10, 0.002, 0.12), tilt)
	for i in 4:
		var line := Vector3(0, 0.0015, -0.04 + 0.015 * i).rotated(Vector3.RIGHT, deg_to_rad(22))
		props.box(slip, "ink", fold + line, Vector3(0.068, 0.001, 0.004), tilt)

	var notice := props.group(NOTICE)
	props.box(notice, "paper", Vector3.ZERO, Vector3(0.30, 0.40, 0.004))
	props.box(notice, "clinic", Vector3(0, 0.10, 0.003), Vector3(0.11, 0.035, 0.002))
	props.box(notice, "clinic", Vector3(0, 0.10, 0.0035), Vector3(0.035, 0.11, 0.002))
	for i in 5:
		props.box(notice, "ink", Vector3(0, -0.016 - 0.027 * i, 0.003), Vector3(0.21, 0.009, 0.001))

	var board := props.group(MANIFEST, 80.0)
	props.box(board, "timber", Vector3(0, 0.006, 0), Vector3(0.246, 0.012, 0.35))
	props.box(board, "paper", Vector3(0, 0.014, 0), Vector3(0.218, 0.004, 0.308))
	props.box(board, "metal", Vector3(0, 0.023, -0.141), Vector3(0.116, 0.014, 0.054))
	props.box(board, "ink", Vector3(0, 0.017, -0.078), Vector3(0.176, 0.002, 0.024))
	var stamp := TextMesh.new()
	stamp.text = "HIDZU   /   04"
	stamp.pixel_size = 0.0002
	stamp.font_size = 75
	stamp.depth = 0.0005
	stamp.material = props.finishes.paper
	var imprint := MeshInstance3D.new()
	imprint.mesh = stamp
	imprint.position = Vector3(0, 0.019, -0.078)
	imprint.rotation.x = -PI / 2.0
	imprint.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	board.add_child(imprint)
	for i in 7:
		props.box(board, "ink", Vector3(0, 0.017, -0.03 + i * 0.022), Vector3(0.17, 0.001, 0.004))
	props.build()


func get_interactables() -> Array[Interactable3D]:
	return _items.duplicate()


func get_spatial_anchors() -> Dictionary:
	return {"cafe": RECEIPT, "shelter": NOTICE, "gate": SCANNER, "van": MANIFEST, "hero": _hero}


func mark_inspected(interact_id: String) -> void:
	for item in _items:
		if item.interact_id == interact_id:
			item.set_inspected(true)
			return


func toggle_highlight() -> void:
	set_highlight_active(not highlight_active)


func set_highlight_active(active: bool) -> void:
	highlight_active = active and not _blocked()
	for item in _items:
		item.set_highlighted(highlight_active)
	_project_highlights()


func _blocked() -> bool:
	return _ui_blocking or _active != null


func set_ui_blocking(blocked: bool) -> void:
	_ui_blocking = blocked
	_update_input()


func _update_input() -> void:
	var blocked := _blocked()
	_hero.set_input_blocked(blocked)
	_camera.set_input_blocked(blocked)
	if blocked:
		_pending = null
		_set_hover(null)
		if highlight_active:
			set_highlight_active(false)


func _input(event: InputEvent) -> void:
	if event is InputEventMouse:
		_pointer = event.position


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_MOUSE_EXIT:
		_pointer = Vector2.INF


func _unhandled_input(event: InputEvent) -> void:
	if not _hero or _blocked() or not event is InputEventKey or not event.pressed or event.echo:
		return
	match event.physical_keycode:
		KEY_TAB:
			if not handle_tab_key:
				return
			toggle_highlight()
		KEY_F:
			var nearest: Interactable3D
			var distance := QUICK_RANGE
			for item in _items:
				var d := (item.global_position - _hero.global_position).slide(Vector3.UP).length()
				if d <= distance:
					distance = d
					nearest = item
			if not nearest:
				return
			_walk_to(nearest, false)
		KEY_W, KEY_A, KEY_S, KEY_D, KEY_UP, KEY_DOWN, KEY_LEFT, KEY_RIGHT:
			if _pending:
				_pending = null
				_hero.stop_movement()
			return
		_:
			return
	get_viewport().set_input_as_handled()


func _pick(screen_pos: Vector2) -> Interactable3D:
	var origin := _camera.project_ray_origin(screen_pos)
	var end := origin + _camera.project_ray_normal(screen_pos) * _camera.far
	var ray := PhysicsRayQueryParameters3D.create(origin, end, Interactable3D.PICK_LAYER | 1)
	ray.collide_with_bodies = true
	ray.collide_with_areas = true
	ray.exclude = _hero.pick_exclusions
	var hit := _camera.get_world_3d().direct_space_state.intersect_ray(ray)
	return hit.get("collider") as Interactable3D


func _pick_click(screen_pos: Vector2, double_click: bool) -> bool:
	_pending = null
	var item := _pick(screen_pos)
	if not item:
		return false # Let the original ground picker process this same click.
	_walk_to(item, double_click)
	return true


func interact_with_id(interact_id: String) -> void:
	for item in _items:
		if item.interact_id == interact_id:
			_walk_to(item, false)
			return


func _walk_to(item: Interactable3D, jog: bool) -> void:
	if _blocked():
		return
	_pending = item
	_destination = _hero.command_move_to(item.approach_position, jog)


func _on_arrival(world_pos: Vector3) -> void:
	if not _pending or not world_pos.is_equal_approx(_destination) or _blocked():
		return
	_active = _pending
	_update_input()
	_hero.face_toward(_active.focus_point)
	if _active.kind == "npc":
		var npc: NpcController = _npcs[_active.interact_id]
		npc.look_at_target(_hero.global_position)
		npc.set_talking(true)
	var eyes := _hero.global_position + Vector3.UP * EYE_HEIGHT
	_camera.set_conversation_focus(eyes.lerp(_active.focus_point, 0.5))
	interaction_triggered.emit(_active.interact_id, _active.kind)


func end_interaction() -> void:
	if not _active:
		return
	if _active.kind == "npc":
		_npcs[_active.interact_id].restore_facing()
	_active = null
	_camera.clear_conversation_focus()
	_update_input()


func _physics_process(_delta: float) -> void:
	if not _hero or _blocked():
		return
	var viewport := get_viewport()
	if viewport.gui_get_hovered_control() or not viewport.get_visible_rect().has_point(_pointer):
		_set_hover(null)
	else:
		_set_hover(_pick(_pointer))


func _set_hover(item: Interactable3D) -> void:
	if item == _hovered:
		return
	if _hovered:
		_hovered.set_hovered(false)
	_hovered = item
	_hover_screen = Vector2.INF
	Input.set_default_cursor_shape(Input.CURSOR_POINTING_HAND if item else Input.CURSOR_ARROW)
	if item:
		item.set_hovered(true)
	else:
		hover_changed.emit("", "", Vector2.ZERO)


func _project_highlights() -> void:
	var targets: Array[Dictionary] = []
	if highlight_active:
		for item in _items:
			var anchor := item.get_screen_anchor()
			if not _camera.is_position_in_frustum(anchor):
				continue
			var pos := _camera.unproject_position(anchor)
			if get_viewport().get_visible_rect().has_point(pos):
				targets.append({"id": item.interact_id, "kind": item.kind,
						"screen_pos": pos, "inspected": item.inspected})
	highlight_changed.emit(highlight_active, targets)


func _process(_delta: float) -> void:
	if _hovered:
		var screen := _camera.unproject_position(_hovered.get_screen_anchor())
		if screen != _hover_screen:
			_hover_screen = screen
			hover_changed.emit(_hovered.interact_id, _hovered.kind, screen)
	if highlight_active:
		_project_highlights()


func _exit_tree() -> void:
	if _hovered:
		Input.set_default_cursor_shape(Input.CURSOR_ARROW)
