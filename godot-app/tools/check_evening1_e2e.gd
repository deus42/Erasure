extends SceneTree
## Headless end-to-end playcheck for E1-5b: the real `game_root.tscn` router
## with its persistent EveningState, DialogueStore, ReconciliationStore,
## SaveStore, CornerAudio and CornerHud, driven through WorldInteraction
## presses and HUD choices exactly as a player would reach them.
##
## Proves: 3× street → warehouse → street → safehouse → street round trips
## without leaks; all five New Game endings (Breakdown cuts from the warehouse
## to the street bench); Restart (HH:MM) and Continue through SaveStore with
## `--save-path` isolation; a cross-session relaunch that resumes the saved
## run in Room 2; live room reactions (21:30, 22:00, breaker
## blackout, safehouse ready LED, 23:30 train); no movement lock left behind.
##
## Run (never windowed, never Metal):
##   godot --headless --audio-driver Dummy --fixed-fps 60 --path godot-app \
##     --script res://tools/check_evening1_e2e.gd -- --save-path /tmp/e1_5b_qa_save.json
## The router runs with its CampaignStore (E2-5b). Without `--campaign-path`
## it derives /tmp/e1_5b_qa_save_campaign.json from `--save-path`, so the player
## campaign is never touched, and Success offers the third action "evening2".
## Leaks the engine reports at exit (ObjectDB, RIDs, resources) are printed
## after this script quits: `output/e1-5b/run_e2e.sh` greps them.
## Writes output/e1-5b/e2e_checks.json next to the console summary.

class CaptureLogger extends Logger:
	var errors: Array[String] = []
	var warnings: Array[String] = []

	func _log_error(function: String, file: String, line: int, code: String, rationale: String, _editor_notify: bool, error_type: int, _script_backtrace: Array[ScriptBacktrace]) -> void:
		var text := "%s:%d %s %s %s" % [file, line, function, code, rationale]
		if error_type == ERROR_TYPE_WARNING:
			warnings.append(text)
		else:
			errors.append(text)

	func _log_message(_message: String, _error: bool) -> void:
		pass


const C = preload("res://scripts/evening_contracts.gd")
const ROOT_SCENE := "res://scenes/game_root.tscn"
const QA_SAVE := "/tmp/e1_5b_qa_save.json"
const DEFAULT_SAVE := "user://save_evening1.json"
const QA_CAMPAIGN := "/tmp/e1_5b_qa_save_campaign.json"
const DEFAULT_CAMPAIGN := "user://campaign_redacted.json"
const REPORT_PATH := "res://../output/e1-5b/e2e_checks.json"
const ROUND_TRIPS := 3
const ROUND_TRIP: Array[Array] = [
	[C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_GATE],
	[C.SCENE_STREET, C.SPAWN_STREET_FROM_GATE],
	[C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY],
	[C.SCENE_STREET, C.SPAWN_STREET_FROM_SAFEHOUSE],
]
## Safety cap for one router swap (street bakes Recast on mount).
const SETTLE_FRAMES := 1500

var router: SceneRouter
var _logger := CaptureLogger.new()
var _fails: Array[String] = []
var _passes := 0
var _metrics: Dictionary = {}
var _routes: Dictionary = {}
var _transitions := 0
var _lock_checks := 0


func _initialize() -> void:
	OS.add_logger(_logger)
	_run.call_deferred()


func _run() -> void:
	await process_frame
	print("== E1-5b Evening 1 end-to-end router playcheck · Godot %s" % Engine.get_version_info()["string"])
	var default_before := _fingerprint(DEFAULT_SAVE) + "|" + _fingerprint(DEFAULT_CAMPAIGN)
	_expect(SaveStore.path_from_cmdline() == QA_SAVE, "[save] --save-path routes the run to %s (got %s)" % [QA_SAVE, SaveStore.path_from_cmdline()])
	for path in [QA_SAVE, QA_CAMPAIGN]:
		if FileAccess.file_exists(path):
			DirAccess.remove_absolute(path)

	if not await _boot():
		_finish(default_before)
		return
	await _check_round_trips()
	await _route_success_cold_iron()
	await _route_overextended(true)
	await _route_overextended(false)
	await _route_capture()
	await _route_breakdown()
	await _check_restart_and_continue()
	await _check_relaunch_resume()
	await _teardown()
	_finish(default_before)


func _finish(default_before: String) -> void:
	_expect(_fingerprint(DEFAULT_SAVE) + "|" + _fingerprint(DEFAULT_CAMPAIGN) == default_before,
		"[save] default %s and %s untouched (%s)" % [DEFAULT_SAVE, DEFAULT_CAMPAIGN, default_before])
	_metrics["router_transitions"] = _transitions
	_metrics["lock_checks"] = _lock_checks
	_metrics["routes"] = _routes
	_metrics["engine_errors"] = _logger.errors
	_metrics["engine_warnings"] = _logger.warnings
	print("-- engine errors captured: %d · warnings: %d" % [_logger.errors.size(), _logger.warnings.size()])
	for line in _logger.errors:
		print("   ERROR ", line)
	for line in _logger.warnings:
		print("   WARNING ", line)
	_expect(_logger.errors.is_empty(), "[engine] 0 errors")
	_expect(_logger.warnings.is_empty(), "[engine] 0 warnings")
	_write_report()
	print("== RESULT: %d passed, %d failed" % [_passes, _fails.size()])
	for fail in _fails:
		print("   FAIL ", fail)
	quit(0 if _fails.is_empty() else 1)


