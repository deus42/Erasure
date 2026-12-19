extends Node3D
## Upstairs at Kissa 08. The router owns the evening. A case ready to pair lights the reader.

signal navigation_ready

const C = preload("res://scripts/evening_contracts.gd")
const Player = preload("res://scripts/player_controller.gd")
const IsoCamera = preload("res://scripts/iso_camera.gd")
const HUD = preload("res://ui/corner_hud.tscn")
const WINDOW := Vector3(.66, 1.84, -2.985)
const DESK := Vector3(.32, 0, -2.26)
const REST := Vector3(-2.54, 0, -1.02)
const RESEARCH := Vector3(1.81, 0, .66)
const DOOR := Vector3(-3.5, 0, 1.89)

@onready var hero: Player = $Cast/Hero
@onready var camera: IsoCamera = $Camera
@onready var region: NavigationRegion3D = $NavigationRegion3D
@onready var _focus: Marker3D = $Focus
@onready var _entry: Marker3D = $Spawns/safehouse_entry
var store: DialogueStore
var audio: CornerAudio
var hud: CornerHud
var interaction: SafehouseInteraction
var navigation_is_ready := false
var _loft: Loft
var _listener: AudioListener3D
var _routed := false
var _tags: Array[Dictionary] = []
var _hover := ""
var _screen := Vector2.ZERO


class SafehouseInteraction extends WorldInteraction:
	func bind(player: Player, lens: IsoCamera) -> void:
		_hero = player
		_camera = lens
		_pointer = get_viewport().get_mouse_position()
		process_priority = lens.process_priority + 1
		player.interaction_pick = _pick_click
		player.arrived_at_target.connect(_on_arrival)
		# Stop north of the seat so the Hero does not mask it at the steepest yaw.
		_add_clue(C.ID_SAFEHOUSE_REST, REST + Vector3(.12, .72, .03),
			Vector3(-1.16, 0, -1.2), Vector3(1.15, .81, 1.13))
		_add_clue(C.ID_SAFEHOUSE_RESEARCH, RESEARCH + Vector3(0, .52, 0),
			Vector3(.29, 0, .74), Vector3(1.84, .19, 1.14))
		_add_clue(C.ID_SAFEHOUSE_RECONCILE, DESK + Vector3(.17, 1.18, -.07),
			Vector3(.33, 0, -1.1), Vector3(.85, .62, .43))
		_add_clue(C.ID_DOOR_TO_STREET, DOOR + Vector3(.13, 1.32, 0),
			Vector3(-2.18, 0, 1.92), Vector3(.17, 2.19, 1.16))
		var door_ring: MeshInstance3D = get_node(C.ID_DOOR_TO_STREET + "/Indicator/Halo")
		door_ring.rotation = Vector3(0, PI / 2., 0)
		door_ring.position = Vector3.RIGHT * .04
		var desk_ring: MeshInstance3D = get_node(C.ID_SAFEHOUSE_RECONCILE + "/Indicator/Halo")
		desk_ring.rotation = Vector3.ZERO
		desk_ring.position = Vector3.BACK * .09

	func get_spatial_anchors() -> Dictionary:
		return {"window": WINDOW, "hero": _hero}


func attach_services(dialogue: DialogueStore, sound: CornerAudio, interface: CornerHud) -> void:
	_routed = true
	store = dialogue
	audio = sound
	hud = interface


func _ready() -> void:
	hero.set_physics_process(false)
	hero.position = _entry.position
	hero.visual.rotation.y = _entry.rotation.y
	hero.reset_physics_interpolation()
	hero.handle_umbrella_key = false
	hero.umbrella_toggled.connect(_fold_indoors)
	_fold_indoors(hero.is_umbrella_open())
	_focus.position = camera.home - Vector3.UP * 1.35
	camera.follow_target = _focus
	camera.set_view(camera.home, 1., true)

	_loft = Loft.new()
	_loft.name = "Loft"
	add_child(_loft)
	_loft.construct()
	interaction = SafehouseInteraction.new()
	interaction.name = "WorldInteraction"
	add_child(interaction)
	interaction.bind(hero, camera)
	interaction.set_ui_blocking(true)

	if not _routed:
		store = DialogueStore.new()
		store.state.enter_scene(C.SCENE_SAFEHOUSE)
		audio = CornerAudio.new()
		audio.name = "CornerAudio"
		add_child(audio)
		audio.bind_state(store.state)
		hud = HUD.instantiate()
		add_child(hud)
		hud.setup(store, audio)

	_refresh_state()
	_bake_floor()
	var map := region.get_navigation_map()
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
	push_error("Safehouse floor failed to publish")


