extends "res://scripts/august.gd"
## Playable version of the rain study. Bake only after the stage has been dressed.

signal navigation_ready

const Contracts = preload("res://scripts/evening_contracts.gd")
const CURFEW_LIRA := Vector3(-6.50, .12, -6.90)
const PLAYER_CLEARANCE := .32
const Player = preload("res://scripts/player_controller.gd")
const HERO_SCENE: PackedScene = preload("res://scenes/hero.tscn")
const HUD_SCENE: PackedScene = preload("res://ui/corner_hud.tscn")

@onready var region: NavigationRegion3D = $NavigationRegion3D
var hero: Player
var store: DialogueStore
var audio: CornerAudio
var interaction: WorldInteraction
var hud: CornerHud
var navigation_is_ready := false
var _routed := false
var _lira_home: Vector3
var _listener: AudioListener3D
var _highlight_active := false
var _highlight_targets: Array[Dictionary] = []
var _hovered_id := ""
var _hovered_kind := ""
var _hovered_pos := Vector2.ZERO
var _foreground: Array[MeshInstance3D] = []
var _pick_through: Array[RID] = []
var _front_bounds: AABB
var _fade: float
@onready var _roof: MeshInstance3D = $Corner/Shelter_W2_folded_roof
var _roof_fade := 0.


func attach_services(dialogue: DialogueStore, sound: CornerAudio, interface: CornerHud) -> void:
	_routed = true
	store = dialogue
	audio = sound
	hud = interface


func _ready() -> void:
	super()
	var stand_in: Node3D = $Cast/Hero
	hero = HERO_SCENE.instantiate() as Player
	hero.position = stand_in.position
	hero.get_node("Visual").rotation = stand_in.rotation
	stand_in.free()
	$Cast.add_child(hero)
	hero.reset_physics_interpolation()
	hero.set_physics_process(false)
	dress_cast(hero.get_node("Visual/Model"))
	_lira_home = $Cast/Lira.position
	for actor: Node3D in [$Cast/Lira, $Cast/Ban, $Cast/Naila, $Cast/Guard]:
		_setup_npc(actor)
	var street := Fixtures.new()
	street.name = "StreetServices"
	add_child(street)
	street.service_frontage()
	_prepare_frontage()
	$Camera.follow_target = hero
	$Camera.set_view(hero.global_position + Vector3.UP * 1.35, 1.0, true)

	var mesh: NavigationMesh = region.navigation_mesh
	_add_boundary(mesh.filter_baking_aabb)
	_gather_colliders(mesh)
	var map: RID = region.get_navigation_map()
	NavigationServer3D.map_set_cell_size(map, mesh.cell_size)
	NavigationServer3D.map_set_cell_height(map, mesh.cell_height)
	# Recast can finish on a worker, but this region must publish its two
	# revisions in order. A pending raw bake can otherwise replace the
	# floor-projected vertices after the Hero starts walking.
	NavigationServer3D.region_set_use_async_iterations(region.get_rid(), false)
	region.bake_navigation_mesh()
	await region.bake_finished
	_keep_connected_floor(mesh)
	await get_tree().physics_frame
	await get_tree().physics_frame
	for tick in 300:
		if NavigationServer3D.map_get_closest_point_owner(map, hero.global_position) == region.get_rid():
			_setup_investigation()
			navigation_is_ready = true
			if not _routed:
				activate_room()
			navigation_ready.emit()
			return
		await get_tree().physics_frame
	push_error("Street navigation did not publish its connected floor")


func _setup_investigation() -> void:
	if not _routed:
		store = DialogueStore.new()
		audio = CornerAudio.new()
		audio.name = "CornerAudio"
		add_child(audio)
		hud = HUD_SCENE.instantiate() as CornerHud
		add_child(hud)
		hud.setup(store, audio)
	interaction = WorldInteraction.new()
	interaction.name = "WorldInteraction"
	add_child(interaction)
	interaction.setup(self, hero, $Camera, $Cast/Lira, $Cast/Ban)
	interaction.quick_filter = _has_action
	interaction.set_ui_blocking(true)