# --- Helpers ------------------------------------------------------------------

func _expect(ok: bool, what: String) -> bool:
	if ok:
		_passes += 1
	else:
		_fails.append(what)
	return ok


func _fingerprint(path: String) -> String:
	if not FileAccess.file_exists(path):
		return "absent"
	return FileAccess.get_md5(path)


func _clock() -> String:
	return C.format_clock(router.state.clock_minutes)


## Waits for deferred calls, any router swap in flight and the frame after it.
func _settle() -> void:
	await process_frame
	await process_frame
	var frames := 0
	while router.transitioning and frames < SETTLE_FRAMES:
		await physics_frame
		frames += 1
	if frames >= SETTLE_FRAMES:
		_expect(false, "router swap settled within %d frames" % SETTLE_FRAMES)
	await process_frame
	await process_frame


func _room() -> Node3D:
	return router.active_room


func _hero() -> CharacterBody3D:
	return router.active_room.hero


func _interaction() -> WorldInteraction:
	return router.active_room.interaction


## A real world press: stand on the approach marker, ask WorldInteraction to
## walk there, let arrival dispatch through the router. Returns false when the
## press never reached dispatch.
func _press(id: String, tag: String) -> bool:
	var it := _interaction()
	var item := it.get_node_or_null(id) as Interactable3D
	if not _expect(item != null and item.visible, "%s %s is present in %s" % [tag, id, router.scene_id]):
		return false
	var fired: Array[String] = []
	var record := func(hit: String, _kind: String) -> void: fired.append(hit)
	it.interaction_triggered.connect(record)
	_hero().global_position = item.approach_position
	_hero().reset_physics_interpolation()
	await physics_frame
	it.interact_with_id(id)
	for frame in 90:
		await physics_frame
		if not fired.is_empty():
			break
	if is_instance_valid(it) and it.interaction_triggered.is_connected(record):
		it.interaction_triggered.disconnect(record)
	await _settle()
	return _expect(fired.has(id), "%s press %s dispatched" % [tag, id])


func _choice_index(id: String) -> int:
	var choices: Array = router.hud._current_view.get("choices", [])
	for i in choices.size():
		if String((choices[i] as Dictionary).get("id", "")) == id:
			return i
	return -1


func _has_choice(id: String) -> bool:
	return router.hud.get_mode() == "dialogue" and _choice_index(id) >= 0


func _view_lines() -> Array:
	return router.hud._current_view.get("lines", [])


## Picks a choice in the open dialogue through the HUD (keys 1–4 path).
func _pick(id: String, tag: String) -> bool:
	var hud := router.hud
	var index := _choice_index(id) if hud.get_mode() == "dialogue" else -1
	if not _expect(index >= 0, "%s choice '%s' offered (mode %s, choices %s)" % [tag, id, hud.get_mode(),
			(hud._current_view.get("choices", []) as Array).map(func(c: Dictionary) -> String: return String(c.get("id", "")))]):
		return false
	hud._pick_choice(index)
	await _settle()
	return true


## Press `id`, then pick each choice in order. Checks the lock invariant after.
func _act(id: String, choices: Array, tag: String) -> void:
	var scene_before := router.scene_id
	if not await _press(id, tag):
		return
	for choice: String in choices:
		if not await _pick(choice, tag):
			break
	if router.scene_id != scene_before:
		_transitions += 1
	_expect_unlocked("%s after %s %s" % [tag, id, choices])


## No modal open → the hero walks, the camera turns, nothing is held active.
func _expect_unlocked(what: String) -> void:
	if router.hud.is_modal_open() or router.transitioning:
		return
	_lock_checks += 1
	var room := _room()
	_expect(not room.hero._input_blocked and not room.get_node("Camera")._input_blocked and room.interaction._active == null,
		"%s: movement unlocked (hero %s, camera %s, active %s)" % [what, room.hero._input_blocked,
		room.get_node("Camera")._input_blocked, room.interaction._active])


func _listeners() -> Array[Node]:
	return root.find_children("*", "AudioListener3D", true, false)


func _expect_single_listener(tag: String) -> void:
	var listeners := _listeners()
	_expect(listeners.size() == 1 and (listeners[0] as AudioListener3D).is_current(), "%s exactly 1 current AudioListener3D (%d)" % [tag, listeners.size()])


func _expect_room(scene: String, spawn: String, tag: String) -> void:
	_expect(router.scene_id == scene and router.spawn_id == spawn and router.state.current_scene == scene,
		"%s mounted %s/%s (router %s/%s, state %s)" % [tag, scene, spawn, router.scene_id, router.spawn_id, router.state.current_scene])


