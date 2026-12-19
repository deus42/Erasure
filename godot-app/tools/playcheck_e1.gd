extends "res://tools/check_evening1_e2e.gd"
## E1-6. Run through output/e1-6/local/capture.py. The headless pass checks
## the router lifecycle, all five endings and the exact walking route. Only
## the monitored embedded Vulkan pass can write stills or video frames.
## Reuse the E1-5b interaction helpers, never its fixed save or report paths.

const SAVE := "/tmp/e1_6_qa_save.json"
const SIZE := Vector2i(2560, 1440)
const FPS := 30
const LENGTH := 90 * FPS
const Player = preload("res://scripts/player_controller.gd")

var out: String
var capture := false
var recording := false
var frame := 0
var first_frame := 0
var shots: Array[Dictionary] = []
var beats: Array[Dictionary] = []
var pending_shot := ""
var performance_samples := {}
var last_hero := 0
var last_position := Vector3.ZERO
var distance := 0.0
var max_step := 0.0
var physics_samples := 0
var hits := 0
var checking_trips := false
var probe := PhysicsShapeQueryParameters3D.new()


func _initialize() -> void:
	OS.add_logger(_logger)
	_run.call_deferred()


func _run() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 4 or args[0] != "--save-path" or args[1] != SAVE or SaveStore.path_from_cmdline() != SAVE \
			or args[2] not in ["headless", "capture"] or not args[3].is_absolute_path() or FileAccess.file_exists(SAVE):
		printerr("Expected isolated fresh save, headless|capture and an absolute output directory")
		quit(2)
		return
	capture = args[2] == "capture"
	out = args[3]
	var before := _fingerprint(DEFAULT_SAVE)
	await process_frame
	if not capture:
		root.size = SIZE
		await process_frame
	_expect(DisplayServer.get_name() == ("embedded" if capture else "headless"), "isolated display")
	_expect(root.size == SIZE and is_equal_approx(root.scaling_3d_scale, 1.0), "native 1440p")
	_expect(is_equal_approx(root.get_process_delta_time(), 1.0 / FPS), "fixed 30 fps")
	_expect(Engine.physics_ticks_per_second == 60, "60 Hz physics")
	_expect(ProjectSettings.get_setting("application/run/main_scene") == ROOT_SCENE, "mounted game entry")
	if capture:
		var render := {
			"driver": RenderingServer.get_current_rendering_driver_name(),
			"renderer": RenderingServer.get_current_rendering_method(),
			"display": DisplayServer.get_name(), "vsync": DisplayServer.window_get_vsync_mode(),
			"pipeline_cache": ProjectSettings.get_setting("rendering/rendering_device/pipeline_cache/enable"),
			"scale": root.scaling_3d_scale, "size": [root.size.x, root.size.y],
			"fixed_delta_s": root.get_process_delta_time(),
		}
		print("DISPLAY ", render)
		_metrics.render = render
		_expect(render.driver == "vulkan" and render.renderer == "forward_plus", "Vulkan Forward+ only")
		_expect(render.vsync == DisplayServer.VSYNC_ENABLED and render.pipeline_cache == false, "VSync on, no cache")
	if not _fails.is_empty():
		quit(2)
		return
	router = (load(ROOT_SCENE) as PackedScene).instantiate() as SceneRouter
	root.add_child(router)
	current_scene = router
	await _settle()
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, "boot")
	_expect(router.save_store.save_path == SAVE and FileAccess.file_exists(SAVE), "isolated disk write")
	_expect(router.hud.get_state() == router.state and router.store.state == router.state, "shared state")
	_expect(router.audio.get_load_errors().is_empty(), "audio stems")
	# Keep imported art warm across remounts. The router still frees and
	# recreates every room, navigation region, actor and listener.
	var art: Array[Resource] = []
	for folder in ["res://assets/env", "res://assets/cast"]:
		for name in DirAccess.get_files_at(folder):
			var path: String = folder.path_join(name)
			if ResourceLoader.has_cached(path):
				art.append(load(path))
	print("WARM imported resources=", art.size())
	# Record first, from a clean New Game with no notifications from other routes.
	await _new_game("film")
	router.store.set_language("en")
	var motion := InputEventMouseMotion.new()
	motion.position = Vector2(-1, -1)
	root.push_input(motion, true)
	await _wait(60)
	await _measure_room()
	await _film()
	await _choose_ending_action("new_game", "success")
	if not capture:
		checking_trips = true
		await _check_round_trips()
		checking_trips = false
		await _route_overextended(true)
		await _route_overextended(false)
		await _capture_ending()
	await _route_breakdown()
	await _gate_stills()
	_expect(shots.size() == 12, "eleven stills plus Naila's code costs")
	_expect(_routes.size() == (2 if capture else 5), "New Game outcomes")
	art.clear()
	await _teardown()
	_expect(_fingerprint(DEFAULT_SAVE) == before, "player save unchanged")
	_expect(_logger.errors.is_empty() and _logger.warnings.is_empty(), "clean runtime")
	_metrics.merge({"routes": _routes, "round_trip_and_action_transitions": _transitions,
		"lock_checks": _lock_checks, "errors": _logger.errors, "warnings": _logger.warnings,
		"save_path": SAVE, "player_save": ProjectSettings.globalize_path(DEFAULT_SAVE),
		"player_save_unchanged": _fingerprint(DEFAULT_SAVE) == before,
		"shots": shots, "events": beats, "frames": frame, "fps": FPS,
		"distance_m": distance, "max_step_m": max_step, "physics_samples": physics_samples,
		"penetrations": hits, "room_frame_times_ms": performance_samples})
	var file := FileAccess.open(out.path_join(args[2] + ".json"), FileAccess.WRITE)
	if not _expect(file != null, "receipt"):
		quit(1)
		return
	file.store_string(JSON.stringify({"passed": _passes, "failed": _fails.size(), "failures": _fails, "metrics": _metrics}, "  "))
	file.close()
	print("RESULT ", "PASS" if _fails.is_empty() else "FAIL", " ", args[2], " checks=", _passes, " failed=", _fails.size())
	quit(0 if _fails.is_empty() else 1)


