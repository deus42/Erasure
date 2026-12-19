extends Node3D
## HIDZU receiving bay. SceneRouter owns the visit, this room owns its physical state.

signal navigation_ready

const C = preload("res://scripts/evening_contracts.gd")
const Player = preload("res://scripts/player_controller.gd")
const IsoCamera = preload("res://scripts/iso_camera.gd")
const HUD = preload("res://ui/corner_hud.tscn")
const COOLER := Vector3(2.55, 0, -4.25)
const OUTBOUND := Vector3(-.57, 0, .027)
const EAST_PALLET := Vector3(1.17, 0, 0)
const CRATE_09 := OUTBOUND + EAST_PALLET
const DESK := Vector3(5.58, 0, -3.48)
const BREAKER := Vector3(-7, 0, 1.07)
const GATE := Vector3(-7, 0, -2.15)
const SERVICE_DOOR := Vector3(-7, 0, 3.63)
const EXIT := Vector3(-.26, 0, -5)
const PANEL_POST := Vector3(-6.07, 0, .28)
const DUTY_APPROACH := Vector3(3.88, 0, -1.32)
const PANEL_APPROACH := Vector3(-4.99, 0, .18)

@onready var hero: Player = $Cast/Hero
@onready var keeper: Node3D = $Cast/Storekeeper
@onready var camera: IsoCamera = $Camera
@onready var region: NavigationRegion3D = $NavigationRegion3D
@onready var _home: Transform3D = keeper.transform
var store: DialogueStore
var audio: CornerAudio
var hud: CornerHud
var interaction: WarehouseInteraction
var navigation_is_ready := false
var breaker_tripped := false
var _bay: ReceivingBay
var _listener: AudioListener3D
var _routed := false
var _flicker: Tween
var _tags: Array[Dictionary] = []
var _hover := ""
var _screen := Vector2.ZERO


# WorldInteraction.setup populates the street. Bind the same input/arrival
# hooks here without constructing any of the street's actors or evidence.
class WarehouseInteraction extends WorldInteraction:
	func bind(player: Player, lens: IsoCamera, actor: Node3D, crate_approach: Vector3) -> void:
		_hero = player
		_camera = lens
		_pointer = get_viewport().get_mouse_position()
		process_priority = lens.process_priority + 1
		player.interaction_pick = _pick_click
		player.arrived_at_target.connect(_on_arrival)
		_add_npc(C.ID_STOREKEEPER, actor, DUTY_APPROACH)
		_add_clue(C.ID_COOLER, COOLER + Vector3(0, 1.38, .68),
			Vector3(2.45, 0, -2.52), Vector3(2.06, 1.94, .19))
		_add_clue(C.ID_COLD_IRON, DESK + Vector3(-.16, .97, .16),
			Vector3(5.46, 0, -2.06), Vector3(1.88, .22, .82))
		_panel(C.ID_BREAKER, BREAKER + Vector3(.35, 1.44, 0),
			Vector3(-5.39, 0, 1.56), Vector3(.19, 1.13, .94))
		_panel(C.ID_DOOR_TO_STREET_GATE, GATE + Vector3(.13, 1.52, 0),
			Vector3(-5.72, 0, -2.15), Vector3(.17, 2.92, 3.38))
		_panel(C.ID_DOOR_TO_STREET_HATCH, SERVICE_DOOR + Vector3(.19, 1.12, 0),
			Vector3(-5.73, 0, 3.63), Vector3(.16, 2.15, 1.23))
		_panel(C.ID_DOOR_EMERGENCY, EXIT + Vector3(0, 1.64, .19),
			Vector3(-.26, 0, -3.59), Vector3(1.42, 1.72, .16))
		# Stand the indicator on the lid, with the pick shell just outside
		# the shared island collider at both the front and right faces.
		_add_clue(C.ID_CRATE_09, CRATE_09 + Vector3.UP * 1.19,
			crate_approach, Vector3(1.15, 1.07, 1.17))
		var pick: CollisionShape3D = get_node(C.ID_CRATE_09).find_children("*", "CollisionShape3D", false, false)[0]
		pick.position.y = -.51
		set_available(C.ID_CRATE_09, false)

	func _panel(id: String, at: Vector3, approach: Vector3, extent: Vector3) -> void:
		_add_clue(id, at, approach, extent)
		var halo: MeshInstance3D = get_node(id + "/Indicator/Halo")
		halo.rotation = Vector3(0, PI / 2. if extent.x < extent.z else 0., 0)
		halo.position = halo.basis.z * .09

	func move_keeper(actor: Node3D, approach: Vector3) -> void:
		var npc: NpcController = _npcs[C.ID_STOREKEEPER]
		npc.home_yaw = actor.global_rotation.y
		var rig: Node3D = actor.get_node("Skeleton")
		rig.rotation.y = 0.
		npc.restore_facing()
		sync_npc(C.ID_STOREKEEPER, actor, approach)

	func get_spatial_anchors() -> Dictionary:
		return {"cooler": get_node(C.ID_COOLER).global_position, "hero": _hero}


func attach_services(dialogue: DialogueStore, sound: CornerAudio, interface: CornerHud) -> void:
	_routed = true
	store = dialogue
	audio = sound
	hud = interface


