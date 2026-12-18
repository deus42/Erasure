extends SceneTree
## E0 on embedded Forward+ Vulkan or Metal. Use --fixed-fps 30.
## Pass -- <output directory> closeups (1440p), film (1080p), or film shots
## (1440p film with lossless UI stills from the same frame readbacks).
## The host runner audits final logs and monitor receipts after process exit.

const Player = preload("res://scripts/player_controller.gd")
const Lens = preload("res://scripts/iso_camera.gd")
const FPS := 30
const FRAMES := 60 * FPS
const CLOSE_ZOOM := 3.0
const STILL_SIZE := Vector2i(2560, 1440)
const FILM_SIZE := Vector2i(1920, 1080)
const RECEIPT := "clue_cafe_receipt"
const NOTICE := "clue_clinic_notice"
const VAN := "clue_van_manifest"
const SCANNER := "clue_gate_scanner"
const CLUES := [RECEIPT, NOTICE, VAN, SCANNER]
const ROUTE := ["lira", RECEIPT, NOTICE, VAN, SCANNER, "ban"]
const COUNTER_SIDE := Vector3(-6.85, 0.12, -7.52)
const NORTH_WEST := Vector3(-3.94, 0.06, -6.75)
const NORTH_EAST := Vector3(3.94, 0.06, -6.75)
const VAN_CURB := Vector3(7.5, 0.12, -5.0)
const FRONTAGE := Vector3(4.4, 0.12, -9.1)

var out: String
var mode: String
var with_shots := false
var still_frames := {}
var size: Vector2i
var world: Node3D
var hero: Player
var camera: Lens
var hud: CornerHud
var store: DialogueStore
var interaction: WorldInteraction
var capsule: CollisionShape3D
var probe := PhysicsShapeQueryParameters3D.new()
var previous: Vector3
var physics_ticks := 0
var penetrations := 0
var npc_hits := 0
var max_step := 0.0
var travelled := 0.0
var steps := 0
var jog_steps := 0
var toggles := 0
var frame := 0
var checks := 0
var errors: Array[String] = []
var events: Array[Dictionary] = []
var arrivals: Array[String] = []
var report := {}


func _initialize() -> void:
	_run.call_deferred()


func _check(ok: bool, label: String) -> bool:
	checks += 1
	if not ok:
		errors.append(label)
		printerr("CHECK_FAILED ", label)
	return ok


func _write(name: String, data: Dictionary) -> void:
	var file := FileAccess.open(out.path_join(name), FileAccess.WRITE)
	if _check(file != null, "write " + name):
		file.store_string(JSON.stringify(data, "  ", true, true) + "\n")
		file.close()


func _physics_process(_delta: float) -> bool:
	if capsule == null:
		return false
	physics_ticks += 1
	var step := (hero.global_position - previous).slide(Vector3.UP).length()
	previous = hero.global_position
	travelled += step
	max_step = maxf(max_step, step)
	# Same obstacle mask and 1 cm clearance tolerance as qa_collision_grid.
	probe.transform = capsule.global_transform
	for hit: Dictionary in world.get_world_3d().direct_space_state.intersect_shape(probe):
		penetrations += 1
		if hit.collider.get_parent() in [world.get_node("Cast/Lira"), world.get_node("Cast/Ban")]:
			npc_hits += 1
		if penetrations <= 3:
			print("HIT ", hit.collider.get_path(), " ", hero.global_position)
	return false


func _run() -> void:
	var args := OS.get_cmdline_user_args()
	with_shots = args.size() == 3 and args[1] == "film" and args[2] == "shots"
	if not with_shots and (args.size() != 2 or args[1] not in ["film", "closeups"]):
		printerr("Usage: -- <output directory> closeups|film [shots]")
		quit(2)
		return
	out = ProjectSettings.globalize_path(args[0])
	mode = args[1]
	size = STILL_SIZE if mode == "closeups" or with_shots else FILM_SIZE
	_check(DirAccess.make_dir_recursive_absolute(out) == OK, "output directory")
	_check(DisplayServer.get_name() == "embedded", "embedded only")
	_check(RenderingServer.get_current_rendering_driver_name() in ["vulkan", "metal"], "Vulkan or Metal")
	_check(RenderingServer.get_current_rendering_method() == "forward_plus", "Forward+")
	# Fixed-step capture is independent of the display's VSync setting.
	await process_frame
	_check(is_equal_approx(root.get_process_delta_time(), 1.0 / FPS), "fixed 30 fps")
	var subdir := "movie" if mode == "film" else "closeups"
	_check(DirAccess.make_dir_recursive_absolute(out.path_join(subdir)) == OK, subdir)
	if with_shots:
		_check(DirAccess.make_dir_recursive_absolute(out.path_join("shots")) == OK, "shots")
	if errors.is_empty():
		await _capture()
	print("RESULT ", "PASS" if errors.is_empty() else "FAIL", " ", mode, " issues=", errors.size())
	quit(0 if errors.is_empty() else 1)


