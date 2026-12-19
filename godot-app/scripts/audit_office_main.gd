extends Node3D
## HIDZU's public audit counter. The store owns every charge and choice.
## The room reflects the visit, including Sato's post and the night lock.

signal navigation_ready
signal transition_requested(target_scene: String, spawn_marker: String)

const C = preload("res://scripts/evening_contracts.gd")
const Player = preload("res://scripts/player_controller.gd")
const IsoCamera = preload("res://scripts/iso_camera.gd")
const HUD = preload("res://ui/corner_hud.tscn")
const DESK := Vector3(.56, 0, -.22)
const DESK_HEIGHT := .88
const SAFE := DESK + Vector3(-1.04, DESK_HEIGHT, .08)
const LEDGER := DESK + Vector3(.94, DESK_HEIGHT, .16)
const EXIT := Vector3(-4.5, 0, 2.37)
const PANEL := Vector3(-4.5, 0, .78)
const WINDOW := Vector3(-4.46, 1.73, -1.73)
const LOBBY_POST := Vector3(-3.65, 0, -.04)
const LOBBY_ALTERNATE := Vector3(-2.51, 0, -1.18)
const TALK_DESK := DESK + Vector3(-.18, 0, 1.2)
const TALK_LOBBY := Vector3(-2.54, 0, -.16)
const MIN_SEPARATION := .80

enum Post { DESK_DUTY, INTERCOM, AWAY }

@onready var hero: Player = $Cast/Hero
@onready var auditor: Node3D = $Cast/Auditor
@onready var camera: IsoCamera = $Camera
@onready var region: NavigationRegion3D = $NavigationRegion3D
@onready var _desk_post: Transform3D = auditor.transform
@onready var _focus: Marker3D = $Focus
@onready var _span: float = camera.size

var store: DialogueStore
var audio: CornerAudio
var hud: CornerHud
var interaction: AuditInteraction
var navigation_is_ready := false
var _initial_yaw := IsoCamera.HOME_YAW
var camera_yaw: float:
	set(value):
		var yaw := clampf(value, IsoCamera.HOME_YAW - 24., IsoCamera.HOME_YAW + 24.)
		if camera:
			camera._target_yaw = yaw
			camera.set_view(camera._target, camera._target_zoom, true)
		else:
			_initial_yaw = yaw
	get:
		return camera._target_yaw if camera else _initial_yaw

var _routed := false
var _post := -1
var _office: Office
var _listener: AudioListener3D
var _tags: Array[Dictionary] = []
var _hover := ""
var _screen := Vector2.ZERO
var _buzzed := false
var _took_slip := false


class AuditInteraction extends WorldInteraction:
	func bind(player: Player, lens: IsoCamera, actor: Node3D) -> void:
		_hero = player
		_camera = lens
		_pointer = get_viewport().get_mouse_position()
		process_priority = lens.process_priority + 1
		player.interaction_pick = _pick_click
		player.arrived_at_target.connect(_on_arrival)
		_add_npc(C.ID_AUDITOR, actor, TALK_DESK)
		_panel(C.ID_DOOR_AUDIT_TO_STREET, EXIT + Vector3(.21, 1.23, 0),
			Vector3(-3.29, 0, 2.50), Vector3(.17, 2.28, 1.31))
		_panel(C.ID_AUDIT_INTERCOM, PANEL + Vector3(.195, 1.37, 0),
			Vector3(-3.14, 0, 1.13), Vector3(.15, .66, .43))
		_add_clue(C.ID_STAMP_SAFE, SAFE + Vector3.UP * .255,
			DESK + Vector3(-1.21, 0, 1.22), Vector3(.83, .51, .65))
		_add_clue(C.ID_AUDIT_LEDGER, LEDGER + Vector3.UP * .092,
			DESK + Vector3(.81, 0, 1.26), Vector3(.87, .18, .56))
		var safe_ring: MeshInstance3D = get_node(C.ID_STAMP_SAFE + "/Indicator/Halo")
		safe_ring.position.y = .248

	func _panel(id: String, at: Vector3, approach: Vector3, size: Vector3) -> void:
		_add_clue(id, at, approach, size)
		var ring: MeshInstance3D = get_node(id + "/Indicator/Halo")
		ring.rotation.y = PI / 2.
		ring.position.x = size.x * .5

	func post_auditor(actor: Node3D, at: Transform3D, approach: Vector3) -> void:
		actor.transform = at
		actor.get_node("Skeleton").rotation.y = 0.
		actor.reset_physics_interpolation()
		var npc: NpcController = _npcs[C.ID_AUDITOR]
		npc.home_yaw = actor.global_rotation.y
		npc.set_on_shift(actor, true)
		npc.restore_facing()
		sync_npc(C.ID_AUDITOR, actor, approach)

	func get_spatial_anchors() -> Dictionary:
		return {"hero": _hero, "window": WINDOW,
			"intercom": get_node(C.ID_AUDIT_INTERCOM).global_position,
			"safe": get_node(C.ID_STAMP_SAFE).global_position}


## SceneRouter uses (store, audio, hud). A direct host may also pass
## (state, store, hud, audio). Both must share the same run.
func attach_services(state_or_store: RefCounted, store_or_audio: Object, interface: CornerHud,
		sound: CornerAudio = null) -> void:
	if state_or_store is EveningState:
		store = store_or_audio as DialogueStore
		assert(store.state == state_or_store, "Audit room and store must share one EveningState")
		audio = sound
	else:
		store = state_or_store as DialogueStore
		audio = store_or_audio as CornerAudio
	hud = interface
	_routed = true


func spawn_at(marker: String = C.SPAWN_AUDIT_ENTRY) -> bool:
	if marker != C.SPAWN_AUDIT_ENTRY:
		return false
	var entry: Marker3D = $Spawns/audit_entry
	hero.stop_movement()
	hero.position = entry.position
	hero.visual.rotation.y = entry.rotation.y
	hero.reset_physics_interpolation()
	_fold_indoors(hero.is_umbrella_open())
	return true


