extends "res://tools/check_evening2_e2e.gd"
## E2-6. Use the monitored launcher in output/e2-6/local/capture.py.
## Headless rehearses the same scenes and choices without reading back pixels.
## Master uses live saves, HUD and room services. Only the film uses MovieWriter.
## The inherited _press stages a still at the approach marker. During the film
## _visit always walks from the previous position via WorldInteraction.

const Player = preload("res://scripts/player_controller.gd")
const NATIVE := Vector2i(2560, 1440)
const SIZES := {"master": NATIVE, "phone": Vector2i(1280, 720),
	"pause": Vector2i(1180, 760), "film": Vector2i(1920, 1080)}
const FPS := 30
const LENGTH := 90 * FPS
const WARMUPS := 45
const INTERVALS := 120
const SHOTS := [
	"", "01_street_e2_2030_sato_hud_1440", "02_street_e2_traced_ban_audit_door_1440",
	"03_sato_terrace_dialogue_uk_1440", "04_phone_curiosity_map_uk_1280x720",
	"05_phone_curiosity_map_en_1440", "06_warehouse_e2_crate09_hud_1440",
	"07_audit_office_normal_hud_1440", "08_audit_office_distracted_safe_1440",
	"09_audit_office_afterhours_exit_1440", "10_reconciliation_case02_aud07_uk_1440",
	"11_ending_success_refused_uk_1440", "12_ending_success_paperwork_aud07_en_1440",
	"13_pause_evening_switcher_uk_1180x760", "14_e1_success_continue_e2_uk_1440",
]

var _out: String
var _task: String
var _render := false
var _shots: Array[Dictionary] = []
var _timings := {}
var _beats: Array[Dictionary] = []
var _frame := 0
var _recording := false
var _last_hero := 0
var _last_pos: Vector3
var _distance := 0.0
var _max_step := 0.0
var _samples := 0
var _hits := 0
var _probe := PhysicsShapeQueryParameters3D.new()


func _run() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 7 or not SIZES.has(args[0]) or args[1] not in ["headless", "capture"] \
			or not args[2].is_absolute_path() or args[3] != "--save-path" or args[5] != "--campaign-path":
		printerr("Use the E2-6 launcher with explicit save and campaign slots")
		quit(2)
		return
	_task = args[0]
	_render = args[1] == "capture"
	_out = args[2]
	var size: Vector2i = SIZES[_task]
	for path in [args[4], args[6], OS.get_user_data_dir()]:
		_expect(String(path).simplify_path().begins_with("/tmp/e2-6-qa/"), "sandbox " + str(path))
	_expect(SaveStore.path_from_cmdline() == args[4] and SceneRouter.campaign_path_from_cmdline() == args[6]
		and args[4] != args[6] and SaveStore.path_from_cmdline(2) != args[6], "separate QA slots")
	_expect(DisplayServer.get_name() == ("embedded" if _render else "headless"), "isolated display")
	_expect(ProjectSettings.get_setting("application/run/main_scene") == ROOT_SCENE, "game entry")
	if _render:
		_expect(OS.has_environment("E2_MONITORED") and OS.get_environment("E2_MONITORED") == _out,
			"PID monitor and fence guard")
		_expect(RenderingServer.get_current_rendering_driver_name() == "vulkan" and
			RenderingServer.get_current_rendering_method() == "forward_plus", "Vulkan Forward+ only")
		_expect(DisplayServer.window_get_vsync_mode() == DisplayServer.VSYNC_ENABLED and
			not ProjectSettings.get_setting("rendering/rendering_device/pipeline_cache/enable"), "VSync on, no pipeline cache")
		_expect(OS.has_feature("movie") == (_task == "film"), "movie mode reserved for the take")
	else:
		root.size = size
	await process_frame
	_expect(root.size == size and is_equal_approx(root.scaling_3d_scale, 1.0), "native resolution")
	_expect(is_equal_approx(root.get_process_delta_time(), 1.0 / FPS) and Engine.physics_ticks_per_second == 60, "fixed step")
	_metrics.display = {"display": DisplayServer.get_name(), "width": root.size.x, "height": root.size.y,
		"scale": root.scaling_3d_scale, "fixed_delta_s": root.get_process_delta_time()}
	if _render:
		_metrics.display.merge({"driver": RenderingServer.get_current_rendering_driver_name(),
			"renderer": RenderingServer.get_current_rendering_method(), "vsync": DisplayServer.window_get_vsync_mode(),
			"pipeline_cache": ProjectSettings.get_setting("rendering/rendering_device/pipeline_cache/enable")})
	print("DISPLAY ", _metrics.display)
	if not _fails.is_empty():
		quit(2)
		return
	router = (load(ROOT_SCENE) as PackedScene).instantiate() as SceneRouter
	root.add_child(router)
	current_scene = router
	await _settle()
	_expect_wired(C.EVENING_1 if _task == "master" else C.EVENING_2, "launch")
	_expect(router.audio.get_load_errors().is_empty(), "all audio loaded")
	_expect_single_listener("launch")
	_pointer_off()
	# Retain imported art only. Rooms, listeners and navigation must be freed.
	var art: Array[Resource] = []
	for folder in ["res://assets/env", "res://assets/cast"]:
		for name in DirAccess.get_files_at(folder):
			var path: String = folder.path_join(name)
			if ResourceLoader.has_cached(path):
				art.append(load(path))
	print("READY ", _task, " ", router.scene_id, " ", _clock(), " cached resources=", art.size())
	match _task:
		"master":
			await _master()
		"phone", "pause":
			router.store.set_language("uk")
			await _wait(35)
			if _task == "phone":
				_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, "resume from master")
				await _finish_at_midnight()
				await _phone(4)
			else:
				_expect_room(C.SCENE_AUDIT_OFFICE, C.SPAWN_AUDIT_ENTRY, "resume from master")
				await _pause()
		"film":
			await _film()
	art.clear()
	await _teardown()
	_expect(_logger.errors.is_empty() and _logger.warnings.is_empty(), "clean runtime")
	_metrics.merge({"shots": _shots, "timings": _timings, "events": _beats, "routes": _routes,
		"transitions": _transitions, "lock_checks": _lock_checks, "errors": _logger.errors, "warnings": _logger.warnings})
	var file := FileAccess.open(_out.path_join("results.json"), FileAccess.WRITE)
	file.store_string(JSON.stringify({"task": _task, "passed": _passes, "failed": _fails.size(),
		"failures": _fails, "metrics": _metrics}, "  ", true, true))
	file.close()
	print("RESULT ", "PASS" if _fails.is_empty() else "FAIL", " ", _task, " checks=", _passes, " failed=", _fails.size())
	quit(0 if _fails.is_empty() else 1)