func _bake_floor() -> void:
	var nav := region.navigation_mesh
	var map := region.get_navigation_map()
	for body: StaticBody3D in find_children("*", "StaticBody3D", true, false):
		body.add_to_group(nav.geometry_source_group_name)
	NavigationServer3D.map_set_cell_size(map, nav.cell_size)
	NavigationServer3D.map_set_cell_height(map, nav.cell_height)
	NavigationServer3D.region_set_use_async_iterations(region.get_rid(), false)
	region.bake_navigation_mesh(false)
	# The slab is flat. Recast also finds the desktops and seat. Keep
	# only the lowest layer, remap its indices and remove voxel lift.
	var vertices := nav.vertices
	var floor_y := INF
	for vertex in vertices:
		floor_y = minf(floor_y, vertex.y)
	var floor_faces: Array[PackedInt32Array] = []
	var floor_vertices := PackedVector3Array()
	var indices: Dictionary[int, int] = {}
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
		floor_faces.append(face)
	nav.clear_polygons()
	nav.vertices = floor_vertices
	for face in floor_faces:
		nav.add_polygon(face)
	region.navigation_mesh = nav


func activate_room() -> void:
	camera.set_view(camera.home, 1., true)
	_loft.glass.set_shader_parameter("moving", not (_routed and get_parent().get("reduced_motion") == true))
	_listener = AudioListener3D.new()
	_listener.position.y = WorldInteraction.EYE_HEIGHT
	hero.add_child(_listener)
	_listener.make_current()
	audio.set_scene_profile(C.SCENE_SAFEHOUSE)
	audio.setup(get_spatial_anchors())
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
	# Keep the entire cutaway in frame at home, follow the player when dollying in.
	var center := camera.home - Vector3.UP * 1.35
	_focus.position = center.lerp(hero.get_global_transform_interpolated().origin, smoothstep(1., 1.76, camera._zoom))
	if _listener:
		_listener.global_rotation.y = camera.global_rotation.y


func _fold_indoors(open: bool) -> void:
	if open:
		hero.toggle_umbrella()


func get_spatial_anchors() -> Dictionary:
	return interaction.get_spatial_anchors()


func dispatch_interaction(id: String, _kind: String) -> C.InteractionResult:
	# Direct inspection has no router to complete a transition or release its lock.
	if not _routed and id == C.ID_DOOR_TO_STREET:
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


## The desk LED and reader light show the terminal has a case to pair:
## Evening 1 once Lira's receipt is in hand; Evening 2 once Case 02 is ready
## (pre-stamped slip, Crate 09 seal and Audit Ledger: the board's unlock).
func apply_evening_state(state: EveningState) -> void:
	var ready_to_pair := state.case_ready if state.is_evening2() else state.flag("has_clinic_receipt")
	var led: StandardMaterial3D = _loft.finishes.ready
	led.emission_enabled = ready_to_pair
	led.albedo_color = Color("7dfbe2" if ready_to_pair else "273630")
	_loft.reader_light.visible = ready_to_pair