func activate_room() -> void:
	# The overview camera is outside the audible range of the Hero's footsteps.
	_listener = AudioListener3D.new()
	_listener.position.y = WorldInteraction.EYE_HEIGHT
	hero.add_child(_listener)
	_listener.make_current()
	audio.setup(interaction.get_spatial_anchors())
	audio.set_umbrella_open(hero.is_umbrella_open(), false)

	hud.set_umbrella_state(hero.is_umbrella_open())
	hero.handle_umbrella_key = not hud.handle_input
	interaction.handle_tab_key = not hud.handle_input
	hero.footstep.connect(audio.play_footstep)
	hero.umbrella_toggled.connect(hud.set_umbrella_state)
	hud.umbrella_requested.connect(hero.toggle_umbrella)
	hud.highlight_toggled.connect(interaction.set_highlight_active)
	hud.modal_state_changed.connect(interaction.set_ui_blocking)
	hud.interaction_closed.connect(_on_closed)
	hud.clue_inspected.connect(interaction.mark_inspected)
	interaction.dispatch = dispatch_interaction
	interaction.highlight_changed.connect(_on_highlight_changed)
	interaction.hover_changed.connect(_on_hover_changed)
	store.state_changed.connect(_refresh_schedule)
	_refresh_schedule()
	hero.set_physics_process(true)
	interaction.set_ui_blocking(_routed or hud.is_modal_open())


func deactivate_room() -> void:
	store.state_changed.disconnect(_refresh_schedule)
	hero.footstep.disconnect(audio.play_footstep)
	hero.umbrella_toggled.disconnect(hud.set_umbrella_state)
	hud.umbrella_requested.disconnect(hero.toggle_umbrella)
	hud.highlight_toggled.disconnect(interaction.set_highlight_active)
	hud.modal_state_changed.disconnect(interaction.set_ui_blocking)
	hud.interaction_closed.disconnect(_on_closed)
	hud.clue_inspected.disconnect(interaction.mark_inspected)
	interaction.highlight_changed.disconnect(_on_highlight_changed)
	interaction.hover_changed.disconnect(_on_hover_changed)
	interaction.dispatch = Callable()
	interaction.end_interaction()
	_listener.clear_current()
	audio.setup({})
	hud.update_world_tags(false, [], "", "", Vector2.ZERO)
	# A reload can keep the GLB meshes alive through the next PackedScene.
	# Drop instance overrides before their material RIDs leave the renderer.
	for part in $Corner.get_children():
		if not part is MeshInstance3D:
			continue
		part.material_override = null
		for surface in part.get_surface_override_material_count():
			part.set_surface_override_material(surface, null)


func _has_action(id: String) -> bool:
	# A standalone E0 store has no label or action for the new fixtures.
	return store.get_label(id) != id


func dispatch_interaction(id: String, _kind: String) -> Contracts.InteractionResult:
	if not _has_action(id) or id == Contracts.ID_SAFEHOUSE_DOOR:
		return Contracts.InteractionResult.DECLINED
	if hud.has_signal("transition_requested"):
		return WorldInteraction.validated_result(hud.call("open_interaction", id))
	# The E0 HUD has a void opener and only supports modal interactions.
	if store.has_method("get_prompt"):
		var prompt: Dictionary = store.call("get_prompt", id)
		if not prompt.available:
			hud.show_toast_key(prompt.reason_key)
			return Contracts.InteractionResult.DECLINED
	hud.open_interaction(id)
	return Contracts.InteractionResult.MODAL if hud.is_modal_open() else Contracts.InteractionResult.DECLINED


func _on_closed(_id: String) -> void:
	interaction.end_interaction()


func _refresh_schedule() -> void:
	apply_schedule_state(store.clock_minutes)