func _expect(ok: bool, what: String) -> bool:
	if not ok:
		printerr("CHECK_FAILED ", what)
	return super._expect(ok, what)


# The base E2E suite owns separate, fixed scratch paths. Never read or wipe them.
func _expect_wired(evening: int, tag: String) -> void:
	_expect(router.evening_id == evening and router.state.evening_id == evening and
		router.store.campaign_enabled and (router.store is Evening2Store) == (evening == 2), tag + " evening")
	_expect(router.save_store.save_path == SaveStore.path_from_cmdline(evening) and
		router.campaign.campaign_path == CampaignStore.path_from_cmdline(), tag + " slots")
	_expect(router.store.state == router.state and router.hud.get_state() == router.state and
		router.hud.get_reconciliation() == router.reconciliation and router.reconciliation.state == router.state, tag + " services")


func _wait(count: int) -> void:
	for i in count:
		await process_frame


func _key(code: Key) -> void:
	var event := InputEventKey.new()
	event.physical_keycode = code
	event.keycode = code
	event.pressed = true
	root.push_input(event, true)
	var up := event.duplicate() as InputEventKey
	up.pressed = false
	root.push_input(up, true)


func _point(pos: Vector2) -> void:
	var motion := InputEventMouseMotion.new()
	motion.position = pos
	motion.global_position = pos
	root.push_input(motion, true)


func _pointer_off() -> void:
	_point(Vector2(-1, -1))


func _labels(node: Node) -> Array[String]:
	var labels: Array[String] = []
	for label: Label in node.find_children("*", "Label", true, false):
		if label.is_visible_in_tree() and not label.text.is_empty():
			labels.append(label.text)
	return labels


func _fits(control: Control) -> void:
	var rect := control.get_global_rect()
	_expect(control.is_visible_in_tree() and root.get_visible_rect().encloses(rect), str(control.name) + " fits")
	for label: Label in control.find_children("*", "Label", true, false):
		if label.is_visible_in_tree() and not label.text.is_empty():
			_expect(rect.grow(1.0).encloses(label.get_global_rect()), str(control.name) + " bounds " + label.text)
			if label.max_lines_visible > 0:
				_expect(label.get_line_count() <= label.max_lines_visible, "no clipped lines " + label.text)


func _measure(scene: String) -> void:
	_pointer_off()
	await _wait(WARMUPS)
	var hud := router.hud
	_expect_room(scene, router.spawn_id, "benchmark")
	_expect_wired(C.EVENING_2, "benchmark")
	_expect(not router.transitioning and not hud.is_modal_open() and not _hero()._input_blocked and
		hud._dock.is_visible_in_tree() and hud._clock.text == _clock() and hud.get_tier_pill().is_visible_in_tree(), "live play")
	_expect(root.size == NATIVE and is_equal_approx(root.scaling_3d_scale, 1.0), "native 1440p")
	var area := hud._dock.get_global_rect().get_area() + hud._status_chip.get_global_rect().get_area()
	var clear := 100.0 * (1.0 - area / root.get_visible_rect().get_area())
	_expect(clear >= 90.0, "clear world")
	if not _render:
		return
	var intervals := PackedInt64Array()
	await RenderingServer.frame_post_draw
	var last := Time.get_ticks_usec()
	for i in INTERVALS:
		await RenderingServer.frame_post_draw
		var now := Time.get_ticks_usec()
		intervals.append(now - last)
		last = now
	var elapsed: int = Array(intervals).reduce(func(total: int, dt: int) -> int: return total + dt, 0)
	var fps := INTERVALS * 1000000.0 / elapsed
	_timings[scene] = {"clock": _clock(), "room": _room().scene_file_path, "spawn": router.spawn_id,
		"warmup": WARMUPS, "intervals_us": Array(intervals), "fps": fps, "clear_percent": clear,
		"evening": router.evening_id, "scale": root.scaling_3d_scale, "hud": hud._dock.is_visible_in_tree()}
	print("FPS ", scene, " ", fps, " / ", elapsed, " us")
	await process_frame