func _expect(ok: bool, what: String) -> bool:
	if not ok:
		printerr("CHECK_FAILED ", what)
	return super._expect(ok, what)


func _wait(count: int) -> void:
	for i in count:
		await process_frame


func _settle() -> void:
	await super._settle()
	if checking_trips:
		# Let the 0.6 s scene fades complete, then let Dummy's wall-clock
		# mixer release stopped streams before the object census.
		await _wait(FPS)
		for i in 10:
			OS.delay_msec(12)
			await process_frame


func _key(code: Key) -> void:
	var event := InputEventKey.new()
	event.physical_keycode = code
	event.keycode = code
	event.pressed = true
	root.push_input(event, true)
	event.pressed = false
	root.push_input(event, true)


func _expect_ending(ending: String, tag: String) -> Dictionary:
	# Inspect the actual card and the isolated file, including the inherited
	# failure routes. The E1-5b implementation probes a different QA path.
	var panel := router.hud.get_ending_panel()
	var view := panel.get_view()
	var labels := _labels(panel)
	_expect(router.state.active_ending == ending and view.get("id") == ending, tag + " active ending")
	_expect(panel.is_visible_in_tree() and router.hud.get_mode() == "ending" and _hero()._input_blocked, tag + " card")
	_expect(labels.has(router.store.t("ending.%s.line" % ending)) and labels.has(view.get("ban_fate_line")), tag + " canon / Ban")
	var actions := ["new_game", "stay", "evening2"] if ending == C.ENDING_SUCCESS else ["restart", "new_game"]
	_expect(panel.get_action_ids() == actions, tag + " ending actions")
	var disk := SaveStore.new(SAVE)
	_expect(disk.load_file() and disk.has_restart() and not disk.has_continue(), tag + " departure retained")
	_routes[ending] = {"clock": _clock(), "scene": router.scene_id, "spawn": router.spawn_id,
		"fate": router.state.ban_fate(), "playstyle": router.state.playstyle(), "lang": router.store.lang}
	print("ENDING ", ending, " ", _routes[ending])
	return view