func _new_game(tag: String) -> void:
	router.hud.new_game_requested.emit()
	await _settle()
	_expect(router.state.clock_minutes == C.TIME_START and not router.state.is_ended() and router.state.paranoia == 0 \
		and router.state.meta_knowledge.is_empty(), "%s New Game resets to 20:30, Calm, no meta-knowledge" % tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)
	_expect(router.save_store.get_restart_clock_text() == "20:30" and not router.save_store.departure_locked,
		"%s New Game writes the 20:30 departure fallback" % tag)
	_expect(router.hud.get_mode() == "" and not router.audio.is_curfew_audio() and not router.audio.is_warehouse_blackout(),
		"%s HUD and audio return to a fresh evening" % tag)
	_expect_unlocked("%s New Game" % tag)


## The hero walks out under the open vinyl umbrella; the umbrella key (1)
## folds or opens it, and EveningState must follow what the player sees.
func _set_umbrella(open: bool, tag: String) -> void:
	_expect(router.state.umbrella_open == _hero().is_umbrella_open(), "%s EveningState mirrors the visible umbrella" % tag)
	if router.state.umbrella_open != open:
		router.hud.umbrella_requested.emit()
		await process_frame
	_expect(router.state.umbrella_open == open and _hero().is_umbrella_open() == open,
		"%s umbrella key %s the umbrella and EveningState sees it" % [tag, "opens" if open else "folds"])


## The ending card must be on screen with `id` and the expected actions.
func _expect_ending(ending: String, tag: String) -> Dictionary:
	var hud := router.hud
	var panel := hud.get_ending_panel()
	var view := router.store.get_ending_view(router.save_store.get_restart_clock_text())
	_expect(router.state.active_ending == ending, "%s ending %s (got %s)" % [tag, ending, router.state.active_ending])
	_expect(hud.get_mode() == "ending" and panel != null and panel.visible, "%s ending card visible (mode %s)" % [tag, hud.get_mode()])
	_expect(String(view.get("line", "")) == router.store.t("ending.%s.line" % ending), "%s card shows the §6 line" % tag)
	var actions: Array = (view.get("actions", []) as Array).map(func(a: Dictionary) -> String: return String(a["id"]))
	var expected := ["new_game", "stay", "evening2"] if ending == C.ENDING_SUCCESS else ["restart", "new_game"]
	_expect(actions == expected, "%s actions %s" % [tag, actions])
	if ending != C.ENDING_SUCCESS:
		var label := String(((view.get("actions", []) as Array).front() as Dictionary).get("text", "")) if not (view.get("actions", []) as Array).is_empty() else ""
		_expect(label.contains(router.save_store.get_restart_clock_text()), "%s Restart label shows %s (%s)" % [tag, router.save_store.get_restart_clock_text(), label])
	var probe := SaveStore.new(QA_SAVE)
	_expect(not probe.has_continue() and probe.has_restart(), "%s autosave cleared on disk, departure kept" % tag)
	_expect(_hero()._input_blocked, "%s hero held while the card is up" % tag)
	_routes[ending] = {"clock": _clock(), "scene": router.scene_id, "spawn": router.spawn_id,
		"fate": router.state.ban_fate(), "playstyle": router.state.playstyle(), "tier": router.state.get_tier()}
	return view


func _choose_ending_action(action: String, tag: String) -> void:
	var view := router.store.get_ending_view(router.save_store.get_restart_clock_text())
	var actions: Array = (view.get("actions", []) as Array).map(func(a: Dictionary) -> String: return String(a["id"]))
	var index := actions.find(action)
	if not _expect(index >= 0, "%s ending offers %s" % [tag, action]):
		return
	router.hud.get_ending_panel().choose(index)
	await _settle()


# --- Boot -----------------------------------------------------------------------

func _boot() -> bool:
	router = (load(ROOT_SCENE) as PackedScene).instantiate() as SceneRouter
	root.add_child(router)
	current_scene = router
	await _settle()
	var tag := "[boot]"
	if not _expect(router.active_room != null and not router.transitioning, "%s game_root mounts the street" % tag):
		return false
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)
	_expect(router.save_store.save_path == QA_SAVE and FileAccess.file_exists(QA_SAVE), "%s SaveStore writes only the QA file" % tag)
	_expect(router.campaign.campaign_path == QA_CAMPAIGN and router.evening_id == C.EVENING_1 and router.store.campaign_enabled,
		"%s campaign on the QA file, Evening 1, campaign copy enabled" % tag)
	_expect(router.save_store.has_restart() and router.save_store.get_restart_clock_text() == "20:30" and not router.save_store.has_continue(),
		"%s fresh launch: 20:30 departure fallback, no autosave" % tag)
	_expect(router.hud.get_state() == router.state and router.hud.get_reconciliation() == router.reconciliation \
		and router.store.state == router.state and router.reconciliation.state == router.state,
		"%s one EveningState shared by store, HUD and terminal" % tag)
	_expect(router.audio.get_scene_profile() == C.SCENE_STREET, "%s audio street profile" % tag)
	_expect_single_listener(tag)
	_expect_unlocked(tag)
	return true


# --- 3× round-trip lifecycle --------------------------------------------------------

