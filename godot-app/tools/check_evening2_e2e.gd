extends SceneTree
## Headless end-to-end playcheck for E2-5b: the real `game_root.tscn` router
## with its CampaignStore, per-evening EveningState / store / terminal / save,
## persistent CornerAudio and CornerHud, driven through WorldInteraction
## presses, HUD choices, the ending card and the Pause switcher as a player
## reaches them.
##
## Proves:
## - 3× street-mediated four-room round trips on Evening 2
##   (Street → Warehouse → Street → Audit Office → Street → Safehouse → Street)
##   with no orphans, one AudioListener3D and a steady object count;
## - all five Evening 2 endings through the live router: Success · Refused
##   Signature, Success · Paperwork Exposure with AUD-07 linked, Bittersweet,
##   Midnight, Capture and Breakdown (cut to the street bench);
## - Evening 1 Success → CampaignStore → "Continue to Evening 2" with clean,
##   logged and traced Ban, the Cold Iron copy and researched abilities; the
##   Pause switcher both ways; relaunch restores `last_evening`; the two run
##   saves stay isolated;
## - Audit Office edges: the intercom trip clears on exit, 23:30 closing still
##   lets the Hero out to `street_from_audit`, the safehouse desk LED lights for
##   Case 02 only when the case is ready.
##
## Evening 1 outcomes for the carryover cases are set on the live Evening 1
## state (Ban's sign-in flags, the Cold Iron copy, research) and the Success
## runs through the live reconciliation clock; the full Evening 1 route is
## `check_evening1_e2e.gd`.
##
## Run (never windowed, never Metal):
##   godot --headless --audio-driver Dummy --debug --fixed-fps 60 --path godot-app \
##     --script res://tools/check_evening2_e2e.gd -- \
##     --save-path /tmp/e2_5b_qa_save.json --campaign-path /tmp/e2_5b_qa_campaign.json
## Leaks the engine reports at exit (ObjectDB, RIDs, resources) are printed
## after this script quits; grep the log for them.
## Writes output/e2-5b/e2e_checks.json next to the console summary.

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
const QA_SAVE := "/tmp/e2_5b_qa_save.json"
const QA_SAVE_E2 := "/tmp/e2_5b_qa_save_evening2.json"
const QA_CAMPAIGN := "/tmp/e2_5b_qa_campaign.json"
const DEFAULT_FILES: Array[String] = [
	"user://save_evening1.json", "user://save_evening2.json", "user://campaign_redacted.json",
]
const REPORT_PATH := "res://../output/e2-5b/e2e_checks.json"
const ROUND_TRIPS := 3
const ROUND_TRIP: Array[Array] = [
	[C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_GATE],
	[C.SCENE_STREET, C.SPAWN_STREET_FROM_GATE],
	[C.SCENE_AUDIT_OFFICE, C.SPAWN_AUDIT_ENTRY],
	[C.SCENE_STREET, C.SPAWN_STREET_FROM_AUDIT],
	[C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY],
	[C.SCENE_STREET, C.SPAWN_STREET_FROM_SAFEHOUSE],
]
const SATO_DESK := Vector3(.38, 0, -1.43)
const SATO_INTERCOM := Vector3(-3.65, 0, -.04)
## Safety cap for one router swap (street bakes Recast on mount).
const SETTLE_FRAMES := 1500
## A notice raised in one evening right before the swap; it must never play in the other.
const LEFTOVER_TOAST := "[leftover notice from the previous evening]"
## Frames to watch after a swap for a replayed notice (longer than one toast's fade-in + hold).
const TOAST_WATCH_FRAMES := 200

var router: SceneRouter
var _logger := CaptureLogger.new()
var _fails: Array[String] = []
var _passes := 0
var _metrics: Dictionary = {}
var _routes: Dictionary = {}
var _carryover: Dictionary = {}
var _transitions := 0
var _lock_checks := 0
var _relaunches := 0
var _evening_swaps := 0
var _toast_checks := 0


func _initialize() -> void:
	OS.add_logger(_logger)
	_run.call_deferred()


func _run() -> void:
	await process_frame
	root.size = Vector2i(1280, 720)
	print("== E2-5b Evening 2 four-room campaign router playcheck · Godot %s" % Engine.get_version_info()["string"])
	var defaults_before := _fingerprints(DEFAULT_FILES)
	_expect(SaveStore.path_from_cmdline(C.EVENING_1) == QA_SAVE and SaveStore.path_from_cmdline(C.EVENING_2) == QA_SAVE_E2,
		"[cli] --save-path routes Evening 1 to %s and Evening 2 to %s" % [QA_SAVE, QA_SAVE_E2])
	_expect(SceneRouter.campaign_path_from_cmdline() == QA_CAMPAIGN and SceneRouter.evening_from_cmdline() == 0,
		"[cli] --campaign-path routes the campaign to %s, no --evening override" % QA_CAMPAIGN)
	_wipe()

	if not await _boot("[boot]"):
		_finish(defaults_before)
		return
	await _carry_into_evening2("clean", true, [C.ABILITY_STEADY_VOICE], "[carry clean]")
	await _check_round_trips()
	await _new_game_e2("[trips]")
	await _route_refused_signature()
	await _route_bittersweet()
	await _route_midnight()

	_wipe()
	await _relaunch("[relaunch logged]", C.EVENING_1)
	await _carry_into_evening2("logged", true, [C.ABILITY_TERMINAL_CRAFT], "[carry logged]")
	await _route_paperwork_aud07()

	_wipe()
	await _relaunch("[relaunch traced]", C.EVENING_1)
	await _carry_into_evening2("traced", false, [C.ABILITY_STEADY_VOICE, C.ABILITY_TERMINAL_CRAFT], "[carry traced]")
	await _route_capture()
	await _route_breakdown()
	await _check_audit_office_edges()
	await _check_pause_switch_and_relaunch()
	await _teardown()
	_finish(defaults_before)