## Router adapter, shared with the interiors: the street follows the clock
## (21:30 Ban leaves, 22:00 shutters and Lira at the safehouse door).
func apply_evening_state(state: EveningState) -> void:
	apply_schedule_state(state.clock_minutes)


func get_spatial_anchors() -> Dictionary:
	return interaction.get_spatial_anchors()


func apply_schedule_state(clock_minutes: int) -> void:
	super(clock_minutes)
	if not interaction:
		return
	var ban_on_shift := clock_minutes < Contracts.TIME_BAN_CLOSE
	var open := clock_minutes < Contracts.TIME_CURFEW
	if $Cast/Ban.visible == ban_on_shift and $Cast/Naila.visible == open:
		return
	if $Cast/Ban.visible != ban_on_shift:
		interaction.set_npc_on_shift(Contracts.ID_BAN, $Cast/Ban, ban_on_shift)
	if $Cast/Naila.visible != open:
		interaction.set_npc_on_shift(Contracts.ID_NAILA, $Cast/Naila, open)
		$Cast/Lira.position = _lira_home if open else CURFEW_LIRA
		$Cast/Lira.reset_physics_interpolation()
		interaction.sync_npc(Contracts.ID_LIRA, $Cast/Lira,
			WorldInteraction.LIRA_APPROACH if open else WorldInteraction.LATE_APPROACH)
	# Departure removes the carved exclusions as well as the physical bodies.
	# Two discrete milestones per evening, never bake per clock tick.
	region.bake_navigation_mesh(false)
	_keep_connected_floor(region.navigation_mesh)


func _on_highlight_changed(active: bool, targets: Array[Dictionary]) -> void:
	_highlight_active = active
	_highlight_targets = []
	for target in targets:
		var tag := target.duplicate()
		if not _has_action(tag.id):
			continue
		tag.kind = store.get_kind(tag.id)
		_highlight_targets.append(tag)
	_update_world_tags()


func _on_hover_changed(id: String, _kind: String, screen_pos: Vector2) -> void:
	_hovered_id = "" if id.is_empty() or not _has_action(id) else id
	_hovered_kind = "" if _hovered_id.is_empty() else store.get_kind(id)
	_hovered_pos = screen_pos
	_update_world_tags()


func _update_world_tags() -> void:
	hud.update_world_tags(_highlight_active, _highlight_targets, _hovered_id, _hovered_kind, _hovered_pos)


func _prepare_frontage() -> void:
	# The two eastern blocks stand between the isometric camera and Ban.
	# Treat their batched surfaces as one foreground, retaining solid physics.
	for child: Node in $Corner.get_children():
		if child.name in [&"Building_MediumE", &"Building_SmallB"]:
			_pick_through.append(child.get_rid())
		if not child is MeshInstance3D:
			continue
		for prefix: String in ["MediumE_", "SmallB_", "East_frontage_", "Wall_pier", "Recessed_street_notice"]:
			if child.name.begins_with(prefix):
				_foreground.append(child)
				for body: StaticBody3D in child.find_children("*", "StaticBody3D", true, false):
					_pick_through.append(body.get_rid())
				break
	var has_bounds: bool = false
	for item: MeshInstance3D in _foreground:
		var box: AABB = item.global_transform * item.get_aabb()
		_front_bounds = _front_bounds.merge(box) if has_bounds else box
		has_bounds = true
	if has_bounds:
		_front_bounds = _front_bounds.grow(0.7)