func _capture() -> void:
	if root.size != size:
		root.size = size
	world = load("res://scenes/corner_main.tscn").instantiate()
	root.add_child(world)
	current_scene = world
	await world.navigation_ready
	hero = world.hero
	camera = root.get_camera_3d()
	hud = world.hud
	store = world.store
	interaction = world.interaction
	var store_ref: WeakRef = weakref(store)
	hero.footstep.connect(func(jog: bool):
		steps += 1
		if jog:
			jog_steps += 1)
	hero.umbrella_toggled.connect(func(_open: bool): toggles += 1)
	interaction.interaction_triggered.connect(func(id: String, _kind: String): arrivals.append(id))
	capsule = hero.get_node("CollisionShape3D")
	var shape: CapsuleShape3D = capsule.shape.duplicate()
	shape.radius -= 0.01
	shape.height -= 0.02
	probe.shape = shape
	probe.collision_mask = 1
	previous = hero.global_position
	await _wait(96)
	print("FRAME ", root.size.x, "x", root.size.y, " ", mode)
	_check(root.size == size and is_equal_approx(root.scaling_3d_scale, 1.0), "native pixels")
	_check(is_equal_approx(camera._zoom, 1.0) and store.lang == "uk", "opening camera and language")
	_check(world.audio.get_load_errors().is_empty() and world.audio.get_loaded_stem_names().size() == 12, "audio")
	report = {"mode": mode, "dimensions": [size.x, size.y], "scale": root.scaling_3d_scale,
		"physics_hz": Engine.physics_ticks_per_second, "driver": RenderingServer.get_current_rendering_driver_name(),
		"vsync": DisplayServer.window_get_vsync_mode(), "fixed_delta_s": root.get_process_delta_time(),
		"pipeline_cache": ProjectSettings.get_setting("rendering/rendering_device/pipeline_cache/enable"),
		"renderer": RenderingServer.get_current_rendering_method(), "display": DisplayServer.get_name()}
	_mouse(Vector2.ZERO)
	if mode == "closeups":
		await _closeups()
	else:
		report.shots = []
		RenderingServer.frame_post_draw.connect(_record)
		await _film()
		RenderingServer.frame_post_draw.disconnect(_record)
		_check(frame == FRAMES, "continuous movie length")
		_check(report.shots.size() == (6 if with_shots else 1), "film stills")
		report.frames = frame
		report.fps = FPS
	_check(physics_ticks > 0 and penetrations == 0 and npc_hits == 0, "collision")
	_check(max_step <= Player.JOG_SPEED / Engine.physics_ticks_per_second + 0.01, "continuous movement")
	_check(steps > 0 and travelled > 25.0, "walking route")
	capsule = null
	store = null
	world.queue_free()
	# Dummy processes audio on wall time even during a fixed-step simulation.
	for i in 18:
		await process_frame
		OS.delay_msec(15)
	_check(not is_instance_valid(world) and store_ref.get_ref() == null, "scene teardown")
	report.merge({"physics_samples": physics_ticks, "penetrations": penetrations, "npc_penetrations": npc_hits,
		"steps": steps, "jog_steps": jog_steps, "distance_m": travelled, "max_step_m": max_step,
		"route": arrivals, "events": events, "checks": checks, "failures": errors})
	_write(mode + ".json", report)


func _wait(count: int) -> void:
	for i in count:
		await process_frame


func _key(code: Key) -> void:
	var event := InputEventKey.new()
	event.physical_keycode = code
	event.keycode = code
	event.pressed = true
	root.push_input(event, true)
	event.pressed = false
	root.push_input(event, true)