func _finish(defaults_before: Dictionary) -> void:
	_expect(_fingerprints(DEFAULT_FILES) == defaults_before, "[save] player saves and campaign untouched %s" % [defaults_before])
	_metrics["router_transitions"] = _transitions
	_metrics["lock_checks"] = _lock_checks
	_metrics["relaunches"] = _relaunches
	_metrics["evening_swaps"] = _evening_swaps
	_metrics["toast_swap_checks"] = _toast_checks
	_metrics["routes"] = _routes
	_metrics["carryover"] = _carryover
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


func _fingerprints(paths: Array[String]) -> Dictionary:
	var out := {}
	for path in paths:
		out[path] = _fingerprint(path)
	return out


## Fresh QA slate: no campaign, no run save for either evening.
func _wipe() -> void:
	for path: String in [QA_SAVE, QA_SAVE_E2, QA_CAMPAIGN]:
		if FileAccess.file_exists(path):
			DirAccess.remove_absolute(path)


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
## walk there, let arrival dispatch through the router.
func _press(id: String, tag: String) -> bool:
	var it := _interaction()
	var item := it.get_node_or_null(id) as Interactable3D
	if not _expect(item != null and item.visible, "%s %s is present in %s at %s" % [tag, id, router.scene_id, _clock()]):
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


## One EveningState shared by every service of the running evening.
func _expect_wired(evening: int, tag: String) -> void:
	var e2 := evening == C.EVENING_2
	_expect(router.evening_id == evening and router.state.evening_id == evening, "%s running Evening %d" % [tag, evening])
	_expect((router.store is Evening2Store) == e2 and router.store.campaign_enabled, "%s %s store, campaign copy on" % [tag, "Evening2Store" if e2 else "DialogueStore"])
	_expect(router.store.state == router.state and router.reconciliation.state == router.state and router.hud.get_state() == router.state \
		and router.hud.get_reconciliation() == router.reconciliation, "%s store, terminal and HUD share one EveningState" % tag)
	_expect(router.save_store.evening_id == evening and router.save_store.save_path == (QA_SAVE_E2 if e2 else QA_SAVE),
		"%s save slot %s" % [tag, router.save_store.save_path])
	_expect(router.campaign.campaign_path == QA_CAMPAIGN, "%s campaign on the QA file" % tag)


func _new_game_e2(tag: String) -> void:
	var fate := router.state.carryover_ban_fate
	var abilities := router.state.carryover_abilities.duplicate()
	var cold := router.state.carryover_cold_iron_copied
	router.hud.new_game_requested.emit()
	await _settle()
	_expect(router.state.clock_minutes == C.TIME_START and not router.state.is_ended() and router.state.paranoia == 0 \
		and router.state.meta_knowledge.is_empty(), "%s New Game resets to 20:30, Calm, no meta-knowledge" % tag)
	_expect(router.state.evening_id == C.EVENING_2 and router.state.carryover_ban_fate == fate \
		and router.state.carryover_abilities == abilities and router.state.carryover_cold_iron_copied == cold,
		"%s New Game keeps Evening 2 and its carryover (%s)" % [tag, fate])
	for ability: String in abilities:
		_expect(router.state.has_ability(ability), "%s carried-over %s still held after New Game" % [tag, ability])
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)
	_expect_wired(C.EVENING_2, tag)
	_expect(router.save_store.get_restart_clock_text() == "20:30" and not router.save_store.departure_locked,
		"%s New Game writes the 20:30 departure fallback" % tag)
	_expect(router.hud.get_mode() == "" and not router.audio.is_curfew_audio(), "%s HUD and audio back to a fresh evening" % tag)
	_expect_unlocked("%s New Game" % tag)


func _set_umbrella(open: bool, tag: String) -> void:
	if router.state.umbrella_open != open:
		router.hud.umbrella_requested.emit()
		await process_frame
	_expect(router.state.umbrella_open == open and _hero().is_umbrella_open() == open,
		"%s umbrella %s and EveningState sees it" % [tag, "open" if open else "folded"])


## The Evening 2 ending card must be on screen with `ending` and its actions.
func _expect_ending_e2(ending: String, tag: String) -> Dictionary:
	var hud := router.hud
	var panel := hud.get_ending_panel()
	var view := router.store.get_ending_view(router.save_store.get_restart_clock_text())
	_expect(router.state.active_ending == ending, "%s ending %s (got %s)" % [tag, ending, router.state.active_ending])
	_expect(hud.get_mode() == "ending" and panel != null and panel.visible, "%s ending card visible (mode %s)" % [tag, hud.get_mode()])
	var key_id := ending
	if ending == C.ENDING_SUCCESS:
		key_id = "success_refused" if router.state.success_path() == "refused_signature" else "success_paperwork"
	_expect(int(view.get("evening_id", 0)) == C.EVENING_2 and String(view.get("line", "")) == router.store.t("e2.ending.%s.line" % key_id)
		and String(view.get("title", "")) == router.store.t("e2.ending.%s.title" % key_id), "%s card shows the Case 02 %s copy" % [tag, key_id])
	var expected: Array[String] = ["restart", "new_game"]
	if ending == C.ENDING_SUCCESS:
		expected = ["new_game", "stay"]
	_expect(panel != null and panel.get_action_ids() == expected, "%s actions %s (%s)" % [tag, expected, panel.get_action_ids() if panel else []])
	var probe := SaveStore.new(QA_SAVE_E2, C.EVENING_2)
	_expect(not probe.has_continue() and probe.has_restart(), "%s Evening 2 autosave cleared on disk, departure kept" % tag)
	_expect(_hero()._input_blocked, "%s hero held while the card is up" % tag)
	_routes[tag] = {"ending": ending, "path": router.state.success_path(), "clock": _clock(), "scene": router.scene_id,
		"spawn": router.spawn_id, "fate": router.state.ban_fate(), "aud07_linked": bool(view.get("aud07_linked", false)),
		"tier": router.state.get_tier(), "lang": router.store.lang}
	return view