func _ready() -> void:
	hero.set_physics_process(false)
	hero.position = $Spawns/warehouse_from_gate.position
	hero.visual.rotation.y = PI / 2.
	hero.reset_physics_interpolation()
	hero.handle_umbrella_key = false
	hero.umbrella_toggled.connect(_fold_indoors)
	_fold_indoors(hero.is_umbrella_open())
	camera.follow_target = hero
	camera.set_view(hero.position + Vector3.UP * 1.35, 1., true)

	_bay = ReceivingBay.new()
	_bay.name = "ReceivingBay"
	add_child(_bay)
	_bay.construct()
	interaction = WarehouseInteraction.new()
	interaction.name = "WorldInteraction"
	add_child(interaction)
	interaction.bind(hero, camera, keeper, $Crate09Approach.position)
	interaction.set_ui_blocking(true)

	if not _routed:
		store = DialogueStore.new()
		store.state.enter_scene(C.SCENE_WAREHOUSE, "gate")
		audio = CornerAudio.new()
		audio.name = "CornerAudio"
		add_child(audio)
		audio.bind_state(store.state)
		hud = HUD.instantiate()
		add_child(hud)
		hud.setup(store, audio)

	var nav := region.navigation_mesh
	var map := region.get_navigation_map()
	for body: StaticBody3D in find_children("*", "StaticBody3D", true, false):
		body.add_to_group(nav.geometry_source_group_name)
	NavigationServer3D.map_set_cell_size(map, nav.cell_size)
	NavigationServer3D.map_set_cell_height(map, nav.cell_height)
	NavigationServer3D.region_set_use_async_iterations(region.get_rid(), false)
	_refresh_state()
	_bake_floor()
	for tick in 295:
		await get_tree().physics_frame
		if NavigationServer3D.map_get_iteration_id(map) > 0 and (
			NavigationServer3D.map_get_closest_point_owner(map, hero.position) == region.get_rid()
		):
			navigation_is_ready = true
			if not _routed:
				activate_room()
			navigation_ready.emit()
			return
	push_error("Warehouse floor failed to publish")


func _bake_floor() -> void:
	# Synchronous, once per change of post. Both the old and new footprints
	# come from the live capsule. Never publish rack or countertop polygons.
	region.bake_navigation_mesh(false)
	var nav := region.navigation_mesh
	var vertices := nav.vertices
	# Recast may also produce floors inside tall, hollow collision shells.
	# Keep only the edge-connected component under the gate marker. The
	# flat slab can be snapped to zero regardless of voxel quantisation.
	var faces: Array[PackedInt32Array] = []
	var edges: Dictionary[Vector2i, int] = {}
	var adjacent: Array[Array] = []
	var spawn: Vector3 = $Spawns/warehouse_from_gate.position
	var start := -1
	for index in nav.get_polygon_count():
		var face := nav.get_polygon(index)
		faces.append(face)
		adjacent.append([])
		for j in face.size():
			var a := face[j - 1]
			var b := face[j]
			var edge := Vector2i(mini(a, b), maxi(a, b))
			if edges.has(edge):
				adjacent[index].append(edges[edge])
				adjacent[edges[edge]].append(index)
			edges[edge] = index
			if j > 0 and j < face.size() - 1 and Geometry3D.segment_intersects_triangle(
				spawn + Vector3.UP, spawn + Vector3.DOWN, vertices[face[0]], vertices[b], vertices[face[j + 1]]
			) != null:
				start = index
	if start == -1:
		push_error("No walkable receiving bay floor")
		return
	var pending: Array[int] = [start]
	var seen := {start: true}
	var indices: Dictionary[int, int] = {}
	var floor_vertices := PackedVector3Array()
	nav.clear_polygons()
	while not pending.is_empty():
		var index: int = pending.pop_back()
		for other: int in adjacent[index]:
			if not seen.has(other):
				seen[other] = true
				pending.append(other)
		var face := faces[index]
		for j in face.size():
			var vertex := face[j]
			if not indices.has(vertex):
				indices[vertex] = floor_vertices.size()
				floor_vertices.append(vertices[vertex].slide(Vector3.UP))
			face[j] = indices[vertex]
		nav.add_polygon(face)
	nav.vertices = floor_vertices
	region.navigation_mesh = nav


func activate_room() -> void:
	_listener = AudioListener3D.new()
	_listener.position.y = WorldInteraction.EYE_HEIGHT
	hero.add_child(_listener)
	_listener.make_current()
	audio.set_scene_profile(C.SCENE_WAREHOUSE)
	audio.setup(get_spatial_anchors())
	audio.set_warehouse_blackout(breaker_tripped)
	hud.set_umbrella_state(false)
	interaction.handle_tab_key = not hud.handle_input
	hero.footstep.connect(audio.play_footstep)
	hud.highlight_toggled.connect(interaction.set_highlight_active)
	hud.modal_state_changed.connect(interaction.set_ui_blocking)
	hud.interaction_closed.connect(_closed)
	hud.clue_inspected.connect(interaction.mark_inspected)
	interaction.dispatch = dispatch_interaction
	interaction.highlight_changed.connect(_highlights)
	interaction.hover_changed.connect(_hovered)
	store.state_changed.connect(_refresh_state)
	_refresh_state()
	hero.set_physics_process(true)
	interaction.set_ui_blocking(_routed or hud.is_modal_open())


func deactivate_room() -> void:
	store.state_changed.disconnect(_refresh_state)
	hero.footstep.disconnect(audio.play_footstep)
	hud.highlight_toggled.disconnect(interaction.set_highlight_active)
	hud.modal_state_changed.disconnect(interaction.set_ui_blocking)
	hud.interaction_closed.disconnect(_closed)
	hud.clue_inspected.disconnect(interaction.mark_inspected)
	interaction.highlight_changed.disconnect(_highlights)
	interaction.hover_changed.disconnect(_hovered)
	interaction.set_ui_blocking(true)
	interaction.dispatch = Callable()
	interaction.end_interaction()
	_listener.clear_current()
	_listener.queue_free()
	_listener = null
	audio.setup({})
	hud.update_world_tags(false, [], "", "", Vector2.ZERO)


func _process(_delta: float) -> void:
	if _listener:
		_listener.global_rotation.y = camera.global_rotation.y


func _fold_indoors(open: bool) -> void:
	if open:
		hero.toggle_umbrella()


func get_spatial_anchors() -> Dictionary:
	return interaction.get_spatial_anchors()


func dispatch_interaction(id: String, _kind: String) -> C.InteractionResult:
	# Direct inspection has no router to complete a transition or release its lock.
	if not _routed and store.get_kind(id) == "door":
		return C.InteractionResult.DECLINED
	return WorldInteraction.validated_result(hud.open_interaction(id))


func _closed(_id: String) -> void:
	interaction.end_interaction()