func _choose_ending_action(action: String, tag: String) -> void:
	if router.state.active_ending == C.ENDING_BREAKDOWN:
		_expect_room(C.SCENE_STREET, C.SPAWN_STREET_BENCH, tag)
		await _wait(45)
		await _still("10_ending_breakdown_bench")
	await super._choose_ending_action(action, tag)


func _capture_ending() -> void:
	var tag := "capture"
	await _act(C.ID_WAIT_BENCH, ["wait"], tag)
	for attempt in 2:
		await _act(C.ID_SERVICE_HATCH, ["force"], tag)
		_expect_room(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, tag)
		var digest := _fingerprint(SAVE)
		await _act(C.ID_COOLER, ["take"], tag)
		_expect(router.state.in_encounter and _fingerprint(SAVE) == digest, "no mid-encounter autosave")
		await _pick("break", tag)
		if attempt == 0:
			_expect_room(C.SCENE_STREET, C.SPAWN_STREET_FROM_EMERGENCY, tag)
			_expect(router.state.breakaways() == 1, "first escape")
	_expect_ending(C.ENDING_CAPTURE, tag)
	await _choose_ending_action("new_game", tag)


# These extra shots are outside the film. Entering under Ban's name gives
# a normal lit Storekeeper conversation. The hatch would trigger an encounter.
func _gate_stills() -> void:
	var tag := "gate"
	router.store.set_language("en")
	await _act(C.ID_LIRA, ["accept", "leave"], tag)
	await _act(C.ID_NAILA, ["leave"], tag)
	await _act(C.ID_BAN, ["negotiate", "leave"], tag)
	_key(KEY_J)
	await _wait(36)
	var hud := router.hud
	var phone := hud._phone
	var snap := router.store.get_phone_snapshot()
	_expect(hud.get_mode() == "phone" and phone.is_visible_in_tree(), "J phone")
	_expect(phone.find_child("PhoneContacts", true, false).get_child_count() == 3, "three visible contacts")
	_expect(phone.find_child("PhoneLog", true, false).get_child_count() == 4, "four log rows")
	_expect(phone.find_child("PhoneAbilities", true, false).is_visible_in_tree() and
		phone.find_child("PhoneTimetable", true, false).is_visible_in_tree(), "abilities and timetable")
	var labels := _labels(phone)
	for contact: Dictionary in snap.contacts:
		_expect(contact.met and contact.name in labels, "met " + contact.name)
	for entry: Dictionary in snap.logs:
		_expect(entry.text in labels, "journal " + entry.tag)
	var height := phone.size.y / hud.get_hud_unit()
	_metrics.phone = {"height_px": phone.size.y, "height_u": height, "unit": hud.get_hud_unit(),
		"contacts": snap.contacts.size(), "logs": snap.logs.size(), "abilities": snap.abilities.size(),
		"timetable": snap.timetable.size()}
	_expect(height <= CornerHud.PHONE_MAX_HEIGHT and root.get_visible_rect().encloses(phone.get_global_rect()), "phone fits")
	await _still("04_phone_dossier")
	_key(KEY_J)
	await _settle()
	await _act(C.ID_GUARD, ["sign_in"], tag)
	_expect_room(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_GATE, tag)
	await _measure_room()
	await _press(C.ID_STOREKEEPER, tag)
	await _wait(42)
	_portrait("storekeeper")
	_expect(not _room().breaker_tripped and _room()._bay.parcel.is_visible_in_tree(), "lit bay and Lot 041")
	await _still("05_warehouse_lit_storekeeper")
	await _pick("leave", tag)
	await _act(C.ID_DOOR_TO_STREET_GATE, [], tag)
	await _press(C.ID_GUARD, tag)
	await _wait(42)
	_portrait("guard")
	_expect(_clock() == "21:30" and _view_lines().has(router.store.t("guard.closed.say1")), "gate closes at 21:30")
	await _still("03_dialogue_guard")
	await _pick("leave", tag)
	await _wait(36)
	_key(KEY_ESCAPE)
	await _wait(12)
	labels = _labels(hud._pause)
	_expect(hud.get_mode() == "pause" and "Load last save" in labels and "New Game" in labels, "Pause actions")
	_expect(router.store.t("ending.action.restart", {"time": "20:45"}) in labels, "Pause Restart")
	_expect(hud._pause.find_children("*", "HSlider", true, false).size() == 3, "Pause volume")
	await _still("11_pause_menu")
	_key(KEY_ESCAPE)
	await _settle()
	await _act(C.ID_SAFEHOUSE_DOOR, [], tag)
	_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, tag)
	await _measure_room()
	if not capture:
		var saved := _clock()
		router.state.spend(10, 30)
		router.hud.continue_requested.emit()
		await _settle()
		_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, "Continue")
		_expect(_clock() == saved and router.state.paranoia == 0, "Continue restores time and calm")
		router.hud.restart_requested.emit()
		await _settle()
		_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, "Restart")
		_expect(_clock() == "20:45" and router.state.knows("hatch_code") and not router.state.flag("naila_briefed"), "Restart keeps knowledge")
		_metrics.restore = {"continue": saved, "restart": _clock()}


