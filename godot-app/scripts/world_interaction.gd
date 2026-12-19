class_name WorldInteraction
extends Node
## Corner-specific interaction layer. The Hero owns mouse dispatch and navigation.
## HUD consumers receive world events and viewport coordinates only.

# Notification only. Signals cannot return a result to the movement controller.
signal interaction_triggered(interact_id: String, kind: String)
signal hover_changed(interact_id: String, kind: String, screen_pos: Vector2)
signal highlight_changed(active: bool, targets: Array[Dictionary])

const Contracts = preload("res://scripts/evening_contracts.gd")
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

const LIRA_APPROACH := Vector3(-5.22, .12, -7.81)
const DOOR_APPROACH := Vector3(-7.56, .12, -6.30)
const LATE_APPROACH := Vector3(-5.52, .12, -6.35)
const BAN_APPROACH := Vector3(4.50, .12, -10.84)
const TRACED_APPROACH := Vector3(-5.13, .12, -5.92)

## (id: String, kind: String) -> EveningContracts.InteractionResult
var dispatch: Callable
## Only offer F for actions supported by the mounted dialogue adapter.
var quick_filter: Callable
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
	_add_npc(Contracts.ID_LIRA, lira, LIRA_APPROACH)
	_add_npc(Contracts.ID_BAN, ban, BAN_APPROACH)
	_add_clue(Contracts.ID_CLUE_RECEIPT, RECEIPT, Vector3(-5.65, 0.12, -7.88), Vector3(.56, .28, .15))
	_add_clue("clue_clinic_notice", NOTICE, Vector3(-10.76, 0.12, -4.95), Vector3(0.52, 0.62, 0.16))
	_add_clue("clue_van_manifest", MANIFEST, Vector3(8.80, 0.12, -4.90), Vector3(0.58, 0.26, 0.46))
	_add_clue("clue_gate_scanner", SCANNER, Vector3(4.40, 0.12, -10.90), Vector3(0.46, 0.72, 0.46))
	_add_npc(Contracts.ID_NAILA, world.get_node("Cast/Naila"), Vector3(-6.66, .12, -5.76))
	_add_npc(Contracts.ID_GUARD, world.get_node("Cast/Guard"), Vector3(4.99, .12, -10.97))
	_add_clue(Contracts.ID_CAM_TERMINAL, Fixtures.TERMINAL, Vector3(5.16, .12, -5.55), Vector3(.47, .76, .12))
	_add_clue(Contracts.ID_SERVICE_HATCH, Fixtures.HATCH, Vector3(6.35, .12, -5.46), Vector3(1.11, 2.12, .12))
	_add_clue(Contracts.ID_SAFEHOUSE_DOOR, Cafe.DOOR_PICK, DOOR_APPROACH, Vector3(1.16, 2.16, .14))
	_add_clue(Contracts.ID_VENDING_COFFEE, Fixtures.VENDING, Vector3(-4.05, .12, 5.79), Vector3(.10, .62, .83))
	_add_clue(Contracts.ID_WAIT_BENCH, Cafe.BENCH, Vector3(-5.75, .12, -7.38), Vector3(.36, .14, .22))
	_add_npc(Contracts.ID_AUDITOR, world.get_node("Cast/Auditor"), Vector3(-4.82, .12, -7.45))
	_add_npc(Contracts.ID_RELIEF_COURIER, world.get_node("Cast/ReliefCourier"), Vector3(4.55, .12, -10.68))
	_add_clue(Contracts.ID_DOOR_AUDIT_OFFICE, Fixtures.AUDIT_DOOR,
		world.get_node("Spawns/street_from_audit").position, Vector3(1.12, 2.15, .12))
	set_available(Contracts.ID_DOOR_AUDIT_OFFICE, false)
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
	if not actor.visible:
		set_npc_on_shift(id, actor, false)