func _mouse(pos: Vector2) -> void:
	var motion := InputEventMouseMotion.new()
	motion.position = pos
	root.push_input(motion, true)


func _click(pos: Vector2, jog := false) -> void:
	_mouse(pos)
	var event := InputEventMouseButton.new()
	event.position = pos
	event.button_index = MOUSE_BUTTON_LEFT
	event.double_click = jog
	event.pressed = true
	root.push_input(event, true)
	event.pressed = false
	root.push_input(event, true)


func _png(name: String) -> void:
	await RenderingServer.frame_post_draw
	var pixels := root.get_texture().get_image()
	if _check(pixels != null and pixels.get_size() == size, "readback " + name):
		_check(pixels.save_png(out.path_join(name)) == OK, "save " + name)
	await process_frame


func _arrived(id: String) -> bool:
	var item := interaction.get_node(id) as Interactable3D
	for i in 12 * FPS:
		await process_frame
		if hud.is_modal_open():
			break
	if not _check(hud.get_mode() == "dialogue" and hud._current_id == id, "arrival " + id):
		return false
	_check(hero.global_position.distance_to(item.approach_position) <= 0.23, "approach " + id)
	_check(camera._in_conversation and hero._input_blocked and not hero.is_moving(), "focus " + id)
	if item.kind == "npc":
		var actor := world.get_node("Cast/" + id.capitalize())
		var anim := actor.find_child("AnimationPlayer", true, false) as AnimationPlayer
		_check(anim.is_playing() and anim.current_animation == "Talk", "talk " + id)
		var portrait := hud._dlg_portrait
		_check(portrait.is_visible_in_tree() and portrait.texture != null
			and portrait.texture.resource_path == "res://assets/portraits/contact_%s.png" % id, "portrait " + id)
	else:
		_check(item.inspected and store.is_inspected(id), "inspect " + id)
	print("ARRIVAL ", id, " ", hero.global_position, " frame=", frame)
	return true


func _fade_count() -> int:
	var count := 0
	for mesh: MeshInstance3D in world._foreground:
		if mesh.cast_shadow == GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			count += 1
	_check(count > 0 and count == world._foreground.size(), "gate foreground")
	return count


func _closeups() -> void:
	await _png("explore_1440.png")
	# A second physical lens lets us see under the canopy and along the kerb.
	# Leave the follow camera, actors, lighting and gameplay fade untouched.
	var lens := Camera3D.new()
	lens.fov = camera.fov
	lens.far = camera.far
	lens.near = camera.near
	lens.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	world.add_child(lens)
	report.shots = []
	for shot in [
		["lira", "lira_cafe", Vector3(-5.65, 1.30, -8.37), 80.0, 11.0],
		[NOTICE, "bus_shelter", Vector3(-10.56, 1.45, -4.25), 67.0, 11.0],
		[VAN, "van_manifest", Vector3(9.50, 1.00, -3.94), -120.0, 29.0],
		["ban", "ban_gate", Vector3(4.65, 1.17, -11.36), -64.0, 16.0],
	]:
		var id: String = shot[0]
		if id == VAN:
			await _cross_street()
			# Fold the clear canopy for the high angle over the manifest.
			_key(KEY_1)
			_check(not hero.is_umbrella_open(), "unobstructed van and gate portraits")
		interaction.interact_with_id(id)
		if not await _arrived(id):
			return
		await _wait(32)
		if id == "ban":
			report.shadows_only = _fade_count()
		hud.visible = false
		lens.rotation_degrees = Vector3(-shot[4], shot[3], 0)
		lens.global_position = shot[2] + lens.global_basis.z * (Lens.OVERVIEW_DISTANCE / CLOSE_ZOOM)
		lens.make_current()
		await _wait(24)
		var filename := "closeups/closeup_%s_3x.png" % shot[1]
		var item := interaction.get_node(id) as Interactable3D
		for point: Vector3 in [hero.global_position, hero.global_position + Vector3.UP * 2.22, item.focus_point]:
			_check(lens.is_position_in_frustum(point), "framing " + id)
		await _png(filename)
		report.shots.append({"path": filename, "zoom": CLOSE_ZOOM, "yaw": shot[3], "pitch": shot[4],
			"umbrella_open": hero.is_umbrella_open(), "focus": str(shot[2]),
			"hero": str(hero.global_position), "sha256": FileAccess.get_sha256(out.path_join(filename))})
		camera.make_current()
		hud.visible = true
		_key(KEY_ESCAPE)
		await _wait(5)