func _portrait(id: String) -> void:
	var portrait := router.hud._dlg_portrait
	_expect(portrait.is_visible_in_tree() and portrait.texture != null and
		portrait.texture.resource_path == "res://assets/portraits/contact_%s.png" % id, "portrait " + id)
	_expect(root.get_visible_rect().encloses(router.hud._dialogue.get_global_rect()), "dialogue fits " + id)


func _measure_room() -> void:
	if not capture:
		return
	await _wait(45)
	_expect(not recording and not router.transitioning and not router.hud.is_modal_open(), "stable room")
	var samples := PackedFloat64Array()
	await RenderingServer.frame_post_draw
	var last := Time.get_ticks_usec()
	for i in 120:
		await RenderingServer.frame_post_draw
		var now := Time.get_ticks_usec()
		samples.append((now - last) / 1000.0)
		last = now
	performance_samples[router.scene_id] = Array(samples)
	await process_frame


func _still(stem: String) -> void:
	pending_shot = "shots/" + stem + "_1440.png"
	if recording:
		await process_frame
	else:
		if capture:
			await RenderingServer.frame_post_draw
			_save_shot(root.get_texture().get_image())
		else:
			_save_shot(null)
		await process_frame
	_expect(pending_shot.is_empty(), "still processed " + stem)


func _save_shot(image: Image) -> void:
	var item := {"path": pending_shot, "clock": _clock(), "room": router.scene_id,
		"spawn": router.spawn_id, "mode": router.hud.get_mode(), "language": router.store.lang,
		"frame": frame if recording else -1, "hero": str(_hero().position)}
	if capture:
		var path := out.path_join(pending_shot)
		if _expect(image != null and image.get_size() == SIZE and image.save_png(path) == OK, pending_shot):
			item.sha256 = FileAccess.get_sha256(path)
			print("SHOT ", pending_shot, " ", item.sha256)
	shots.append(item)
	pending_shot = ""


func _record() -> void:
	if capture:
		var image := root.get_texture().get_image()
		if not _expect(image != null and image.get_size() == SIZE, "frame readback"):
			return
		if not pending_shot.is_empty():
			_save_shot(image)
		var filename := out.path_join("movie/%05d.jpg" % frame)
		_expect(image.save_jpg(filename, 0.98) == OK, "JPEG " + str(frame))
	elif not pending_shot.is_empty():
		_save_shot(null)
	frame += 1


func _physics_process(_delta: float) -> bool:
	if not recording or router.transitioning or not is_instance_valid(router.active_room):
		return false
	var body := _hero()
	var capsule := body.get_node("CollisionShape3D") as CollisionShape3D
	if last_hero != body.get_instance_id():
		last_hero = body.get_instance_id()
		last_position = body.position
		var shape: CapsuleShape3D = capsule.shape.duplicate()
		shape.radius -= 0.01
		shape.height -= 0.02
		probe.shape = shape
		probe.collision_mask = 1
	var step := (body.position - last_position).slide(Vector3.UP).length()
	max_step = maxf(step, max_step)
	distance += step
	last_position = body.position
	physics_samples += 1
	probe.transform = capsule.global_transform
	hits += body.get_world_3d().direct_space_state.intersect_shape(probe).size()
	return false