func _highlights(_active: bool, targets: Array[Dictionary]) -> void:
	_tags = targets
	for tag in _tags:
		tag.kind = store.get_kind(tag.id)
	_update_tags()


func _hovered(id: String, _kind: String, pos: Vector2) -> void:
	_hover = id
	_screen = pos
	_update_tags()


func _update_tags() -> void:
	var kind := store.get_kind(_hover) if not _hover.is_empty() else ""
	hud.update_world_tags(interaction.highlight_active, _tags, _hover, kind, _screen)


func _refresh_state() -> void:
	apply_evening_state(store.state)


func apply_evening_state(state: EveningState) -> void:
	var night_two: bool = state.get("evening_id") == C.EVENING_2
	if _bay.crate.visible != night_two:
		_bay.cartons.visible = not night_two
		_bay.crate.visible = night_two
		_bay.hold.visible = night_two
		interaction.set_available(C.ID_CRATE_09, night_two)
	_bay.parcel.visible = not night_two and not (state.flag("has_insulin_box") or state.flag("has_clinic_receipt"))
	set_breaker_tripped(state.flag("warehouse_breaker_tripped"))


func set_breaker_tripped(tripped: bool) -> void:
	if tripped == breaker_tripped:
		return
	breaker_tripped = tripped
	if _flicker:
		_flicker.kill()
	_bay.backup.visible = tripped
	_bay.switch_lever.rotation.x = .52 if tripped else -.52
	_bay.finishes.recording.emission_enabled = not tripped
	_bay.finishes.recording.albedo_color = Color("301f23" if tripped else "d63632")
	if _listener:
		audio.set_warehouse_blackout(tripped)
	_set_power(0. if tripped else 1.)
	if not tripped and not (_routed and get_parent().get("reduced_motion") == true):
		_flicker = create_tween()
		_flicker.tween_interval(.07)
		_flicker.tween_method(_set_power, 1., .18, .045)
		_flicker.tween_method(_set_power, .18, 1., .14)

	# Movement is discrete in action time. If power changes with
	# the player standing at the destination, take the neighbouring station.
	var post := PANEL_POST if tripped else _home.origin
	var approach := PANEL_APPROACH if tripped else DUTY_APPROACH
	if hero.position.distance_to(post) < .78:
		var offset := Vector3.BACK * 1.72 if tripped else Vector3.LEFT * 2.58
		post += offset
		approach += offset
	keeper.position = post
	keeper.rotation.y = atan2(BREAKER.x - post.x, BREAKER.z - post.z) if tripped else _home.basis.get_euler().y
	keeper.reset_physics_interpolation()
	interaction.move_keeper(keeper, approach)
	if navigation_is_ready:
		_bake_floor()


func _set_power(power: float) -> void:
	_bay.mains.visible = power > 0.
	for lamp: Light3D in _bay.mains.get_children():
		lamp.light_energy = lamp.get_meta("rated") * power
	_bay.finishes.tubes.emission_energy_multiplier = 5.2 * power
	_bay.finishes.tubes.albedo_color = Color("485864").lerp(Color("d2faff"), power)
	$WorldEnvironment.environment.ambient_light_energy = lerpf(.17, .52, power)