func _check_round_trips() -> void:
	var services := [router.audio, router.hud, router.store, router.state, router.save_store, router.reconciliation]
	var counts: Array[Dictionary] = []
	for trip in ROUND_TRIPS:
		for hop in ROUND_TRIP:
			var tag := "[trip %d → %s]" % [trip + 1, hop[0]]
			var previous: WeakRef = weakref(router.active_room)
			var previous_listener: WeakRef = weakref(router.active_room.get("_listener"))
			var ok: bool = await router.transition_to(hop[0], hop[1])
			await _settle()
			_transitions += 1
			_expect(ok, "%s transition succeeded" % tag)
			_expect(previous.get_ref() == null and previous_listener.get_ref() == null, "%s previous room and listener freed" % tag)
			_expect_room(hop[0], hop[1], tag)
			_expect(root.find_children("*", "NavigationRegion3D", true, false).size() == 1, "%s exactly one room mounted" % tag)
			_expect([router.audio, router.hud, router.store, router.state, router.save_store, router.reconciliation] == services,
				"%s persistent services survive the swap" % tag)
			_expect(router.audio.get_scene_profile() == hop[0], "%s audio profile follows the room" % tag)
			_expect_single_listener(tag)
			_expect(_hero().global_position.distance_to((_room().get_node("Spawns/" + String(hop[1])) as Marker3D).global_position) < .01,
				"%s hero placed on %s" % [tag, hop[1]])
			_expect_unlocked(tag)
		var sample := {
			"objects": int(Performance.get_monitor(Performance.OBJECT_COUNT)),
			"nodes": int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT)),
			"orphans": int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)),
			"resources": int(Performance.get_monitor(Performance.OBJECT_RESOURCE_COUNT)),
		}
		counts.append(sample)
		print("-- round trip %d: %s" % [trip + 1, sample])
		_expect(sample["orphans"] == 0, "[trip %d] 0 orphan nodes" % (trip + 1))
	_expect(counts[2]["objects"] <= counts[1]["objects"] and counts[2]["nodes"] == counts[1]["nodes"] \
		and counts[2]["resources"] <= counts[1]["resources"],
		"[trips] steady state: round 3 holds no more objects/nodes/resources than round 2 %s" % [counts])
	_metrics["round_trips"] = counts
	# The lifecycle proof wandered the state between rooms; start the routes clean.
	await _new_game("[trips]")


# --- Route 1: Success + Cold Iron via Naila's hatch (UK) ---------------------------