func _hover(id: String) -> void:
	if not _recording:
		await _settle_toasts()
	var it := _interaction()
	var item := it.get_node(id) as Interactable3D
	for i in 6:
		_point(root.get_camera_3d().unproject_position(item.focus_point))
		await process_frame
	_expect(it._hovered == item and router.hud.get_visible_tag_count() == 1, "single picked tag " + id)


func _settle_toasts() -> void:
	# Accelerated campaign choices can queue several notices behind a modal.
	# Let every live tween finish before photographing the next room.
	var hud := router.hud
	var pending := hud._toast_queue.size() + int(hud._toast_busy)
	for i in (pending + 1) * 4 * FPS:
		if not hud._toast_busy and hud._toast_queue.is_empty() and not hud._toast.visible:
			return
		await process_frame
	_expect(false, "toast queue did not drain before still")


func _still(index: int, extra := "") -> void:
	var name: String = SHOTS[index] if index > 0 else extra
	var path := _out.path_join(name + ".png")
	var hud := router.hud
	var meta := {"index": index, "name": name, "clock": _clock(), "scene": router.scene_id,
		"spawn": router.spawn_id, "evening": router.evening_id, "mode": hud.get_mode(), "lang": router.store.lang,
		"hero": str(_hero().position), "fate": router.state.ban_fate(), "width": root.size.x, "height": root.size.y}
	if hud.get_mode() == "":
		_expect(not hud._toast.visible and hud._toast_queue.is_empty(), name + " notices finished")
		_fits(hud._dock)
		_fits(hud._status_chip)
		_expect(hud._clock.text == _clock() and hud.get_tier_pill().is_visible_in_tree(), name + " live clock")
		for pill: PanelContainer in hud._tag_pool:
			if pill.is_visible_in_tree():
				_fits(pill)
				meta.tag = _labels(pill)
				meta.hovered = _interaction()._hovered.interact_id
	else:
		var panel: Control
		match hud.get_mode():
			"phone": panel = hud._phone
			"pause": panel = hud._pause
			"dialogue": panel = hud._dialogue
			"reconciliation": panel = hud.get_reconciliation_panel()
			"ending": panel = hud.get_ending_panel().get_card()
		_fits(panel)
		meta.labels = _labels(panel)
		meta.rect = str(panel.get_global_rect())
		if hud.get_mode() == "ending":
			var error := (panel.get_global_rect().get_center() - root.get_visible_rect().get_center()).abs()
			meta.center_error_px = [error.x, error.y]
			_expect(maxf(error.x, error.y) <= 0.5, name + " centered")
	if _render:
		await RenderingServer.frame_post_draw
		var pixels := root.get_texture().get_image()
		if _expect(pixels != null and pixels.get_size() == root.size and pixels.save_png(path) == OK, "PNG " + name):
			meta.sha256 = FileAccess.get_sha256(path)
		await process_frame
	_shots.append(meta)
	print("SHOT ", name, " ", _clock(), " ", meta.get("sha256", "rehearsal"))


func _master() -> void:
	await _campaign()
	await _measure(C.SCENE_STREET)
	await _street()
	if not _render:
		await _check_round_trips()
		await _new_game_e2("after round trips")
	await _office_deadline()
	await _refusal()
	await _paperwork()
	# Exercise the other endings through the integration suite's actual routes.
	await _route_bittersweet()
	await _route_capture()
	await _route_breakdown()
	_expect(_routes.size() == 6, "five endings with two successful branches")
	_expect(_shots.filter(func(item: Dictionary) -> bool: return item.index > 0).size() == 12, "native PNG set")
	if _render:
		_expect(_timings.size() == 4, "four native timing series")
	else:
		await _prepare_phone()


func _campaign() -> void:
	# Solve Case 01 using Ban's name and take the box on camera. Carry a
	# trained ability, a traced courier and no Cold Iron copy into Case 02.
	var tag := "campaign"
	router.store.set_language("uk")
	await _act(C.ID_LIRA, ["accept", "leave"], tag)
	await _act(C.ID_NAILA, ["leave"], tag)
	await _act(C.ID_BAN, ["negotiate", "leave"], tag)
	await _set_umbrella(true, tag)
	await _act(C.ID_GUARD, ["sign_in"], tag)
	await _act(C.ID_COOLER, ["take", "grab"], tag)
	await _act(C.ID_DOOR_TO_STREET_GATE, [], tag)
	await _act(C.ID_LIRA, ["handoff", "leave"], tag)
	await _act(C.ID_SAFEHOUSE_DOOR, [], tag)
	await _act(C.ID_SAFEHOUSE_RESEARCH, ["steady_voice"], tag)
	await _press(C.ID_SAFEHOUSE_RECONCILE, tag)
	await _pair("paired_1")
	await _pair("paired_2")
	_expect(router.hud.get_reconciliation_panel().press_expose().get("ok", false), "Case 01 exposure")
	await _settle()
	await _wait(35)
	var panel := router.hud.get_ending_panel()
	_expect(router.state.active_ending == C.ENDING_SUCCESS and panel.get_action_ids() == ["new_game", "stay", "evening2"],
		"campaign-enabled E1 Success")
	_expect("Далі: Вечір 2" in _labels(panel.get_action_row(2)), "UK third action")
	await _still(14)
	var slot_digest := _fingerprint(router.save_store.save_path)
	_key(KEY_3)
	await _settle()
	_expect_wired(C.EVENING_2, tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)
	var disk := CampaignStore.new(CampaignStore.path_from_cmdline())
	_expect(disk.evening1_completed and disk.last_evening == 2 and disk.ban_fate == "traced" and
		not disk.cold_iron_copied and disk.researched_abilities == ["steady_voice"], "permanent E1 result")
	_expect(_fingerprint(SaveStore.path_from_cmdline(1)) == slot_digest and router.state.ban_fate() == "traced" and
		router.state.has_ability("steady_voice") and not router.state.carryover_cold_iron_copied and
		router.state.campaign_revision == 1 and _clock() == "20:30", "E2 carryover and separate saves")
	_metrics.carryover = disk.to_dict()
	router.store.set_language("en")