func _ready() -> void:
	hero.set_physics_process(false)
	# All walking surfaces here are coplanar. Constrain the root to the
	# slab and separate the full capsule from Jolt's floor recovery margin.
	hero.axis_lock_linear_y = true
	hero.get_node("CollisionShape3D").position.y += 2. * hero.safe_margin
	hero.handle_umbrella_key = false
	hero.umbrella_toggled.connect(_fold_indoors)
	spawn_at()
	_focus.position = camera.home - Vector3.UP * 1.35
	camera.follow_target = _focus
	camera._target_yaw = _initial_yaw
	camera.set_view(camera.home, 1., true)
	# The shared spring dollies for perspective views. In an orthographic
	# view the same zoom must change the vertical span instead.
	camera.process_priority = process_priority - 1
	_office = Office.new()
	_office.name = "AuditOffice"
	add_child(_office)
	_office.construct()
	interaction = AuditInteraction.new()
	interaction.name = "WorldInteraction"
	add_child(interaction)
	interaction.bind(hero, camera, auditor)
	interaction.set_ui_blocking(true)

	if not _routed:
		store = Evening2Store.new()
		store.state.enter_scene(C.SCENE_AUDIT_OFFICE)
		store.state.spend(C.TIME_BAN_CLOSE - C.TIME_START)
		audio = CornerAudio.new()
		audio.name = "CornerAudio"
		add_child(audio)
		audio.bind_state(store.state)
		hud = HUD.instantiate()
		add_child(hud)
		hud.setup(store, audio, store.state)

	var nav := region.navigation_mesh
	var map := region.get_navigation_map()
	for body: StaticBody3D in _office.find_children("*", "StaticBody3D", true, false):
		body.add_to_group(nav.geometry_source_group_name)
	# Carved outlines bypass Recast's wall erosion. Leave room for both
	# physical capsules and the turn onto the next waypoint.
	var clearance: NavigationObstacle3D = $Cast/Auditor/Clearance
	var outline := PackedVector3Array()
	for i in 16:
		outline.append(Vector3.RIGHT.rotated(Vector3.UP, -TAU * i / 16.) * (clearance.radius + nav.agent_radius))
	clearance.vertices = outline
	NavigationServer3D.map_set_cell_size(map, nav.cell_size)
	NavigationServer3D.map_set_cell_height(map, nav.cell_height)
	NavigationServer3D.region_set_use_async_iterations(region.get_rid(), false)
	apply_evening_state(store.state)
	for tick in 295:
		await get_tree().physics_frame
		if NavigationServer3D.map_get_iteration_id(map) > 0 and (
				NavigationServer3D.map_get_closest_point_owner(map, hero.position) == region.get_rid()):
			navigation_is_ready = true
			if not _routed:
				activate_room()
			navigation_ready.emit()
			return
	push_error("Audit Office floor failed to publish")


func _bake_floor() -> void:
	region.bake_navigation_mesh(false)
	# Only the lowest layer is the slab. Project it back to y=0 to remove
	# Recast's voxel lift and discard the counter and filing cabinet tops.
	var nav := region.navigation_mesh
	var vertices := nav.vertices
	var floor_y := INF
	for vertex in vertices:
		floor_y = minf(floor_y, vertex.y)
	var indices: Dictionary[int, int] = {}
	var floor_vertices := PackedVector3Array()
	var faces: Array[PackedInt32Array] = []
	for i in nav.get_polygon_count():
		var face := nav.get_polygon(i)
		if vertices[face[0]].y > floor_y + nav.cell_height * .5:
			continue
		for j in face.size():
			var index := face[j]
			if not indices.has(index):
				indices[index] = floor_vertices.size()
				floor_vertices.append(vertices[index].slide(Vector3.UP))
			face[j] = indices[index]
		faces.append(face)
	nav.clear_polygons()
	nav.vertices = floor_vertices
	for face in faces:
		nav.add_polygon(face)
	region.navigation_mesh = nav


func activate_room() -> void:
	if _listener:
		return
	camera.set_view(camera.home, 1., true)
	_office.rain.set_shader_parameter("moving", not (_routed and get_parent().get("reduced_motion") == true))
	_listener = AudioListener3D.new()
	_listener.position.y = WorldInteraction.EYE_HEIGHT
	hero.add_child(_listener)
	_listener.make_current()
	audio.set_scene_profile(C.SCENE_AUDIT_OFFICE)
	audio.setup(get_spatial_anchors())
	hud.set_umbrella_state(false)
	interaction.handle_tab_key = not hud.handle_input
	hero.footstep.connect(audio.play_footstep)
	hud.highlight_toggled.connect(interaction.set_highlight_active)
	hud.modal_state_changed.connect(interaction.set_ui_blocking)
	hud.interaction_closed.connect(_closed)
	hud.transition_requested.connect(_forward_transition)
	interaction.dispatch = dispatch_interaction
	interaction.highlight_changed.connect(_highlights)
	interaction.hover_changed.connect(_hovered)
	store.state.clock_changed.connect(_clock_changed)
	store.state.state_changed.connect(_refresh_state)
	store.state.audit_office_closed_changed.connect(_refresh_state)
	store.action_completed.connect(_action_completed)
	_buzzed = store.state.flag("audit_intercom_tripped")
	_took_slip = store.state.flag("has_prestamped_slip")
	_refresh_state()
	hero.set_physics_process(true)
	interaction.set_ui_blocking(_routed or hud.is_modal_open())


func deactivate_room() -> void:
	if not _listener:
		return
	store.action_completed.disconnect(_action_completed)
	store.state.clock_changed.disconnect(_clock_changed)
	store.state.state_changed.disconnect(_refresh_state)
	store.state.audit_office_closed_changed.disconnect(_refresh_state)
	hero.footstep.disconnect(audio.play_footstep)
	hud.highlight_toggled.disconnect(interaction.set_highlight_active)
	hud.modal_state_changed.disconnect(interaction.set_ui_blocking)
	hud.interaction_closed.disconnect(_closed)
	hud.transition_requested.disconnect(_forward_transition)
	interaction.set_ui_blocking(true)
	interaction.end_interaction()
	interaction.dispatch = Callable()
	interaction.highlight_changed.disconnect(_highlights)
	interaction.hover_changed.disconnect(_hovered)
	hero.set_physics_process(false)
	_listener.clear_current()
	_listener.queue_free()
	_listener = null
	audio.setup({})
	hud.update_world_tags(false, [], "", "", Vector2.ZERO)