func _beat(id: String) -> void:
	beats.append({"frame": frame, "beat": id, "clock": _clock(), "room": router.scene_id,
		"spawn": router.spawn_id, "hero": str(_hero().position), "mode": router.hud.get_mode()})
	print("BEAT ", frame, " ", id, " ", _clock(), " ", router.scene_id, " ", _hero().position)


func _go(target: Vector3, jog := true) -> void:
	var hero := _hero() as Player
	var destination := hero.command_move_to(target, jog)
	for i in 12 * FPS:
		await process_frame
		if not hero.is_moving():
			break
	_expect(hero.position.distance_to(destination) < 0.24, "walk to %s from %s" % [target, hero.position])


func _visit(id: String, jog := false) -> void:
	# Same action as a click hit. Never move the actor directly in the take.
	var it := _interaction()
	var item := it.get_node(id) as Interactable3D
	var arrivals: Array[String] = []
	it.interaction_triggered.connect(func(hit: String, _kind: String): arrivals.append(hit), CONNECT_ONE_SHOT)
	it._walk_to(item, jog)
	for i in 14 * FPS:
		await process_frame
		if not arrivals.is_empty():
			break
	_expect(arrivals == [id], "walk dispatch " + id)
	await _settle()
	_beat(id)


func _answer(id: String) -> void:
	var index := _choice_index(id)
	if not _expect(_has_choice(id) and index < 4, "offered " + id):
		return
	_key((KEY_1 + index) as Key)
	await _settle()
	_beat(id)