func _street() -> void:
	var cam := root.get_camera_3d()
	var hero := _hero() as Player
	var sato := _interaction().get_node(C.ID_AUDITOR) as Interactable3D
	_expect(sato.visible and router.state.auditor_location() == "terrace" and _clock() == "20:30", "terrace shift")
	hero.face_toward(sato.focus_point)
	cam._target_yaw = 24.0
	cam.set_view(cam._target, 1.65, true)
	await _wait(40)
	await _hover(C.ID_AUDITOR)
	var cost := router.hud.get_hovered_tag_cost_row()
	_expect(cost != null and cost.has_node("Cost") and not cost.has_node("Warning") and
		router.store.get_world_action_meta(C.ID_AUDITOR).time_cost_min == 15, "20:30 + 15 does not cross 21:15")
	await _still(1)
	_pointer_off()
	# Match the previous street overview, keeping HUD, actors and clock live.
	cam.set_process(false)
	cam.rotation_degrees = Vector3(-29, 15, 0)
	cam.global_position = Vector3(-0.25, 1.43, -8.25) + cam.global_basis.z * 26.4
	await _wait(14)
	for id in [C.ID_BAN, C.ID_RELIEF_COURIER, C.ID_DOOR_AUDIT_OFFICE]:
		var item := _interaction().get_node(id) as Interactable3D
		_expect(item.visible and cam.is_position_in_frustum(item.focus_point), "traced street " + id)
	await _still(2)
	cam.set_process(true)
	_key(KEY_HOME)
	await _wait(45)
	# The terrace Read People choice is free at Calm. Use the actual tier
	# boundary to render its paid variant, then discard this isolated run.
	router.state.add_paranoia(EveningState.TIER_TENSE_AT)
	router.store.set_language("uk")
	await _press(C.ID_AUDITOR, "Sato")
	await _wait(48)
	var hud := router.hud
	_expect(hud._dlg_portrait.is_visible_in_tree() and hud._dlg_portrait.texture.resource_path ==
		"res://assets/portraits/contact_auditor.png", "Sato portrait")
	_expect(hud._choice_rows.size() == 2 and hud._dialogue.find_child("Cost", true, false) != null,
		"Tense terrace choice has a time price")
	await _still(3)
	await _pick("leave", "Sato")
	await _new_game_e2("deadline preview")
	router.store.set_language("en")
	await _act(C.ID_WAIT_BENCH, ["wait"], "deadline preview")
	await _wait(70)
	await _hover(C.ID_AUDITOR)
	cost = router.hud.get_hovered_tag_cost_row()
	_expect(_clock() == "21:00" and cost != null and cost.has_node("Cost") and cost.has_node("Warning")
		and cost.get_node("Warning").theme_type_variation == &"NoirTagWarn" and
		router.store.t("hud.warn.2115") in _labels(cost), "21:00 + 15 warns 21:15")
	await _still(0, "sato_2100_warning_2115")
	_pointer_off()
	await _new_game_e2("deadline")


func _office_deadline() -> void:
	var tag := "night shift"
	await _opening(tag)
	await _act(C.ID_CLUE_RECEIPT, ["close"], tag)
	await _act(C.ID_DOOR_AUDIT_OFFICE, [], tag)
	await _measure(C.SCENE_AUDIT_OFFICE)
	_expect(_clock() == "21:30" and _room().auditor.visible and _room().auditor.position.is_equal_approx(SATO_DESK),
		"21:30 staffed desk")
	await _wait(48)
	await _hover(C.ID_AUDITOR)
	await _still(7)
	_pointer_off()
	# The closure probe advances the live clock while indoors, as in E2-5b.
	router.state.spend(C.TIME_AUDIT_CLOSE - router.state.clock_minutes)
	await _settle()
	await _wait(86)
	_expect(_clock() == "23:30" and not _room().auditor.visible and router.state.flag("audit_office_closed"),
		"23:30 night shift")
	for id in [C.ID_STAMP_SAFE, C.ID_AUDIT_LEDGER]:
		_expect(router.store.interact(id).get("reason") == "e2.toast.night_lock", "locked " + id)
	await _hover(C.ID_DOOR_AUDIT_TO_STREET)
	await _still(9)
	_pointer_off()
	await _act(C.ID_DOOR_AUDIT_TO_STREET, [], tag)
	_expect(_clock() == "23:35" and router.scene_id == C.SCENE_STREET, "late exit")
	await _act(C.ID_WAIT_BENCH, ["wait"], tag)
	await _settle()
	_expect_ending_e2(C.ENDING_MIDNIGHT, tag)
	await _choose_ending_action("new_game", tag)