func _process(_delta: float) -> void:
	var center := camera.home - Vector3.UP * 1.35
	_focus.position = center.lerp(hero.get_global_transform_interpolated().origin, smoothstep(1., 1.76, camera._zoom))
	camera.size = _span / camera._zoom
	if _listener:
		_listener.global_rotation.y = camera.global_rotation.y


func _fold_indoors(open: bool) -> void:
	if open:
		hero.toggle_umbrella()


func get_spatial_anchors() -> Dictionary:
	return interaction.get_spatial_anchors()


func dispatch_interaction(id: String, _kind: String) -> C.InteractionResult:
	# A directly launched single room has no router to clear a transition.
	# Leave its simulation and controls intact if nobody can take the exit.
	if not _routed and id == C.ID_DOOR_AUDIT_TO_STREET and not transition_requested.has_connections():
		return C.InteractionResult.DECLINED
	return WorldInteraction.validated_result(hud.open_interaction(id))


func _forward_transition(scene: String, marker: String) -> void:
	# The router already listens to the HUD. This signal is for other hosts.
	transition_requested.emit(scene, marker)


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


func _action_completed(id: String) -> void:
	# Only committed actions produce sound. A restored visit, a menu open,
	# cancel, declined action or duplicate room refresh must stay silent.
	var tripped := store.state.flag("audit_intercom_tripped")
	var taken := store.state.flag("has_prestamped_slip")
	if id == C.ID_AUDIT_INTERCOM and tripped and not _buzzed and audio.has_method("play_intercom_chime"):
		audio.play_intercom_chime()
	if id == C.ID_STAMP_SAFE and taken and not _took_slip and audio.has_method("play_stamp_click"):
		audio.play_stamp_click()
	_buzzed = tripped
	_took_slip = taken


func _clock_changed(_minutes: int) -> void:
	_refresh_state()


func _refresh_state() -> void:
	if store.state.current_scene == C.SCENE_AUDIT_OFFICE:
		apply_evening_state(store.state)
		if _hover != "" or interaction.highlight_active:
			_update_tags()


func apply_evening_state(state: EveningState) -> void:
	var closed := not state.is_audit_office_open() or state.flag("audit_office_closed")
	var distracted := state.flag("audit_intercom_tripped")
	var post := Post.AWAY if closed else (Post.INTERCOM if distracted else Post.DESK_DUTY)
	_office.set_clock(state.clock_minutes)
	_office.set_access(closed, distracted, state.flag("has_prestamped_slip"), state.flag("aud07_discovered"))
	interaction.get_node(C.ID_STAMP_SAFE).set_inspected(state.flag("has_prestamped_slip"))
	interaction.get_node(C.ID_AUDIT_LEDGER).set_inspected(state.flag("inspected_audit_ledger"))
	if post == _post:
		return
	_post = post
	if closed:
		interaction.set_npc_on_shift(C.ID_AUDITOR, auditor, false)
	else:
		_station_auditor(distracted)
	_bake_floor()


func _station_auditor(distracted: bool) -> void:
	# Visits can resume with the hero in the new post. Use the other end
	# of the same counter or the second listening position, never move Hero.
	var at := _desk_post
	var approach := TALK_DESK
	if distracted:
		at.origin = LOBBY_POST
		approach = TALK_LOBBY
		if hero.position.distance_to(at.origin) < MIN_SEPARATION:
			at.origin = LOBBY_ALTERNATE
			approach = at.origin + Vector3(.08, 0, 1.1)
		var toward := PANEL - at.origin
		at.basis = Basis(Vector3.UP, atan2(toward.x, toward.z))
	elif hero.position.distance_to(at.origin) < MIN_SEPARATION:
		var offset := 1.04 if hero.position.x < at.origin.x else -1.04
		at.origin.x += offset
		approach.x += offset
	interaction.post_auditor(auditor, at, approach)