func _process(delta: float) -> void:
	if _listener:
		_listener.global_rotation.y = $Camera.global_rotation.y
	var focus: Vector3 = hero.get_global_transform_interpolated().origin + Vector3.UP * 0.9
	var blocked: bool = _front_bounds.intersects_segment($Camera.global_position, focus) != null
	# At the steepest yaw the shelter canopy hides its own timetable.
	# Use the same physical cutaway when standing at the stop.
	var canopy: AABB = _roof.global_transform * _roof.get_aabb()
	var at_stop := focus.distance_to(WorldInteraction.NOTICE) < WorldInteraction.QUICK_RANGE
	var obscured := at_stop and canopy.intersects_segment($Camera.global_position, WorldInteraction.NOTICE) != null
	var fade := move_toward(_fade, 1.0 if blocked else 0.0, delta * 5.0)
	var roof_fade := move_toward(_roof_fade, 1.0 if obscured else 0.0, delta * 5.0)
	if fade == _fade and roof_fade == _roof_fade:
		return
	_fade = fade
	_roof_fade = roof_fade
	hero.pick_exclusions.assign([$Corner/BlockBoundary.get_rid()])
	if blocked:
		hero.pick_exclusions.append_array(_pick_through)
	_roof.transparency = roof_fade
	if obscured:
		hero.pick_exclusions.append(_roof.get_child(0).get_rid())
	var shadows_only: bool = _fade >= 0.99
	for item: MeshInstance3D in _foreground:
		item.cast_shadow = (
			GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
			if shadows_only
			else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		)
		item.transparency = 0.0 if shadows_only else _fade
		item.visible = true


func _gather_colliders(mesh: NavigationMesh) -> void:
	# The boarding apron is 0.985 m wide. Recast rounds a 0.32 m radius
	# up to 0.40 m and drops a ledge cell on both sides, sealing this aisle.
	# Carve the measured bench, posts and adjacent bin with explicit clearance
	# instead. The original physics shapes remain in place.
	var apron: AABB = AABB(Vector3(-11.5, 0, -6.5), Vector3(4.3, 1.9, 2.0))
	for body: StaticBody3D in find_children("*", "StaticBody3D", true, false):
		# The cleared threshold's GLB collider is nested under the hidden pot.
		if body.get_parent().name == &"Threshold_planter_W2_shell_0" and not body.get_parent().visible:
			body.collision_layer = 0
		if not body.collision_layer & mesh.geometry_collision_mask:
			continue
		var shape: CollisionShape3D = body.get_child(0) as CollisionShape3D
		if shape and shape.shape and body.get_child_count() == 1:
			var bounds: AABB = shape.global_transform * shape.shape.get_debug_mesh().get_aabb()
			if apron.has_point(bounds.get_center()):
				# Actors have their own movable carve. A second fixed cut
				# would leave a hole at the stop after Naila's departure.
				if not body.get_parent().get_node_or_null("Clearance") is NavigationObstacle3D:
					_carve_apron(bounds.grow(PLAYER_CLEARANCE))
				continue
		body.add_to_group(mesh.geometry_source_group_name)
	for cut: NavigationObstacle3D in find_children("*", "NavigationObstacle3D", true, false):
		cut.add_to_group(mesh.geometry_source_group_name)


func _carve_apron(bounds: AABB) -> void:
	var cut: NavigationObstacle3D = NavigationObstacle3D.new()
	cut.height = 2.4
	cut.affect_navigation_mesh = true
	cut.carve_navigation_mesh = true
	cut.avoidance_enabled = false
	cut.position = Vector3(bounds.position.x, ROAD, bounds.position.z)
	var x: float = bounds.size.x
	var z: float = bounds.size.z
	cut.vertices = PackedVector3Array([Vector3.ZERO, Vector3(x, 0, 0), Vector3(x, 0, z), Vector3(0, 0, z)])
	region.add_child(cut)