func _refusal() -> void:
	var tag := "refused"
	await _opening(tag)
	await _act(C.ID_DOOR_AUDIT_OFFICE, [], tag)
	await _act(C.ID_AUDIT_INTERCOM, ["buzz"], tag)
	_expect(_clock() == "21:30" and _room().auditor.position.is_equal_approx(SATO_INTERCOM) and
		router.audio.get_last_cue() == "intercom_chime", "21:30 distraction")
	await _approach(C.ID_STAMP_SAFE)
	await _wait(45)
	await _hover(C.ID_STAMP_SAFE)
	await _still(8)
	_pointer_off()
	await _act(C.ID_STAMP_SAFE, ["take"], tag)
	await _act(C.ID_DOOR_AUDIT_TO_STREET, [], tag)
	await _act(C.ID_SERVICE_HATCH, ["code"], tag)
	await _measure(C.SCENE_WAREHOUSE)
	_expect(_room()._bay.hold.is_visible_in_tree() and _room()._bay.crate.is_visible_in_tree() and
		not _room().breaker_tripped, "dual seals and audit hold")
	await _approach(C.ID_CRATE_09)
	await _wait(45)
	var cam := root.get_camera_3d()
	cam.set_process(false)
	cam.rotation_degrees = Vector3(-30, 20, 0)
	cam.global_position = Vector3(1.91, 1.14, -1.76) + cam.global_basis.z * 11.1
	await _wait(12)
	await _hover(C.ID_CRATE_09)
	_expect(router.store.get_world_action_meta(C.ID_CRATE_09).time_cost_min == 10, "no Cold Iron copy")
	await _still(6)
	_pointer_off()
	cam.set_process(true)
	await _act(C.ID_CRATE_09, ["inspect"], tag)
	await _act(C.ID_DOOR_TO_STREET_HATCH, [], tag)
	await _act(C.ID_DOOR_AUDIT_OFFICE, [], tag)
	router.store.set_language("uk")
	await _act(C.ID_AUDITOR, ["confront"], tag)
	await _wait(45)
	_expect_ending_e2(C.ENDING_SUCCESS, tag)
	_expect(router.state.success_path() == "refused_signature", "Sato refused")
	await _still(11)
	await _choose_ending_action("new_game", tag)


func _reach_stamp(tag: String) -> void:
	router.store.set_language("en")
	await _act(C.ID_LIRA, ["accept", "leave"], tag)
	await _act(C.ID_AUDITOR, ["leave"], tag)
	await _act(C.ID_BAN, ["leave"], tag)
	await _act(C.ID_NAILA, ["leave"], tag)
	await _act(C.ID_DOOR_AUDIT_OFFICE, [], tag)
	await _act(C.ID_AUDIT_INTERCOM, ["buzz"], tag)
	await _act(C.ID_STAMP_SAFE, ["take"], tag)


func _save_checkpoint(label: String) -> void:
	_expect(router.save_store.autosave(router.state, router.store), label + " checkpoint")
	for slot in [router.save_store.save_path, router.campaign.campaign_path]:
		var destination := _out.path_join(label + "_" + slot.get_file())
		_expect(DirAccess.copy_absolute(slot, destination) == OK, "checkpoint " + slot)


func _paperwork() -> void:
	var tag := "paperwork"
	await _reach_stamp(tag)
	await _inspect_contact_wrap()
	await _act(C.ID_AUDIT_LEDGER, ["read", "leave"], tag)
	_save_checkpoint("pause")
	# Stage the last office window, then restore the live pre-trace save.
	router.state.spend(C.TIME_AUDIT_CLOSE - router.state.clock_minutes)
	await _settle()
	await _wait(50)
	await _phone(5)
	router.hud.continue_requested.emit()
	await _settle()
	_expect(_clock() == "22:05" and not router.state.flag("audit_office_closed"), "resume pre-trace checkpoint")
	await _act(C.ID_AUDIT_LEDGER, ["trace", "leave"], tag)
	await _act(C.ID_DOOR_AUDIT_TO_STREET, [], tag)
	await _check_crate(tag)
	await _act(C.ID_SAFEHOUSE_DOOR, [], tag)
	await _measure(C.SCENE_SAFEHOUSE)
	_expect(router.state.case_ready and _room()._loft.reader_light.visible, "Case 02 ready LED")
	router.store.set_language("uk")
	await _press(C.ID_SAFEHOUSE_RECONCILE, tag)
	await _reconcile()
	await _wait(35)
	await _still(10)
	router.store.set_language("en")
	await _settle()
	await _expose(tag)
	await _wait(40)
	await _still(12)
	await _choose_ending_action("new_game", tag)


# Retain the pre-curfew state as a diagnostic even when a label overflows.
# The numbered stills are separately required to fit, including every log row.
func _inspect_contact_wrap() -> void:
	_metrics.contact_wrap = []
	for lang in ["en", "uk"]:
		router.store.set_language(lang)
		_key(KEY_J)
		await _wait(24)
		var contacts := router.hud._phone.find_child("PhoneContacts", true, false)
		for label: Label in contacts.find_children("*", "Label", true, false):
			if label.max_lines_visible > 0 and label.get_line_count() > label.max_lines_visible:
				_metrics.contact_wrap.append({"clock": _clock(), "lang": lang, "text": label.text,
					"lines": label.get_line_count(), "limit": label.max_lines_visible, "width": label.size.x})
		if _render:
			await RenderingServer.frame_post_draw
			var path := _out.path_join("diagnostic_phone_%s_2155.png" % lang)
			_expect(root.get_texture().get_image().save_png(path) == OK, "before-curfew diagnostic")
			await process_frame
		_key(KEY_J)
		await _settle()
	router.store.set_language("en")
	print("CONTACT WRAP ", _metrics.contact_wrap)