func _add_clue(id: String, surface: Vector3, approach: Vector3, size: Vector3) -> void:
	var item := Interactable3D.new()
	item.configure(id, "clue", surface, approach, surface, size)
	if id == Contracts.ID_WAIT_BENCH:
		item.rotation.y = PI / 4.
	elif id in [Contracts.ID_CAM_TERMINAL, Contracts.ID_SERVICE_HATCH, Contracts.ID_SAFEHOUSE_DOOR,
			Contracts.ID_DOOR_AUDIT_OFFICE, Contracts.ID_VENDING_COFFEE]:
		var halo: MeshInstance3D = item.get_node("Indicator/Halo")
		halo.rotation = Vector3(0, PI / 2. if id == Contracts.ID_VENDING_COFFEE else 0., 0)
		halo.position = halo.basis.z * .065
	elif id == Contracts.ID_CLUE_RECEIPT:
		# The café's solid hull covers the glazed counter. Put only the pick
		# box on the street side, along the normal isometric sightline.
		var box := item.find_children("*", "CollisionShape3D", false, false)[0] as CollisionShape3D
		# Aim at the upper fold, above the shoulder of a nearby customer.
		item.focus_point = surface + Vector3.UP * .135
		box.rotation.y = PI / 4.
		box.position = box.basis * Vector3(0, .42, .43)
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
	var fold := Vector3(0, .068, .043)
	var tilt := Vector3(60, 0, 0)
	props.box(slip, "paper", fold, Vector3(.10, .002, .154), tilt)
	for i in 4:
		var line := Vector3(0, 0.0015, -0.04 + 0.015 * i).rotated(Vector3.RIGHT, deg_to_rad(tilt.x))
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


func set_npc_on_shift(id: String, actor: Node3D, active: bool) -> void:
	_npcs[id].set_on_shift(actor, active)
	var item: Interactable3D = get_node(id)
	sync_npc(id, actor, item.approach_position)


func set_available(id: String, available: bool) -> void:
	var item: Interactable3D = get_node(id)
	if _pending == item:
		_pending = null
		_hero.stop_movement()
	if _hovered == item:
		_set_hover(null)
	if _active == item and not available:
		end_interaction()
	item.visible = available
	item.collision_layer = Interactable3D.PICK_LAYER if available else 0
	item.input_ray_pickable = available
	item.set_highlighted(available and highlight_active)


func sync_npc(id: String, actor: Node3D, approach: Vector3) -> void:
	var item: Interactable3D = get_node(id)
	item.global_position = actor.global_position
	item.approach_position = approach
	item.focus_point = actor.global_position + Vector3.UP * EYE_HEIGHT
	item.reset_physics_interpolation()
	set_available(id, actor.visible)


func get_interactables() -> Array[Interactable3D]:
	return _items.filter(func(item: Interactable3D) -> bool: return item.visible)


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
		item.set_highlighted(highlight_active and item.visible)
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
			for item in get_interactables():
				if quick_filter.is_valid() and not quick_filter.call(item.interact_id):
					continue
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
	if not item.visible or _blocked():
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
	var id := _active.interact_id
	var kind := _active.kind
	var outcome := _dispatch(id, kind)
	if outcome != Contracts.InteractionResult.MODAL and outcome != Contracts.InteractionResult.TRANSITION:
		end_interaction()
	interaction_triggered.emit(id, kind)


func _dispatch(id: String, kind: String) -> Contracts.InteractionResult:
	return validated_result(dispatch.call(id, kind) if dispatch.is_valid() else null)


static func validated_result(result: Variant) -> Contracts.InteractionResult:
	if result is int and result in Contracts.InteractionResult.values():
		return result as Contracts.InteractionResult
	return Contracts.InteractionResult.DECLINED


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
		for item in get_interactables():
			var anchor := item.get_screen_anchor()
			var pos := _camera.unproject_position(anchor)
			var on_screen := _camera.is_position_in_frustum(anchor) and get_viewport().get_visible_rect().has_point(pos)
			targets.append({
				"id": item.interact_id,
				"kind": item.kind,
				"screen_pos": pos,
				"on_screen": on_screen,
				"behind": _camera.is_position_behind(anchor),
				"inspected": item.inspected,
			})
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