func _route_success_cold_iron() -> void:
	var tag := "[success]"
	router.store.set_language("uk")
	await _act(C.ID_LIRA, ["accept", "leave"], tag)
	_expect(router.save_store.get_restart_clock_text() == "20:45", "%s departure taken after accepting Lira (20:45)" % tag)
	await _act(C.ID_NAILA, ["why", "leave"], tag)
	_expect(router.state.flag("naila_briefed") and _clock() == "21:00", "%s Naila briefed by 21:00 (%s)" % [tag, _clock()])
	await _set_umbrella(true, tag)
	await _act(C.ID_CAM_TERMINAL, ["loop"], tag)
	_expect(router.state.flag("street_cameras_looped") and router.state.paranoia == 0, "%s cameras looped calmly under the open umbrella" % tag)
	await _act(C.ID_SERVICE_HATCH, ["code"], tag)
	_expect_room(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, tag)
	_expect(not router.state.umbrella_open and not _hero().is_umbrella_open(), "%s umbrella folds indoors" % tag)
	var room := _room()
	var keeper_home: Vector3 = room.keeper.global_position
	_expect(not room.breaker_tripped and not router.audio.is_warehouse_blackout() \
		and router.audio.get_bed_target_db("chiller") == CornerAudio.CHILLER_DB, "%s bay lit, chiller humming" % tag)
	_expect_single_listener(tag)
	await _act(C.ID_BREAKER, ["trip"], tag)
	_expect(room.breaker_tripped and router.audio.is_warehouse_blackout() and router.audio.get_bed_target_db("chiller") <= CornerAudio.SILENT_DB,
		"%s live breaker blackout: lights down, chiller silent" % tag)
	_expect(room.keeper.global_position.distance_to(keeper_home) > 3.0 and room.keeper.global_position.distance_to(room.PANEL_POST) < 2.0,
		"%s storekeeper walks to the breaker panel (%s)" % [tag, room.keeper.global_position])
	await _act(C.ID_COLD_IRON, ["study", "copy"], tag)
	_expect(router.state.flag("cold_iron_copied") and _clock() == "21:40", "%s Cold Iron copied at 21:40 (%s)" % [tag, _clock()])
	if await _press(C.ID_COOLER, tag):
		_expect(_view_lines().has(router.store.t("obj_cooler_lot041.dark")) and not _view_lines().has(router.store.t("obj_cooler_lot041.line1")),
			"%s blackout cooler copy says it went quiet (matches the silent chiller)" % tag)
		await _pick("take", tag)
	_expect(router.state.flag("has_insulin_box") and not router.state.flag("ban_trace_recorded"), "%s clean extraction" % tag)
	await _act(C.ID_DOOR_TO_STREET_HATCH, [], tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_FROM_HATCH, tag)
	_expect(_clock() == "21:55" and not router.audio.is_warehouse_blackout() and not router.state.flag("warehouse_breaker_tripped"),
		"%s back outside at 21:55, breaker reset" % tag)
	await _act(C.ID_LIRA, ["handoff"], tag)
	_expect(router.state.flag("has_clinic_receipt") and router.state.is_curfew(), "%s handoff crosses 22:00 (%s)" % [tag, _clock()])
	var street := _room()
	_expect(street.cafe._shutters.visible and not street.get_node("Cast/Naila").visible and not _interaction().get_node(C.ID_NAILA).visible,
		"%s live 22:00: Kissa shutters down, Naila hidden and not pickable" % tag)
	_expect(street.get_node("Cast/Lira").position.distance_to(street.CURFEW_LIRA) < .01 \
		and _interaction().get_node(C.ID_LIRA).global_position.distance_to(street.get_node("Cast/Lira").global_position) < .01,
		"%s Lira and her interactable move to the safehouse doorway" % tag)
	_expect(router.audio.is_curfew_audio(), "%s curfew audio (shutter + muffled café)" % tag)
	if router.hud.get_mode() == "dialogue":
		await _pick("leave", tag)
	_expect_unlocked("%s after the handoff" % tag)
	await _act(C.ID_SAFEHOUSE_DOOR, [], tag)
	_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, tag)
	var loft := _room()
	_expect(loft._loft.finishes.ready.emission_enabled and loft._loft.reader_light.visible, "%s safehouse ready LED lit with the receipt" % tag)
	_expect(router.audio.get_scene_profile() == C.SCENE_SAFEHOUSE, "%s safehouse rain bed" % tag)
	if await _press(C.ID_SAFEHOUSE_RECONCILE, tag):
		var panel := router.hud.get_reconciliation_panel()
		_expect(router.hud.get_mode() == "reconciliation" and panel.visible and router.reconciliation.row_count() == 5,
			"%s terminal opens with the Cold Iron row (mode %s)" % [tag, router.hud.get_mode()])
		_expect(panel.activate(0, 4) == "selected" and panel.activate(1, 4) == "paired_cold_iron", "%s Cold Iron link" % tag)
		var blocked := panel.press_expose()
		_expect(not bool(blocked.get("ok", true)) and not router.state.is_ended(), "%s expose disabled at 0/2" % tag)
		_expect(panel.activate(0, 0) == "selected" and panel.activate(1, 1) == "paired_1", "%s pair 1" % tag)
		_expect(panel.activate(1, 3) == "selected" and panel.activate(0, 1) == "paired_2", "%s pair 2" % tag)
		panel.press_expose()
		await _settle()
	_expect(_clock() == "22:20", "%s exposed at 22:20 (%s)" % [tag, _clock()])
	var view := _expect_ending(C.ENDING_SUCCESS, tag)
	_expect((view.get("extra", []) as Array).has(router.store.t("ending.cold_iron.copied")), "%s ending notes the Cold Iron copy" % tag)
	var record := CampaignStore.new(QA_CAMPAIGN)
	_expect(record.evening1_completed and record.ban_fate == "clean" and record.cold_iron_copied and record.last_evening == C.EVENING_1,
		"%s Success is permanent: campaign records clean Ban + Cold Iron, still on Evening 1 (%s)" % [tag, record.to_dict()])
	await _choose_ending_action("stay", tag)
	_expect(router.hud.get_mode() == "" and router.state.is_ended(), "%s Stay in quarter dismisses the card" % tag)
	_expect_unlocked("%s Stay in quarter" % tag)
	await _act(C.ID_DOOR_TO_STREET, [], tag)
	_expect(router.scene_id == C.SCENE_SAFEHOUSE and not router.hud.is_modal_open(), "%s after the ending doors decline without a lock" % tag)
	await _new_game(tag)


# --- Routes 2 & 3: over-extended evening → Bittersweet / Midnight (EN) -------------