# --- Notices across an evening swap --------------------------------------------------------------

## Queues the leftover notice; with `visible`, lets it start playing first so the
## next modal (Pause) pushes it back onto the queue, as a player would see it.
func _queue_leftover_toast(visible: bool, tag: String) -> void:
	var hud := router.hud
	if visible:
		# Earlier routes leave a long backlog of real notices (about 3 s each):
		# drop it so the leftover is the one on screen when the modal opens.
		hud.clear_toasts()
	hud.show_toast(LEFTOVER_TOAST)
	await process_frame
	await process_frame
	if visible:
		_expect(hud.get_mode() == "" and hud._toast_busy and hud._toast.visible and hud._toast_label.text == LEFTOVER_TOAST,
			"%s leftover notice playing before the modal opens" % tag)
	_expect(hud.get_pending_toast_count() >= 1, "%s leftover notice queued before the swap" % tag)


func _has_leftover_toast() -> bool:
	var hud := router.hud
	if String(hud._toast_current.get("raw", "")) == LEFTOVER_TOAST:
		return true
	if hud._toast.visible and hud._toast_label.text == LEFTOVER_TOAST:
		return true
	for entry: Dictionary in hud._toast_queue:
		if String(entry.get("raw", "")) == LEFTOVER_TOAST:
			return true
	return false


## After the swap: queue empty, panel hidden, and nothing replays in the new evening.
func _expect_no_leftover_toast(tag: String) -> void:
	var hud := router.hud
	_expect(hud.get_pending_toast_count() == 0 and not hud._toast.visible and hud._toast_queue.is_empty(),
		"%s notice queue cleared by the evening swap (pending %d)" % [tag, hud.get_pending_toast_count()])
	var replayed := false
	for frame in TOAST_WATCH_FRAMES:
		if _has_leftover_toast():
			replayed = true
			break
		await process_frame
	_expect(not replayed, "%s the old evening's notice never replays in Evening %d" % [tag, router.evening_id])
	_toast_checks += 1


func _choose_ending_action(action: String, tag: String) -> void:
	var panel := router.hud.get_ending_panel()
	var index := panel.get_action_ids().find(action) if panel else -1
	if not _expect(index >= 0, "%s ending offers %s" % [tag, action]):
		return
	panel.choose(index)
	await _settle()


func _click(control: Control) -> void:
	var pos := control.get_global_rect().get_center()
	var motion := InputEventMouseMotion.new()
	motion.position = pos
	motion.global_position = pos
	root.push_input(motion)
	var ev := InputEventMouseButton.new()
	ev.button_index = MOUSE_BUTTON_LEFT
	ev.position = pos
	ev.global_position = pos
	ev.pressed = true
	root.push_input(ev)
	var up := ev.duplicate() as InputEventMouseButton
	up.pressed = false
	root.push_input(up)


func _sample() -> Dictionary:
	return {
		"objects": int(Performance.get_monitor(Performance.OBJECT_COUNT)),
		"nodes": int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT)),
		"orphans": int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)),
		"resources": int(Performance.get_monitor(Performance.OBJECT_RESOURCE_COUNT)),
	}


# --- Boot and relaunch ---------------------------------------------------------------

func _boot(tag: String) -> bool:
	router = (load(ROOT_SCENE) as PackedScene).instantiate() as SceneRouter
	root.add_child(router)
	current_scene = router
	await _settle()
	if not _expect(router.active_room != null and not router.transitioning, "%s game_root mounts a room" % tag):
		return false
	_expect(not router.campaign.evening1_completed and router.campaign.last_evening == C.EVENING_1,
		"%s no campaign yet: last evening 1" % tag)
	_expect_wired(C.EVENING_1, tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)
	_expect(FileAccess.file_exists(QA_SAVE) and not FileAccess.file_exists(QA_SAVE_E2) and not FileAccess.file_exists(QA_CAMPAIGN),
		"%s only the Evening 1 QA save exists" % tag)
	_expect(router.audio.get_scene_profile() == C.SCENE_STREET, "%s audio street profile" % tag)
	_expect_single_listener(tag)
	_expect_unlocked(tag)
	return true


## Frees the whole router and boots a new one on the same QA files.
func _relaunch(tag: String, expect_evening: int) -> void:
	router.queue_free()
	router = null
	for frame in 6:
		await process_frame
	_expect(root.find_children("*", "SceneRouter", true, false).is_empty() and _listeners().is_empty(),
		"%s old router and listener freed" % tag)
	_expect(int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)) == 0, "%s 0 orphans between launches" % tag)
	router = (load(ROOT_SCENE) as PackedScene).instantiate() as SceneRouter
	root.add_child(router)
	current_scene = router
	await _settle()
	_relaunches += 1
	_transitions += 1
	if not _expect(router.active_room != null and not router.transitioning, "%s new router mounted a room" % tag):
		return
	_expect_wired(expect_evening, tag)
	_expect_single_listener(tag)