# At 720p even the shortest UK timetable caption takes 72 px in a 66 px
# slot. Play to exactly 24:00 without tracing AUD-07. Stay allows the live
# phone to open when the last window has elapsed, with its third row open.
func _prepare_phone() -> void:
	var tag := "last window"
	await _reach_stamp(tag)
	await _act(C.ID_AUDIT_LEDGER, ["read", "leave"], tag)
	await _act(C.ID_DOOR_AUDIT_TO_STREET, [], tag)
	await _check_crate(tag)
	await _act(C.ID_SAFEHOUSE_DOOR, [], tag)
	router.store.set_language("uk")
	await _act(C.ID_SAFEHOUSE_REST, ["wait"], tag)
	await _act(C.ID_SAFEHOUSE_RESEARCH, ["audit_trail"], tag)
	_expect(_clock() == "23:50" and router.state.case_ready and not router.state.flag("aud07_discovered"),
		"ready at 23:50 without tracing the batch")
	_save_checkpoint("phone")


func _finish_at_midnight() -> void:
	var tag := "last window"
	_expect(_clock() == "23:50" and router.state.has_ability("audit_trail"), "research persisted")
	await _press(C.ID_SAFEHOUSE_RECONCILE, tag)
	await _pair("paired_1")
	await _pair("paired_2")
	_expect(router.hud.get_reconciliation_panel().press_expose().get("ok", false), "expose at deadline")
	await _settle()
	var view := _expect_ending_e2(C.ENDING_SUCCESS, tag)
	_expect(_clock() == "24:00" and not view.aud07_linked, "at deadline with an open question")
	await _choose_ending_action("stay", tag)
	await _wait(42)


func _phone(index: int) -> void:
	_key(KEY_J)
	await _wait(22)
	var hud := router.hud
	var phone := hud._phone
	var snap := router.store.get_phone_snapshot()
	_expect(hud.get_mode() == "phone" and snap.layout == "curiosity" and snap.curiosity_resolved == 2, "J partial map")
	var grid := phone.find_child("AbilityGrid", true, false) as GridContainer
	_expect(grid.columns == 3 and grid.get_child_count() == 6 and
		grid.get_child(0).position.y < grid.get_child(3).position.y, "two rows of three abilities")
	_expect(phone.find_child("PhoneContacts", true, false).get_child_count() == 3, "three contacts")
	for contact: Dictionary in snap.contacts:
		_expect(contact.met and contact.name in _labels(phone), "known contact " + contact.name)
	var markers: Array[String] = []
	for row: Dictionary in snap.curiosity_map:
		var line := phone.find_child("Curiosity_" + str(row.id), true, false)
		markers.append(line.get_meta("marker"))
		_expect(line.get_node("Marker/Check" if row.resolved else "Marker/Glyph").is_visible_in_tree(), "marker " + row.id)
		var label := line.get_node("Text") as Label
		var text_width := label.get_theme_font("font").get_string_size(label.text, HORIZONTAL_ALIGNMENT_LEFT,
			-1, label.get_theme_font_size("font_size")).x
		_expect(label.text == row.text and text_width <= label.size.x + 1 and not label.text.ends_with("…"), "full map line " + row.id)
	var height := phone.size.y / hud.get_hud_unit()
	var window := phone.find_child("NextWindow", true, false) as Label
	var width := window.get_theme_font("font").get_string_size(window.text, HORIZONTAL_ALIGNMENT_LEFT,
		-1, window.get_theme_font_size("font_size")).x
	print("WINDOW ", window.text, " ", width, " / ", window.size.x)
	var expected := "" if _clock() == "24:00" else router.store.t("tt.2400")
	_expect(window.text == expected and width <= window.size.x, "full final timetable caption")
	_expect(height <= CornerHud.PHONE_MAX_HEIGHT and phone.find_children("*", "ScrollContainer", true, false).is_empty(),
		"unscrolled phone fits budget")
	_metrics.phone = {"height_u": height, "markers": markers, "contacts": snap.contacts.size(),
		"abilities": grid.get_child_count(), "window": window.text, "text_px": width, "available_px": window.size.x}
	await _still(index)
	_key(KEY_J)
	await _settle()


func _pause() -> void:
	_key(KEY_ESCAPE)
	await _wait(20)
	var pause := router.hud._pause
	_expect(router.hud.get_mode() == "pause" and router.store.lang == "uk", "UK pause")
	for evening in [1, 2]:
		var button := pause.find_child("Pause_evening_%d" % evening, true, false) as Control
		var title := router.store.t("campaign.pause.evening%d" % evening)
		_expect(button.is_visible_in_tree() and bool(button.get_meta("active")) == (evening == 2), "active evening")
		for part in title.split(" · "):
			_expect(part in _labels(button) or part.to_upper() in _labels(button), "switcher " + part)
	await _still(13)