func _route_overextended(hand_off: bool) -> void:
	var tag := "[bittersweet]" if hand_off else "[midnight]"
	router.store.set_language("en")
	await _act(C.ID_LIRA, ["read_people", "accept", "leave"], tag)
	for clue in DialogueStore.CLUE_IDS:
		await _act(clue, ["close"], tag)
	await _act(C.ID_BAN, ["negotiate", "leave"], tag)
	await _act(C.ID_NAILA, ["leave"], tag)
	await _act(C.ID_VENDING_COFFEE, ["drink"], tag)
	_expect(_clock() == "21:45", "%s street errands done by 21:45 (%s)" % [tag, _clock()])
	_expect(not _room().get_node("Cast/Ban").visible and not _interaction().get_node(C.ID_BAN).visible,
		"%s live 21:30: Ban hidden and not pickable" % tag)
	await _set_umbrella(false, tag)
	await _act(C.ID_CAM_TERMINAL, ["loop"], tag)
	_expect(router.state.paranoia == EveningState.CAMERA_PARANOIA, "%s folded umbrella under the cameras adds exposure (%d)" % [tag, router.state.paranoia])
	await _act(C.ID_SAFEHOUSE_DOOR, [], tag)
	_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, tag)
	var loft := _room()
	_expect(not loft._loft.finishes.ready.emission_enabled and not loft._loft.reader_light.visible, "%s ready LED dark before the handoff" % tag)
	await _act(C.ID_SAFEHOUSE_RESEARCH, ["steady_voice"], tag)
	await _act(C.ID_SAFEHOUSE_RESEARCH, ["terminal_craft"], tag)
	await _act(C.ID_SAFEHOUSE_REST, ["rest"], tag)
	_expect(_clock() == "23:00" and router.state.paranoia == 0, "%s researched and rested by 23:00 (%s)" % [tag, _clock()])
	await _act(C.ID_DOOR_TO_STREET, [], tag)
	await _act(C.ID_SERVICE_HATCH, ["code"], tag)
	await _act(C.ID_BREAKER, ["trip"], tag)
	var plays := router.audio.get_train_play_count()
	await _act(C.ID_COOLER, ["take"], tag)
	_expect(_clock() == "23:30", "%s cooler crosses 23:30 (%s)" % [tag, _clock()])
	for frame in 90:
		if router.audio.get_train_play_count() > plays:
			break
		await process_frame
	_expect(router.audio.get_train_play_count() == plays + 1 and not router.audio.is_last_train_pending(), "%s 23:30 distant train plays once" % tag)
	await _act(C.ID_COLD_IRON, ["study", "copy"], tag)
	await _act(C.ID_DOOR_TO_STREET_HATCH, [], tag)
	_expect(_clock() == "23:50" and router.state.flag("has_insulin_box"), "%s carrying Lot 041 at 23:50 (%s)" % [tag, _clock()])
	if hand_off:
		await _act(C.ID_LIRA, ["handoff"], tag)
		_expect_ending(C.ENDING_BITTERSWEET, tag)
		_expect_room(C.SCENE_STREET, C.SPAWN_STREET_FROM_HATCH, tag)
		await _choose_ending_action("restart", tag)
		_expect(_clock() == "20:45" and router.state.flag("case_accepted") and not router.state.is_ended() \
			and not router.state.flag("has_insulin_box"), "%s Restart (20:45) restores the departure snapshot (%s)" % [tag, _clock()])
		_expect(router.state.knows("hatch_code") and not router.state.facts.has("hatch_code"), "%s Restart keeps what the player learned" % tag)
		_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)
		_expect(router.hud.get_mode() == "" and not router.audio.is_curfew_audio() and not router.audio.is_last_train_pending(),
			"%s HUD closed, curfew and train cues re-armed for the replay" % tag)
		_expect(not _room().cafe._shutters.visible and _room().get_node("Cast/Ban").visible, "%s street back to 20:45: shutters up, Ban on shift" % tag)
		_expect_unlocked("%s Restart" % tag)
		await _new_game(tag)
		return
	await _act(C.ID_SAFEHOUSE_DOOR, [], tag)
	await _act(C.ID_SAFEHOUSE_REST, ["rest"], tag)
	var view := _expect_ending(C.ENDING_MIDNIGHT, tag)
	_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, tag)
	_expect((view.get("extra", []) as Array).has(router.store.t("ending.midnight.carried")), "%s Midnight: carried, not in the cooler" % tag)
	await _choose_ending_action("new_game", tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)
	_expect(router.state.clock_minutes == C.TIME_START and router.hud.get_mode() == "", "%s ending New Game starts over at 20:30" % tag)


# --- Route 4: Capture (second break-away, EN) -----------------------------------------

func _route_capture() -> void:
	var tag := "[capture]"
	await _act(C.ID_WAIT_BENCH, ["wait"], tag)
	_expect(_clock() == "21:00" and router.state.paranoia == 0, "%s Blend In bench wait to 21:00" % tag)
	await _act(C.ID_SERVICE_HATCH, ["force"], tag)
	_expect_room(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, tag)
	var saved_before := SaveStore.new(QA_SAVE)
	saved_before.load_file()
	var autosave_clock := int((saved_before.autosave_data.get("state", {}) as Dictionary).get("clock_minutes", -1))
	_expect(autosave_clock == router.state.clock_minutes, "%s autosaved on the scene transition (%d)" % [tag, autosave_clock])
	await _press(C.ID_COOLER, tag)
	await _pick("take", tag)
	_expect(router.state.in_encounter and router.hud.get_mode() == "dialogue" and String(router.hud._current_view.get("kind", "")) == "encounter",
		"%s confrontation opens as an encounter" % tag)
	var mid := SaveStore.new(QA_SAVE)
	mid.load_file()
	_expect(int((mid.autosave_data.get("state", {}) as Dictionary).get("clock_minutes", -1)) == autosave_clock \
		and not bool((mid.autosave_data["state"] as Dictionary).get("in_encounter", true)), "%s no autosave mid-encounter" % tag)
	await _pick("break", tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_FROM_EMERGENCY, tag)
	_expect(_clock() == "21:30" and router.state.breakaways() == 1, "%s first break-away exits east at 21:30" % tag)
	_expect(not _room().get_node("Cast/Ban").visible and not _interaction().get_node(C.ID_BAN).visible, "%s live 21:30: Ban off shift" % tag)
	var after := SaveStore.new(QA_SAVE)
	after.load_file()
	_expect(int((after.autosave_data["state"] as Dictionary)["clock_minutes"]) == router.state.clock_minutes, "%s autosaved right after the encounter" % tag)
	_expect_unlocked("%s after the break-away" % tag)
	await _act(C.ID_SERVICE_HATCH, ["force"], tag)
	await _press(C.ID_COOLER, tag)
	await _pick("take", tag)
	await _pick("break", tag)
	var view := _expect_ending(C.ENDING_CAPTURE, tag)
	_expect_room(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, tag)
	_expect(String(view.get("playstyle", "")) == "confrontation", "%s playstyle confrontation" % tag)
	await _choose_ending_action("new_game", tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)