func _keep_connected_floor(mesh: NavigationMesh) -> void:
	# Recast can also stand on the shelter roof or inside closed imported
	# hulls. Only expose the component sharing polygon edges with the start.
	var vertices: PackedVector3Array = mesh.vertices
	var polygons: Array[PackedInt32Array] = []
	var neighbors: Array[Array] = []
	var edges: Dictionary[Vector2i, int] = {}
	var nearest: float = INF
	var start: int = -1
	for i: int in mesh.get_polygon_count():
		var face: PackedInt32Array = mesh.get_polygon(i)
		polygons.append(face)
		neighbors.append([])
		var center: Vector3 = Vector3.ZERO
		for j: int in face.size():
			var a: int = face[j - 1]
			var b: int = face[j]
			var edge: Vector2i = Vector2i(mini(a, b), maxi(a, b))
			if edges.has(edge):
				neighbors[i].append(edges[edge])
				neighbors[edges[edge]].append(i)
			else:
				edges[edge] = i
			center += vertices[b]
		var distance: float = hero.global_position.distance_squared_to(center / face.size())
		if distance < nearest:
			nearest = distance
			start = i
	if start < 0:
		push_error("No playable floor in corner bake")
		return
	var pending: Array[int] = [start]
	var reached: Dictionary[int, bool] = {start: true}
	while not pending.is_empty():
		var id: int = pending.pop_back()
		for neighbor: int in neighbors[id]:
			if not reached.has(neighbor):
				pending.append(neighbor)
				reached[neighbor] = true
	# Recast raises vertices to the next voxel. Put the retained contours
	# back on the actual ramp surfaces before the agent projects steps.
	var ray: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.new()
	ray.collision_mask = 6
	var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	var indices: Dictionary[int, int] = {}
	var floor_points: PackedVector3Array = PackedVector3Array()
	mesh.clear_polygons()
	for id: int in polygons.size():
		if not reached.has(id):
			continue
		var face: PackedInt32Array = polygons[id]
		for j: int in face.size():
			var index: int = face[j]
			if not indices.has(index):
				ray.from = vertices[index] + Vector3.UP * 0.3
				ray.to = vertices[index] - Vector3.UP * 0.5
				var hit: Dictionary = space.intersect_ray(ray)
				indices[index] = floor_points.size()
				floor_points.append(hit.get("position", vertices[index]))
			face[j] = indices[index]
		mesh.add_polygon(face)
	mesh.vertices = floor_points
	region.navigation_mesh = mesh


func _setup_npc(actor: Node3D) -> void:
	var player: AnimationPlayer = actor.find_child("AnimationPlayer", true, false)
	player.play("Idle")
	var body: StaticBody3D = StaticBody3D.new()
	body.name = "Body"
	body.collision_layer = OBSTACLE
	var capsule: CapsuleShape3D = CapsuleShape3D.new()
	capsule.radius = 0.30
	capsule.height = 1.74
	var shape: CollisionShape3D = CollisionShape3D.new()
	shape.position.y = capsule.height / 2.0
	shape.shape = capsule
	body.add_child(shape)
	actor.add_child(body)

	var obstacle: NavigationObstacle3D = NavigationObstacle3D.new()
	obstacle.name = "Clearance"
	obstacle.radius = 0.38
	obstacle.height = 1.75
	obstacle.affect_navigation_mesh = true
	obstacle.carve_navigation_mesh = true
	# Carved outlines bypass Recast erosion. Include the player's radius here.
	var outline: PackedVector3Array = PackedVector3Array()
	for i: int in 16:
		var angle: float = TAU * i / 16.0
		outline.append(Vector3(cos(angle), 0, sin(angle)) * (obstacle.radius + PLAYER_CLEARANCE))
	obstacle.vertices = outline
	actor.add_child(obstacle)


func _add_boundary(bounds: AABB) -> void:
	var walls: StaticBody3D = StaticBody3D.new()
	walls.name = "BlockBoundary"
	walls.collision_layer = OBSTACLE
	$Corner.add_child(walls)
	# Constrain movement without occluding the manifest on the van roof.
	hero.pick_exclusions.append(walls.get_rid())
	for axis: int in [Vector3.AXIS_X, Vector3.AXIS_Z]:
		var box: BoxShape3D = BoxShape3D.new()
		var size: Vector3 = bounds.size
		size[axis] = 0.1
		box.size = size
		for side: float in [-1.0, 1.0]:
			var shape: CollisionShape3D = CollisionShape3D.new()
			var center: Vector3 = bounds.get_center()
			center[axis] += side * (bounds.size[axis] + size[axis]) * 0.5
			shape.shape = box
			shape.position = center
			walls.add_child(shape)