func _record() -> void:
	if not errors.is_empty() or frame >= FRAMES:
		return
	var pixels := root.get_texture().get_image()
	if _check(pixels != null and pixels.get_size() == size, "movie pixels"):
		if still_frames.has(frame):
			var filename: String = still_frames[frame]
			var png := out.path_join(filename)
			if _check(pixels.save_png(png) == OK, "save " + filename):
				var digest := FileAccess.get_sha256(png)
				report.shots.append({"path": filename, "frame": frame, "sha256": digest})
				print("SHOT ", frame, " ", filename, " ", digest)
		var path := out.path_join("movie/%05d.jpg" % frame)
		if _check(pixels.save_jpg(path, 0.98) == OK, "save movie frame"):
			frame += 1


func _mark(beat: String, still := "", settle_frames := 0) -> void:
	# Let the conversation camera settle without pausing or extending the take.
	if with_shots and not still.is_empty():
		still_frames[frame + settle_frames] = "shots/%s_1440.png" % still
	events.append({"beat": beat, "frame": frame, "seconds": float(frame) / FPS,
		"hero": str(hero.position), "mode": hud.get_mode(), "lang": store.lang,
		"case_ready": store.case_ready, "gate_window_2130": store.facts.has("gate_window_2130"),
		"clues": store.discovered_clues.size()})
	print("BEAT ", frame, " ", beat, " ", hero.position)


func _until(seconds: float) -> void:
	# Absolute cuts are only for pacing. Never skip a rendered frame or shorten
	# a dialogue hold to make up time spent walking.
	await _wait(maxi(0, roundi(seconds * FPS) - frame))


func _go(goal: Vector3, jog := true) -> void:
	var target := hero.command_move_to(goal, jog)
	for i in 8 * FPS:
		await process_frame
		if not hero.is_moving():
			break
	_check(hero.position.distance_to(target) < 0.24, "waypoint " + str(goal))


func _cross_street() -> void:
	for curb: Vector3 in [NORTH_WEST, NORTH_EAST, VAN_CURB]:
		await _go(curb)


func _select(id: String, jog := false) -> bool:
	var item := interaction.get_node(id) as Interactable3D
	var point := camera.unproject_position(item.focus_point)
	# If the curb or the shelter blocks the ray, approach on foot before picking.
	if not root.get_visible_rect().has_point(point) or interaction._pick(point) != item:
		await _go(item.approach_position, jog)
		await _wait(12)
	point = camera.unproject_position(item.focus_point)
	_mouse(point)
	await _wait(4)
	point = camera.unproject_position(item.focus_point)
	if not _check(root.get_visible_rect().has_point(point) and interaction._pick(point) == item, "pick " + id):
		return false
	_click(point, jog)
	_mouse(Vector2.ZERO)
	return await _arrived(id)


func _dismiss(key: Key) -> void:
	_key(key)
	await _wait(2)
	_check(not hud.is_modal_open() and not camera._in_conversation and not hero._input_blocked, "resume")


func _inspect(id: String, number: int) -> void:
	_mark(id)
	_check(store.discovered_clues.size() == number and store.discovered_clues.back() == id, "clue " + id)
	await _wait(78)
	await _dismiss(KEY_1)
	await _wait(8)
	_check(hud._toast.visible, "clue toast " + id)


func _check_highlight() -> void:
	var tags := hud.get_visible_tag_rects()
	var pips := hud.get_visible_edge_pip_rects()
	_check(interaction.highlight_active and tags.size() == 3, "Tab labels")
	_check(pips.size() == 3, "Tab edge pips")
	var markers := tags + pips
	for i in markers.size():
		_check(root.get_visible_rect().encloses(markers[i]), "visible marker")
		for j in i:
			_check(not markers[i].intersects(markers[j]), "separate markers")
	var names: Array[String] = []
	for pip in hud._pip_pool:
		if pip.is_visible_in_tree():
			_check(pip.get_global_rect().get_center().x > size.x * 0.5, "east pip")
			names.append((pip.get_node("Row/Name") as Label).text)
	for id: String in ["ban", VAN, SCANNER]:
		_check(store.get_label(id) in names, "off-screen " + id)
	for item in interaction.get_interactables():
		_check(item.get_node("Indicator").visible, "halo " + item.interact_id)
	report.visible_labels = tags.size()
	report.edge_pips = pips.size()
	report.edge_pip_names = names