# --- Route 5: Breakdown inside the warehouse → street bench (UK) --------------------

func _route_breakdown() -> void:
	var tag := "[breakdown]"
	router.store.set_language("uk")
	await _act(C.ID_WAIT_BENCH, ["wait"], tag)
	await _set_umbrella(false, tag)
	await _act(C.ID_CAM_TERMINAL, ["loop"], tag)
	_expect(router.state.paranoia == 25, "%s blind loop with the umbrella folded (%d)" % [tag, router.state.paranoia])
	await _act(C.ID_SERVICE_HATCH, ["force"], tag)
	_expect(router.state.get_tier() == C.ParanoiaTier.TENSE, "%s Tense after the blind hatch" % tag)
	await _act(C.ID_BREAKER, ["trip"], tag)
	await _act(C.ID_COOLER, ["take"], tag)
	await _act(C.ID_DOOR_TO_STREET_HATCH, [], tag)
	await _act(C.ID_WAIT_BENCH, ["wait"], tag)
	_expect(_clock() == "22:00" and router.state.paranoia == 75, "%s loitering into curfew (%d)" % [tag, router.state.paranoia])
	await _act(C.ID_SERVICE_HATCH, ["force"], tag)
	_expect_room(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, tag)
	await _press(C.ID_DOOR_EMERGENCY, tag)
	await _settle()
	_transitions += 1
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_BENCH, tag)
	_expect(_hero().global_position.distance_to((_room().get_node("Spawns/street_bench") as Marker3D).global_position) < .01,
		"%s hero sits at the street bench" % tag)
	_expect_ending(C.ENDING_BREAKDOWN, tag)
	_expect_single_listener(tag)
	await _choose_ending_action("restart", tag)
	_expect(_clock() == "21:00" and not router.state.is_ended(), "%s Restart (21:00): Lira skipped, departure before the first approach (%s)" % [tag, _clock()])
	_expect_unlocked("%s Restart" % tag)
	await _new_game(tag)


# --- Restart (HH:MM) and Continue through SaveStore ------------------------------------

func _check_restart_and_continue() -> void:
	var tag := "[save]"
	router.store.set_language("en")
	await _act(C.ID_LIRA, ["accept", "leave"], tag)
	await _act(C.ID_NAILA, ["leave"], tag)
	await _set_umbrella(true, tag)
	await _act(C.ID_CAM_TERMINAL, ["loop"], tag)
	await _act(C.ID_SERVICE_HATCH, ["code"], tag)
	_expect_room(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, tag)
	var saved_minutes := router.state.clock_minutes
	var saved_paranoia := router.state.paranoia

	# Pause: Continue reads pause.continue, Restart shows the departure time.
	router.hud.toggle_pause()
	await _settle()
	var cont := router.hud.find_child("Pause_continue", true, false)
	var restart := router.hud.find_child("Pause_restart", true, false)
	_expect(cont != null and _labels(cont).has(router.store.t("pause.continue")), "%s Pause row uses pause.continue (%s)" % [tag, _labels(cont) if cont else []])
	_expect(restart != null and _labels(restart).any(func(t: String) -> bool: return t.contains("20:45")), "%s Pause Restart (20:45)" % tag)
	router.hud.toggle_pause()
	await _settle()

	# Drift the run without an action (no autosave), then Continue.
	router.state.spend(30, 40)
	_expect(router.state.clock_minutes == saved_minutes + 30, "%s drift applied" % tag)
	router.hud.continue_requested.emit()
	await _settle()
	_transitions += 1
	_expect(router.state.clock_minutes == saved_minutes and router.state.paranoia == saved_paranoia, "%s Continue restores the autosave (%s)" % [tag, _clock()])
	_expect_room(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, tag)
	_expect(router.state.warehouse_entry == "hatch" and router.state.flag("street_cameras_looped"), "%s Continue keeps the hatch entry and the camera loop" % tag)
	_expect_single_listener(tag)
	_expect_unlocked("%s Continue" % tag)

	router.hud.restart_requested.emit()
	await _settle()
	_transitions += 1
	_expect(_clock() == "20:45" and router.state.flag("case_accepted") and not router.state.flag("naila_briefed"), "%s Restart restores 20:45" % tag)
	_expect(router.state.knows("hatch_code"), "%s Restart keeps Naila's hatch code as meta-knowledge" % tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)
	var disk := SaveStore.new(QA_SAVE)
	_expect(disk.load_file() and disk.get_restart_clock_text() == "20:45" and disk.departure_locked and not disk.has_continue(),
		"%s QA file: departure 20:45 locked, autosave cleared by Restart" % tag)
	_expect_unlocked("%s Restart" % tag)