class Loft extends "res://scripts/fixtures.gd":
	var glass := ShaderMaterial.new()
	var reader_light: OmniLight3D

	func construct() -> void:
		_palette()
		_shell()
		_window()
		_stairwell()
		_library()
		_armchair()
		_desk()
		_research()
		_tea()
		# Broad glints from the fixture default overwhelm small brass and glass parts.
		for lamp: OmniLight3D in find_children("*", "OmniLight3D", true, false):
			lamp.light_size = .029
			lamp.light_specular = .055
		reader_light.light_size = 0.
		reader_light.light_specular = 0.
		build()

	func _module(title: String, at: Vector3, yaw := 0.) -> Node3D:
		var g := group(at, yaw)
		g.name = title
		return g

	# A single seamless grain field shared by floor, desk and joinery. The
	# long axis follows the boards. Vertical trim gets its own UV orientation.
	func _wood_grain() -> Texture2D:
		var noise := FastNoiseLite.new()
		noise.seed = 8036
		noise.frequency = .054
		noise.fractal_octaves = 5
		noise.domain_warp_enabled = true
		noise.domain_warp_amplitude = 8.
		noise.domain_warp_frequency = .016
		var field := noise.get_seamless_image(384, 384)
		field.convert(Image.FORMAT_L8)
		var grain := PackedByteArray()
		for value in 256:
			var n := value / 255.
			var ring := smoothstep(.62, .99, sin(n * 56.))
			grain.append(roundi(255. * (.82 + .18 * n - .078 * ring)))
		var pixels := field.get_data()
		for i in pixels.size():
			pixels[i] = grain[pixels[i]]
		field.set_data(field.get_width(), field.get_height(), false, Image.FORMAT_L8, pixels)
		field.generate_mipmaps()
		return ImageTexture.create_from_image(field)

	func _palette() -> void:
		var grain := _wood_grain()
		var woods := {
			"board0": "956042", "board1": "825136", "board2": "99613e",
			"board3": "8c553a", "board4": "834e32", "honey": "b77246",
			"walnut": "71402a", "wainscot": "594536", "timber": "41281d",
		}
		for key: String in woods:
			var wood := StandardMaterial3D.new()
			wood.albedo_color = Color(woods[key])
			wood.albedo_texture = grain
			wood.uv1_triplanar = true
			wood.uv1_world_triplanar = true
			wood.uv1_scale = Vector3(.21, 1.65, 1.29) if key != "walnut" else Vector3(1.63, .22, 1.31)
			wood.roughness = .49 if key == "honey" else .62
			finishes[key] = wood
		finishes.plaster = surface("porcelain", "978775", .94, 0)
		finishes.plaster.uv1_scale = Vector3.ONE * .16
		finishes.plaster.normal_scale = .28
		finishes.cork = surface("tile", "905d3d", .92, 0)
		var textiles := {
			"leather": "ba5a35", "welt": "eeab6f", "linen": "e6ce9a",
			"rug": "3e6968", "ochre": "e6b365", "brick": "a44b32",
		}
		for key: String in textiles:
			var fabric: StandardMaterial3D = finishes.chalk.duplicate()
			fabric.uv1_scale = Vector3.ONE * 2.6
			fabric.albedo_color = Color(textiles[key])
			finishes[key] = fabric
		finishes.leather.roughness = .77
		finish("ink", "293034", .5)
		finish("mat", "294043", .74)
		finish("paper", "e0cba3", .9)
		finish("slip", "eee3c7", .84)
		finish("gilt", "c08a4d", .36, .51)
		finish("keys", "867e6c", .66)
		finish("espresso_bean", "28170e", .22)
		finish("pool", "ffd286", .48, 0., 2.65)
		finish("screen", "153135", .23, .06, .63)
		finish("phosphor", "75c5b7", .41, 0., .83)
		finish("ready", "7dfbe2", .23, 0., 2.68)

	func _shell() -> void:
		var slab := _module("Floorboards", Vector3.ZERO)
		box(slab, "timber", Vector3(0, -.141, 0), Vector3(7, .198, 6))
		for row in 30:
			var x := -3.5
			while x < 3.499:
				var end := minf(3.5, x + rng.randf_range(1.53, 2.81))
				if 3.5 - end < .52:
					end = 3.5
				box(slab, "board%d" % rng.randi_range(0, 4), Vector3((x + end) / 2., -.022, -2.9 + .2 * row),
					Vector3(end - x - .004, .044, .196))
				x = end
		for west in [false, true]:
			var width := 6. if west else 7.
			var wall := _module("West" if west else "North", Vector3(-3.5, 0, 0) if west else Vector3(0, 0, -3), 90. if west else 0.)
			box(wall, "plaster", Vector3(0, 1.64, -.096), Vector3(width, 3.28, .192))
			box(wall, "wainscot", Vector3(0, .312, .012), Vector3(width, .624, .024))
			for y in [.08, .61, 3.22]:
				box(wall, "timber", Vector3(0, y, .012), Vector3(width, .112, .09))
				box(wall, "walnut", Vector3(0, y + .064, .012), Vector3(width, .021, .1))
			for side in [-1., 1.]:
				box(wall, "timber", Vector3(side * (width / 2. - .065), 1.64, -.012), Vector3(.13, 3.28, .16))
			box(wall, "timber", Vector3(0, 3.32, -.058), Vector3(width + .05, .09, .3))
			solid(wall, Vector3(0, 1.68, -.056), Vector3(width, 3.36, .248))
			# Cut walls are below boot height, including the pick blockers.
			var depth := 7. if west else 6.
			box(wall, "timber", Vector3(0, -.078, depth + .05), Vector3(width, .324, .1))
			box(wall, "honey", Vector3(0, .085, depth + .05), Vector3(width, .018, .106))
			solid(wall, Vector3(0, .047, depth + .05), Vector3(width, .094, .1))
		_rug()
		downlight(slab, Vector3(-1.7, 3.44, -2.27), Vector3(.6, 0, .63), "86c5df", 4.4, 67.)

	func _rug() -> void:
		var g := _module("WovenRunner", Vector3(.02, 0, .66), -3.)
		box(g, "rug", Vector3(0, .004, 0), Vector3(4.44, .008, 2.72))
		for side in [-1., 1.]:
			for i in 3:
				var edge := .048 + .055 * i
				var w := .064 if i == 1 else .018
				var tone := "brick" if i == 1 else "ochre"
				box(g, tone, Vector3(side * (2.22 - edge), .009, 0), Vector3(w, .002, 2.72 - 2 * edge))
				box(g, tone, Vector3(0, .009, side * (1.36 - edge)), Vector3(4.44 - 2 * edge, .002, w))
			for i in 81:
				box(g, "linen", Vector3(side * 2.242, .003, -1.3 + i * .0325), Vector3(rng.randf_range(.05, .084), .006, .015))
			for i in 15:
				var at := Vector3((i - 7) * .26, .011, side * 1.033)
				box(g, "ochre", at, Vector3(.118, .002, .118), Vector3(0, 45, 0))
				box(g, "brick", at + Vector3.UP * .002, Vector3(.078, .002, .078), Vector3(0, 45, 0))
		for i in 5:
			var at := Vector3((i - 2) * .76, .009, 0)
			for k in 4:
				var span := .49 - .074 * k
				box(g, ["brick", "ochre", "rug", "brick"][k], at + Vector3.UP * .002 * k,
					Vector3(span, .002, span), Vector3(0, 45, 0))

	func _window() -> void:
		var g := _module("RainWindow", WINDOW)
		var pane := MeshInstance3D.new()
		var quad := QuadMesh.new()
		quad.size = Vector2(4.6, 2.36)
		glass.shader = preload("res://shaders/rain_glass.gdshader")
		quad.material = glass
		pane.mesh = quad
		pane.name = "Glass"
		pane.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		g.add_child(pane)
		for i in 5:
			var x := (i - 2) * 1.15
			box(g, "iron", Vector3(x, 0, .049), Vector3(.055 if i % 4 else .112, 2.43, .106))
			box(g, "wainscot", Vector3(x, 0, .102), Vector3(.011, 2.35, .006))
		for y in [-1.18, .77, 1.18]:
			box(g, "iron", Vector3(0, y, .043), Vector3(4.69, .068, .081))
		box(g, "walnut", Vector3(0, -1.205, .124), Vector3(4.81, .083, .248))
		for i in 6:
			box(g, "wainscot", Vector3(0, 1.168 - .043 * i, .138), Vector3(4.72, .018, .082), Vector3(-19, 0, 0))
		for x in [-2.12, 2.13]:
			wire(g, "linen", Vector3(x, .92, .183), Vector3(x, 1.19, .183), .006)
		wire(g, "linen", Vector3(2.26, 1.14, .2), Vector3(2.26, .08, .2), .005)
		pole(g, "gilt", Vector3(2.26, .045, .2), .019, .073)
		light(g, Vector3(.85, .26, .45), "4abcf0", 1.89, 4.4)

	func _stairwell() -> void:
		var g := _module("StreetDoor", DOOR, 90.)
		solid(g, Vector3(0, 1.33, .109), Vector3(1.43, 2.66, .08))
		box(g, "timber", Vector3(0, 1.33, .092), Vector3(1.42, 2.66, .048))
		box(g, "walnut", Vector3(0, 1.11, .126), Vector3(1.14, 2.22, .024))
		for y in [.56, 1.67]:
			for x in [-.246, .246]:
				box(g, "timber", Vector3(x, y, .14), Vector3(.431, .913, .025))
				box(g, "board1", Vector3(x, y, .156), Vector3(.397, .876, .018))
		for x in [-.626, .626]:
			box(g, "walnut", Vector3(x, 1.33, .15), Vector3(.107, 2.66, .098))
		box(g, "pool", Vector3(0, 2.425, .129), Vector3(1.13, .289, .02))
		for x in [-.36, -.12, .12, .36]:
			box(g, "timber", Vector3(x, 2.425, .148), Vector3(.023, .294, .035))
		box(g, "brass", Vector3(-.44, 1.02, .176), Vector3(.092, .24, .025))
		pole(g, "gilt", Vector3(-.44, 1.06, .215), .029, .091, Vector3(90, 0, 0))
		pole(g, "gilt", Vector3(-.37, 1.06, .262), .019, .168, Vector3(0, 0, 90))
		box(g, "pool", Vector3(0, .012, .151), Vector3(1.125, .019, .035))
		light(g, Vector3(0, 2.48, .47), "ffbf79", 1.32, 2.64)
		light(g, Vector3(-.25, 2.42, 2.36), "ffd49c", 1.96, 3.19)
		light(g, Vector3(0, .124, .34), "ffa55b", .18, 1.02)
		var rack := _module("CoatRack", Vector3(-3.5, 0, .55), 90.)
		box(rack, "walnut", Vector3(0, 1.79, .073), Vector3(1.08, .125, .088))
		for x in [-.4, -.14, .14, .4]:
			wire(rack, "brass", Vector3(x, 1.76, .11), Vector3(x, 1.86, .214), .018)
		# The canvas satchel hangs by its strap beside the stairs.
		for side in [-1., 1.]:
			wire(rack, "bark", Vector3(-.14, 1.84, .19), Vector3(-.14 + side * .213, 1.16, .155), .017)
		box(rack, "mat", Vector3(-.14, 1.01, .16), Vector3(.46, .32, .156))
		box(rack, "teal", Vector3(-.14, 1.095, .249), Vector3(.45, .16, .027))
		box(rack, "brass", Vector3(-.14, 1.024, .274), Vector3(.074, .048, .022))
		solid(rack, Vector3(0, .96, .18), Vector3(1.08, 1.92, .218))

	func _library() -> void:
		var g := _module("Books", Vector3(-2.51, 0, -2.716))
		solid(g, Vector3(0, 1.39, 0), Vector3(1.52, 2.78, .41))
		box(g, "timber", Vector3(0, 1.39, -.186), Vector3(1.52, 2.78, .038))
		for side in [-.735, .735]:
			box(g, "walnut", Vector3(side, 1.39, 0), Vector3(.05, 2.78, .41))
		for tier in 7:
			var y := .525 + .367 * tier
			box(g, "walnut", Vector3(0, y, 0), Vector3(1.5, .044, .415))
			if tier == 6:
				break
			var x := -.69
			while x < .60:
				var w := rng.randf_range(.038, .09)
				var h := rng.randf_range(.195, .309)
				var at := Vector3(x + w * .5, y + .022 + h * .5, rng.randf_range(.007, .045))
				var binding: String = ["red", "mat", "teal", "bark", "ink", "board2", "linen"][rng.randi_range(0, 6)]
				box(g, binding, at, Vector3(w - .003, h, .226))
				box(g, "gilt", at + Vector3(0, h * .29, .115), Vector3(w * .77, .014, .004))
				x += w
				if rng.randf() < .08:
					x += .15
		for x in [-.352, .352]:
			box(g, "wainscot", Vector3(x, .263, 0), Vector3(.696, .484, .39))
			pole(g, "brass", Vector3(x, .383, .219), .029, .054, Vector3(90, 0, 0))
		# A rail light grazes the bindings.
		box(g, "brass", Vector3(0, 2.808, .205), Vector3(1.56, .059, .19))
		box(g, "pool", Vector3(0, 2.78, .274), Vector3(1.46, .021, .041))
		light(g, Vector3(.12, 2.55, .46), "ffbc74", .38, 1.76)

	# Round the edges of a subdivided box in metres so bolsters and thin
	# cushions share the same welt radius, even with very different aspect ratios.
	func _pad(g: Node3D, at: Vector3, size: Vector3, radius: float, tone: String, tilt := 0.) -> void:
		var block := BoxMesh.new()
		block.size = size
		block.subdivide_width = 15
		block.subdivide_height = 15
		block.subdivide_depth = 15
		var arrays := block.get_mesh_arrays()
		var points: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
		var normals: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL]
		var extent := size * .5 - Vector3.ONE * radius
		for i in points.size():
			var inner := points[i].clamp(-extent, extent)
			normals[i] = (points[i] - inner).normalized()
			points[i] = inner + normals[i] * radius
		arrays[Mesh.ARRAY_VERTEX] = points
		arrays[Mesh.ARRAY_NORMAL] = normals
		var cushion := ArrayMesh.new()
		cushion.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
		var part_mesh := MeshInstance3D.new()
		part_mesh.position = at
		part_mesh.rotation_degrees.x = tilt
		part_mesh.mesh = cushion
		part_mesh.material_override = finishes[tone]
		g.add_child(part_mesh)

	func _armchair() -> void:
		var g := _module("Armchair", REST, 65.)
		solid(g, Vector3(0, .534, 0), Vector3(1.125, 1.068, 1.042))
		for x in [-.424, .424]:
			for z in [-.37, .37]:
				pole(g, "walnut", Vector3(x, .09, z), .055, .18)
		_pad(g, Vector3(0, .237, 0), Vector3(1.08, .235, .997), .078, "walnut")
		_pad(g, Vector3(0, .454, .113), Vector3(.81, .212, .8), .096, "leather")
		_pad(g, Vector3(0, .731, -.34), Vector3(1.06, .78, .288), .138, "leather", -9.)
		for side in [-1., 1.]:
			_pad(g, Vector3(side * .461, .504, .084), Vector3(.21, .493, .85), .099, "leather")
			pole(g, "welt", Vector3(side * .461, .572, .509), .049, .012, Vector3(90, 0, 0))
			for j in 7:
				pole(g, "brass", Vector3(side * .46, .25 + j * .036, .514), .009, .008, Vector3(90, 0, 0))
		for x in [-.27, 0., .27]:
			pole(g, "walnut", Vector3(x, .876, -.219), .024, .021, Vector3(90, 0, 0))
		# Knitted throw over the far arm.
		_pad(g, Vector3(-.46, .751, .152), Vector3(.257, .046, .441), .019, "linen")
		_pad(g, Vector3(-.579, .512, .152), Vector3(.044, .48, .443), .019, "linen")
		for z in [-.008, .016, .30, .324]:
			box(g, "brick", Vector3(-.46, .775, z), Vector3(.24, .003, .012))
		var lamp := _module("ReadingLight", Vector3(-2.93, 0, -2.046))
		pole(lamp, "timber", Vector3(0, .043, 0), .21, .086)
		pole(lamp, "brass", Vector3(0, .916, 0), .025, 1.681)
		for y in [.1, 1.25, 1.36]:
			pole(lamp, "gilt", Vector3(0, y, 0), .051, .059)
		solid(lamp, Vector3(0, .91, 0), Vector3(.479, 1.82, .479))
		_shade(lamp, Vector3(0, 1.658, 0), .272, .179, .425, "pool")
		for i in 36:
			var radial := Vector3(cos(TAU * i / 36.), 0, sin(TAU * i / 36.))
			wire(lamp, "warm", Vector3.UP * 1.45 + radial * .271, Vector3.UP * 1.866 + radial * .18, .005)
		light(lamp, Vector3(0, 1.46, .078), "ff9c4c", 2.85, 3.67)
		downlight(lamp, Vector3(0, 1.433, .106), Vector3(.74, .22, 1.28), "ffba6f", 4.7, 63.)

	func _shade(g: Node3D, at: Vector3, bottom: float, top: float, height: float, tone: String) -> void:
		var cone := CylinderMesh.new()
		cone.bottom_radius = bottom
		cone.top_radius = top
		cone.height = height
		cone.material = finishes[tone]
		var shade := MeshInstance3D.new()
		shade.mesh = cone
		shade.position = at
		g.add_child(shade)
		pole(g, "brass", at + Vector3.UP * height * .5, top + .005, .012)
		pole(g, "brass", at - Vector3.UP * height * .5, bottom + .005, .012)

	func _table(g: Node3D, width: float, depth: float, height: float) -> void:
		solid(g, Vector3.UP * height * .5, Vector3(width, height, depth))
		box(g, "honey", Vector3.UP * (height - .037), Vector3(width, .074, depth))
		box(g, "walnut", Vector3.UP * (height - .113), Vector3(width - .095, .081, depth - .103))
		for x in [-1., 1.]:
			for z in [-1., 1.]:
				var foot := Vector3(x * (width * .5 - .092), 0, z * (depth * .5 - .09))
				box(g, "walnut", foot + Vector3.UP * (height - .1) * .5, Vector3(.087, height - .1, .087))
				box(g, "brass", foot + Vector3.UP * .036, Vector3(.092, .072, .092))

	func _desk() -> void:
		var g := _module("ReconciliationDesk", DESK)
		_table(g, 2.45, .96, .798)
		for j in 3:
			var at := Vector3(.82, .22 + .17 * j, .014)
			box(g, "walnut", at, Vector3(.513, .164, .793))
			box(g, "board3", at + Vector3.BACK * .41, Vector3(.492, .141, .033))
			box(g, "brass", at + Vector3.BACK * .444, Vector3(.134, .027, .036))
		box(g, "mat", Vector3(.086, .803, .06), Vector3(1.48, .01, .79))
		_terminal(g)
		_desk_lamp(g)
		# The top sheet is creased back towards the light.
		var slip := _module("FoldedReceipt", DESK + Vector3(-.486, .81, .212), -16.)
		box(slip, "linen", Vector3.ZERO, Vector3(.32, .006, .345))
		box(slip, "slip", Vector3(0, .005, 0), Vector3(.193, .003, .307))
		for i in 12:
			box(slip, "ink", Vector3(-.024, .007, -.127 + i * .013), Vector3(.091, .001, .003))
			box(slip, "ink", Vector3(.059, .007, -.127 + i * .013), Vector3(.028, .001, .004))
		box(slip, "slip", Vector3(0, .048, .092), Vector3(.193, .003, .15), Vector3(34, 0, 0))
		box(slip, "red", Vector3(.028, .064, .071), Vector3(.093, .004, .02), Vector3(34, 0, 0))
		wire(g, "ink", Vector3(-.226, .816, .28), Vector3(-.167, .816, .089), .008)
		for i in 4:
			box(g, "paper" if i % 2 else "slip", Vector3(.846, .801 + .005 * i, -.212), Vector3(.314, .005, .373), Vector3(0, 6 * i, 0))
		var extract := _module("Extract", DESK + Vector3(.846, .82, -.212), 18.)
		for i in 10:
			var z := -.08 + .021 * i
			box(extract, "ink", Vector3(-.023, .001, z), Vector3(.192, .002, .004))
			box(extract, "ink", Vector3(.108, .001, z), Vector3(.032, .002, .004))
		box(extract, "teal", Vector3(-.064, .001, -.129), Vector3(.129, .003, .033))
		box(extract, "brass", Vector3(.094, .006, -.167), Vector3(.015, .009, .083))
		_mug(g, Vector3(.884, .798, .207))
		light(g, Vector3(-.28, 1.44, .74), "ffb466", 1.39, 3.61)

	func _terminal(g: Node3D) -> void:
		var screen := Vector3(.17, 1.18, -.07)
		_pad(g, screen + Vector3.FORWARD * .15, Vector3(.799, .519, .308), .04, "ink")
		box(g, "iron", screen + Vector3.BACK * .013, Vector3(.748, .481, .027))
		box(g, "screen", screen + Vector3.BACK * .032, Vector3(.686, .384, .012))
		for side in [-.159, .159]:
			var panel := screen + Vector3(side, 0, .04)
			box(g, "phosphor", panel + Vector3.UP * .145, Vector3(.262, .012, .002))
			for j in 4:
				box(g, "teal", panel + Vector3.UP * (.086 - j * .068), Vector3(.265, .043, .002))
				for k in 2:
					var length := rng.randf_range(.047, .205)
					box(g, "phosphor", panel + Vector3(-.11 + length * .5, .091 - j * .068 - k * .012, .002),
						Vector3(length, .004, .002))
		for i in 15:
			box(g, "rubber", screen + Vector3(-.236 + i * .034, .26, -.203), Vector3(.013, .004, .112))
		box(g, "ink", Vector3(.17, .867, -.194), Vector3(.69, .117, .347))
		box(g, "rubber", Vector3(.074, .875, -.014), Vector3(.355, .023, .017))
		box(g, "ready", Vector3(.419, .869, -.011), Vector3(.084, .023, .021))
		reader_light = light(g, Vector3(.419, .878, .043), "51ffde", .041, .31)
		box(g, "ink", Vector3(.176, .83, .215), Vector3(.623, .044, .218))
		for row in 5:
			for col in 15:
				if row == 4 and col in range(4, 11):
					continue
				box(g, "keys" if col < 14 else "gilt", Vector3(-.096 + col * .039, .861, .139 + row * .038),
					Vector3(.035, .023, .032))
		box(g, "keys", Vector3(.177, .861, .291), Vector3(.267, .023, .032))

	func _desk_lamp(g: Node3D) -> void:
		var base := Vector3(-.912, .8, -.207)
		var crown := Vector3(-.514, 1.533, -.038)
		pole(g, "ink", base + Vector3.UP * .023, .168, .046)
		pole(g, "brass", base + Vector3.UP * .052, .143, .024)
		var elbow := base + Vector3(-.034, .57, 0)
		for offset in [-.024, .024]:
			var joint: Vector3 = elbow + Vector3.BACK * offset
			wire(g, "gilt", base + Vector3.BACK * offset, joint, .013)
			wire(g, "brass", joint, crown + Vector3.BACK * offset, .016)
		pole(g, "brass", elbow, .046, .101, Vector3(90, 0, 0))
		pole(g, "gilt", crown, .055, .097)
		_shade(g, crown - Vector3.UP * .147, .227, .101, .212, "teal")
		pole(g, "lamp", crown - Vector3.UP * .264, .208, .016)
		var bulb := crown - Vector3.UP * .295
		downlight(g, bulb, Vector3(-.327, .808, .195), "ffbd61", 1.69, 61.)
		light(g, bulb, "ffab48", .49, 1.3)

	func _mug(g: Node3D, at: Vector3) -> void:
		pole(g, "cream", at + Vector3.UP * .066, .068, .132)
		pole(g, "espresso_bean", at + Vector3.UP * .133, .059, .003)
		pole(g, "teal", at + Vector3.UP * .116, .069, .015)
		for i in 10:
			var a := PI * i / 10.
			var b := a + PI / 10.
			var start := at + Vector3(.061, .07, 0)
			wire(g, "cream", start + Vector3(sin(a), cos(a), 0) * .049,
				start + Vector3(sin(b), cos(b), 0) * .049, .01)

	func _research() -> void:
		var g := _module("ResearchTable", RESEARCH)
		_table(g, 1.8, 1.1, .49)
		# Naila's foldout map. Coloured lines share the interchange at the bend.
		var paper := _module("TransitMap", RESEARCH + Vector3(-.2, .498, -.043), 8.)
		box(paper, "paper", Vector3.ZERO, Vector3(1.09, .014, .782))
		for i in 12:
			box(paper, "linen", Vector3(-.48 + i * .086, .008, 0), Vector3(.009, .002, .732))
		for i in 7:
			box(paper, "linen", Vector3(0, .008, -.326 + i * .106), Vector3(1.037, .002, .009))
		var routes := [
			[Vector2(-.49, .212), Vector2(-.253, .212), Vector2(-.068, .027), Vector2(.48, .027)],
			[Vector2(-.221, -.32), Vector2(-.068, -.167), Vector2(-.068, .027), Vector2(.21, .305)],
			[Vector2(.44, -.317), Vector2(.276, -.153), Vector2(.276, .18), Vector2(.44, .18)]
		]
		for i in routes.size():
			var previous := Vector3.ZERO
			for stop: Vector2 in routes[i]:
				var station := Vector3(stop.x, .014, stop.y)
				if previous != Vector3.ZERO:
					wire(paper, ["teal", "red", "ink"][i], previous, station, .009)
				pole(paper, "ink", station, .024, .023)
				pole(paper, "slip", station + Vector3.UP * .013, .015, .005)
				previous = station
		var notes := _module("BanProtocol", RESEARCH + Vector3(.57, .51, .109), -7.)
		box(notes, "walnut", Vector3.ZERO, Vector3(.384, .04, .53))
		box(notes, "slip", Vector3(0, .024, 0), Vector3(.339, .008, .477))
		box(notes, "metal", Vector3(0, .04, -.226), Vector3(.16, .025, .058))
		for i in 9:
			box(notes, "ink", Vector3(-.018, .029, -.143 + i * .029), Vector3(.17, .002, .007))
			box(notes, "teal", Vector3(.126, .029, -.143 + i * .029), Vector3(.021, .002, .012))
		box(notes, "red", Vector3(-.034, .032, .155), Vector3(.179, .005, .044), Vector3(0, 9, 0))
		var cork := _module("CorkNotes", RESEARCH + Vector3(.546, .505, -.316))
		box(cork, "cork", Vector3.ZERO, Vector3(.44, .03, .298))
		for i in 2:
			var at := Vector3(-.094 + i * .18, .018, .002)
			box(cork, "paper" if i else "linen", at, Vector3(.169, .005, .197), Vector3(0, 9 - i * 18, 0))
			pole(cork, "red", at + Vector3(0, .013, -.066), .016, .022)
		downlight(g, Vector3(.74, 2.92, -.96), Vector3(-.12, .5, .15), "ffce8d", 3.8, 44.)

	func _tea() -> void:
		var g := _module("TeaChest", Vector3(2.612, 0, -2.265))
		_table(g, 1.166, .776, .751)
		var pot := Vector3(-.227, .751, .065)
		_shade(g, pot + Vector3.UP * .139, .154, .116, .247, "enamel")
		pole(g, "brass", pot + Vector3.UP * .284, .032, .049)
		wire(g, "enamel", pot + Vector3(.091, .105, 0), pot + Vector3(.225, .262, 0), .043)
		for i in 16:
			var a := PI * i / 16.
			var b := a + PI / 16.
			var start := pot + Vector3.UP * .217
			wire(g, "timber", start + Vector3(cos(a), sin(a), 0) * .17,
				start + Vector3(cos(b), sin(b), 0) * .17, .015)
		var soil := Vector3(.293, .973, -.102)
		_shade(g, soil - Vector3.UP * .111, .123, .16, .22, "brick")
		pole(g, "bark", soil + Vector3.UP * .009, .144, .012)
		shrub(g, soil, 1.46, 32)