func _check_phone(phone: Dictionary) -> void:
	_check(hud.get_mode() == "phone" and phone.clue_count == 4 and phone.clue_total == 4, "phone 4/4")
	_check(phone.contacts[0].met and phone.contacts[1].met, "phone contacts")
	var portraits: Array[String] = []
	for image: TextureRect in hud._phone.find_children("*", "TextureRect", true, false):
		if image.is_visible_in_tree() and image.texture:
			portraits.append(image.texture.resource_path)
	for contact: Dictionary in phone.contacts:
		var path := "res://assets/portraits/contact_%s.png" % contact.id
		_check(contact.portrait_path == path and path in portraits, "phone " + path)

	# The pinned deduction displaces the scanner from the four visible rows.
	# The full journal still has to place the 21:30 source before case readiness.
	var keys: Array[String] = []
	for entry: Dictionary in store.phone_logs:
		keys.append(entry.key)
	var expected := [VAN + ".log", "log.mismatch", SCANNER + ".log", "log.case_ready",
		"log.ban_met", "log.ban_cooperated"]
	_check(keys.slice(-expected.size()) == expected and keys.count("log.case_ready") == 1, "case log order")
	_check("21:30" in store.t(SCANNER + ".log") and "UNTAGGED" in store.t(SCANNER + ".log"), "scanner source")
	report.phone_history = store.phone_logs
	var visible_keys := ["log.mismatch", "log.case_ready", "log.ban_met", "log.ban_cooperated"]
	if not _check(phone.logs.size() == visible_keys.size(), "four phone rows"):
		return
	var labels: Array[String] = []
	for label: Label in hud._phone.find_children("*", "Label", true, false):
		if label.is_visible_in_tree():
			labels.append(label.text)
	for i in visible_keys.size():
		var row: Dictionary = phone.logs[i]
		_check(row.pinned == (i == 0) and row.tag == ("LOG" if i == 2 else "CHECK")
			and row.text == store.t(visible_keys[i]) and row.text in labels, "phone " + visible_keys[i])


func _check_pause() -> void:
	var sliders := hud._pause.find_children("*", "HSlider", true, false)
	_check(hud.get_mode() == "pause" and sliders.size() == 3, "audio controls")
	var left: Array[float] = []
	for slider: HSlider in sliders:
		left.append((slider.get_parent().get_child(0) as Control).global_position.x)
	for label: Label in hud._pause.find_children("*", "Label", true, false):
		if label.text == "M":
			left.append((label.get_parent() as Control).global_position.x)
		elif label.text == store.t("pause.language"):
			left.append(label.global_position.x)
	report.pause_left_px = left
	_check(left.size() == 5 and left.max() == left.min(), "pause left alignment")