## Cross-session resume (Gameplay P1-B): save mid-run in Room 2, free the
## whole router, boot a brand-new one on the same --save-path. It must resume
## that run in place, with that run's own Restart baseline, without rewriting
## the file; New Game must then reset cleanly.
func _check_relaunch_resume() -> void:
	var tag := "[relaunch]"
	await _act(C.ID_SAFEHOUSE_DOOR, [], tag)
	_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, tag)
	var saved := router.state.to_dict()
	var saved_clock := _clock()
	var probe := SaveStore.new(QA_SAVE)
	_expect(probe.has_continue() and String((probe.autosave_data["state"] as Dictionary)["current_scene"]) == C.SCENE_SAFEHOUSE,
		"%s autosave on disk holds the safehouse at %s" % [tag, saved_clock])
	var digest := _fingerprint(QA_SAVE)

	router.queue_free()
	router = null
	for frame in 6:
		await process_frame
	_expect(root.find_children("*", "SceneRouter", true, false).is_empty() and _listeners().is_empty(),
		"%s old router and listener freed before relaunch" % tag)

	router = (load(ROOT_SCENE) as PackedScene).instantiate() as SceneRouter
	root.add_child(router)
	current_scene = router
	await _settle()
	_transitions += 1
	if not _expect(router.active_room != null and not router.transitioning, "%s new router mounted a room" % tag):
		return
	_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, tag)
	_expect(_clock() == saved_clock and router.state.paranoia == int(saved["paranoia"]) \
		and router.state.flag("case_accepted") and router.state.knows("hatch_code"),
		"%s resumes the saved run: %s, paranoia %d, case accepted, hatch code known (got %s / %d)" % [tag, saved_clock,
		int(saved["paranoia"]), _clock(), router.state.paranoia])
	_expect(router.state.to_dict() == saved, "%s EveningState round-trips exactly" % tag)
	_expect(router.save_store.get_restart_clock_text() == "20:45" and router.save_store.departure_locked,
		"%s Restart baseline is that run's own 20:45 (got %s, locked %s)" % [tag, router.save_store.get_restart_clock_text(),
		router.save_store.departure_locked])
	_expect(router.save_store.has_continue() and _fingerprint(QA_SAVE) == digest, "%s boot leaves the save file untouched" % tag)
	_expect(router.audio.get_scene_profile() == C.SCENE_SAFEHOUSE, "%s audio safehouse profile" % tag)
	_expect(router.hud.get_state() == router.state and router.store.state == router.state,
		"%s one EveningState shared after relaunch" % tag)
	_expect_single_listener(tag)
	_expect_unlocked("%s resumed" % tag)

	router.hud.toggle_pause()
	await _settle()
	var restart := router.hud.find_child("Pause_restart", true, false)
	_expect(restart != null and _labels(restart).any(func(t: String) -> bool: return t.contains("20:45")),
		"%s Pause shows Restart (20:45) after relaunch" % tag)
	router.hud.toggle_pause()
	await _settle()

	await _new_game(tag)
	var disk := SaveStore.new(QA_SAVE)
	_expect(disk.load_file() and not disk.has_continue() and disk.get_restart_clock_text() == "20:30" and not disk.departure_locked,
		"%s New Game after relaunch: 20:30 fallback, no autosave on disk" % tag)


func _labels(node: Node) -> Array[String]:
	var out: Array[String] = []
	if node is Label:
		out.append((node as Label).text)
	for child in node.find_children("*", "Label", true, false):
		out.append((child as Label).text)
	return out


# --- Teardown ------------------------------------------------------------------------

func _teardown() -> void:
	router.queue_free()
	router = null
	for frame in 12:
		OS.delay_msec(10)
		await process_frame
	_metrics["after_teardown"] = {
		"objects": int(Performance.get_monitor(Performance.OBJECT_COUNT)),
		"nodes": int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT)),
		"orphans": int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)),
	}
	print("-- after teardown: %s" % [_metrics["after_teardown"]])
	_expect(_metrics["after_teardown"]["orphans"] == 0, "[teardown] 0 orphan nodes after freeing game_root")
	_expect(root.find_children("*", "AudioListener3D", true, false).is_empty(), "[teardown] no listener left")


func _write_report() -> void:
	var path := ProjectSettings.globalize_path(REPORT_PATH)
	DirAccess.make_dir_recursive_absolute(path.get_base_dir())
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		return
	file.store_string(JSON.stringify({
		"suite": "check_evening1_e2e",
		"passed": _passes,
		"failed": _fails.size(),
		"fails": _fails,
		"metrics": _metrics,
	}, "\t"))
	file.close()