# --- Evening 1 Success → campaign → Evening 2 --------------------------------------------

## Sets the Evening 1 outcome on the live state, reaches Success on the live
## reconciliation clock, then presses "Continue to Evening 2" on the card.
func _carry_into_evening2(fate: String, cold_iron: bool, research: Array[String], tag: String) -> void:
	_expect(router.evening_id == C.EVENING_1 and not router.campaign.evening1_completed, "%s starts in Evening 1, campaign open" % tag)
	var state := router.state
	state.set_flag("case_accepted", true)
	state.set_flag("has_clinic_receipt", true)
	state.set_flag("signed_in_as_ban", fate != "clean")
	state.set_flag("ban_trace_recorded", fate == "traced")
	state.set_flag("cold_iron_copied", cold_iron)
	for ability in research:
		state.learn_ability(ability)
	_expect(state.ban_fate() == fate, "%s Evening 1 Ban fate %s" % [tag, fate])
	state.complete_reconciliation()
	await _settle()
	_expect(state.active_ending == C.ENDING_SUCCESS and router.hud.get_mode() == "ending", "%s Evening 1 Success card" % tag)
	var panel := router.hud.get_ending_panel()
	_expect(panel.get_action_ids() == ["new_game", "stay", "evening2"], "%s campaign Success offers 3 actions (%s)" % [tag, panel.get_action_ids()])
	var label := ""
	for action: Dictionary in router.store.get_ending_view().get("actions", []):
		if String(action["id"]) == "evening2":
			label = String(action["text"])
	_expect(label == router.store.t("campaign.action.evening2") and label in ["Continue to Evening 2", "Далі: Вечір 2"], "%s action label %s" % [tag, label])
	var disk := CampaignStore.new(QA_CAMPAIGN)
	_expect(disk.evening1_completed and disk.ban_fate == fate and disk.cold_iron_copied == cold_iron \
		and disk.researched_abilities == research and disk.last_evening == C.EVENING_1,
		"%s campaign written on Success: %s" % [tag, disk.to_dict()])
	var e1_digest := _fingerprint(QA_SAVE)
	var old_state: WeakRef = weakref(state)
	var old_store: WeakRef = weakref(router.store)
	var old_save: WeakRef = weakref(router.save_store)
	var old_room: WeakRef = weakref(router.active_room)
	state = null
	# A notice raised behind the Success card must not follow into Evening 2.
	await _queue_leftover_toast(false, tag + "[toast]")
	await _choose_ending_action("evening2", tag)
	_evening_swaps += 1
	_transitions += 1
	await _expect_no_leftover_toast(tag + "[toast]")
	for frame in 4:
		await process_frame
	_expect(old_room.get_ref() == null and old_state.get_ref() == null and old_store.get_ref() == null and old_save.get_ref() == null,
		"%s Evening 1 room, state, store and save slot freed by the swap" % tag)
	_expect_wired(C.EVENING_2, tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)
	_expect(router.state.clock_minutes == C.TIME_START and not router.state.is_ended() and router.hud.get_mode() == "",
		"%s Evening 2 opens at 20:30 on the street, no card" % tag)
	_expect(router.state.ban_fate() == fate and router.state.carryover_cold_iron_copied == cold_iron \
		and router.state.carryover_abilities == research, "%s carryover fate %s, Cold Iron %s, research %s" % [tag, fate, cold_iron, research])
	for ability: String in research:
		_expect(router.state.has_ability(ability), "%s %s held from the start" % [tag, ability])
	_expect(router.state.campaign_revision == 1 and int(router.save_store.departure.get("campaign_revision", -1)) == 1,
		"%s campaign revision stamped into the Evening 2 departure" % tag)
	_expect(CampaignStore.new(QA_CAMPAIGN).last_evening == C.EVENING_2, "%s campaign remembers Evening 2" % tag)
	_expect(_fingerprint(QA_SAVE) == e1_digest, "%s Evening 1 save untouched by the swap" % tag)
	_expect(FileAccess.file_exists(QA_SAVE_E2) and not router.save_store.has_continue(), "%s fresh Evening 2 slot: departure only" % tag)
	var it := _interaction()
	var courier := it.get_node_or_null(C.ID_RELIEF_COURIER) as Interactable3D
	_expect((courier != null and courier.visible) == (fate == "traced"), "%s relief courier at the gate only when Ban is traced" % tag)
	_expect((it.get_node(C.ID_BAN) as Interactable3D).visible and (it.get_node(C.ID_AUDITOR) as Interactable3D).visible,
		"%s Ban and Sato on the street at 20:30" % tag)
	_expect(router.audio.get_scene_profile() == C.SCENE_STREET, "%s audio street profile" % tag)
	_expect_single_listener(tag)
	_expect_unlocked(tag)
	_carryover[fate] = {"cold_iron": cold_iron, "research": research, "ban_spot": router.state.ban_spot()}


# --- 3× four-room round trips --------------------------------------------------------------