func _pair(link: String) -> void:
	var panel := router.hud.get_reconciliation_panel()
	for col in [ReconciliationStore.COLUMN_LEFT, ReconciliationStore.COLUMN_RIGHT]:
		var row := _row_of(router.reconciliation, col, link)
		if not _expect(row >= 0, "row " + link):
			return
		var status := panel.activate(col, row)
		_expect(status == ("selected" if col == 0 else link), link + " result " + status)
		if _recording:
			_beat("select_" + link if col == 0 else link)
			await _wait(21 if col == 0 else 31)


func _reconcile() -> void:
	var panel := router.hud.get_reconciliation_panel()
	_expect(panel.get_case_id() == 2 and panel.is_visible_in_tree() and router.reconciliation.row_count() == 5,
		"Case 02, two decoys and personal row")
	for link in ["paired_1", "paired_2", "paired_aud07"]:
		await _pair(link)
	_expect(panel.is_expose_enabled() and router.reconciliation.is_paired("paired_aud07") and
		router.reconciliation.matched_count() == 2, "2/2 + AUD-07")


func _expose(tag: String) -> void:
	_expect(router.hud.get_reconciliation_panel().press_expose().get("ok", false), "exposure")
	await _settle()
	var view := _expect_ending_e2(C.ENDING_SUCCESS, tag)
	_expect(router.state.success_path() == "paperwork_exposure" and view.aud07_linked, "paperwork with AUD-07")
	var callout := router.hud.get_ending_panel().find_child("Aud07Callout", true, false) as Control
	_expect(callout != null and callout.is_visible_in_tree() and router.store.t("e2.ending.aud07.linked") in _labels(callout),
		"highlighted batch")


func _expect_ending_e2(ending: String, tag: String) -> Dictionary:
	var panel := router.hud.get_ending_panel()
	var view := panel.get_view()
	var disk := SaveStore.new(SaveStore.path_from_cmdline(2), C.EVENING_2)
	_expect(disk.load_file() and disk.has_restart() and not disk.has_continue(), tag + " disk state")
	_expect(router.state.active_ending == ending and view.get("id") == ending and router.hud.get_mode() == "ending"
		and panel.is_visible_in_tree() and _hero()._input_blocked, tag + " live ending")
	var actions := ["new_game", "stay"] if ending == C.ENDING_SUCCESS else ["restart", "new_game"]
	_expect(panel.get_action_ids() == actions, tag + " actions")
	_expect(view.get("title") in _labels(panel) and view.get("line") in _labels(panel), tag + " visible title and line")
	_routes[tag] = {"ending": ending, "path": router.state.success_path(), "clock": _clock(), "fate": router.state.ban_fate(),
		"scene": router.scene_id, "spawn": router.spawn_id, "lang": router.store.lang, "linked": view.get("aud07_linked", false)}
	print("ENDING ", tag, " ", _routes[tag])
	return view


func _choose_ending_action(action: String, tag: String) -> void:
	if router.state.active_ending != C.ENDING_SUCCESS:
		await _wait(30)
		await _still(0, "ending_" + router.state.active_ending)
	await super._choose_ending_action(action, tag)


func _approach(id: String) -> void:
	var item := _interaction().get_node(id) as Interactable3D
	await _go(item.approach_position, false)
	(_hero() as Player).face_toward(item.focus_point)


func _go(target: Vector3, jog := true) -> void:
	var hero := _hero() as Player
	var destination := hero.command_move_to(target, jog)
	for i in 12 * FPS:
		await process_frame
		if not hero.is_moving():
			break
	_expect(hero.position.distance_to(destination) < 0.24, "walk to %s from %s" % [target, hero.position])


# MovieWriter pulls the engine's own stereo mix in lockstep with the render.
# Only the loader, warmup and teardown lie outside the continuous frame range.
func _drawn() -> void:
	if _frame in [0, 45 * FPS, LENGTH - 1]:
		var image := root.get_texture().get_image()
		_expect(image != null and image.get_size() == root.size and
			image.save_png(_out.path_join("sync_%04d.png" % _frame)) == OK, "movie sync reference")
	_frame += 1


func _tick() -> void:
	_frame += 1


func _physics_process(_delta: float) -> bool:
	if not _recording or router.transitioning or not is_instance_valid(router.active_room):
		return false
	var body := _hero()
	var capsule := body.get_node("CollisionShape3D") as CollisionShape3D
	if _last_hero != body.get_instance_id():
		_last_hero = body.get_instance_id()
		_last_pos = body.position
		var shape: CapsuleShape3D = capsule.shape.duplicate()
		shape.radius -= 0.01
		shape.height -= 0.02
		_probe.shape = shape
		_probe.collision_mask = 1
	var step := (body.position - _last_pos).slide(Vector3.UP).length()
	_max_step = maxf(step, _max_step)
	_distance += step
	_last_pos = body.position
	_samples += 1
	_probe.transform = capsule.global_transform
	_hits += body.get_world_3d().direct_space_state.intersect_shape(_probe).size()
	return false


func _beat(id: String) -> void:
	_beats.append({"frame": _frame, "event": id, "clock": _clock(), "room": router.scene_id,
		"hero": str(_hero().position), "mode": router.hud.get_mode(), "audio": router.audio.get_scene_profile(),
		"last_cue": router.audio.get_last_cue()})
	print("BEAT ", _frame, " ", id, " ", _clock(), " ", router.scene_id)