# Reuse the street's world-space KitBash finishes and per-fixture MultiMeshes.
# Groups are local to the equipment. +Z is the working face of each module.
class ReceivingBay extends "res://scripts/fixtures.gd":
	var mains := Node3D.new()
	var backup := Node3D.new()
	var switch_lever: Node3D
	var parcel: Node3D
	var cartons: Node3D
	var crate: Node3D
	var hold: Node3D

	func construct() -> void:
		mains.name = "Fluorescents"
		backup.name = "EmergencyPower"
		add_child(mains)
		add_child(backup)
		backup.hide()
		_palette()
		_envelope()
		_rolling_gate()
		_door(SERVICE_DOOR, true)
		_door(EXIT, false)
		_breaker()
		_cold_chain()
		_manifest()
		_racking()
		_audit_transfer()
		_fluorescents()
		build()

	func _palette() -> void:
		finishes.lining = surface("porcelain", "869093", .87, .12)
		finishes.lining.uv1_scale = Vector3.ONE * .24
		finishes.dado = surface("enamel", "25424a", .66, .32)
		finishes.steel = surface("metal", "a6b1b5", .55, .55)
		finishes.shutter = surface("brass", "495962", .62, .5)
		finishes.lip = surface("iron", "343b43", .57, .41)
		finishes.orange = surface("red", "b2602e", .62, .3)
		finishes.yellow = surface("brass", "dda447", .67, .2)
		finishes.oak = surface("timber", "886544", .95, .04)
		finishes.frost = surface("brass", "bed3d9", .74, .35)
		finishes.frost.normal_scale = .34
		for i in 4:
			finishes["kraft%d" % i] = surface("porcelain", ["ab8154", "b79771", "8b6a49", "866140"][i], .95, 0)
			finishes["kraft%d" % i].uv1_scale = Vector3.ONE * .115
		finish("tape", "c8aa77", .47)
		finish("slip", "dfdcc8", .89)
		finish("toner", "1a2c36", .8)
		finish("crate", "325c62", .52)
		finish("rib", "45757c", .41)
		finish("tubes", "d2faff", .35, 0., 5.2)
		finish("recording", "d63632", .25)
		finishes.recording.emission_enabled = true
		finishes.recording.emission = Color("ff1c0c")
		finishes.recording.emission_energy_multiplier = 9.
		finish("emergency", "f71624", .23, 0., 6.)
		finish("green", "00935e", .39, 0., 1.14)
		finish("exit_ink", "d7ffe8", .3, 0., 2.3)
		finish("alarm", "ff2e1a", .28, 0., 4.1)
		finish("led", "6be5fd", .21, 0., 2.2)
		finish("glass", "85bac6", .22, .45)
		finishes.glass.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		finishes.glass.albedo_color.a = .17

	func _module(title: String, at: Vector3, yaw := 0.) -> Node3D:
		var g := group(at, yaw)
		g.name = title
		return g

	func _envelope() -> void:
		var slab := _module("LoadingApron", Vector3.ZERO)
		box(slab, "lip", Vector3(0, -.18, 0), Vector3(14, .35, 10))
		# The two cut walls have only a toe board. Their physics must end
		# at the same height so the near edge can't mask clicks.
		for edge in [-1., 1.]:
			var height := 3.7 if edge < 0 else .12
			solid(slab, Vector3(edge * 7.1, height * .5, 0), Vector3(.2, height, 10))
			solid(slab, Vector3(0, height * .5, edge * 5.1), Vector3(14, height, .2))
		for west in [false, true]:
			var span := 10. if west else 14.
			var wall := _module("West" if west else "North",
				Vector3(-7, 0, 0) if west else Vector3(0, 0, -5), 90. if west else 0.)
			box(wall, "lining", Vector3(0, 2.14, -.115), Vector3(span, 4.28, .23))
			box(wall, "dado", Vector3(0, .66, .016), Vector3(span, 1.32, .032))
			box(wall, "yellow", Vector3(0, 1.41, .011), Vector3(span, .044, .02))
			box(wall, "lip", Vector3(0, .12, .044), Vector3(span, .24, .085))
			for y in [3.51, 4.22]:
				box(wall, "lip", Vector3(0, y, .06), Vector3(span, .15, .26))
				box(wall, "metal", Vector3(0, y + .083, .06), Vector3(span + .04, .025, .32))
			for i in 3:
				var at := Vector3(0, 3.72 + .15 * i, .12)
				pole(wall, "metal" if i else "red", at, .048, span, Vector3(0, 0, 90))
				for j in int(span / 2.):
					pole(wall, "iron", at + Vector3.RIGHT * (1. + j * 2. - span / 2.), .062, .08, Vector3(0, 0, 90))
			for x in ([-4.83, -2.54, .02, 4.63] if west else [-6.78, -1.42, 1.03, 4.03, 6.84]):
				box(wall, "lip", Vector3(x, 2.14, .045), Vector3(.19, 4.28, .18))
				box(wall, "metal", Vector3(x, 2.14, .14), Vector3(.23, 4.28, .025))
				box(wall, "iron", Vector3(x, .27, .105), Vector3(.28, .54, .21))
				solid(wall, Vector3(x, 1.8, .105), Vector3(.28, 3.6, .21))
				for y in [.31, .45]:
					box(wall, "yellow", Vector3(x, y, .214), Vector3(.28, .058, .009))
		# Broken section at the south and east walls, below ankle level.
		for x in [-1., 1.]:
			box(slab, "iron", Vector3(x * 6.96, .02, 0), Vector3(.08, .045, 10))
		box(slab, "iron", Vector3(0, .02, 4.96), Vector3(14, .045, .08))
		for x in [-4.06, 3.85]:
			box(slab, "rubber", Vector3(x, .003, 1.95), Vector3(.21, .006, 5.27))
			for i in 88:
				box(slab, "metal", Vector3(x, .008, -.66 + i * .06), Vector3(.2, .009, .036))
			for side in [-.11, .11]:
				box(slab, "steel", Vector3(x + side, .005, 1.95), Vector3(.016, .012, 5.27))
		# Recessed load markings, readable from the open edge of the bay.
		var stencil := _module("BayMark", Vector3(-2.61, .004, -2.13))
		stencil.rotation_degrees.x = -90
		label(stencil, "04", Vector3.ZERO, .86, "yellow")

	func _rolling_gate() -> void:
		var gate := _module("ReceivingGate", GATE, 90.)
		solid(gate, Vector3(0, 1.64, .06), Vector3(3.75, 3.28, .12))
		box(gate, "shutter", Vector3(0, 1.58, .08), Vector3(3.55, 3.16, .08))
		for i in 26:
			var y := .12 + i * .118
			box(gate, "lip", Vector3(0, y, .124), Vector3(3.56, .018, .013))
			box(gate, "metal", Vector3(0, y + .016, .13), Vector3(3.56, .013, .018))
		for x in [-1.84, 1.84]:
			box(gate, "iron", Vector3(x, 1.58, .13), Vector3(.18, 3.16, .26))
			box(gate, "steel", Vector3(x, 1.58, .27), Vector3(.07, 3.16, .025))
			box(gate, "yellow", Vector3(x, .56, .306), Vector3(.2, 1.12, .21))
			for y in [.21, .49, .77, 1.05]:
				box(gate, "rubber", Vector3(x, y, .414), Vector3(.2, .115, .01))
			solid(gate, Vector3(x, 1.44, .21), Vector3(.2, 2.88, .42))
		box(gate, "metal", Vector3(0, 3.22, .18), Vector3(3.94, .36, .44))
		box(gate, "rubber", Vector3(0, .063, .138), Vector3(3.58, .125, .094))
		box(gate, "dado", Vector3(0, 1.88, .147), Vector3(3.46, .74, .018))
		label(gate, "HIDZU", Vector3(0, 1.88, .161), .55, "slip")
		for x in [-1.14, 1.14]:
			box(gate, "lip", Vector3(x, .52, .16), Vector3(.44, .11, .062))
			box(gate, "steel", Vector3(x, .5, .2), Vector3(.33, .05, .02))

	func _door(at: Vector3, service: bool) -> void:
		var g := _module("ServiceHatch" if service else "EmergencyExit", at, 90. if service else 0.)
		var w := 1.25 if service else 1.45
		var h := 2.22 if service else 2.44
		solid(g, Vector3(0, h * .5, .1), Vector3(w + .2, h, .2))
		box(g, "iron", Vector3(0, h * .5, .08), Vector3(w + .24, h + .14, .17))
		box(g, "metal" if service else "dado", Vector3(0, h * .5, .167), Vector3(w, h, .072))
		box(g, "steel", Vector3(0, .157, .209), Vector3(w - .06, .29, .012))
		for side in [-1., 1.]:
			box(g, "steel", Vector3(side * (w * .5 + .062), h * .5, .18), Vector3(.07, h + .17, .082))
			for y in [.45, 1.85]:
				pole(g, "lip", Vector3(-w * .5, y, .226), .042, .18)
		if service:
			for i in 6:
				box(g, "iron", Vector3(0, 1.48 + i * .049, .213), Vector3(.7, .027, .036))
			box(g, "lip", Vector3(.39, 1.02, .22), Vector3(.19, .45, .083))
			box(g, "led", Vector3(.39, 1.16, .267), Vector3(.123, .04, .01))
			box(g, "steel", Vector3(.31, .98, .305), Vector3(.26, .038, .05))
			for i in 2:
				box(g, "iron", Vector3(0, .5 + i * 1.51, .227), Vector3(w - .09, .084, .073))
		else:
			box(g, "iron", Vector3(0, 1.84, .213), Vector3(.52, .68, .055))
			box(g, "shutter", Vector3(0, 1.84, .246), Vector3(.42, .58, .017))
			box(g, "iron", Vector3(0, 1.06, .25), Vector3(1.23, .21, .095))
			box(g, "steel", Vector3(0, 1.06, .321), Vector3(1.12, .12, .068))
			box(g, "lip", Vector3(0, 2.76, .12), Vector3(1.19, .48, .24))
			box(g, "green", Vector3(0, 2.76, .245), Vector3(1.12, .405, .022))
			label(g, "EXIT", Vector3(0, 2.76, .267), .34, "exit_ink")
			light(g, Vector3(0, 2.52, .78), "38ffae", 1.27, 3.12)
			light(g, Vector3(0, .263, .62), "36f9a7", .44, 1.61)
			box(g, "green", Vector3(0, .046, .218), Vector3(1.37, .025, .016))

	func _breaker() -> void:
		var g := _module("BreakerPanel", BREAKER, 90.)
		solid(g, Vector3(0, 1.34, .18), Vector3(1.06, 2.68, .36))
		for x in [-.33, -.17, 0., .17, .33]:
			pole(g, "metal", Vector3(x, 2.76, .14), .044, 1.43)
			for y in [2.16, 2.72, 3.34]:
				pole(g, "lip", Vector3(x, y, .14), .055, .068)
		box(g, "iron", Vector3(0, 1.44, .17), Vector3(1.03, 1.36, .31))
		box(g, "steel", Vector3(0, 1.44, .328), Vector3(.98, 1.31, .054))
		box(g, "lip", Vector3(-.14, 1.42, .365), Vector3(.38, .72, .028))
		for i in 4:
			box(g, "iron", Vector3(.274, 1.14 + i * .097, .37), Vector3(.225, .047, .035))
		box(g, "yellow", Vector3(-.14, 1.91, .363), Vector3(.53, .113, .025))
		pole(g, "recording", Vector3(.29, 1.85, .385), .05, .05, Vector3(90, 0, 0))
		switch_lever = _module("Disconnect", g.to_global(Vector3(-.14, 1.42, .386)), 90.)
		switch_lever.rotation.x = -.52
		for x in [-.095, .095]:
			box(switch_lever, "iron", Vector3(x, 0, .088), Vector3(.046, .075, .19))
		pole(switch_lever, "red", Vector3(0, 0, .2), .052, .29, Vector3(0, 0, 90))

	func _cold_chain() -> void:
		var g := _module("ColdChain", COOLER)
		solid(g, Vector3(0, 1.24, 0), Vector3(2.17, 2.48, 1.34))
		box(g, "iron", Vector3(0, .1, 0), Vector3(2.04, .2, 1.16))
		box(g, "steel", Vector3(0, 1.31, -.265), Vector3(2.16, 2.34, .77))
		box(g, "dado", Vector3(0, 1.29, .126), Vector3(1.95, 1.69, .04))
		for y in [.31, 2.29]:
			box(g, "frost", Vector3(0, y, .373), Vector3(2.16, .37, .55))
		for side in [-1., 1.]:
			var x: float = side * 1.024
			box(g, "steel", Vector3(x, 1.31, .362), Vector3(.112, 2.31, .59))
			box(g, "led", Vector3(x * .929, 1.303, .45), Vector3(.018, 1.58, .048))
			box(g, "iron", Vector3(x * .95, 1.3, .618), Vector3(.048, 1.67, .06))
			for y in [.65, 1.91]:
				pole(g, "steel", Vector3(x, y, .671), .042, .18)
		for y in [.504, .928, 1.352, 1.776, 2.104]:
			box(g, "steel", Vector3(0, y, .347), Vector3(1.92, .034, .48))
			box(g, "frost", Vector3(0, y, .587), Vector3(1.92, .053, .026))
		for i in 12:
			if i in [3, 4, 5, 9]:
				continue
			var x := -.61 + .61 * (i % 3)
			var y := .676 + .424 * floorf(i / 3.)
			box(g, "rib", Vector3(x, y, .36), Vector3(.53, .25, .374))
			box(g, "crate", Vector3(x, y + .112, .36), Vector3(.554, .056, .393))
			box(g, "slip", Vector3(x + .105, y, .551), Vector3(.18, .076, .009))
			for k in 7:
				box(g, "toner", Vector3(x + .048 + .011 * k, y, .556), Vector3(.006, .042, .003))
		parcel = _module("Lot041", COOLER + Vector3(0, 1.116, .368))
		box(parcel, "slip", Vector3.ZERO, Vector3(.91, .33, .408))
		box(parcel, "cream", Vector3(0, .144, 0), Vector3(.924, .052, .42))
		box(parcel, "red", Vector3(-.317, 0, .011), Vector3(.077, .349, .412))
		label(parcel, "LOT 041", Vector3(.242, 0, .208), .093, "toner")
		box(g, "glass", Vector3(0, 1.3, .611), Vector3(1.89, 1.59, .018))
		for x in [-.052, .052]:
			box(g, "metal", Vector3(x, 1.298, .638), Vector3(.067, 1.61, .052))
			for y in [1.32, 1.73]:
				box(g, "iron", Vector3(x, y, .695), Vector3(.037, .042, .1))
			pole(g, "lip", Vector3(x, 1.525, .743), .022, .442)
		for i in 6:
			box(g, "lip", Vector3(-.19, .208 + i * .039, .653), Vector3(1.47, .018, .013))
		box(g, "iron", Vector3(.647, 2.296, .659), Vector3(.63, .244, .044))
		label(g, "4.1 °C", Vector3(.647, 2.296, .688), .142, "led")
		label(g, "041", Vector3(-.674, 2.296, .664), .288, "toner")
		box(g, "dado", Vector3(-.259, 2.296, .653), Vector3(.048, .331, .013))
		for y in [2.478, 2.521]:
			pole(g, "iron", Vector3(.771, y, .195), .119, .052)
		pole(g, "alarm", Vector3(.771, 2.62, .195), .086, .153)
		pole(g, "red", Vector3(.771, 2.705, .195), .091, .019)
		light(g, Vector3(.771, 2.73, .16), "ff210f", .24, 1.28)
		light(g, Vector3(0, 1.44, .39), "85eaff", .62, 2.17)
		light(g, Vector3(-.1, .29, 1.07), "5cdaff", .24, 1.91)
		# The recorder is bolted to the wall above the cabinet.
		# Center the bracket over the doors, clear of the 72° exit sightline.
		var mount := Vector3(-.06, 3.01, -.021)
		var camera := _module("InteriorCamera", COOLER + mount, -12.)
		var elbow := mount + Vector3.UP * .222
		wire(g, "iron", elbow + Vector3.FORWARD * .72, elbow, .052)
		pole(g, "metal", mount + Vector3.UP * .112, .054, .224)
		camera.rotation.x = .42
		box(camera, "steel", Vector3.ZERO, Vector3(.294, .23, .548))
		box(camera, "frost", Vector3(0, .119, .044), Vector3(.343, .036, .627))
		box(camera, "rubber", Vector3(0, 0, .28), Vector3(.246, .2, .03))
		pole(camera, "iron", Vector3(0, 0, .302), .072, .08, Vector3(90, 0, 0))
		pole(camera, "crate", Vector3(0, 0, .346), .047, .013, Vector3(90, 0, 0))
		pole(camera, "recording", Vector3(.093, -.06, .303), .022, .02, Vector3(90, 0, 0))
		box(camera, "recording", Vector3(.15, -.023, .16), Vector3(.01, .034, .076))

	func _manifest() -> void:
		var g := _module("ColdIronDesk", DESK)
		solid(g, Vector3(0, .465, 0), Vector3(2.34, .93, 1.12))
		box(g, "iron", Vector3(0, .817, 0), Vector3(2.26, .12, 1.035))
		box(g, "steel", Vector3(0, .895, 0), Vector3(2.34, .058, 1.12))
		box(g, "dado", Vector3(0, .878, 0), Vector3(2.35, .033, 1.129))
		for x in [-1.063, 1.063]:
			for z in [-.451, .451]:
				box(g, "metal", Vector3(x, .41, z), Vector3(.082, .82, .082))
				box(g, "rubber", Vector3(x, .05, z), Vector3(.1, .1, .1))
		for i in 3:
			var y := .18 + .23 * i
			box(g, "dado", Vector3(.704, y, .02), Vector3(.593, .223, .94))
			box(g, "steel", Vector3(.704, y + .04, .506), Vector3(.209, .035, .043))
		var board := _module("Manifest", DESK + Vector3(-.16, .932, .16), -13.)
		box(board, "oak", Vector3.ZERO, Vector3(.369, .016, .497))
		box(board, "slip", Vector3(0, .012, 0), Vector3(.331, .009, .46))
		box(board, "metal", Vector3(0, .024, -.209), Vector3(.167, .018, .059))
		box(board, "dado", Vector3(-.051, .017, -.131), Vector3(.174, .002, .037))
		for i in 11:
			box(board, "toner", Vector3(-.008, .017, -.094 + .016 * i), Vector3(.271, .002, .003))
		var stamp := _module("Stamp", board.to_global(Vector3(0, .021, .133)), -4.)
		stamp.rotation.x = -PI / 2.
		label(stamp, "COLD IRON", Vector3.ZERO, .047, "red")
		for edge in [-.033, .033]:
			box(stamp, "red", Vector3(0, edge, .002), Vector3(.281, .004, .003))
		for i in 22:
			var angle := TAU * float(i) / 24.
			var ring := Vector3(cos(angle), 0, sin(angle)) * .05
			box(board, "oak", Vector3(.09, .019, -.063) + ring, Vector3(.004, .002, .014), Vector3(0, -rad_to_deg(angle), 0))
		for i in 4:
			var x := .437 + i * .093
			box(g, "slip", Vector3(x, .926 + .004 * i, .059), Vector3(.236, .004, .371), Vector3(0, -17 + 9 * i, 0))
			box(g, "red", Vector3(x - .062, .928 + .004 * i, .061), Vector3(.014, .002, .237))
			if i == 3:
				for row in 9:
					box(g, "toner", Vector3(x + .018, .941, -.04 + row * .027), Vector3(.104, .002, .004))
		pole(g, "iron", Vector3(.84, .999, -.237), .075, .15)
		pole(g, "oak", Vector3(.84, 1.076, -.237), .066, .002)
		pole(g, "lip", Vector3(-.85, .956, -.26), .154, .065)
		var hinge := Vector3(-.964, 1.492, -.34)
		var shade := Vector3(-.462, 1.555, -.09)
		for d in [-.021, .021]:
			wire(g, "iron", Vector3(-.85, .99, -.26 + d), hinge + Vector3.BACK * d, .013)
			wire(g, "iron", hinge + Vector3.BACK * d, shade + Vector3.BACK * d, .013)
		pole(g, "brass", hinge, .044, .093, Vector3(90, 0, 0))
		for i in 7:
			pole(g, "dado", shade - Vector3.UP * .024 * i, .075 + .015 * i, .026)
		pole(g, "lamp", shade + Vector3.DOWN * .164, .147, .017)
		light(g, shade + Vector3.DOWN * .204, "ffbc72", .92, 1.73)
		var ledger := _module("Dispatch", Vector3(5.52, 0, -4.92))
		box(ledger, "iron", Vector3(0, 1.71, .06), Vector3(2.13, 1.24, .12))
		box(ledger, "oak", Vector3(0, 1.71, .127), Vector3(2.018, 1.138, .023))
		for i in 6:
			var x := -.788 + .306 * i
			var y := 1.94 - .065 * (i % 3)
			box(ledger, "slip", Vector3(x, y, .145), Vector3(.277, .403, .01), Vector3(0, 0, 5 - i * 2))
			box(ledger, "red", Vector3(x, y + .184, .155), Vector3(.04, .031, .016))
			for j in 6:
				box(ledger, "toner", Vector3(x, y + .1 - j * .042, .152), Vector3(rng.randf_range(.119, .221), .005, .004))
			box(ledger, "dado", Vector3(x - .037, y + .133, .152), Vector3(.117, .026, .004))
			for bar in 10:
				box(ledger, "toner", Vector3(x + .008 * bar, y - .154, .152), Vector3(rng.randf_range(.002, .006), .029, .004))
		box(ledger, "dado", Vector3(0, 2.64, .04), Vector3(2.074, .436, .078))
		label(ledger, "HIDZU   /   04", Vector3(0, 2.64, .084), .26, "slip")

	func _racking() -> void:
		var g := _module("PalletRacking", Vector3(-4.091, 0, -4.319))
		solid(g, Vector3(0, 1.63, 0), Vector3(4.85, 3.26, 1.3))
		for x in [-2.36, 0., 2.36]:
			for z in [-.58, .58]:
				box(g, "dado", Vector3(x, 1.63, z), Vector3(.105, 3.26, .105))
				box(g, "yellow", Vector3(x, .16, z), Vector3(.125, .32, .125))
			for i in 3:
				wire(g, "metal", Vector3(x, .16 + i, -.56), Vector3(x, 1.16 + i, .56), .021)
				wire(g, "metal", Vector3(x, .16 + i, .56), Vector3(x, 1.16 + i, -.56), .021)
		for level in 3:
			var y := .15 + 1.03 * level
			box(g, "metal", Vector3(0, y - .06, 0), Vector3(4.76, .07, 1.12))
			box(g, "orange", Vector3(0, y - .06, .573), Vector3(4.81, .131, .117))
			for col in 4:
				var x := -1.75 + 1.164 * col
				var at := Vector3(x, y, 0)
				_pallet(g, at)
				box(g, "slip", at + Vector3(0, -.063, .635), Vector3(.296, .077, .012))
				for k in 6:
					box(g, "toner", at + Vector3(.016 * k, -.063, .643), Vector3(.008, .053, .004))
				if (level + col) % 3 == 0:
					_bins(g, at + Vector3.UP * .143, 2)
				else:
					_cartons(g, at + Vector3.UP * .143, 1 if level == 2 and col == 3 else 2)
		# A waist-high picking island leaves a line of sight to the three exits.
		var island := _module("Outbound", OUTBOUND)
		for x in [-1.17, 0.]:
			var at: Vector3 = Vector3.RIGHT * x
			_pallet(island, at)
			if x < 0:
				_bins(island, at + Vector3.UP * .143, 2)
			else:
				_cartons(island, at + Vector3.UP * .143, 3)
		# Only the load on the east pallet changes. The deck, two neighbours
		# and the single continuous collision hull stay in place both nights.
		_pallet(island, EAST_PALLET)
		cartons = _module("OutboundCartons", OUTBOUND)
		_cartons(cartons, EAST_PALLET + Vector3.UP * .143, 2)
		solid(island, Vector3(0, .591, 0), Vector3(3.47, 1.182, 1.142))
		var returns := _module("Returns", Vector3(5.884, 0, 2.687), 90.)
		for x in [-.59, .59]:
			var at: Vector3 = Vector3.RIGHT * x
			_pallet(returns, at)
			_bins(returns, at + Vector3.UP * .143, 3 if x > 0 else 1)
		solid(returns, Vector3(0, .608, 0), Vector3(2.32, 1.216, 1.14))

	func _audit_transfer() -> void:
		finish("hold", "ffc254", .48, .05, .75)
		finish("seal", "74dae4", .36, .12, .58)
		finish("stencil", "deebe6", .65, .0, .36)
		hold = _module("AuditHold", COOLER + Vector3(0, 1.937, .661))
		hold.hide()
		box(hold, "lip", Vector3.ZERO, Vector3(1.78, .263, .049))
		box(hold, "hold", Vector3(0, 0, .027), Vector3(1.735, .229, .01))
		label(hold, "AUDIT HOLD · 2 SIG", Vector3(0, .003, .04), .145, "toner")
		for side in [-1., 1.]:
			for i in 3:
				box(hold, "toner", Vector3(side * (.73 + .047 * i), 0, .035),
					Vector3(.023, .188, .005), Vector3(0, 0, -19))

		crate = _module("Crate09", CRATE_09)
		crate.hide()
		box(crate, "shutter", Vector3(0, .575, 0), Vector3(1.012, .855, 1.014))
		box(crate, "rubber", Vector3(0, 1.008, 0), Vector3(1.041, .041, 1.041))
		box(crate, "lip", Vector3(0, 1.087, 0), Vector3(1.045, .12, 1.045))
		for y in [.18, .965, 1.118]:
			box(crate, "steel", Vector3(0, y, 0), Vector3(1.068, .059, 1.068))
		for side in [-1., 1.]:
			for end in [-1., 1.]:
				var corner := Vector3(side * .493, 0, end * .493)
				box(crate, "metal", corner + Vector3.UP * .66, Vector3(.094, 1.031, .094))
				for y in [.215, 1.101]:
					box(crate, "steel", corner + Vector3.UP * y, Vector3(.128, .134, .128))
				for y in [.273, .912, 1.106]:
					pole(crate, "iron", Vector3(.49 * side, y, .559 * end), .016, .009, Vector3(90, 0, 0))
			box(crate, "lip", Vector3(side * .51, .688, 0), Vector3(.038, .179, .482))
			box(crate, "steel", Vector3(side * .538, .714, 0), Vector3(.04, .053, .355))
			for i in 5:
				box(crate, "metal", Vector3(side * .512, .406, (i - 2) * .153), Vector3(.038, .308, .047))
			# Tamper strips span the seam, one per lock. Carry each colour
			# over the lid so both signatures read from the overhead camera.
			var x: float = side * .312
			var strip := "hold" if side < 0 else "seal"
			box(crate, "lip", Vector3(x, .92, .528), Vector3(.167, .408, .054))
			box(crate, "steel", Vector3(x, .977, .551), Vector3(.128, .117, .018))
			box(crate, strip, Vector3(x, .95, .562), Vector3(.09, .397, .01))
			box(crate, strip, Vector3(x, 1.154, .408), Vector3(.09, .013, .316))
			label(crate, "1" if side < 0 else "2", Vector3(x, .861, .571), .101, "toner")
		var lid := _module("ColdIronStencil", CRATE_09 + Vector3.UP * 1.156)
		lid.reparent(crate)
		lid.rotation.x = -PI / 2.
		label(lid, "COLD IRON / 09", Vector3.ZERO, .111, "stencil")
		for y in [-.144, .144]:
			box(lid, "steel", Vector3(0, y, 0), Vector3(.886, .016, .012))
		box(crate, "lip", Vector3(0, .495, .51), Vector3(.882, .261, .021))
		label(crate, "COLD IRON / 09", Vector3(0, .504, .529), .099, "stencil")

	func _pallet(g: Node3D, at: Vector3) -> void:
		for x in [-.47, 0., .47]:
			box(g, "oak", at + Vector3(x, .059, 0), Vector3(.117, .118, 1.076))
		for i in 6:
			box(g, "oak", at + Vector3(0, .13, -.47 + i * .188), Vector3(1.09, .026, .14))

	func _bins(g: Node3D, at: Vector3, rows: int) -> void:
		for row in rows:
			var center := at + Vector3.UP * (.179 + .358 * row)
			box(g, "crate", center, Vector3(.947, .338, .82))
			box(g, "crate", center + Vector3.UP * .17, Vector3(.918, .018, .809))
			for k in 5:
				box(g, "dado", center + Vector3(-.326 + k * .164, .181, 0), Vector3(.028, .006, .662))
			box(g, "rib", center + Vector3.UP * .142, Vector3(1.014, .058, .909))
			for i in 7:
				box(g, "rib", center + Vector3(-.447 + .149 * i, -.017, 0), Vector3(.024, .274, .872))
			for x in [-.475, .475]:
				box(g, "rubber", center + Vector3(x, .028, 0), Vector3(.013, .073, .249))
			box(g, "slip", center + Vector3(.178, .004, .442), Vector3(.258, .12, .009))
			box(g, "toner", center + Vector3(.158, .009, .45), Vector3(.116, .039, .01))

	func _cartons(g: Node3D, at: Vector3, rows: int) -> void:
		for row in rows:
			for x in [-.266, .266]:
				for z in [-.253, .253]:
					var center := at + Vector3(x, .172 + row * .345, z)
					box(g, "kraft%d" % rng.randi_range(0, 3), center, Vector3(.515, .344, .486))
					box(g, "tape", center, Vector3(.059, .347, .488))
					if z > 0:
						box(g, "slip", center + Vector3(.126, .037, .244), Vector3(.153, .099, .005))
						for i in 7:
							box(g, "toner", center + Vector3(.074 + .014 * i, .049, .248), Vector3(.005, .044, .003))

	func _fluorescents() -> void:
		# Support arms project only a metre into the cutaway. Nothing hangs
		# between an interaction and the three playable camera angles.
		for x in [-4.02, -.36, 2.65, 5.57]:
			_strip(Vector3(x, 3.73, -4.06), 0.)
		for z in [-2.15, 1.16, 3.65]:
			_strip(Vector3(-6.14, 3.73, z), 90.)
		downlight(mains, Vector3(-4.97, 3.63, -.8), Vector3(-4.27, 0, .14), "c2eaff", 14., 65.)
		downlight(mains, Vector3(2.61, 3.74, -2.), Vector3(2.2, 0, -.57), "cbf6ff", 14., 64.)
		light(mains, Vector3(-2.87, 2.85, -2.95), "a8e8f4", 5.7, 5.6)
		light(mains, Vector3(5.32, 3.08, -2.32), "cdf1ff", 4.7, 4.52)
		light(mains, Vector3(-5.96, 2.93, 3.22), "b1dcff", 3.7, 3.24)
		for lamp: Light3D in mains.get_children():
			lamp.light_specular = .39 if lamp is SpotLight3D else .065
			lamp.set_meta("rated", lamp.light_energy)
		for p in [Vector3(-6.43, 2.94, .46), Vector3(.73, 2.94, -4.41), Vector3(6.41, 2.94, -4.41)]:
			var bracket := Vector3.LEFT if p.x < 0 else Vector3.FORWARD
			wire(backup, "iron", p, p + bracket * .59, .044)
			pole(backup, "lip", p, .17, .086)
			pole(backup, "emergency", p + Vector3.DOWN * .12, .118, .177)
			var red := light(backup, p + Vector3.DOWN * .36, "ff1426", 3.65, 5.73)
			red.light_specular = .32
		downlight(backup, Vector3(-5.35, 3.42, 1.8), Vector3(-4.2, 0, -.2), "ff2737", 7.5, 58.)

	func _strip(at: Vector3, yaw: float) -> void:
		var g := _module("Strip", at, yaw)
		for x in [-.79, .79]:
			box(g, "lip", Vector3(x, .162, -.34), Vector3(.041, .049, .94))
			pole(g, "metal", Vector3(x, .091, 0), .017, .146)
		box(g, "iron", Vector3(0, .024, 0), Vector3(1.97, .108, .259))
		for z in [-.105, .105]:
			pole(g, "tubes", Vector3(0, -.061, z), .041, 1.888, Vector3(0, 0, 90))
			for x in [-.948, .948]:
				box(g, "steel", Vector3(x, -.028, z), Vector3(.084, .156, .126))