func _check_round_trips() -> void:
	var services := [router.audio, router.hud, router.store, router.state, router.save_store, router.reconciliation, router.campaign]
	var counts: Array[Dictionary] = []
	for trip in ROUND_TRIPS:
		for hop in ROUND_TRIP:
			var tag := "[trip %d → %s/%s]" % [trip + 1, hop[0], hop[1]]
			var previous: WeakRef = weakref(router.active_room)
			var previous_listener: WeakRef = weakref(router.active_room.get("_listener"))
			var ok: bool = await router.transition_to(hop[0], hop[1])
			await _settle()
			_transitions += 1
			_expect(ok, "%s transition succeeded" % tag)
			_expect(previous.get_ref() == null and previous_listener.get_ref() == null, "%s previous room and listener freed" % tag)
			_expect_room(hop[0], hop[1], tag)
			_expect(root.find_children("*", "NavigationRegion3D", true, false).size() == 1, "%s exactly one room mounted" % tag)
			_expect([router.audio, router.hud, router.store, router.state, router.save_store, router.reconciliation, router.campaign] == services,
				"%s persistent services survive the swap" % tag)
			_expect(router.audio.get_scene_profile() == hop[0], "%s audio profile follows the room" % tag)
			_expect(_room().store == router.store and _room().hud == router.hud and _room().audio == router.audio,
				"%s room attached to the router's store, HUD and audio" % tag)
			_expect_single_listener(tag)
			_expect(_hero().global_position.distance_to((_room().get_node("Spawns/" + String(hop[1])) as Marker3D).global_position) < .01,
				"%s hero placed on %s" % [tag, hop[1]])
			_expect(int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)) == 0, "%s 0 orphans" % tag)
			_expect_unlocked(tag)
		var sample := _sample()
		counts.append(sample)
		print("-- four-room round trip %d: %s" % [trip + 1, sample])
		_expect(sample["orphans"] == 0, "[trip %d] 0 orphan nodes" % (trip + 1))
	_expect(counts[2]["objects"] <= counts[1]["objects"] and counts[2]["nodes"] == counts[1]["nodes"] \
		and counts[2]["resources"] <= counts[1]["resources"],
		"[trips] steady state: round 3 holds no more objects/nodes/resources than round 2 %s" % [counts])
	_metrics["round_trips"] = counts


# --- Endings -------------------------------------------------------------------------------------

## Lira (accept) -> Sato on the terrace -> Naila: 20:30 -> 21:15.
func _opening(tag: String) -> void:
	await _act(C.ID_LIRA, ["accept", "leave"], tag)
	await _act(C.ID_AUDITOR, ["leave"], tag)
	await _act(C.ID_NAILA, ["leave"], tag)
	_expect(_clock() == "21:15" and router.state.flag("sato_terrace_met") and router.state.knows("audit_intercom"),
		"%s opening lands at 21:15, Sato read, intercom learned (%s)" % [tag, _clock()])


## Audit Office: entry, intercom, stamp safe (optionally the ledger + AUD-07), exit.
func _take_slip(tag: String, read_ledger: bool, trace: bool) -> void:
	await _act(C.ID_DOOR_AUDIT_OFFICE, [], tag)
	_expect_room(C.SCENE_AUDIT_OFFICE, C.SPAWN_AUDIT_ENTRY, tag)
	_expect(router.audio.get_scene_profile() == C.SCENE_AUDIT_OFFICE and not router.state.umbrella_open, "%s office audio, umbrella folded" % tag)
	var room := _room()
	_expect(room.auditor.visible and room.auditor.position.is_equal_approx(SATO_DESK), "%s Sato behind the desk" % tag)
	_expect_single_listener(tag)
	await _act(C.ID_AUDIT_INTERCOM, ["buzz"], tag)
	_expect(router.state.flag("audit_intercom_tripped") and room.auditor.position.is_equal_approx(SATO_INTERCOM),
		"%s intercom pulls Sato to the lobby (%s)" % [tag, room.auditor.position])
	_expect(router.audio.get_last_cue() == "intercom_chime", "%s intercom chime once (%s)" % [tag, router.audio.get_last_cue()])
	await _act(C.ID_STAMP_SAFE, ["take"], tag)
	_expect(router.state.flag("has_prestamped_slip") and not router.state.in_encounter, "%s slip taken cleanly" % tag)
	_expect(router.audio.get_last_cue() == "stamp_click", "%s stamp click (%s)" % [tag, router.audio.get_last_cue()])
	if read_ledger:
		if await _press(C.ID_AUDIT_LEDGER, tag):
			await _pick("read", tag)
			_expect(router.state.flag("inspected_audit_ledger"), "%s ledger read" % tag)
			if trace:
				await _pick("trace", tag)
				_expect(router.state.flag("aud07_discovered"), "%s AUD-07 traced" % tag)
			await _pick("leave", tag)
	var pressure := router.state.paranoia
	var before := router.state.clock_minutes
	await _act(C.ID_DOOR_AUDIT_TO_STREET, [], tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_FROM_AUDIT, tag)
	_expect(router.state.clock_minutes == before + 5 and router.state.paranoia == pressure, "%s exit: 5 min, no tension" % tag)
	_expect(not router.state.flag("audit_intercom_tripped"), "%s intercom trip cleared on exit" % tag)
	_expect(_hero().global_position.distance_to(Vector3(8.35, .12, -5.10)) < .01, "%s street return at (8.35, .12, −5.10)" % tag)


## Hatch -> Crate 09 -> back out.
func _check_crate(tag: String) -> void:
	await _act(C.ID_SERVICE_HATCH, ["code"] if router.state.knows("hatch_code") else ["force"], tag)
	_expect_room(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, tag)
	await _act(C.ID_CRATE_09, ["inspect"], tag)
	_expect(router.state.flag("inspected_crate_09"), "%s Crate 09 inspected" % tag)
	await _act(C.ID_DOOR_TO_STREET_HATCH, [], tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_FROM_HATCH, tag)