func _bed(id: String) -> void:
	_expect(router.audio.is_bed_playing(id) and router.audio.get_bed_target_db(id) > CornerAudio.SILENT_DB
		and not router.audio.is_muted(), id + " audible")
	_beat(id)


func _visit(id: String, jog := false) -> void:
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
	if not _expect(index >= 0 and index < 4 and router.hud.get_mode() == "dialogue", "offered " + id):
		return
	_beat("key_" + id)
	_key((KEY_1 + index) as Key)
	await _settle()
	_beat(id)


func _film() -> void:
	_expect(_clock() == "20:30" and router.scene_id == C.SCENE_STREET and not router.campaign.evening1_completed,
		"fresh direct Evening 2")
	router.store.set_language("en")
	await _wait(60)
	var start := Engine.get_process_frames()
	var first := Engine.get_frames_drawn()
	_recording = true
	if _render:
		RenderingServer.frame_post_draw.connect(_drawn)
	else:
		process_frame.connect(_tick)
	_bed("rain_street")
	await _wait(25)
	await _hover(C.ID_AUDITOR)
	await _wait(20)
	_pointer_off()
	await _visit(C.ID_AUDITOR)
	await _wait(108)
	await _answer("read_people")
	await _wait(57)
	await _answer("leave")
	_expect(router.state.flag("sato_terrace_met"), "Sato on terrace")
	_key(KEY_J)
	await _settle()
	_expect(router.hud.get_mode() == "phone" and router.hud._phone.find_child("PhoneCuriosity", true, false).is_visible_in_tree(),
		"phone curiosity map")
	_beat("phone")
	await _wait(76)
	_fits(router.hud._phone)
	_key(KEY_J)
	await _settle()
	await _visit(C.ID_LIRA)
	await _wait(60)
	await _answer("accept")
	await _wait(37)
	await _answer("leave")
	await _visit(C.ID_NAILA)
	await _wait(56)
	await _answer("leave")
	_key(KEY_1)
	await _go(Vector3(-3.94, 0.06, -6.75))
	await _go(Vector3(3.94, 0.06, -6.75))
	await _visit(C.ID_SERVICE_HATCH, true)
	await _wait(54)
	await _answer("code")
	_expect_warehouse()
	await _wait(30)
	_bed("chiller")
	await _go((_interaction().get_node(C.ID_CRATE_09) as Interactable3D).approach_position)
	await _hover(C.ID_CRATE_09)
	await _wait(39)
	_pointer_off()
	await _visit(C.ID_CRATE_09)
	await _wait(70)
	await _answer("inspect")
	_expect(router.state.flag("inspected_crate_09"), "crate seal")
	await _visit(C.ID_DOOR_TO_STREET_HATCH, true)
	await _wait(22)
	await _visit(C.ID_DOOR_AUDIT_OFFICE)
	await _wait(37)
	_bed("audit_hum")
	await _visit(C.ID_AUDIT_INTERCOM)
	await _wait(58)
	await _answer("buzz")
	_expect(router.audio.get_last_cue() == "intercom_chime" and _room().auditor.position.is_equal_approx(SATO_INTERCOM),
		"live chime and distraction")
	await _wait(36)
	await _visit(C.ID_STAMP_SAFE)
	await _wait(65)
	await _answer("take")
	_expect(router.audio.get_last_cue() == "stamp_click" and router.state.flag("has_prestamped_slip"), "stamp click")
	await _wait(27)
	await _visit(C.ID_AUDIT_LEDGER)
	await _wait(57)
	await _answer("read")
	await _wait(66)
	await _answer("trace")
	await _wait(73)
	await _answer("leave")
	_expect(router.state.case_ready and router.state.flag("aud07_discovered"), "case and batch")
	await _visit(C.ID_DOOR_AUDIT_TO_STREET, true)
	await _wait(18)
	await _go(Vector3(3.94, 0.06, -6.75))
	await _go(Vector3(-3.94, 0.06, -6.75))
	await _visit(C.ID_SAFEHOUSE_DOOR, true)
	await _wait(32)
	_bed("safehouse_rain")
	await _visit(C.ID_SAFEHOUSE_RECONCILE, true)
	await _wait(40)
	await _reconcile()
	await _wait(45)
	await _expose("film")
	_beat("success")
	_expect(_frame <= LENGTH - FPS * 3, "time to read ending")
	await _wait(maxi(0, LENGTH - _frame))
	_recording = false
	if _render:
		RenderingServer.frame_post_draw.disconnect(_drawn)
	else:
		process_frame.disconnect(_tick)
	var elapsed := Engine.get_process_frames() - start
	_expect(_frame == LENGTH and elapsed == LENGTH, "continuous 90-second take")
	_expect(_hits == 0 and _max_step <= Player.JOG_SPEED / 60.0 + 0.01 and _distance > 35.0, "walks without jumps or clipping")
	_metrics.film = {"frames": _frame, "process_frames": elapsed, "first_draw": first, "first_process": start,
		"fps": FPS, "distance_m": _distance, "max_step_m": _max_step, "physics_samples": _samples, "penetrations": _hits,
		"audio_rate_hz": AudioServer.get_mix_rate()}
	print("TAKE ", _metrics.film)


func _expect_warehouse() -> void:
	_expect_room(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, "film")
	_expect(not _room().breaker_tripped and _room()._bay.hold.visible and not router.state.umbrella_open, "lit bay")