func _film() -> void:
	_mark("explore", "explore")
	var dock := hud.get_node("Root/Dock") as Control
	var status := hud.get_node("Root/StatusChip") as Control
	var covered := dock.size.x * dock.size.y + status.size.x * status.size.y
	report.dock_height = dock.size.y
	report.clear_percent = 100.0 * (1.0 - covered / (size.x * size.y))
	_check(dock.visible and status.visible and dock.size.y == roundf(42 * hud.get_hud_unit())
		and report.clear_percent >= 98.5, "HUD")
	_check((status.find_child("Untagged", true, false) as Label).text == "UNTAGGED", "registry")
	_check(hud.get_visible_edge_pip_rects().is_empty() and hud.get_visible_tag_count() == 0, "clean spawn")
	if not with_shots:
		still_frames[frame] = "explore_1080.png"
	await _until(2.4)
	_key(KEY_TAB)
	await _wait(4)
	_mark("highlight", "tab_highlight")
	_check_highlight()
	await _until(5.2)
	_key(KEY_TAB)
	await _wait(6)
	_check(not interaction.highlight_active and hud.get_visible_tag_count() == 0
		and hud.get_visible_edge_pip_rects().is_empty(), "Tab off")
	if not await _select("lira"):
		return
	_mark("lira", "dialogue_lira", 60)
	_check(hud._current_view.choices[0].tag_label == "Читати людей", "UK Lira choice")
	await _wait(74)
	_key(KEY_1)
	_mark("read_people")
	_check(store.facts.has("lira_stakes") and toggles == 0, "read people")
	await _wait(71)
	_key(KEY_2)
	_mark("accept")
	_check(store.case_accepted, "accepted")
	await _wait(71)
	await _dismiss(KEY_2)
	await _go(COUNTER_SIDE, false)
	_key(KEY_F)
	if not await _arrived(RECEIPT):
		return
	await _inspect(RECEIPT, 1)

	_key(KEY_1)
	_mark("umbrella_down")
	_check(not hero.is_umbrella_open() and not world.audio.is_umbrella_open(), "umbrella down")
	await _wait(24)
	_key(KEY_1)
	_mark("umbrella_up")
	_check(hero.is_umbrella_open() and world.audio.is_umbrella_open() and toggles == 2, "umbrella up")
	if not await _select(NOTICE, true):
		return
	await _inspect(NOTICE, 2)

	_mark("crosswalk")
	await _cross_street()

	# Keyed toasts retranslate live on UK ↔ EN switches. Keep the cut between notices.
	_check(not hud._toast.visible and hud._toast_queue.is_empty(), "UK notices finished")
	var lang := hud.find_child("Dock_lang", true, false) as Control
	_click(lang.get_global_rect().get_center())
	_mouse(Vector2.ZERO)
	await _wait(10)
	_mark("english")
	_check(store.lang == "en", "EN dock")
	if not await _select(VAN, true):
		return
	await _inspect(VAN, 3)
	_check(store.facts.has("bay04_mismatch") and jog_steps > 0, "Bay 04 mismatch and jog")
	_check(store.case_accepted and not store.case_ready and not store.facts.has("gate_window_2130"),
		"manifest alone does not establish the gate window")

	await _go(FRONTAGE)
	await _wait(8)
	if not await _select(SCANNER):
		return
	await _inspect(SCANNER, 4)
	_check(store.facts.has("gate_window_2130") and store.case_ready, "scanner establishes 21:30 before Ban")
	await _wait(7)
	if not await _select("ban"):
		return
	_mark("ban", "dialogue_ban_en", 60)
	await _wait(80)
	report.shadows_only = _fade_count()
	_check(hud._current_view.choices[1].tag_label == "Bay 04 Log", "EN Ban evidence")
	_key(KEY_2)
	_mark("bay_04_log")
	_check(store.ban_cooperated and store.facts.get("ban_evidence") == VAN, "Ban accepts evidence")
	await _wait(79)
	await _dismiss(KEY_3)
	await _wait(11)

	_key(KEY_J)
	await _wait(4)
	_mark("phone", "phone", 30)
	var phone := store.get_phone_snapshot()
	_check_phone(phone)
	_check(store.case_ready and arrivals == ROUTE and store.discovered_clues == CLUES, "complete route")
	report.merge({"case_accepted": store.case_accepted, "ban_cooperated": store.ban_cooperated,
		"case_ready": store.case_ready, "clues": store.discovered_clues, "phone": phone,
		"languages": [events.front().lang, store.lang], "umbrella_toggles": toggles})
	await _wait(99)
	await _dismiss(KEY_J)
	await _wait(9)
	_key(KEY_ESCAPE)
	await _wait(5)
	_mark("pause_audio", "pause", 12)
	_check_pause()
	await _wait(23)
	_key(KEY_M)
	await _wait(25)
	_check(world.audio.is_muted(), "mute")
	_key(KEY_M)
	await _wait(26)
	_check(not world.audio.is_muted(), "unmute")
	await _dismiss(KEY_ESCAPE)
	_mark("resume")
	_check(frame <= FRAMES - FPS, "quiet ending")
	await _until(float(FRAMES) / FPS)
	_check(store.lang == "en" and not hud.is_modal_open(), "final EN gameplay")
	if hud._toast.visible:
		report.final_toast = hud._toast_label.text
		_check(not RegEx.create_from_string("[А-Яа-яІіЇїЄєҐґ]").search(report.final_toast), "final EN toast")