func _route_refused_signature() -> void:
	var tag := "[success refused]"
	router.store.set_language("en")
	await _opening(tag)
	await _take_slip(tag, false, false)
	_expect(_clock() == "21:45", "%s slip in hand by 21:45 (%s)" % [tag, _clock()])
	await _check_crate(tag)
	await _act(C.ID_DOOR_AUDIT_OFFICE, [], tag)
	_expect(_room().auditor.position.is_equal_approx(SATO_DESK) and not router.state.flag("audit_intercom_tripped"),
		"%s re-entry: Sato back at the desk" % tag)
	if await _press(C.ID_AUDITOR, tag):
		await _pick("confront", tag)
	var view := _expect_ending_e2(C.ENDING_SUCCESS, tag)
	_expect(router.state.success_path() == "refused_signature" and String(view["title"]) == "Success · Signature refused",
		"%s Success · Signature refused (%s)" % [tag, view.get("title")])
	_expect_room(C.SCENE_AUDIT_OFFICE, C.SPAWN_AUDIT_ENTRY, tag)
	await _choose_ending_action("stay", tag)
	_expect(router.hud.get_mode() == "" and router.state.is_ended(), "%s Stay dismisses the card" % tag)
	_expect_unlocked("%s Stay" % tag)
	await _new_game_e2(tag)


func _route_bittersweet() -> void:
	var tag := "[bittersweet]"
	await _opening(tag)
	await _take_slip(tag, false, false)
	await _act(C.ID_SAFEHOUSE_DOOR, [], tag)
	_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, tag)
	var loft := _room()
	_expect(not router.state.case_ready and not loft._loft.finishes.ready.emission_enabled and not loft._loft.reader_light.visible,
		"%s desk LED dark: slip alone is not a ready case" % tag)
	var guard := 0
	while not router.state.is_ended() and guard < 12:
		await _act(C.ID_SAFEHOUSE_REST, ["wait"], tag)
		guard += 1
	_expect(_clock() == "24:00", "%s ends at 24:00 (%s)" % [tag, _clock()])
	_expect_ending_e2(C.ENDING_BITTERSWEET, tag)
	_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, tag)
	await _choose_ending_action("restart", tag)
	_expect(_clock() == "20:45" and router.state.flag("case_accepted") and not router.state.is_ended() \
		and router.state.evening_id == C.EVENING_2, "%s Restart (20:45) restores the Evening 2 departure (%s)" % [tag, _clock()])
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)
	_expect_unlocked("%s Restart" % tag)
	await _new_game_e2(tag)


func _route_midnight() -> void:
	var tag := "[midnight]"
	var plays := router.audio.get_train_play_count()
	var guard := 0
	while router.state.clock_minutes < C.TIME_LAST_TRAIN and guard < 12:
		await _act(C.ID_WAIT_BENCH, ["wait"], tag)
		guard += 1
	# The distant train follows 23:30 after a short delay (paused under modals).
	for frame in 90:
		if router.audio.get_train_play_count() > plays:
			break
		await process_frame
	_expect(router.audio.get_train_play_count() == plays + 1 and not router.audio.is_last_train_pending(),
		"%s 23:30 train played once (%s)" % [tag, _clock()])
	while not router.state.is_ended() and guard < 12:
		await _act(C.ID_WAIT_BENCH, ["wait"], tag)
		guard += 1
	_expect(_clock() == "24:00", "%s ends at 24:00 (%s)" % [tag, _clock()])
	_expect_ending_e2(C.ENDING_MIDNIGHT, tag)
	await _choose_ending_action("new_game", tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)
	_expect(router.state.clock_minutes == C.TIME_START and router.state.evening_id == C.EVENING_2, "%s card New Game: Evening 2 at 20:30" % tag)


func _route_paperwork_aud07() -> void:
	var tag := "[success paperwork aud07]"
	router.store.set_language("en")
	await _act(C.ID_LIRA, ["accept", "leave"], tag)
	await _act(C.ID_CLUE_NOTICE, ["close"], tag)
	await _act(C.ID_BAN, ["leave"], tag)
	await _act(C.ID_NAILA, ["leave"], tag)
	_expect(_clock() == "21:20", "%s Lira, notice, Ban, Naila by 21:20 (%s)" % [tag, _clock()])
	var before := router.state.paranoia
	await _take_slip(tag, true, true)
	_expect(router.state.paranoia == before and _clock() == "22:05", "%s office pass with AUD-07 by 22:05, no tension (%s)" % [tag, _clock()])
	await _check_crate(tag)
	_expect(router.state.case_ready and router.reconciliation.is_unlocked(), "%s Case 02 ready: slip, seal, ledger" % tag)
	await _act(C.ID_SAFEHOUSE_DOOR, [], tag)
	_expect_room(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, tag)
	var loft := _room()
	_expect(loft._loft.finishes.ready.emission_enabled and loft._loft.reader_light.visible, "%s desk LED lit for Case 02" % tag)
	if await _press(C.ID_SAFEHOUSE_RECONCILE, tag):
		var panel := router.hud.get_reconciliation_panel()
		var recon := router.reconciliation
		_expect(router.hud.get_mode() == "reconciliation" and panel.visible and panel.get_case_id() == 2 and recon.row_count() == 5,
			"%s Case 02 board with the AUD-07 row (mode %s)" % [tag, router.hud.get_mode()])
		for link: String in ["paired_aud07", "paired_1", "paired_2"]:
			var li := _row_of(recon, ReconciliationStore.COLUMN_LEFT, link)
			var ri := _row_of(recon, ReconciliationStore.COLUMN_RIGHT, link)
			_expect(panel.activate(0, li) == "selected" and panel.activate(1, ri) == link, "%s %s pairs on the board" % [tag, link])
		panel.press_expose()
		await _settle()
	var view := _expect_ending_e2(C.ENDING_SUCCESS, tag)
	_expect(router.state.success_path() == "paperwork_exposure" and bool(view["aud07_linked"]) \
		and (view["extra"] as Array).has(router.store.t("e2.ending.aud07.linked")), "%s Paperwork Exposure with AUD-07 linked" % tag)
	_expect(String(view["ban_fate"]) == "logged" and String(view["ban_fate_line"]) == router.store.t("e2.fate.logged"), "%s logged fate line" % tag)
	await _choose_ending_action("new_game", tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)