func _film() -> void:
	var hud := router.hud
	var area := hud._dock.get_global_rect().get_area() + hud._status_chip.get_global_rect().get_area()
	_metrics.clear_percent = 100.0 * (1.0 - area / root.get_visible_rect().get_area())
	_metrics.dock_height_px = hud._dock.size.y
	_expect(hud._dock.is_visible_in_tree() and hud._clock.text == "20:30" and hud.get_tier_pill().is_visible_in_tree(), "clock and tier")
	_expect(_metrics.clear_percent >= 90.0 and hud.get_visible_tag_count() == 0 and not hud._toast.visible, "clear spawn")
	recording = true
	first_frame = Engine.get_process_frames()
	if capture:
		RenderingServer.frame_post_draw.connect(_record)
	else:
		process_frame.connect(_record)
	_beat("street")
	await _still("01_street_2030_dock")
	await _wait(65)
	_key(KEY_1)
	await _visit(C.ID_LIRA)
	await _wait(88)
	await _answer("accept")
	await _wait(65)
	await _answer("leave")
	# The five-minute receipt makes the return to Kissa land at exactly 22:00.
	await _visit(C.ID_CLUE_RECEIPT)
	await _wait(60)
	await _answer("close")
	await _visit(C.ID_NAILA)
	await _wait(48)
	_portrait("naila")
	_expect(_clock() == "21:05" and router.state.flag("naila_briefed"), "Naila 15 minutes")
	_metrics.naila_dialogue_cost_rows = hud._dialogue.find_children("CostRow", "Control", true, false).size()
	await _still("02_dialogue_naila")
	await _wait(64)
	await _answer("leave")
	_beat("crosswalk")
	_key(KEY_1)
	var west := Vector3(-3.94, 0.06, -6.75)
	var east := Vector3(3.94, 0.06, -6.75)
	await _go(west)
	await _go(east)
	await _visit(C.ID_CAM_TERMINAL)
	await _wait(68)
	await _answer("loop")
	_expect(router.state.flag("street_cameras_looped") and router.state.paranoia == 0, "clean camera loop")
	await _visit(C.ID_SERVICE_HATCH)
	await _wait(44)
	var code := hud._choice_rows[_choice_index("code")] as Control
	_expect(code.find_child("Cost", true, false).is_visible_in_tree() and
		code.find_child("Stress", true, false).is_visible_in_tree(), "Naila's code minute and stress badges")
	_metrics.naila_code_labels = _labels(code)
	await _still("02b_naila_code_cost")
	await _wait(36)
	await _answer("code")
	_expect_room(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, "hatch")
	_expect(not _room().breaker_tripped and not router.state.umbrella_open, "warehouse lit")
	await _wait(48)
	await _visit(C.ID_BREAKER)
	await _wait(62)
	await _answer("trip")
	_expect(_room().breaker_tripped and router.audio.is_warehouse_blackout(), "blackout")
	await _wait(36)
	var cooler := _interaction().get_node(C.ID_COOLER) as Interactable3D
	await _go(cooler.approach_position)
	await _wait(40)
	_expect(_room().keeper.position.distance_to(_room().PANEL_POST) < 2.0 and
		_hero().position.distance_to(cooler.approach_position) < 0.24, "keeper at breaker, hero at cooler")
	await _still("06_warehouse_blackout")
	await _visit(C.ID_COOLER)
	await _wait(70)
	await _answer("take")
	_expect(router.state.flag("has_insulin_box") and not router.state.flag("ban_trace_recorded"), "clean Lot 041")
	await _visit(C.ID_COLD_IRON)
	await _wait(65)
	await _answer("study")
	await _wait(55)
	await _answer("copy")
	_expect(router.state.flag("cold_iron_copied") and _clock() == "21:55", "Cold Iron copied")
	await _visit(C.ID_DOOR_TO_STREET_HATCH, true)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_FROM_HATCH, "curfew")
	_expect(_clock() == "22:00" and router.audio.is_curfew_audio(), "22:00 street")
	await _go(east)
	await _go(west)
	if router.state.umbrella_open:
		_key(KEY_1)
	await _go(WorldInteraction.LIRA_APPROACH, false)
	await _wait(40)
	_expect(_room().cafe._shutters.is_visible_in_tree() and not _room().get_node("Cast/Naila").visible and
		_room().get_node("Cast/Lira").position.distance_to(_room().CURFEW_LIRA) < 0.01, "shutters and Lira at door")
	_beat("curfew")
	await _still("07_street_2200_curfew_lira")
	await _wait(35)
	await _visit(C.ID_LIRA)
	await _wait(68)
	await _answer("handoff")
	_expect(router.state.flag("has_clinic_receipt"), "receipt in hand")
	await _wait(65)
	await _answer("leave")
	await _visit(C.ID_SAFEHOUSE_DOOR)
	_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, "upstairs")
	await _wait(50)
	await _visit(C.ID_SAFEHOUSE_RECONCILE)
	var panel := hud.get_reconciliation_panel()
	_expect(panel.is_visible_in_tree() and router.reconciliation.row_count() == 5, "terminal with optional pair")
	await _wait(48)
	for pair in [[0, 1, "paired_1"], [1, 3, "paired_2"], [4, 4, "paired_cold_iron"]]:
		_expect(panel.activate(0, pair[0]) == "selected", "select left")
		await _wait(24)
		_expect(panel.activate(1, pair[1]) == pair[2], "match " + str(pair[2]))
		_beat(pair[2])
		await _wait(30)
	_expect(panel.is_expose_enabled() and router.reconciliation.matched_count() == 2 and
		router.reconciliation.is_paired("paired_cold_iron"), "2/2 and Cold Iron")
	await _still("08_safehouse_reconciliation")
	await _wait(54)
	_expect(panel.press_expose().get("ok", false), "expose")
	await _settle()
	_beat("success")
	_expect_ending(C.ENDING_SUCCESS, "success")
	_expect(_labels(hud.get_ending_panel()).has(router.store.t("ending.cold_iron.copied")), "Cold Iron debrief")
	await _wait(24)
	await _still("09_ending_success")
	_expect(frame <= LENGTH - FPS * 3, "time for ending")
	await _wait(maxi(0, LENGTH - frame))
	recording = false
	if capture:
		RenderingServer.frame_post_draw.disconnect(_record)
	else:
		process_frame.disconnect(_record)
	print("TAKE frames=", frame, " elapsed=", Engine.get_process_frames() - first_frame,
		" physics=", physics_samples, " hits=", hits, " distance=", distance, " max_step=", max_step)
	_expect(frame == LENGTH and Engine.get_process_frames() - first_frame == LENGTH, "unbroken take")
	_expect(hits == 0 and max_step <= Player.JOG_SPEED / 60.0 + 0.01 and distance > 40.0, "no clipping or jumps")