# The west wall faces the rain. The long counter separates the public
# waiting area from the stamped stock and the row of civil records.
class Office extends "res://scripts/fixtures.gd":
	var rain := ShaderMaterial.new()
	var mains := Node3D.new()
	var lamp_lights := Node3D.new()
	var safe_shutter: Node3D
	var ledger_shutter: Node3D
	var slip: Node3D
	var trace: Node3D
	var hour_hand: Node3D
	var minute_hand: Node3D

	func construct() -> void:
		mains.name = "Fluorescents"
		add_child(mains)
		_palette()
		_shell()
		_street_window()
		_exit_door()
		_intercom()
		_records()
		_noticeboard()
		_clock()
		_counter()
		_stamp_safe()
		_binder()
		_bankers_lamp()
		_waiting_seats()
		_lighting()
		build()

	func _module(title: String, at: Vector3, yaw := 0.) -> Node3D:
		var g := group(at, yaw)
		g.name = title
		return g

	func _palette() -> void:
		finishes.lining = surface("porcelain", "94a4ab", .86, .06)
		finishes.lining.uv1_scale = Vector3.ONE * .24
		finishes.lining.normal_scale = .29
		finishes.dado = surface("enamel", "264456", .58, .26)
		finishes.alloy = surface("metal", "8ba1a6", .44, .54)
		finishes.trim = surface("iron", "27353d", .52, .47)
		finishes.brushed = surface("brass", "82919b", .58, .56)
		finishes.brushed.normal_scale = .36
		finishes.oak = surface("timber", "795037", .58, .09)
		finishes.cork = surface("tile", "a4724b", .92, 0)
		finishes.filing = surface("metal", "496171", .66, .32)
		finishes.filing.normal_scale = .16
		finishes.fabric = finishes.chalk.duplicate()
		finishes.fabric.albedo_color = Color("285260")
		finishes.fabric.uv1_scale = Vector3.ONE * 3.2
		finish("leather", "204448", .57)
		finish("ink", "142633", .68)
		finish("white", "e3e8da", .87)
		finish("paper", "e8dbbd", .87)
		finish("manila", "ba9564", .85)
		finish("number", "ffc36a", .68, 0., .62)
		finish("gilt", "cd9952", .31, .48)
		finish("exit_green", "03815b", .35, 0., 1.35)
		finish("exit_type", "d5ffe8", .38, 0., 2.85)
		finish("tube", "ccf4ff", .34, 0., 4.8)
		finish("opal", "ffca74", .32, 0., 4.5)
		finish("jade", "156752", .22, .17, .44)
		finish("buzzer", "58dbe3", .23, .02, 3.4)
		finish("access", "ffb351", .24, .02, 3.2)
		finish("frost", "aad2d6", .52, .05)
		finish("glass", "85cadd", .18, .34)
		for key: String in ["glass", "frost"]:
			finishes[key].transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			finishes[key].albedo_color.a = .15 if key == "glass" else .48
		rain.shader = preload("res://shaders/rain_glass.gdshader")

	func set_access(closed: bool, distracted: bool, taken: bool, traced: bool) -> void:
		mains.visible = not closed
		lamp_lights.visible = not closed
		finishes.opal.emission_enabled = not closed
		finishes.jade.emission_enabled = not closed
		safe_shutter.visible = closed
		ledger_shutter.visible = closed
		slip.visible = not closed and not taken
		trace.visible = not closed and traced
		finishes.tube.emission_energy_multiplier = .055 if closed else 4.8
		finishes.tube.albedo_color = Color("304356" if closed else "ccf4ff")
		var environment: Environment = get_parent().get_node("WorldEnvironment").environment
		environment.ambient_light_energy = .18 if closed else .44
		_indicator(finishes.buzzer, "ffb351" if distracted else "58dbe3", closed)
		_indicator(finishes.access, "5de3a6" if distracted else "ffb351", closed)

	func _indicator(material: StandardMaterial3D, tone: String, closed: bool) -> void:
		material.albedo_color = Color("48545a" if closed else tone)
		material.emission = material.albedo_color
		material.emission_enabled = not closed

	func set_clock(minutes: int) -> void:
		hour_hand.rotation.z = -TAU * (minutes % 720) / 720.
		minute_hand.rotation.z = -TAU * (minutes % 60) / 60.

	func _shell() -> void:
		var slab := _module("Plinth", Vector3.ZERO)
		box(slab, "trim", Vector3(0, -.145, 0), Vector3(9, .284, 7))
		for west in [false, true]:
			var width := 7. if west else 9.
			var depth := 9. if west else 7.
			var g := _module("West" if west else "North",
				Vector3(-4.5, 0, 0) if west else Vector3(0, 0, -3.5), 90. if west else 0.)
			# Butt the two wall colliders at the inside corner.
			var inset := .05 if west else 0.
			solid(g, Vector3(-inset * .5, 1.6, -.055), Vector3(width - inset, 3.2, .21))
			box(g, "lining", Vector3(0, 1.59, -.081), Vector3(width, 3.18, .162))
			box(g, "dado", Vector3(0, .48, .012), Vector3(width, .96, .024))
			box(g, "trim", Vector3(0, .062, .028), Vector3(width, .124, .042))
			box(g, "alloy", Vector3(0, .98, .016), Vector3(width, .045, .032))
			box(g, "brass", Vector3(0, 1.033, .008), Vector3(width, .015, .016))
			for i in range(1, int(width)):
				box(g, "filing", Vector3(i - width * .5, 1.99, .003), Vector3(.009, 1.89, .006))
			box(g, "trim", Vector3(0, 3.11, -.02), Vector3(width, .20, .29))
			box(g, "alloy", Vector3(0, 2.989, .047), Vector3(width, .043, .17))
			for y in [2.83, 2.91]:
				pole(g, "brushed", Vector3(0, y, .039), .029, width, Vector3(0, 0, 90))
				for i in int(width):
					pole(g, "trim", Vector3(i - width / 2. + .5, y, .039), .039, .035, Vector3(0, 0, 90))
			# Cutaway edges and their blocking bodies both end below the ankle.
			solid(g, Vector3(0, .046, depth + .05), Vector3(width, .092, .1))
			box(g, "trim", Vector3(0, -.105, depth + .05), Vector3(width, .368, .1))
			box(g, "alloy", Vector3(0, .085, depth + .05), Vector3(width, .014, .1))
			box(g, "brass", Vector3(0, .031, depth + .102), Vector3(width, .012, .006))

	func _rain_pane(g: Node3D, at: Vector3, size: Vector2) -> void:
		var pane := MeshInstance3D.new()
		var quad := QuadMesh.new()
		quad.size = size
		quad.material = rain
		pane.mesh = quad
		pane.name = "RainGlass"
		pane.position = at
		pane.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		g.add_child(pane)

	func _street_window() -> void:
		var g := _module("StreetWindow", WINDOW, 90.)
		_rain_pane(g, Vector3.ZERO, Vector2(2.84, 1.95))
		solid(g, Vector3(0, -.064, .101), Vector3(2.94, 2.08, .18))
		for edge in [-1., 1.]:
			box(g, "trim", Vector3(0, edge * .985, .039), Vector3(2.97, .09, .11))
			box(g, "brushed", Vector3(0, edge * .985, .099), Vector3(2.97, .031, .016))
		box(g, "alloy", Vector3(0, -1.064, .091), Vector3(2.98, .058, .2))
		for i in 4:
			var x := -.5 * 2.84 + i * (2.84 / 3.)
			box(g, "trim", Vector3(x, 0, .038), Vector3(.073, 1.89, .088))
			box(g, "brushed", Vector3(x, 0, .086), Vector3(.028, 1.89, .018))
		for i in 3:
			var x := (i - 1) * (2.84 / 3.)
			box(g, "frost", Vector3(x, -.425, .014), Vector3(.872, .98, .008))
			for bar in 3:
				box(g, "frost", Vector3(x, .12 + bar * .048, .014), Vector3(.872, .018, .008))
		# The venetian blind stops above eye level.
		for i in 6:
			box(g, "alloy", Vector3(0, .94 - i * .052, .148), Vector3(2.92, .008, .089), Vector3(-23, 0, 0))
		for x in [-1.22, 1.22]:
			wire(g, "trim", Vector3(x, 1.02, .15), Vector3(x, .647, .15), .006)
		light(g, Vector3(0, .1, .52), "71caff", 1.56, 3.8)

	func _exit_door() -> void:
		var g := _module("StreetExit", EXIT, 90.)
		solid(g, Vector3(0, 1.17, .141), Vector3(1.55, 2.34, .18))
		box(g, "trim", Vector3(0, 1.17, .093), Vector3(1.54, 2.34, .082))
		_rain_pane(g, Vector3(0, 1.25, .138), Vector2(1.17, 1.89))
		box(g, "frost", Vector3(0, .926, .149), Vector3(1.17, 1.22, .008))
		for side in [-1., 1.]:
			box(g, "brushed", Vector3(side * .669, 1.155, .155), Vector3(.143, 2.31, .062))
			box(g, "trim", Vector3(side * .697, 1.155, .192), Vector3(.028, 2.31, .017))
		for y in [.18, 2.249]:
			box(g, "brushed", Vector3(0, y, .157), Vector3(1.19, .23 if y < 1. else .11, .049))
		box(g, "trim", Vector3(0, 1.027, .174), Vector3(1.19, .135, .036))
		box(g, "alloy", Vector3(0, 1.027, .218), Vector3(1.018, .067, .055))
		for y in [1.587, 1.646]:
			box(g, "frost", Vector3(0, y, .149), Vector3(1.17, .022, .008))
		label(g, "HIDZU", Vector3(0, 1.326, .165), .18, "white")
		box(g, "trim", Vector3(0, 2.543, .147), Vector3(1.24, .39, .142))
		box(g, "exit_green", Vector3(0, 2.543, .223), Vector3(1.15, .324, .013))
		label(g, "EXIT", Vector3(0, 2.543, .237), .263, "exit_type")
		box(g, "exit_type", Vector3(0, .03, .16), Vector3(1.17, .019, .025))
		light(g, Vector3(0, 2.42, .69), "53e6b2", 1.05, 2.88)
		light(g, Vector3(0, .236, .59), "62dacc", .59, 2.18)

	func _intercom() -> void:
		var g := _module("Intercom", PANEL, 90.)
		solid(g, Vector3(0, 1.37, .142), Vector3(.46, .71, .18))
		pole(g, "brushed", Vector3(0, 2.247, .08), .024, 1.046)
		box(g, "trim", Vector3(0, 1.37, .105), Vector3(.45, .70, .105))
		box(g, "brushed", Vector3(0, 1.37, .174), Vector3(.407, .644, .038))
		for row in 8:
			box(g, "ink", Vector3(0, 1.459 + .023 * row, .196), Vector3(.282, .011, .006))
		box(g, "buzzer", Vector3(0, 1.382, .198), Vector3(.253, .028, .009))
		pole(g, "trim", Vector3(0, 1.218, .201), .1, .023, Vector3(90, 0, 0))
		pole(g, "buzzer", Vector3(0, 1.218, .215), .081, .012, Vector3(90, 0, 0))
		pole(g, "alloy", Vector3(0, 1.218, .227), .06, .016, Vector3(90, 0, 0))
		for edge in [-1., 1.]:
			for y in [1.087, 1.642]:
				pole(g, "trim", Vector3(edge * .17, y, .198), .012, .008, Vector3(90, 0, 0))

	func _records() -> void:
		for side in [-1, 1]:
			var g := _module("IntakeFiles" if side < 0 else "ReleaseFiles",
				Vector3(-2.87 if side < 0 else 3.16, 0, -3.014))
			solid(g, Vector3(0, .89, .026), Vector3(2.24, 1.78, .826))
			box(g, "trim", Vector3(0, .064, 0), Vector3(2.19, .128, .726))
			for col in 3:
				var x := (col - 1) * .75
				box(g, "filing", Vector3(x, .92, 0), Vector3(.737, 1.584, .726))
				box(g, "trim", Vector3(x, .921, .364), Vector3(.701, 1.53, .012))
				for row in 5:
					var y := .31 + row * .305
					box(g, "filing", Vector3(x, y, .379), Vector3(.68, .294, .031))
					box(g, "brushed", Vector3(x, y + .066, .399), Vector3(.21, .078, .013))
					box(g, "paper", Vector3(x, y + .066, .407), Vector3(.17, .052, .006))
					for line in 2:
						box(g, "ink", Vector3(x - .018, y + .057 + line * .021, .411),
							Vector3(rng.randf_range(.057, .108), .006, .002))
					box(g, "trim", Vector3(x, y - .052, .402), Vector3(.248, .069, .017))
					box(g, "alloy", Vector3(x, y - .025, .423), Vector3(.248, .028, .035))
					pole(g, "gilt", Vector3(x + .24, y + .066, .4), .019, .015, Vector3(90, 0, 0))
				box(g, "alloy", Vector3(x, 1.733, 0), Vector3(.745, .042, .768))
			# Batch folders lean against a bookend on the release side.
			if side > 0:
				for i in 8:
					var x := .15 + i * .093
					var h := rng.randf_range(.305, .38)
					var tone := ["teal", "leather", "ink", "plum"][i % 4] as String
					box(g, tone, Vector3(x, 1.754 + h / 2., .016), Vector3(.089, h, .314))
					box(g, "paper", Vector3(x, 1.945, .176), Vector3(.058, .139, .009))
					pole(g, "trim", Vector3(x, 1.816, .18), .019, .014, Vector3(90, 0, 0))
				box(g, "brass", Vector3(.873, 1.879, .016), Vector3(.017, .25, .251))
			else:
				for i in 2:
					var x := -.55 + i * .63
					box(g, "manila", Vector3(x, 1.924, 0), Vector3(.588, .34, .473))
					box(g, "paper", Vector3(x, 2.105, 0), Vector3(.612, .068, .497))
					box(g, "ink", Vector3(x, 1.984, .24), Vector3(.138, .031, .012))
					box(g, "white", Vector3(x, 1.872, .24), Vector3(.285, .11, .01))
					label(g, "09" if i else "08", Vector3(x, 1.876, .251), .091, "ink")

	func _noticeboard() -> void:
		var g := _module("Noticeboard", Vector3(.52, 1.8, -3.437))
		box(g, "trim", Vector3(0, 0, .029), Vector3(2.72, 1.72, .058))
		box(g, "cork", Vector3(0, -.139, .067), Vector3(2.634, 1.36, .024))
		box(g, "dado", Vector3(0, .68, .077), Vector3(2.643, .28, .04))
		label(g, "TWO-SIGNATURE AUDIT", Vector3(0, .68, .108), .187, "white")
		for i in 5:
			var x := (i - 2) * .48
			for j in 2:
				var sheet := Node3D.new()
				sheet.position = Vector3(x, .199 - .626 * j + rng.randf_range(-.034, .034), .086)
				sheet.rotation.z = rng.randf_range(-.096, .096)
				g.add_child(sheet)
				box(sheet, "paper" if (i + j) % 3 else "white", Vector3.ZERO, Vector3(.364, .49, .007))
				box(sheet, "dado", Vector3(-.045, .163, .006), Vector3(.207, .042, .005))
				for k in 6:
					var length := rng.randf_range(.132, .291)
					box(sheet, "ink", Vector3(-.148 + length * .5, .091 - k * .029, .006), Vector3(length, .007, .003))
				for slot in [-1., 1.]:
					box(sheet, "red", Vector3(.08 * slot, -.157, .006), Vector3(.126, .008, .004))
				if (i + j) % 2:
					box(sheet, "red", Vector3(-.082, -.128, .007), Vector3(.093, .032, .005), Vector3(0, 0, 12))
				pole(sheet, "gilt" if j else "red", Vector3(0, .22, .012), .019, .024, Vector3(90, 0, 0))

	func _clock() -> void:
		var g := _module("Clock", Vector3(-1.32, 2.16, -3.43))
		pole(g, "trim", Vector3(0, 0, .056), .343, .112, Vector3(90, 0, 0))
		pole(g, "brushed", Vector3(0, 0, .114), .315, .016, Vector3(90, 0, 0))
		pole(g, "white", Vector3(0, 0, .124), .29, .009, Vector3(90, 0, 0))
		for tick in 60:
			var theta := tick * TAU / 60.
			var major := tick % 5 == 0
			var radius := .234 if major else .25
			box(g, "ink", Vector3(sin(theta) * radius, cos(theta) * radius, .131),
				Vector3(.016 if major else .006, .063 if major else .023, .004), Vector3(0, 0, -tick * 6))
		hour_hand = Node3D.new()
		minute_hand = Node3D.new()
		g.add_child(hour_hand)
		g.add_child(minute_hand)
		box(hour_hand, "ink", Vector3(0, .069, .14), Vector3(.028, .183, .01))
		box(minute_hand, "ink", Vector3(0, .097, .152), Vector3(.018, .256, .01))
		pole(g, "red", Vector3(0, 0, .165), .027, .014, Vector3(90, 0, 0))

	func _counter() -> void:
		var g := _module("Counter", DESK)
		solid(g, Vector3(0, .44, 0), Vector3(3.42, .88, 1.04))
		box(g, "trim", Vector3(0, .063, 0), Vector3(3.24, .126, .91))
		box(g, "dado", Vector3(0, .45, 0), Vector3(3.31, .647, .962))
		box(g, "oak", Vector3(0, .809, 0), Vector3(3.41, .071, 1.031))
		box(g, "leather", Vector3(0, .862, 0), Vector3(3.39, .036, 1.02))
		for side in [-1., 1.]:
			box(g, "gilt", Vector3(side * 1.67, .863, 0), Vector3(.018, .034, 1.019))
			for i in 9:
				box(g, "filing", Vector3(side * (.73 + i * .098), .445, .49), Vector3(.044, .576, .017))
		box(g, "trim", Vector3(0, .437, .491), Vector3(1.229, .374, .019))
		label(g, "HIDZU", Vector3(0, .437, .513), .229, "gilt")
		for y in [.146, .735]:
			box(g, "brass", Vector3(0, y, .491), Vector3(3.31, .016, .018))
		# Two glass wings and a central speaking aperture. Keep pick rays to
		# the slips on the visitor side, and the eye line above the top rail.
		var screen := _module("BoothGlass", DESK + Vector3(0, 0, -.47))
		for side in [-1., 1.]:
			var x: float = side * 1.63
			solid(screen, Vector3(x, .9, -.401), Vector3(.083, 1.8, .698))
			box(screen, "dado", Vector3(x, .44, -.401), Vector3(.078, .88, .698))
			box(screen, "glass", Vector3(x, 1.337, -.358), Vector3(.018, .869, .65))
			box(screen, "frost", Vector3(x, 1.064, -.358), Vector3(.021, .294, .65))
			for z in [-.716, 0.]:
				box(screen, "alloy", Vector3(x, 1.34, z), Vector3(.069, .92, .069))
				box(screen, "trim", Vector3(x, 1.335, z + .039), Vector3(.024, .867, .012))
			for y in [.906, 1.779]:
				box(screen, "alloy", Vector3(x, y, -.358), Vector3(.068, .045, .654))
			box(screen, "glass", Vector3(side * 1.026, 1.337, 0), Vector3(1.136, .852, .018))
			box(screen, "frost", Vector3(side * 1.026, 1.091, 0), Vector3(1.136, .281, .02))
			for y in [1.29, 1.344]:
				box(screen, "frost", Vector3(side * 1.026, y, 0), Vector3(1.136, .022, .02))
			box(screen, "alloy", Vector3(side * .435, 1.34, 0), Vector3(.044, .92, .058))
			box(screen, "trim", Vector3(side * 1.03, .909, 0), Vector3(1.131, .056, .076))
		box(screen, "alloy", Vector3(0, 1.779, 0), Vector3(3.189, .041, .057))
		box(screen, "glass", Vector3(0, 1.675, 0), Vector3(.823, .16, .018))

	func _stamp_safe() -> void:
		var g := _module("StampSafe", SAFE)
		box(g, "trim", Vector3(0, .034, 0), Vector3(.729, .068, .539))
		box(g, "brushed", Vector3(0, .242, 0), Vector3(.778, .37, .571))
		box(g, "trim", Vector3(0, .24, .29), Vector3(.716, .321, .018))
		box(g, "filing", Vector3(0, .24, .308), Vector3(.677, .283, .018))
		box(g, "brushed", Vector3(0, .436, 0), Vector3(.788, .025, .593))
		for y in [.146, .338]:
			pole(g, "alloy", Vector3(-.338, y, .315), .022, .076)
		pole(g, "trim", Vector3(-.137, .241, .332), .106, .039, Vector3(90, 0, 0))
		pole(g, "gilt", Vector3(-.137, .241, .361), .072, .029, Vector3(90, 0, 0))
		box(g, "trim", Vector3(-.137, .273, .379), Vector3(.009, .054, .006))
		box(g, "ink", Vector3(.141, .242, .321), Vector3(.221, .138, .023))
		box(g, "access", Vector3(.14, .268, .336), Vector3(.14, .019, .008))
		for k in 5:
			box(g, "alloy", Vector3(.072 + k * .034, .217, .34), Vector3(.021, .023, .017))
		# Pre-stamped stock in the lip of the lockbox. Only the top slip
		# disappears when taken. The cast brass handle stays on its tray.
		box(g, "trim", Vector3(0, .45, -.057), Vector3(.57, .012, .073))
		box(g, "access", Vector3(.33, .451, .189), Vector3(.046, .01, .128))
		slip = _module("SlotTwo", SAFE + Vector3(0, .462, .103))
		box(slip, "paper", Vector3.ZERO, Vector3(.486, .012, .256))
		for x in [-.213, .213]:
			box(slip, "red", Vector3(x, .008, 0), Vector3(.011, .003, .233))
		var imprint := Node3D.new()
		slip.add_child(imprint)
		imprint.rotation.x = -PI / 2.
		label(imprint, "2   /   23:55", Vector3(0, 0, .012), .064, "red")
		var tray := _module("StampTray", DESK + Vector3(-.367, DESK_HEIGHT, .206))
		box(tray, "gilt", Vector3(0, .013, 0), Vector3(.346, .026, .428))
		box(tray, "ink", Vector3(0, .028, 0), Vector3(.312, .012, .39))
		for x in [-.164, .164]:
			box(tray, "gilt", Vector3(x, .04, 0), Vector3(.014, .029, .414))
		pole(tray, "gilt", Vector3(0, .055, .061), .091, .043)
		pole(tray, "brass", Vector3(0, .087, .061), .069, .026)
		pole(tray, "gilt", Vector3(0, .129, .061), .031, .07)
		pole(tray, "oak", Vector3(0, .194, .061), .059, .082)
		pole(tray, "gilt", Vector3(0, .241, .061), .049, .016)
		safe_shutter = _module("SafeShutter", SAFE)
		box(safe_shutter, "trim", Vector3(0, .462, 0), Vector3(.812, .025, .61))
		for rib in 9:
			box(safe_shutter, "alloy", Vector3(0, .479, -.264 + .066 * rib), Vector3(.793, .018, .055))
		box(safe_shutter, "brass", Vector3(0, .283, .395), Vector3(.59, .079, .026))
		_lock(safe_shutter, Vector3(0, .49, 0))

	func _binder() -> void:
		var g := _module("AuditLedger", LEDGER, -7.)
		box(g, "plum", Vector3(0, .016, 0), Vector3(.806, .032, .528))
		box(g, "brass", Vector3(0, .057, 0), Vector3(.082, .052, .479))
		for side in [-1, 1]:
			var x: float = side * .208
			for i in 5:
				box(g, "paper" if i % 2 == 0 else "white", Vector3(x, .038 + i * .012, 0),
					Vector3(.347 - .003 * i, .012, .485 - .002 * i))
			box(g, "dado", Vector3(x, .095, -.172), Vector3(.276, .005, .051))
			for row in 9:
				box(g, "ink", Vector3(x, .094, -.113 + .022 * row), Vector3(.272, .003, .003))
			box(g, "red", Vector3(x, .095, .171), Vector3(.272, .003, .005))
			var heading := Node3D.new()
			g.add_child(heading)
			heading.rotation.x = -PI / 2.
			label(heading, "1" if side < 0 else "2", Vector3(x, .172, .102), .042, "white")
			# Handwritten first signature, rectangular impression in the second slot.
			if side < 0:
				var prior := Vector3(x - .104, .098, .151)
				for k in 9:
					var next := Vector3(x - .097 + k * .022, .098, rng.randf_range(.094, .159))
					wire(g, "ink", prior, next, .003)
					prior = next
			else:
				box(g, "red", Vector3(x, .097, .127), Vector3(.137, .007, .043), Vector3(0, -9, 0))
		for i in 5:
			var z := (i - 2) * .096
			for j in 8:
				var a := PI * j / 8.
				var b := PI * (j + 1) / 8.
				wire(g, "alloy", Vector3(.063 * cos(a), .089 + .059 * sin(a), z),
					Vector3(.063 * cos(b), .089 + .059 * sin(b), z), .006)
		trace = _module("BatchTab", LEDGER, -7.)
		box(trace, "manila", Vector3(.225, .099, .238), Vector3(.251, .01, .067))
		var tab := Node3D.new()
		trace.add_child(tab)
		tab.rotation.x = -PI / 2.
		label(tab, "AUD-07", Vector3(.225, -.238, .109), .044, "ink")
		ledger_shutter = _module("LedgerShutter", LEDGER, -7.)
		box(ledger_shutter, "trim", Vector3(0, .17, 0), Vector3(.82, .026, .559))
		for i in 9:
			box(ledger_shutter, "brushed", Vector3(0, .189, -.248 + i * .062), Vector3(.805, .018, .054))
		for side in [-1., 1.]:
			box(ledger_shutter, "trim", Vector3(side * .412, .083, 0), Vector3(.016, .166, .559))
			box(ledger_shutter, "trim", Vector3(0, .083, side * .272), Vector3(.814, .166, .016))
		_lock(ledger_shutter, Vector3(0, .201, 0))

	func _lock(g: Node3D, at: Vector3) -> void:
		box(g, "ink", at, Vector3(.257, .024, .226))
		for i in 9:
			var a := PI * i / 9.
			var b := PI * (i + 1) / 9.
			wire(g, "gilt", at + Vector3(.057 * cos(a), .025, -.057 * sin(a) - .021),
				at + Vector3(.057 * cos(b), .025, -.057 * sin(b) - .021), .01)
		box(g, "number", at + Vector3(0, .025, .031), Vector3(.157, .022, .096))
		pole(g, "ink", at + Vector3(0, .038, .031), .015, .011)

	func _bankers_lamp() -> void:
		var g := _module("BankersLamp", DESK + Vector3(.124, DESK_HEIGHT, -.181))
		g.add_child(lamp_lights)
		pole(g, "brass", Vector3(0, .018, 0), .162, .036)
		pole(g, "gilt", Vector3(0, .044, 0), .126, .027)
		pole(g, "brass", Vector3(0, .082, 0), .071, .05)
		pole(g, "gilt", Vector3(0, .252, 0), .025, .309)
		for edge in [-1., 1.]:
			wire(g, "brass", Vector3(0, .36, 0), Vector3(edge * .247, .437, .016), .013)
			wire(g, "gilt", Vector3(edge * .247, .437, .016), Vector3(edge * .247, .548, .082), .013)
			pole(g, "brass", Vector3(edge * .238, .548, .082), .029, .064, Vector3(0, 0, 90))
		# Curved green shade, brass end caps and a small pull chain.
		for i in 14:
			var theta := (i - 6.5) * PI / 15.
			var center := Vector3(0, .493 + .132 * cos(theta), .082 + .132 * sin(theta))
			box(g, "jade", center, Vector3(.448, .014, .03), Vector3(rad_to_deg(theta), 0, 0))
			for edge in [-1., 1.]:
				box(g, "gilt", center + Vector3.RIGHT * edge * .221, Vector3(.013, .018, .03), Vector3(rad_to_deg(theta), 0, 0))
		box(g, "opal", Vector3(0, .507, .082), Vector3(.416, .022, .234))
		wire(g, "gilt", Vector3(-.179, .495, .153), Vector3(-.179, .311, .153), .004)
		pole(g, "gilt", Vector3(-.179, .304, .153), .013, .026)
		var bulb := Vector3(0, .467, .081)
		downlight(lamp_lights, bulb, Vector3(.13, 0, .33), "ffac47", 2.36, 68.)
		light(lamp_lights, bulb, "ffae47", 1.14, 1.86)
		light(lamp_lights, Vector3(-.072, .655, -.41), "ffae5d", .74, 2.26)

	func _waiting_seats() -> void:
		var g := _module("WaitingSeats", Vector3(.19, 0, 2.893), 180.)
		solid(g, Vector3(0, .438, 0), Vector3(2.36, .876, .732))
		box(g, "trim", Vector3(0, .277, 0), Vector3(2.25, .088, .128))
		for x in [-.869, .869]:
			box(g, "trim", Vector3(x, .147, 0), Vector3(.111, .294, .113))
			box(g, "alloy", Vector3(x, .035, 0), Vector3(.151, .07, .636))
			for z in [-.26, .26]:
				box(g, "rubber", Vector3(x, .016, z), Vector3(.183, .032, .126))
		for i in 3:
			var x := (i - 1) * .76
			box(g, "brushed", Vector3(x, .35, .038), Vector3(.715, .057, .579))
			box(g, "fabric", Vector3(x, .419, .038), Vector3(.683, .081, .559))
			box(g, "brushed", Vector3(x, .625, -.291), Vector3(.715, .488, .052), Vector3(-9, 0, 0))
			box(g, "fabric", Vector3(x, .637, -.228), Vector3(.675, .424, .081), Vector3(-9, 0, 0))
			for side in [-1., 1.]:
				box(g, "trim", Vector3(x + side * .28, .637, -.325), Vector3(.033, .379, .017), Vector3(-9, 0, 0))
		for x in [-1.14, -.38, .38, 1.14]:
			pole(g, "alloy", Vector3(x, .475, -.021), .022, .291)
			box(g, "trim", Vector3(x, .623, .033), Vector3(.065, .043, .418))

	func _lighting() -> void:
		for x in [-2.57, .5, 3.19]:
			_strip(Vector3(x, 3.07, -3.24), 0.)
		_strip(Vector3(-4.24, 3.07, -1.72), 90.)
		_strip(Vector3(-4.24, 3.07, 1.95), 90.)
		downlight(mains, Vector3(-2.87, 3.26, .4), Vector3(-2.04, 0, -.3), "bbecff", 8.6, 65.)
		downlight(mains, Vector3(3.1, 3.49, -1.47), Vector3(1.81, 0, .16), "cdefff", 8.3, 62.)
		light(mains, Vector3(-2.57, 2.56, -2.31), "b7ddf6", 3.2, 4.7)
		light(mains, Vector3(.58, 2.61, -2.75), "d9f6ff", 2.04, 3.68)
		light(mains, Vector3(3.3, 2.63, -2.26), "b9deed", 3.47, 4.71)
		light(mains, Vector3(1.37, 2.8, 2.12), "abcde9", 2.95, 4.7)
		for lamp: Light3D in mains.get_children():
			lamp.light_specular = .34 if lamp is SpotLight3D else .085
		# Independently powered courtesy light and security wash.
		light(self, Vector3(-3.65, 1.93, .73), "8dceea", .58, 2.34)
		light(self, Vector3(-2.27, 2.66, 2.22), "90cfe8", 1.98, 3.75)
		light(self, Vector3(2.8, 2.4, -2.2), "579bda", 1.08, 4.32)
		downlight(self, Vector3(.12, 3.21, 1.78), Vector3(.68, .75, -.27), "739edd", 3.4, 56.)
		for lamp: OmniLight3D in find_children("*", "OmniLight3D", true, false):
			lamp.light_size = .037

	func _strip(at: Vector3, yaw: float) -> void:
		var g := group(at, yaw)
		for x in [-.686, .686]:
			box(g, "trim", Vector3(x, .068, -.069), Vector3(.054, .058, .158))
			pole(g, "brushed", Vector3(x, .023, 0), .019, .091)
		box(g, "trim", Vector3.ZERO, Vector3(1.76, .079, .222))
		for z in [-.065, .065]:
			pole(g, "tube", Vector3(0, -.067, z), .03, 1.66, Vector3(0, 0, 90))
		for x in [-.848, .848]:
			box(g, "alloy", Vector3(x, -.035, 0), Vector3(.056, .132, .222))