func _row_of(recon: ReconciliationStore, column: int, link: String) -> int:
	var rows := recon.column_entries(column)
	for i in rows.size():
		if String(rows[i]["link"]) == link:
			return i
	return -1


func _route_capture() -> void:
	var tag := "[capture]"
	router.store.set_language("uk")
	await _act(C.ID_WAIT_BENCH, ["wait"], tag)
	await _act(C.ID_WAIT_BENCH, ["wait"], tag)
	_expect(_clock() == "21:15", "%s waited to 21:15 (%s)" % [tag, _clock()])
	await _act(C.ID_DOOR_AUDIT_OFFICE, [], tag)
	_expect_room(C.SCENE_AUDIT_OFFICE, C.SPAWN_AUDIT_ENTRY, tag)
	if await _press(C.ID_STAMP_SAFE, tag):
		await _pick("take", tag)
	_expect(router.state.in_encounter and router.state.encounter_id == "enc_audit_confrontation", "%s safe without the intercom -> confrontation" % tag)
	await _pick("break", tag)
	_transitions += 1
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_FROM_AUDIT, tag)
	_expect(router.state.breakaways() == 1 and not router.state.in_encounter, "%s first breakaway -> street_from_audit" % tag)
	_expect_unlocked("%s after the breakaway" % tag)
	await _act(C.ID_DOOR_AUDIT_OFFICE, [], tag)
	if await _press(C.ID_AUDIT_LEDGER, tag):
		await _pick("read", tag)
	_expect(router.state.in_encounter, "%s ledger without the intercom -> confrontation again" % tag)
	await _pick("break", tag)
	var view := _expect_ending_e2(C.ENDING_CAPTURE, tag)
	_expect(String(view["line"]).contains("Охоронниця") and String(view["ban_fate"]) == "traced", "%s female Gate Guard, traced Ban (UK)" % tag)
	_expect_room(C.SCENE_AUDIT_OFFICE, C.SPAWN_AUDIT_ENTRY, tag)
	await _choose_ending_action("new_game", tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)


func _route_breakdown() -> void:
	var tag := "[breakdown]"
	await _act(C.ID_WAIT_BENCH, ["wait"], tag)
	await _act(C.ID_WAIT_BENCH, ["wait"], tag)
	var guard := 0
	while not router.state.is_ended() and guard < 24:
		guard += 1
		if router.scene_id == C.SCENE_STREET:
			await _act(C.ID_DOOR_AUDIT_OFFICE, [], tag)
		else:
			await _act(C.ID_DOOR_AUDIT_TO_STREET, [], tag)
	await _settle()
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_BENCH, tag)
	_expect(_hero().global_position.distance_to((_room().get_node("Spawns/street_bench") as Marker3D).global_position) < .01,
		"%s hero sits at the street bench" % tag)
	_expect_ending_e2(C.ENDING_BREAKDOWN, tag)
	_expect_single_listener(tag)
	await _choose_ending_action("new_game", tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag)


# --- Audit Office edges ------------------------------------------------------------------------

func _check_audit_office_edges() -> void:
	var tag := "[office edges]"
	router.store.set_language("en")
	await _act(C.ID_LIRA, ["accept", "leave"], tag)
	await _act(C.ID_AUDITOR, ["leave"], tag)
	await _act(C.ID_NAILA, ["leave"], tag)
	await _act(C.ID_DOOR_AUDIT_OFFICE, [], tag)
	_expect_room(C.SCENE_AUDIT_OFFICE, C.SPAWN_AUDIT_ENTRY, tag)
	await _act(C.ID_AUDIT_INTERCOM, ["buzz"], tag)
	_expect(router.state.flag("audit_intercom_tripped") and _room().auditor.position.is_equal_approx(SATO_INTERCOM), "%s Sato at the intercom" % tag)
	await _act(C.ID_DOOR_AUDIT_TO_STREET, [], tag)
	_expect(not router.state.flag("audit_intercom_tripped"), "%s exit clears the intercom trip" % tag)
	await _act(C.ID_DOOR_AUDIT_OFFICE, [], tag)
	_expect(_room().auditor.visible and _room().auditor.position.is_equal_approx(SATO_DESK), "%s next visit: Sato back at the desk" % tag)
	# The office closes around the Hero: 23:30 departure, locks, lit exit.
	router.state.spend(C.TIME_AUDIT_CLOSE - router.state.clock_minutes)
	await _settle()
	var room := _room()
	_expect(_clock() == "23:30" and router.state.flag("audit_office_closed") and not room.auditor.visible, "%s 23:30: Sato gone, office closed" % tag)
	_expect(not (_interaction().get_node(C.ID_AUDITOR) as Interactable3D).visible, "%s Sato no longer pickable" % tag)
	_expect(String(router.store.interact(C.ID_STAMP_SAFE).get("reason", "")) == "e2.toast.night_lock"
		and String(router.store.interact(C.ID_AUDIT_LEDGER).get("reason", "")) == "e2.toast.night_lock", "%s safe and ledger locked for the night" % tag)
	var pressure := router.state.paranoia
	await _act(C.ID_DOOR_AUDIT_TO_STREET, [], tag)
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_FROM_AUDIT, tag)
	_expect(_clock() == "23:35" and router.state.paranoia == pressure, "%s late exit: 5 min, no tension (%s)" % [tag, _clock()])
	var before := router.state.clock_minutes
	await _press(C.ID_DOOR_AUDIT_OFFICE, tag)
	_expect(router.scene_id == C.SCENE_STREET and router.state.clock_minutes == before and not router.hud.is_modal_open(),
		"%s office refuses re-entry after closing, no lock" % tag)
	_expect_unlocked("%s after the closed door" % tag)
	await _new_game_e2(tag)


# --- Pause switcher, save isolation and relaunch -----------------------------------------------

func _switch_by_pause(target: int, tag: String) -> void:
	# A notice already on screen when Pause opens goes back on the queue: the
	# swap must drop it instead of playing it in the other evening.
	await _queue_leftover_toast(true, tag + "[toast]")
	router.hud.toggle_pause()
	await _settle()
	var switcher := router.hud.find_child("Pause_evenings", true, false)
	var button := router.hud.find_child("Pause_evening_%d" % target, true, false) as Control
	_expect(router.hud.get_mode() == "pause" and switcher != null and button != null and not bool(button.get_meta("active", true)),
		"%s Pause shows the switcher with Evening %d selectable" % [tag, target])
	var labels: Array[String] = []
	for label: Label in switcher.find_children("*", "Label", true, false):
		labels.append(label.text)
	var key := "campaign.pause.evening%d" % target
	_expect(router.store.has_copy(key) and labels.has(router.store.t(key).split(" · ")[1]), "%s switcher reads %s from the store %s" % [tag, key, labels])
	if button:
		_click(button)
	await _settle()
	_evening_swaps += 1
	_transitions += 1
	await _expect_no_leftover_toast(tag + "[toast]")


func _check_pause_switch_and_relaunch() -> void:
	var tag := "[pause switch]"
	router.store.set_language("uk")
	await _act(C.ID_LIRA, ["accept", "leave"], tag)
	var e2_clock := _clock()
	_expect(router.save_store.has_continue(), "%s Evening 2 autosave at %s" % [tag, e2_clock])
	var e2_digest := _fingerprint(QA_SAVE_E2)
	await _switch_by_pause(C.EVENING_1, tag + "[→1]")
	_expect_wired(C.EVENING_1, tag + "[→1]")
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, tag + "[→1]")
	_expect(router.state.clock_minutes == C.TIME_START and router.store.lang == "uk", "%s Evening 1 fresh at 20:30 (its run ended in Success), language kept" % tag)
	_expect(_fingerprint(QA_SAVE_E2) == e2_digest and CampaignStore.new(QA_CAMPAIGN).last_evening == C.EVENING_1,
		"%s Evening 2 save untouched, campaign remembers Evening 1" % tag)
	_expect(router.campaign.evening1_completed and router.campaign.ban_fate == "traced", "%s campaign keeps the finished Evening 1" % tag)
	_expect_single_listener(tag)
	_expect_unlocked(tag + "[→1]")
	await _act(C.ID_LIRA, ["accept", "leave"], tag)
	var e1_clock := _clock()
	var e1_digest := _fingerprint(QA_SAVE)
	_expect(router.save_store.has_continue(), "%s Evening 1 autosave at %s" % [tag, e1_clock])

	await _switch_by_pause(C.EVENING_2, tag + "[→2]")
	_expect_wired(C.EVENING_2, tag + "[→2]")
	_expect(_clock() == e2_clock and router.state.flag("case_accepted") and router.state.ban_fate() == "traced",
		"%s Evening 2 resumes its autosave at %s (got %s)" % [tag, e2_clock, _clock()])
	_expect(_fingerprint(QA_SAVE) == e1_digest and _fingerprint(QA_SAVE_E2) == e2_digest, "%s neither save rewritten by the swap" % tag)
	_expect_single_listener(tag)
	_expect_unlocked(tag + "[→2]")
	var saved := router.state.to_dict()

	await _relaunch("[relaunch → 2]", C.EVENING_2)
	_expect(router.state.to_dict() == saved and _clock() == e2_clock, "[relaunch → 2] last_evening 2: Evening 2 run restored exactly")
	_expect(_fingerprint(QA_SAVE) == e1_digest and _fingerprint(QA_SAVE_E2) == e2_digest, "[relaunch → 2] boot leaves both saves untouched")
	_expect_room(C.SCENE_STREET, C.SPAWN_STREET_DEFAULT, "[relaunch → 2]")

	router.hud.evening_switch_requested.emit(C.EVENING_1)
	await _settle()
	_evening_swaps += 1
	_transitions += 1
	_expect_wired(C.EVENING_1, "[signal → 1]")
	_expect(_clock() == e1_clock, "[signal → 1] Evening 1 resumes its autosave at %s" % e1_clock)
	await _relaunch("[relaunch → 1]", C.EVENING_1)
	_expect(_clock() == e1_clock and router.state.flag("case_accepted") and _fingerprint(QA_SAVE) == e1_digest,
		"[relaunch → 1] last_evening 1: Evening 1 run restored, file untouched")
	_expect_unlocked("[relaunch → 1]")


# --- Teardown ------------------------------------------------------------------------

func _teardown() -> void:
	router.queue_free()
	router = null
	for frame in 12:
		OS.delay_msec(10)
		await process_frame
	_metrics["after_teardown"] = _sample()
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
		"suite": "check_evening2_e2e",
		"passed": _passes,
		"failed": _fails.size(),
		"fails": _fails,
		"metrics": _metrics,
	}, "\t"))
	file.close()
