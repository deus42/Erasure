extends SceneTree
## E1-1 headless integration playcheck: Evening 1 simulation, action clock,
## Paranoia, encounters, reconciliation, save/continue/restart and copy.
##
## Run (headless only, never windowed):
##   godot --headless --path godot-app --script res://tools/check_evening1_logic.gd \
##     -- --save-path /tmp/e1_1_qa_save.json
##
## Drives the public API only (DialogueStore.interact/choose, ReconciliationStore,
## SaveStore), so it proves the same contract the router and HUD will call.
## Exports output/e1-1/copy_manifest.json and validates it against
## docs/concept/untagged.md §6.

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


## One isolated New Game run.
class Run:
	var state: EveningState
	var store: DialogueStore
	var save: SaveStore
	var recon: ReconciliationStore
	var events: Array[String] = []
	var views: Array[Dictionary] = []

	func _init(path: String, lang: String = "en") -> void:
		state = EveningState.new()
		store = DialogueStore.new(state)
		store.set_language(lang)
		save = SaveStore.new(path)
		save.delete_file()
		save.bind(state, store)
		save.start_new_game(state, store)
		recon = ReconciliationStore.new(state)
		state.ban_departed.connect(_on_event.bind("ban_departed"))
		state.naila_departed.connect(_on_event.bind("naila_departed"))
		state.curfew_started.connect(_on_event.bind("curfew_started"))
		state.last_train_passed.connect(_on_event.bind("last_train_passed"))

	func _on_event(name: String) -> void:
		events.append(name)

	func open(id: String) -> Dictionary:
		var out := store.interact(id)
		if out.has("view"):
			views.append(out["view"])
		return out

	func pick(id: String, choice: String) -> Dictionary:
		var out := store.choose(id, choice)
		if out.has("choices"):
			views.append(out)
		return out

	## Opens `id` and picks each choice in order. Returns the last payload.
	func act(id: String, choices: Array = []) -> Dictionary:
		var out := open(id)
		for choice: String in choices:
			out = pick(id, choice)
		return out

	func clock() -> String:
		return EveningContracts.format_clock(state.clock_minutes)

	func dispose() -> void:
		save.unbind()


const C = preload("res://scripts/evening_contracts.gd")
const MANIFEST_PATH := "res://../output/e1-1/copy_manifest.json"
const CANON_PATH := "res://../docs/concept/untagged.md"
const RESULT_NAMES := ["MODAL", "INSTANT", "TRANSITION", "DECLINED"]

var _logger := CaptureLogger.new()
var _passes := 0
var _fails: Array[String] = []
var _save_path := ""
var _all_views: Array[Dictionary] = []
var _routes: Dictionary = {}


func _initialize() -> void:
	OS.add_logger(_logger)
	_run.call_deferred()


func _run() -> void:
	await process_frame
	print("== E1-1 Evening 1 logic headless playcheck · Godot %s" % Engine.get_version_info()["string"])
	_save_path = SaveStore.path_from_cmdline()
	if _save_path == C.DEFAULT_SAVE_PATH:
		_save_path = "user://e1_1_qa_save.json"
		print("   no --save-path given; using %s so the player save stays untouched" % _save_path)
	_expect(_save_path != C.DEFAULT_SAVE_PATH, "QA save path is isolated from the player save")
	print("-- save path: %s" % _save_path)

	_route_success_fast()
	_route_success_cold_iron()
	_route_overextended(true)
	_route_overextended(false)
	_route_capture()
	_route_breakdown()
	_check_late_expose()
	_check_blend_slip_out()
	_check_steady_voice()
	_check_ban_trace()
	_check_windows_and_wait()
	_check_restart_and_continue()
	_check_interaction_results()
	_check_e0_compat()
	_check_views_metadata()
	_check_copy_and_manifest()

	var cleanup := SaveStore.new(_save_path)
	cleanup.delete_file()
	await process_frame
	print("-- routes: %s" % JSON.stringify(_routes))
	print("-- engine errors captured: %d · warnings: %d" % [_logger.errors.size(), _logger.warnings.size()])
	for e in _logger.errors:
		print("   ERROR ", e)
	for w in _logger.warnings:
		print("   WARN  ", w)
	_expect(_logger.errors.is_empty(), "0 engine errors")
	_expect(_logger.warnings.is_empty(), "0 engine warnings")
	print("== RESULT: %d passed, %d failed" % [_passes, _fails.size()])
	for f in _fails:
		print("   FAIL ", f)
	quit(0 if _fails.is_empty() else 1)


# --- helpers -----------------------------------------------------------------------

func _expect(ok: bool, what: String) -> bool:
	if ok:
		_passes += 1
	else:
		_fails.append(what)
	return ok


func _choice(view: Dictionary, id: String) -> Dictionary:
	for c: Dictionary in view.get("choices", []):
		if String(c["id"]) == id:
			return c
	return {}


func _view_of(out: Dictionary) -> Dictionary:
	return out.get("view", out)


func _result(out: Dictionary) -> int:
	return int(out.get("result", -1))


func _finish_run(tag: String, r: Run) -> void:
	_all_views.append_array(r.views)
	_routes[tag] = {
		"ending": r.state.active_ending,
		"clock": r.clock(),
		"tier": r.state.get_tier(),
		"fate": r.state.ban_fate(),
		"playstyle": r.state.playstyle(),
		"logs": r.store.phone_logs.size(),
	}
	r.dispose()


func _pair_all(r: Run, tag: String) -> void:
	var rec := r.recon
	_expect(rec.select(0, 2) == "selected" and rec.select(1, 0) == "match_decoy", "%s cold-chain decoys report a match" % tag)
	_expect(rec.select(0, 3) == "selected" and rec.select(1, 2) == "match_decoy", "%s Bay 04 decoys report a match" % tag)
	_expect(rec.select(0, 0) == "selected" and rec.select(1, 0) == "unrelated", "%s seal vs storage is unrelated" % tag)
	_expect(rec.matched_count() == 0 and not rec.can_expose(), "%s can_expose false at 0/2" % tag)
	var blocked := rec.expose()
	_expect(not bool(blocked["ok"]) and String(blocked["hint_key"]) == "recon.hint_expose" and not r.state.is_ended(),
		"%s expose at 0/2 is a no-op with hint" % tag)
	_expect(rec.select(0, 0) == "selected" and rec.select(1, 1) == "paired_1", "%s Pair 1 seal vs destruction" % tag)
	_expect(rec.matched_count() == 1 and not rec.can_expose(), "%s can_expose false at 1/2" % tag)
	_expect(not bool(rec.expose()["ok"]), "%s expose at 1/2 is a no-op" % tag)
	_expect(rec.select(1, 3) == "selected" and rec.select(0, 1) == "paired_2", "%s Pair 2 same-minute disposal (right column first)" % tag)
	_expect(rec.select(0, 0) == "already_paired", "%s paired cell cannot be re-paired" % tag)
	_expect(rec.matched_count() == 2 and rec.can_expose(), "%s can_expose true at 2/2" % tag)


func _check_ending_view(tag: String, r: Run, ending: String, fate: String) -> Dictionary:
	var view := r.store.get_ending_view(r.save.get_restart_clock_text())
	_expect(String(view.get("id", "")) == ending, "%s ending view id %s" % [tag, ending])
	_expect(String(view.get("line", "")) == r.store.t("ending.%s.line" % ending), "%s ending shows its §6 line" % tag)
	_expect(String(view.get("ban_fate", "")) == fate and String(view["ban_fate_line"]) == r.store.t("fate." + fate),
		"%s Ban fate %s" % [tag, fate])
	var action_ids: Array = (view.get("actions", []) as Array).map(func(a: Dictionary) -> String: return String(a["id"]))
	if ending == C.ENDING_SUCCESS:
		_expect(action_ids == ["new_game", "stay"], "%s Success offers New Game + Stay in quarter" % tag)
	else:
		_expect(action_ids == ["restart", "new_game"], "%s offers Restart + New Game" % tag)
		var restart_text := String((view["actions"] as Array)[0]["text"])
		_expect(restart_text.contains(r.save.get_restart_clock_text()), "%s Restart label shows %s (%s)" % [tag, r.save.get_restart_clock_text(), restart_text])
	var probe := SaveStore.new(_save_path)
	_expect(not probe.has_continue(), "%s autosave cleared on the file after the ending" % tag)
	_expect(probe.has_restart(), "%s departure snapshot survives the ending" % tag)
	_expect(r.store.interact(C.ID_LIRA)["result"] == C.InteractionResult.DECLINED, "%s world is closed after the ending" % tag)
	return view


# --- Route 1: fast clean Success through Ban's gate (spec §2.1 85 min) ------------------

func _route_success_fast() -> void:
	var tag := "[success-fast]"
	var r := Run.new(_save_path)
	_expect(r.save.get_restart_clock_text() == "20:30", "%s New Game fallback departure is 20:30" % tag)
	r.act(C.ID_LIRA)
	_expect(r.clock() == "20:45", "%s first Lira talk costs 15 min (%s)" % [tag, r.clock()])
	var accept_view := r.pick(C.ID_LIRA, "accept")
	_expect(accept_view["lines"].has(r.store.t("lira.accept.say2")), "%s Lira gives the canonical contact line" % tag)
	_expect(r.save.get_restart_clock_text() == "20:45", "%s departure overwritten after accepting at 20:45" % tag)
	r.pick(C.ID_LIRA, "leave")
	r.act(C.ID_BAN, ["negotiate"])
	_expect(r.state.flag("ban_cooperated") and r.clock() == "21:00", "%s Negotiate secures Ban's name without proof (%s)" % [tag, r.clock()])
	_expect(r.save.get_restart_clock_text() == "20:45", "%s departure is overwritten only once" % tag)
	r.pick(C.ID_BAN, "leave")
	_expect(r.state.set_umbrella(true) and r.state.umbrella_open, "%s umbrella opens outdoors" % tag)
	var guard := _view_of(r.open(C.ID_GUARD))
	var sign_in := _choice(guard, "sign_in")
	_expect(String(sign_in.get("text", "")) == r.store.t("guard.choice.sign_in"), "%s gate offers the canonical Sign in as Ban" % tag)
	_expect(int(sign_in.get("time_cost_min", -1)) == 10 and String(sign_in.get("stress_hint", "x")) == "", "%s gate costs 10 min, no stress under the open umbrella" % tag)
	var out := r.pick(C.ID_GUARD, "sign_in")
	_expect(_result(out) == C.InteractionResult.TRANSITION and String(out["scene"]) == C.SCENE_WAREHOUSE \
		and String(out["spawn"]) == C.SPAWN_WAREHOUSE_FROM_GATE, "%s gate transitions to warehouse_from_gate" % tag)
	_expect(r.state.flag("signed_in_as_ban") and not r.state.umbrella_open and r.clock() == "21:10", "%s signed in, umbrella folded indoors, 21:10" % tag)
	var keeper := _view_of(r.open(C.ID_STOREKEEPER))
	_expect(not r.state.in_encounter and keeper["lines"].has(r.store.t("storekeeper.courier.say1")), "%s storekeeper treats Ban's name as a courier" % tag)
	r.pick(C.ID_STOREKEEPER, "leave")
	r.act(C.ID_BREAKER, ["trip"])
	r.act(C.ID_COOLER, ["take"])
	_expect(r.state.flag("has_insulin_box") and not r.state.flag("ban_trace_recorded") and r.clock() == "21:25", "%s breaker makes the cooler clean (%s)" % [tag, r.clock()])
	out = r.open(C.ID_DOOR_TO_STREET_GATE)
	_expect(_result(out) == C.InteractionResult.TRANSITION and String(out["spawn"]) == C.SPAWN_STREET_FROM_GATE, "%s gate exit to street_from_gate" % tag)
	_expect(r.events.has("ban_departed") and not r.state.flag("warehouse_breaker_tripped"), "%s 21:30 Ban departs; breaker resets after the visit" % tag)
	_expect(_result(r.store.interact(C.ID_BAN)) == C.InteractionResult.DECLINED, "%s Ban is gone after 21:30" % tag)
	var lira := _view_of(r.open(C.ID_LIRA))
	_expect(not _choice(lira, "handoff").is_empty(), "%s Lira offers the handoff" % tag)
	var handed := r.pick(C.ID_LIRA, "handoff")
	_expect(handed["lines"].has(r.store.t("lira.handoff.say1")) and r.state.flag("has_clinic_receipt") and r.clock() == "21:40",
		"%s handoff gives the receipt at 21:40" % tag)
	r.pick(C.ID_LIRA, "leave")
	r.act(C.ID_SAFEHOUSE_DOOR)
	var rec_out := r.open(C.ID_SAFEHOUSE_RECONCILE)
	_expect(String(rec_out.get("panel", "")) == "reconciliation", "%s reconcile opens the terminal panel" % tag)
	_expect(r.recon.row_count() == 4 and not r.recon.has_cold_iron_link(), "%s 4 rows without Cold Iron" % tag)
	var received := String(r.recon.get_snapshot(r.store.t)["left"][1]["text"])
	_expect(received.ends_with("21:40"), "%s receipt row carries the handoff time (%s)" % [tag, received])
	_pair_all(r, tag)
	var result := r.recon.expose()
	_expect(bool(result["ok"]) and r.state.active_ending == C.ENDING_SUCCESS and r.clock() == "21:55", "%s Success at 21:55 (%s)" % [tag, r.clock()])
	_check_ending_view(tag, r, C.ENDING_SUCCESS, "logged")
	_expect(r.state.paranoia < EveningState.TIER_TENSE_AT, "%s stays Calm" % tag)
	_finish_run("success_fast", r)


# --- Route 2: thorough Success with Cold Iron via Naila's hatch -------------------------

func _route_success_cold_iron() -> void:
	var tag := "[success-cold-iron]"
	var r := Run.new(_save_path, "uk")
	r.act(C.ID_LIRA, ["accept", "leave"])
	r.act(C.ID_NAILA)
	_expect(r.state.flag("naila_briefed") and r.state.knows("hatch_code") and r.clock() == "21:00", "%s Naila briefs in 15 min" % tag)
	r.pick(C.ID_NAILA, "why")
	r.pick(C.ID_NAILA, "leave")
	r.state.set_umbrella(true)
	var term := _view_of(r.open(C.ID_CAM_TERMINAL))
	var loop := _choice(term, "loop")
	_expect(int(loop["time_cost_min"]) == 10 and String(loop["stress_hint"]) == "", "%s Naila's notes make the loop calm" % tag)
	r.pick(C.ID_CAM_TERMINAL, "loop")
	_expect(r.state.flag("street_cameras_looped") and r.state.paranoia == 0, "%s cameras looped at 0 stress" % tag)
	var hatch := _view_of(r.open(C.ID_SERVICE_HATCH))
	_expect(int(_choice(hatch, "code")["time_cost_min"]) == 10 and int(_choice(hatch, "force")["time_cost_min"]) == 20, "%s hatch: code 10 min, force 20 min" % tag)
	r.pick(C.ID_SERVICE_HATCH, "code")
	_expect(r.state.current_scene == C.SCENE_WAREHOUSE and r.state.warehouse_entry == "hatch" and r.clock() == "21:20", "%s inside via the hatch at 21:20" % tag)
	_expect(not r.state.flag("warehouse_breaker_tripped"), "%s hatch entry starts with the breaker on" % tag)
	r.act(C.ID_BREAKER, ["trip"])
	var desk := _view_of(r.open(C.ID_COLD_IRON))
	_expect(int(_choice(desk, "study")["time_cost_min"]) == 0, "%s Naila's warning makes the study free" % tag)
	r.pick(C.ID_COLD_IRON, "study")
	r.pick(C.ID_COLD_IRON, "copy")
	_expect(r.state.flag("cold_iron_recognized") and r.state.flag("cold_iron_copied") and r.clock() == "21:40", "%s Cold Iron copied at 21:40 (%s)" % [tag, r.clock()])
	r.act(C.ID_COOLER, ["take"])
	r.act(C.ID_DOOR_TO_STREET_HATCH)
	_expect(r.clock() == "21:55" and r.state.current_scene == C.SCENE_STREET, "%s back on the street at 21:55" % tag)
	r.act(C.ID_LIRA, ["handoff"])
	_expect(r.events.has("curfew_started") and r.events.has("naila_departed"), "%s crossing 22:00 fires curfew + Naila departure" % tag)
	_expect(r.state.paranoia == DialogueStore.PARANOIA_HATCH_CODE + EveningState.CURFEW_PARANOIA, "%s crossing 22:00 outdoors adds the curfew surcharge (%d)" % [tag, r.state.paranoia])
	_expect(_result(r.store.interact(C.ID_NAILA)) == C.InteractionResult.DECLINED, "%s Naila gone after curfew" % tag)
	var lira := _view_of(r.open(C.ID_LIRA))
	_expect(String(lira["gesture"]) == r.store.t("lira.doorway.gesture"), "%s Lira waits at the safehouse doorway after 22:00" % tag)
	var debrief := r.pick(C.ID_LIRA, "debrief")
	_expect(debrief["lines"].has(r.store.t("lira.debrief.copy.say1")), "%s full copy changes Lira's debrief" % tag)
	r.pick(C.ID_LIRA, "leave")
	r.act(C.ID_SAFEHOUSE_DOOR)
	_expect(r.recon.row_count() == 5 and r.recon.has_cold_iron_link(), "%s Cold Iron adds the 5th row" % tag)
	_expect(r.recon.select(0, 4) == "selected" and r.recon.select(1, 4) == "paired_cold_iron", "%s Cold Iron 3rd link" % tag)
	_expect(r.recon.matched_count() == 0, "%s Cold Iron link never counts toward 2/2" % tag)
	_pair_all(r, tag)
	r.recon.expose()
	_expect(r.state.active_ending == C.ENDING_SUCCESS and r.clock() == "22:20", "%s Success at 22:20 (%s)" % [tag, r.clock()])
	var view := _check_ending_view(tag, r, C.ENDING_SUCCESS, "clean")
	_expect((view["extra"] as Array).has(r.store.t("ending.cold_iron.copied")), "%s ending notes the Cold Iron copy" % tag)
	_expect(String(view["playstyle"]) == "clean", "%s playstyle clean" % tag)
	_finish_run("success_cold_iron", r)


# --- Routes 3 & 4: over-extended run -> Bittersweet (handoff) / Midnight (carried) ------

func _route_overextended(hand_off: bool) -> void:
	var tag := "[bittersweet]" if hand_off else "[midnight]"
	var r := Run.new(_save_path)
	r.act(C.ID_LIRA, ["read_people", "accept", "leave"])
	for clue in DialogueStore.CLUE_IDS:
		r.act(clue, ["close"])
	_expect(r.clock() == "21:05" and r.state.case_ready, "%s four clues at 5 min each (%s)" % [tag, r.clock()])
	r.act(C.ID_BAN, ["negotiate", "leave"])
	r.act(C.ID_NAILA, ["leave"])
	r.act(C.ID_VENDING_COFFEE, ["drink"])
	_expect(r.clock() == "21:45" and r.state.paranoia == 0, "%s coffee at 21:45, Paranoia floor holds" % tag)
	_expect(_result(r.store.interact(C.ID_VENDING_COFFEE)) == C.InteractionResult.DECLINED, "%s vending once per run" % tag)
	var term := _view_of(r.open(C.ID_CAM_TERMINAL))
	_expect(String(_choice(term, "loop")["stress_hint"]) == "up", "%s closed umbrella flags the camera exposure" % tag)
	var before_cam := r.store.phone_logs.size()
	r.pick(C.ID_CAM_TERMINAL, "loop")
	_expect(r.state.paranoia == EveningState.CAMERA_PARANOIA, "%s closed umbrella under un-looped cameras adds exposure" % tag)
	_expect(r.store.phone_logs.slice(before_cam).any(func(e: Dictionary) -> bool: return e["tag"] == "CAM" and e["key"] == "log.cam_face"), "%s [CAM] UNTAGGED face logged" % tag)
	r.act(C.ID_SAFEHOUSE_DOOR)
	_expect(r.clock() == "22:00" and r.state.paranoia == 25, "%s walking in across 22:00 adds curfew (%d)" % [tag, r.state.paranoia])
	r.act(C.ID_SAFEHOUSE_RESEARCH, ["steady_voice"])
	r.act(C.ID_SAFEHOUSE_RESEARCH, ["terminal_craft"])
	_expect(r.state.has_ability(C.ABILITY_STEADY_VOICE) and r.state.has_ability(C.ABILITY_TERMINAL_CRAFT) and r.clock() == "22:40", "%s both researches by 22:40" % tag)
	var rest := _view_of(r.open(C.ID_SAFEHOUSE_REST))
	_expect(String(_choice(rest, "rest")["stress_hint"]) == "down", "%s rest shows −tension" % tag)
	r.pick(C.ID_SAFEHOUSE_REST, "rest")
	_expect(r.state.paranoia == 0 and r.clock() == "23:00", "%s rest at 23:00" % tag)
	_expect(_choice(_view_of(r.open(C.ID_SAFEHOUSE_REST)), "rest").is_empty(), "%s rest disabled at Calm floor" % tag)
	r.pick(C.ID_SAFEHOUSE_REST, "leave")
	r.act(C.ID_DOOR_TO_STREET)
	r.act(C.ID_SERVICE_HATCH, ["code"])
	r.act(C.ID_BREAKER, ["trip"])
	r.act(C.ID_COOLER, ["take"])
	_expect(r.events.has("last_train_passed") and r.clock() == "23:30", "%s cooler crosses 23:30 last train (%s)" % [tag, r.clock()])
	r.act(C.ID_COLD_IRON, ["study", "copy"])
	r.act(C.ID_DOOR_TO_STREET_HATCH)
	_expect(r.clock() == "23:50" and r.state.flag("has_insulin_box"), "%s carrying Lot 041 at 23:50" % tag)
	if hand_off:
		var lira := _view_of(r.open(C.ID_LIRA))
		_expect(String(_choice(lira, "handoff")["boundary_warning"]) == "", "%s handoff to exactly 24:00 is not past midnight" % tag)
		var out := r.pick(C.ID_LIRA, "handoff")
		_expect(r.state.active_ending == C.ENDING_BITTERSWEET and String(out.get("panel", "")) == "ending", "%s handoff at 24:00 -> Bittersweet" % tag)
		_check_ending_view(tag, r, C.ENDING_BITTERSWEET, "clean")
		_finish_run("bittersweet", r)
		return
	r.act(C.ID_SAFEHOUSE_DOOR)
	var rest_late := _view_of(r.open(C.ID_SAFEHOUSE_REST))
	_expect(String(_choice(rest_late, "rest")["boundary_warning"]) == "24:00", "%s rest past midnight warns 24:00" % tag)
	r.pick(C.ID_SAFEHOUSE_REST, "rest")
	_expect(r.state.active_ending == C.ENDING_MIDNIGHT, "%s skipping the handoff -> Midnight" % tag)
	var view := _check_ending_view(tag, r, C.ENDING_MIDNIGHT, "clean")
	_expect((view["extra"] as Array).has(r.store.t("ending.midnight.carried")), "%s Midnight distinguishes carried vs cooler" % tag)
	_finish_run("midnight", r)


# --- Route 5: Capture (second break-away) ---------------------------------------------

func _route_capture() -> void:
	var tag := "[capture]"
	var r := Run.new(_save_path)
	var bench := _view_of(r.open(C.ID_WAIT_BENCH))
	var wait := _choice(bench, "wait")
	_expect(int(wait["time_cost_min"]) == 30 and String(wait["stress_hint"]) == "" and String(wait["tag_label"]) == r.store.t("tag.blend_in"),
		"%s Blend In makes the 20:30 bench wait quiet" % tag)
	r.pick(C.ID_WAIT_BENCH, "wait")
	_expect(r.clock() == "21:00" and r.state.paranoia == 0, "%s Blend In wait to 21:00 costs 0 Paranoia" % tag)
	_expect(r.save.get_restart_clock_text() == "20:30", "%s no departure before the first approach" % tag)
	r.act(C.ID_SERVICE_HATCH, ["force"])
	_expect(r.save.get_restart_clock_text() == "21:00", "%s Lira skipped: departure taken right before the hatch (21:00)" % tag)
	_expect(r.clock() == "21:20" and r.state.paranoia == 20, "%s blind hatch: 20 min, stress up" % tag)
	r.act(C.ID_COOLER, ["take"])
	_expect(r.state.in_encounter and r.state.encounter_id == "enc_warehouse_confrontation", "%s cooler without breaker opens the confrontation" % tag)
	var on_disk := SaveStore.new(_save_path)
	on_disk.load_file()
	var saved_clock := int((on_disk.autosave_data.get("state", {}) as Dictionary).get("clock_minutes", -1))
	_expect(not r.save.autosave(r.state, r.store), "%s autosave refused mid-encounter" % tag)
	on_disk.load_file()
	_expect(not bool((on_disk.autosave_data.get("state", {}) as Dictionary).get("in_encounter", true)) \
		and int((on_disk.autosave_data["state"] as Dictionary)["clock_minutes"]) == saved_clock, "%s file keeps the pre-encounter autosave" % tag)
	var out := r.pick(C.ID_COOLER, "break")
	_expect(_result(out) == C.InteractionResult.TRANSITION and String(out["spawn"]) == C.SPAWN_STREET_FROM_EMERGENCY, "%s first break-away exits to the street" % tag)
	_expect(r.clock() == "21:30" and r.state.paranoia == 50 and r.state.breakaways() == 1, "%s break-away: +10 min, +30 shock" % tag)
	on_disk.load_file()
	_expect(int((on_disk.autosave_data["state"] as Dictionary)["clock_minutes"]) == r.state.clock_minutes, "%s autosaved right after the encounter resolved" % tag)
	r.act(C.ID_SERVICE_HATCH, ["force"])
	r.open(C.ID_COOLER)
	var cornered := _view_of(r.pick(C.ID_COOLER, "take"))
	_expect(_choice(cornered, "steady").is_empty() and _choice(cornered, "blend").is_empty(), "%s On the edge: no calm option" % tag)
	out = r.pick(C.ID_COOLER, "break")
	_expect(r.state.active_ending == C.ENDING_CAPTURE and String(out.get("ending", "")) == C.ENDING_CAPTURE, "%s second break-away -> Capture" % tag)
	_expect(r.state.paranoia < EveningState.PARANOIA_MAX, "%s Capture below Breakdown threshold" % tag)
	var view := _check_ending_view(tag, r, C.ENDING_CAPTURE, "clean")
	_expect(String(view["playstyle"]) == "confrontation", "%s playstyle confrontation" % tag)
	_finish_run("capture", r)


# --- Route 6: Breakdown ------------------------------------------------------------------

func _route_breakdown() -> void:
	var tag := "[breakdown]"
	var r := Run.new(_save_path, "uk")
	r.act(C.ID_WAIT_BENCH, ["wait"])
	var term := _view_of(r.open(C.ID_CAM_TERMINAL))
	_expect(_choice(term, "wipe").is_empty() and String(_choice(term, "loop")["stress_hint"]) == "up", "%s blind terminal: loop only, stress up" % tag)
	r.pick(C.ID_CAM_TERMINAL, "loop")
	_expect(r.state.paranoia == 25, "%s blind loop + closed umbrella (%d)" % [tag, r.state.paranoia])
	r.act(C.ID_SERVICE_HATCH, ["force"])
	_expect(r.state.get_tier() == C.ParanoiaTier.TENSE and not r.state.is_ability_lit(C.ABILITY_BLEND_IN), "%s Tense locks fragile Blend In" % tag)
	r.act(C.ID_BREAKER, ["trip"])
	var cooler := _view_of(r.open(C.ID_COOLER))
	_expect(int(_choice(cooler, "take")["time_cost_min"]) == 15, "%s Tense cooler takes 15 min" % tag)
	r.pick(C.ID_COOLER, "take")
	r.act(C.ID_DOOR_TO_STREET_HATCH)
	var bench := _view_of(r.open(C.ID_WAIT_BENCH))
	_expect(String(_choice(bench, "wait")["stress_hint"]) == "up" and String(_choice(bench, "wait")["boundary_warning"]) == "22:00", "%s Tense outdoor wait warns 22:00" % tag)
	r.pick(C.ID_WAIT_BENCH, "wait")
	_expect(r.clock() == "22:00" and r.state.paranoia == 75, "%s loitering + curfew (%d)" % [tag, r.state.paranoia])
	_expect(r.state.next_wait_window() < 0, "%s no wait window after 22:00" % tag)
	r.act(C.ID_SERVICE_HATCH, ["force"])
	var out := r.open(C.ID_DOOR_EMERGENCY)
	_expect(r.state.active_ending == C.ENDING_BREAKDOWN and r.state.paranoia == EveningState.PARANOIA_MAX, "%s unprepared emergency exit -> Breakdown" % tag)
	var transition: Dictionary = out.get("transition", {})
	_expect(String(transition.get("spawn", "")) == C.SPAWN_STREET_BENCH and r.state.current_scene == C.SCENE_STREET, "%s Breakdown cuts to the street bench" % tag)
	_check_ending_view(tag, r, C.ENDING_BREAKDOWN, "clean")
	_finish_run("breakdown", r)


# --- Focused checks ----------------------------------------------------------------------

func _check_late_expose() -> void:
	for start: int in [1430, 1432]:
		var tag := "[expose@%s]" % C.format_clock(start)
		var r := Run.new(_save_path)
		r.state.set_flag("has_clinic_receipt", true)
		r.state.handoff_minutes = 1400
		r.state.enter_scene(C.SCENE_SAFEHOUSE)
		r.state.clock_minutes = start
		r.recon.select(0, 0)
		r.recon.select(1, 1)
		r.recon.select(0, 1)
		r.recon.select(1, 3)
		var meta := r.recon.get_expose_choice_meta()
		var late := start + 10 > C.TIME_MIDNIGHT
		_expect(String(meta["boundary_warning"]) == ("24:00" if late else "") and bool(meta["enabled"]), "%s expose warns only past 24:00" % tag)
		r.recon.expose()
		var want := C.ENDING_BITTERSWEET if late else C.ENDING_SUCCESS
		_expect(r.state.active_ending == want, "%s expose -> %s (got %s)" % [tag, want, r.state.active_ending])
		r.dispose()
	var locked := Run.new(_save_path)
	locked.state.enter_scene(C.SCENE_SAFEHOUSE)
	var out := locked.open(C.ID_SAFEHOUSE_RECONCILE)
	_expect(String(out.get("panel", "x")) == "" and locked.recon.select(0, 0) == "locked", "[reconcile] locked until the receipt" % [])
	locked.dispose()
	var precedence := Run.new(_save_path)
	precedence.state.capture_pending = true
	precedence.state.paranoia = 100
	precedence.state.clock_minutes = 1500
	precedence.state.reconciled_minutes = 1300
	_expect(precedence.state.check_endings() == C.ENDING_BREAKDOWN, "[precedence] Breakdown beats Capture/Success/Midnight")
	precedence.dispose()
	var p2 := Run.new(_save_path)
	p2.state.capture_pending = true
	p2.state.reconciled_minutes = 1300
	_expect(p2.state.check_endings() == C.ENDING_CAPTURE, "[precedence] Capture beats Success")
	p2.dispose()
	var p3 := Run.new(_save_path)
	p3.state.clock_minutes = 1440
	p3.state.reconciled_minutes = 1440
	p3.state.set_flag("has_clinic_receipt", true)
	_expect(p3.state.check_endings() == C.ENDING_SUCCESS, "[precedence] Success (<= 24:00) beats Bittersweet")
	p3.dispose()


func _check_blend_slip_out() -> void:
	var tag := "[blend-in]"
	var r := Run.new(_save_path)
	r.act(C.ID_WAIT_BENCH, ["wait"])
	r.act(C.ID_SERVICE_HATCH, ["force"])
	var before := r.state.paranoia
	var enc := _view_of(r.act(C.ID_COOLER, ["take"]))
	var blend := _choice(enc, "blend")
	_expect(not blend.is_empty() and String(blend["stress_hint"]) == "" and int(blend["time_cost_min"]) == 5, "%s Calm confrontation offers a quiet slip-out" % tag)
	var out := r.pick(C.ID_COOLER, "blend")
	_expect(_result(out) == C.InteractionResult.TRANSITION and r.state.current_scene == C.SCENE_STREET, "%s slip-out exits to the street" % tag)
	_expect(r.state.paranoia == before and r.clock() == "21:25", "%s slip-out: 0 Paranoia, +5 min" % tag)
	_expect(not r.state.flag("has_insulin_box") and not r.state.flag("ban_trace_recorded") and r.state.breakaways() == 0, "%s no box, no Ban trace, no break-away" % tag)
	_finish_run("blend_slip_out", r)


func _check_steady_voice() -> void:
	var tag := "[steady-voice]"
	var r := Run.new(_save_path)
	r.act(C.ID_LIRA, ["accept", "leave"])
	r.act(C.ID_BAN, ["negotiate", "leave"])
	r.act(C.ID_SAFEHOUSE_DOOR)
	var research := _view_of(r.open(C.ID_SAFEHOUSE_RESEARCH))
	_expect(not _choice(research, "steady_voice").is_empty() and _choice(research, "terminal_craft").is_empty(), "%s Ban's protocol unlocks only Steady Voice" % tag)
	r.pick(C.ID_SAFEHOUSE_RESEARCH, "steady_voice")
	r.act(C.ID_DOOR_TO_STREET)
	r.act(C.ID_SERVICE_HATCH, ["force"])
	_expect(r.state.paranoia == 20 and r.state.is_calm(), "%s Calm before the confrontation" % tag)
	var enc := _view_of(r.act(C.ID_COOLER, ["take"]))
	_expect(not _choice(enc, "steady").is_empty() and not _choice(enc, "blend").is_empty(), "%s Calm tier checked before shock: bluff + slip-out" % tag)
	var clock_before := r.state.clock_minutes
	r.pick(C.ID_COOLER, "steady")
	_expect(r.state.flag("steady_voice_used") and r.state.current_scene == C.SCENE_WAREHOUSE \
		and r.state.clock_minutes == clock_before + 5 and r.state.paranoia == 35, "%s bluff: retreat +5 min, +15" % tag)
	_expect(not r.state.in_encounter and not r.state.flag("has_insulin_box"), "%s bluff resolves without the box" % tag)
	var again := _view_of(r.act(C.ID_COOLER, ["take"]))
	_expect(_choice(again, "steady").is_empty() and _choice(again, "blend").is_empty(), "%s once used and now Tense: no calm option" % tag)
	r.pick(C.ID_COOLER, "break")
	_expect(r.state.active_ending == C.ENDING_CAPTURE, "%s no calm option: break-away is Capture" % tag)
	_finish_run("steady_voice", r)

	# Tier checked BEFORE the shock: Calm at 34 keeps the bluff; Tense at 35 does not.
	for paranoia: int in [34, 35]:
		var probe := Run.new(_save_path)
		probe.state.learn_ability(C.ABILITY_STEADY_VOICE)
		probe.state.enter_scene(C.SCENE_WAREHOUSE, "hatch")
		probe.state.clock_minutes = 1270
		probe.state.paranoia = paranoia
		var view := _view_of(probe.act(C.ID_COOLER, ["take"]))
		_expect(_choice(view, "steady").is_empty() == (paranoia >= EveningState.TIER_TENSE_AT), "%s bluff offered at %s only when Calm" % [tag, "34" if paranoia == 34 else "35"])
		probe.dispose()

	# Signed in as Ban: Steady Voice bluff at the cooler is a clean grab.
	var b := Run.new(_save_path)
	b.state.learn_ability(C.ABILITY_STEADY_VOICE)
	b.state.set_flag("signed_in_as_ban", true)
	b.state.enter_scene(C.SCENE_WAREHOUSE, "gate")
	b.state.clock_minutes = 1270
	var cooler := _view_of(b.act(C.ID_COOLER, ["take"]))
	_expect(b.state.encounter_id == "enc_cooler_ban" and int(_choice(cooler, "steady")["time_cost_min"]) == 20, "%s cooler bluff costs cooler + 10 min" % tag)
	b.pick(C.ID_COOLER, "steady")
	_expect(b.state.flag("has_insulin_box") and not b.state.flag("ban_trace_recorded") and b.state.paranoia == 10, "%s Ban-pass bluff: clean grab, +10" % tag)
	b.dispose()


func _check_ban_trace() -> void:
	var tag := "[ban-trace]"
	var r := Run.new(_save_path)
	r.act(C.ID_LIRA, ["accept", "leave"])
	r.act(C.ID_BAN, ["negotiate", "leave"])
	r.state.set_umbrella(true)
	r.act(C.ID_GUARD, ["sign_in"])
	var enc := _view_of(r.act(C.ID_COOLER, ["take"]))
	_expect(r.state.encounter_id == "enc_cooler_ban" and _choice(enc, "steady").is_empty(), "%s Ban pass without breaker opens enc_cooler_ban" % tag)
	r.pick(C.ID_COOLER, "grab")
	_expect(r.state.flag("ban_trace_recorded") and r.state.flag("has_insulin_box") and r.state.paranoia == 15, "%s grab under the camera records Ban's trace" % tag)
	_expect(r.state.ban_fate() == "traced" and r.state.playstyle() == "traced_to_ban", "%s fate traced" % tag)
	r.act(C.ID_DOOR_TO_STREET_GATE)
	r.state.set_umbrella(true)
	var term := _view_of(r.open(C.ID_CAM_TERMINAL))
	var wipe := _choice(term, "wipe")
	_expect(int(wipe["time_cost_min"]) == 15 and String(wipe["stress_hint"]) == "up", "%s blind wipe: 15 min, stress up" % tag)
	r.pick(C.ID_CAM_TERMINAL, "wipe")
	_expect(not r.state.flag("ban_trace_recorded") and r.state.flag("street_cameras_looped") and r.state.paranoia == 30, "%s wipe clears the trace and loops the cameras" % tag)
	_expect(r.state.ban_fate() == "logged", "%s fate back to logged after the wipe" % tag)
	var phone := r.store.get_phone_snapshot()
	_expect(bool(phone["trace"]["visible"]) and not bool(phone["trace"]["recorded"]), "%s Phone trace badge updated" % tag)
	_finish_run("ban_trace", r)

	# Looped first, then signed in: grabbing records no trace.
	var l := Run.new(_save_path)
	l.state.set_flag("ban_cooperated", true)
	l.state.clock_minutes = C.TIME_GATE_OPEN
	l.state.set_umbrella(true)
	l.act(C.ID_CAM_TERMINAL, ["loop"])
	l.act(C.ID_GUARD, ["sign_in"])
	l.act(C.ID_COOLER, ["take", "grab"])
	_expect(l.state.flag("has_insulin_box") and not l.state.flag("ban_trace_recorded"), "%s looped cameras: grab leaves no trace" % tag)
	l.dispose()

	# Without Ban's name the trace can never be set.
	var n := Run.new(_save_path)
	n.state.enter_scene(C.SCENE_WAREHOUSE, "hatch")
	n.state.clock_minutes = 1270
	n.act(C.ID_COOLER, ["take", "blend"])
	n.act(C.ID_SERVICE_HATCH, ["force"])
	n.act(C.ID_COOLER, ["take", "break"])
	_expect(not n.state.flag("ban_trace_recorded") and not n.state.flag("signed_in_as_ban"), "%s trace only settable when signed in as Ban" % tag)
	n.dispose()


func _check_windows_and_wait() -> void:
	var tag := "[windows]"
	var r := Run.new(_save_path)
	r.state.set_flag("ban_cooperated", true)
	r.state.clock_minutes = 1289
	r.state.set_umbrella(true)
	var guard := _view_of(r.open(C.ID_GUARD))
	var sign_in := _choice(guard, "sign_in")
	_expect(not sign_in.is_empty() and String(sign_in["boundary_warning"]) == "21:30", "%s 21:29 start: gate open, warns 21:30" % tag)
	r.pick(C.ID_GUARD, "sign_in")
	_expect(r.state.current_scene == C.SCENE_WAREHOUSE and r.clock() == "21:39", "%s window checked at START: finishes 21:39" % tag)
	r.dispose()
	var late := Run.new(_save_path)
	late.state.set_flag("ban_cooperated", true)
	late.state.clock_minutes = 1290
	var closed := _view_of(late.open(C.ID_GUARD))
	_expect(_choice(closed, "sign_in").is_empty() and closed["lines"].has(late.store.t("guard.closed.say1")), "%s 21:30 start: gate closed" % tag)
	late.state.clock_minutes = 1259
	_expect(String(late.store.interact(C.ID_SERVICE_HATCH).get("reason", "")) == "toast.hatch_closed", "%s 20:59 hatch bolted" % tag)
	late.state.clock_minutes = 1439
	var hatch := late.store.interact(C.ID_SERVICE_HATCH)
	_expect(_result(hatch) == C.InteractionResult.MODAL and not late.state.flag("naila_briefed"), "%s 23:59 hatch open with no Naila lock" % tag)
	late.dispose()
	var w := Run.new(_save_path)
	w.state.clock_minutes = 1255
	w.act(C.ID_WAIT_BENCH, ["wait"])
	_expect(w.clock() == "21:00" and w.state.paranoia == 0, "%s 20:55 wait jumps to 21:00" % tag)
	w.act(C.ID_WAIT_BENCH, ["wait"])
	w.act(C.ID_WAIT_BENCH, ["wait"])
	_expect(w.clock() == "22:00" and w.events.has("curfew_started"), "%s wait chain 21:30 -> 22:00" % tag)
	_expect(_choice(_view_of(w.open(C.ID_WAIT_BENCH)), "wait").is_empty(), "%s never waits past 22:00 / 24:00" % tag)
	w.dispose()
	var s := Run.new(_save_path)
	s.state.enter_scene(C.SCENE_SAFEHOUSE)
	s.state.paranoia = 40
	s.act(C.ID_SAFEHOUSE_REST, ["wait"])
	_expect(s.clock() == "21:00" and s.state.paranoia == 40, "%s Safehouse wait costs 0 Paranoia even when Tense" % tag)
	_expect(not s.state.set_umbrella(true) and not s.state.umbrella_open, "%s umbrella stays folded indoors" % tag)
	s.dispose()
	var o := Run.new(_save_path)
	o.state.paranoia = 40
	o.act(C.ID_WAIT_BENCH, ["wait"])
	_expect(o.state.paranoia == 50, "%s Tense outdoor wait adds loitering scrutiny" % tag)
	o.dispose()


func _check_restart_and_continue() -> void:
	var tag := "[save]"
	var r := Run.new(_save_path)
	r.act(C.ID_LIRA, ["accept", "leave"])
	r.act(C.ID_NAILA, ["leave"])
	r.act(C.ID_CAM_TERMINAL, ["loop"])
	r.act(C.ID_SERVICE_HATCH, ["code"])
	var live := JSON.parse_string(JSON.stringify(r.state.to_dict())) as Dictionary
	var fresh_state := EveningState.new()
	var fresh_store := DialogueStore.new(fresh_state)
	var loader := SaveStore.new(_save_path)
	_expect(loader.has_continue() and loader.load_continue(fresh_state, fresh_store), "%s Continue loads from disk" % tag)
	var loaded := JSON.parse_string(JSON.stringify(fresh_state.to_dict())) as Dictionary
	_expect(loaded == live, "%s Continue round-trip restores full EveningState" % tag)
	_expect(fresh_store.phone_logs.size() == r.store.phone_logs.size() and fresh_state.current_scene == C.SCENE_WAREHOUSE,
		"%s Continue restores Phone history and the warehouse scene" % tag)
	_expect(_result(fresh_store.interact(C.ID_BREAKER)) == C.InteractionResult.MODAL, "%s continued run is playable" % tag)
	var restart_state := EveningState.new()
	restart_state.meta_knowledge = r.state.meta_knowledge.duplicate()
	var restart_store := DialogueStore.new(restart_state)
	_expect(loader.get_restart_clock_text() == "20:45", "%s Restart baseline is the 20:45 departure" % tag)
	_expect(loader.restart(restart_state, restart_store) and EveningContracts.format_clock(restart_state.clock_minutes) == "20:45" \
		and restart_state.flag("case_accepted") and not restart_state.flag("naila_briefed"), "%s Restart restores the departure snapshot" % tag)
	_expect(restart_state.knows("hatch_code") and not restart_state.met.has("npc_naila"), "%s Restart keeps learned rules (meta-knowledge)" % tag)
	var hatch := _view_of(restart_store.interact(C.ID_GUARD))
	_expect(not hatch.is_empty(), "%s restarted run is playable" % tag)
	restart_state.clock_minutes = C.TIME_GATE_OPEN
	_expect(not _choice(_view_of(restart_store.interact(C.ID_SERVICE_HATCH)), "code").is_empty(), "%s known hatch code works without Naila after Restart" % tag)
	_expect(String(SaveStore.new("user://qa_probe.json").save_path) == "user://qa_probe.json", "%s explicit save_path wins" % tag)
	_finish_run("save", r)


func _check_interaction_results() -> void:
	var tag := "[results]"
	var ids_by_scene := {
		C.SCENE_STREET: [C.ID_LIRA, C.ID_BAN, C.ID_NAILA, C.ID_GUARD, C.ID_CLUE_RECEIPT, C.ID_CLUE_NOTICE, C.ID_CLUE_VAN,
			C.ID_CLUE_SCANNER, C.ID_CAM_TERMINAL, C.ID_SERVICE_HATCH, C.ID_SAFEHOUSE_DOOR, C.ID_VENDING_COFFEE, C.ID_WAIT_BENCH],
		C.SCENE_WAREHOUSE: [C.ID_STOREKEEPER, C.ID_COOLER, C.ID_BREAKER, C.ID_COLD_IRON, C.ID_DOOR_EMERGENCY,
			C.ID_DOOR_TO_STREET_GATE, C.ID_DOOR_TO_STREET_HATCH],
		C.SCENE_SAFEHOUSE: [C.ID_SAFEHOUSE_REST, C.ID_SAFEHOUSE_RESEARCH, C.ID_SAFEHOUSE_RECONCILE, C.ID_DOOR_TO_STREET],
	}
	var counts := {}
	for scene: String in ids_by_scene:
		for id: String in ids_by_scene[scene]:
			for minutes: int in [1240, 1300]:
				var r := Run.new(_save_path)
				r.state.enter_scene(scene, "hatch" if scene == C.SCENE_WAREHOUSE else "")
				r.state.clock_minutes = minutes
				var prompt := r.store.get_prompt(id)
				_expect(prompt.has("time_cost_min") and prompt.has("available"), "%s prompt metadata %s" % [tag, id])
				var out := r.store.interact(id)
				var result := _result(out)
				_expect(result >= 0 and result < RESULT_NAMES.size(), "%s %s returns a typed InteractionResult" % [tag, id])
				counts[RESULT_NAMES[clampi(result, 0, 3)]] = int(counts.get(RESULT_NAMES[clampi(result, 0, 3)], 0)) + 1
				if result == C.InteractionResult.MODAL:
					_expect(out.has("view") and not (out["view"] as Dictionary).is_empty(), "%s %s MODAL carries a view" % [tag, id])
					r.views.append(out["view"])
				elif result == C.InteractionResult.TRANSITION:
					_expect(String(out.get("scene", "")) != "" and String(out.get("spawn", "")) != "", "%s %s TRANSITION names scene + spawn" % [tag, id])
				elif result == C.InteractionResult.DECLINED:
					_expect(String(out.get("toast_key", "")) != "", "%s %s DECLINED explains itself" % [tag, id])
				_all_views.append_array(r.views)
				r.dispose()
	var wrong := Run.new(_save_path)
	_expect(_result(wrong.store.interact(C.ID_COOLER)) == C.InteractionResult.DECLINED, "%s warehouse id from the street is DECLINED" % tag)
	_expect(wrong.store.begin_interaction(C.ID_COOLER).is_empty(), "%s E0 begin_interaction returns {} when declined" % tag)
	wrong.dispose()
	print("-- %s outcome mix across ids x {20:40, 21:40}: %s" % [tag, counts])


func _check_e0_compat() -> void:
	var tag := "[e0-compat]"
	var store := DialogueStore.new()
	_expect(store.state != null and store.clock_minutes == C.TIME_START and store.get_clock_text() == "20:30", "%s DialogueStore.new() builds its own EveningState" % tag)
	_expect(store.phone_logs.size() == 2 and store.phone_logs[0]["tag"] == "SYS", "%s two opening Phone logs" % tag)
	store.begin_interaction("lira")
	store.choose("lira", "read_people")
	_expect(store.facts.size() == 1 and store.facts.has("lira_stakes"), "%s Read People records one fact" % tag)
	store.choose("lira", "accept")
	for id in DialogueStore.CLUE_IDS:
		store.begin_interaction(id)
	store.begin_interaction("ban")
	store.choose("ban", "negotiate")
	store.choose("ban", "evidence")
	_expect(store.case_ready and store.ban_cooperated and store.facts.has("bay04_mismatch"), "%s E0 route still reaches case_ready" % tag)
	_expect((store.get_phone_snapshot()["contacts"] as Array).size() == 2, "%s Phone keeps 2 contacts until Naila is met" % tag)
	_expect(store.clock_minutes == store.state.clock_minutes, "%s clock_minutes lives only in EveningState" % tag)
	_expect(not ("var clock_minutes: int =" in FileAccess.get_file_as_string("res://scripts/dialogue_store.gd")), "%s DialogueStore stores no clock of its own" % tag)
	store.set_language("en")
	var ban_line := store.t("ban.first.say1")
	store.set_language("uk")
	_expect(ban_line.contains("The guard at the gate") and ban_line.contains("she") and store.t("ban.first.say1").contains("Охоронниці на брамі"), "%s ban.first.say1 names the female guard" % tag)


func _check_views_metadata() -> void:
	var tag := "[metadata]"
	var choices := 0
	var bad: Array[String] = []
	for view: Dictionary in _all_views:
		for key in ["id", "speaker", "role", "portrait_path", "gesture", "lines", "choices", "kind"]:
			if not view.has(key):
				bad.append("%s missing %s" % [view.get("id", "?"), key])
		var lines: Array = view.get("lines", [])
		if lines.size() < 1 or lines.size() > 3:
			bad.append("%s has %d lines" % [view.get("id", "?"), lines.size()])
		var list: Array = view.get("choices", [])
		if list.size() < 1 or list.size() > 4:
			bad.append("%s has %d choices" % [view.get("id", "?"), list.size()])
		for c: Dictionary in list:
			choices += 1
			if not (c.get("time_cost_min") is int) or int(c["time_cost_min"]) < 0:
				bad.append("%s.%s time_cost_min" % [view.get("id"), c.get("id")])
			if not ["", "up", "down"].has(String(c.get("stress_hint", "x"))):
				bad.append("%s.%s stress_hint" % [view.get("id"), c.get("id")])
			if not ["", "21:30", "22:00", "24:00"].has(String(c.get("boundary_warning", "x"))):
				bad.append("%s.%s boundary_warning" % [view.get("id"), c.get("id")])
			for text_key in ["text", "tag_label"]:
				_audit_runtime_text(String(c.get(text_key, "")), "%s.%s" % [view.get("id"), c.get("id")], bad)
		for line: String in lines:
			_audit_runtime_text(line, String(view.get("id")), bad)
		_audit_runtime_text(String(view.get("gesture", "")), String(view.get("id")), bad)
	_expect(bad.is_empty(), "%s every view/choice well-formed %s" % [tag, bad.slice(0, 6)])
	print("-- %s %d views, %d choices validated (time_cost_min, stress_hint, boundary_warning)" % [tag, _all_views.size(), choices])


func _audit_runtime_text(text: String, where: String, bad: Array[String]) -> void:
	if _has_cjk(text):
		bad.append("CJK in %s" % where)
	if _has_raw_paranoia(text):
		bad.append("raw Paranoia number in %s: %s" % [where, text])
	if text.contains("{") or text.contains("}"):
		bad.append("unformatted placeholder in %s: %s" % [where, text])


func _has_cjk(text: String) -> bool:
	for i in text.length():
		var c := text.unicode_at(i)
		if (c >= 0x3000 and c <= 0x9FFF) or (c >= 0xF900 and c <= 0xFAFF) or (c >= 0xFF00 and c <= 0xFFEF):
			return true
	return false


var _raw_paranoia_re: RegEx = null


func _has_raw_paranoia(text: String) -> bool:
	if _raw_paranoia_re == null:
		_raw_paranoia_re = RegEx.create_from_string("(?i)([+−]\\s?\\d)|(\\d+\\s*(paranoia|параної|параноя))|((paranoia|параноя|параної\\S*)\\s*[:=]?\\s*\\d)")
	return _raw_paranoia_re.search(text) != null


# --- Copy registry + manifest -------------------------------------------------------------

func _check_copy_and_manifest() -> void:
	var tag := "[copy]"
	var store := DialogueStore.new()
	var table := store.get_all_copy()
	var bad: Array[String] = []
	for key: String in table:
		var pair: Array = table[key]
		for text: String in [String(pair[0]), String(pair[1])]:
			if text.strip_edges().is_empty():
				bad.append("empty %s" % key)
			if _has_cjk(text):
				bad.append("CJK %s" % key)
			if _has_raw_paranoia(text) and key != "hud.cost_minutes":
				bad.append("raw Paranoia %s" % key)
			if text.contains("%") and key != "toast.clue":
				bad.append("percent %s" % key)
			if text.to_lower().contains("george") or text.to_lower().contains("джордж"):
				bad.append("george %s" % key)
	_expect(bad.is_empty(), "%s %d pairs: zero kanji, zero raw Paranoia numbers, no empty or banned text %s" % [tag, table.size(), bad.slice(0, 6)])

	# Every key the store can ask for exists (missing keys push warnings, caught above).
	var canon := _parse_canon()
	_expect(canon.size() == 14, "%s §6 canon table parsed: 14 lines (%d)" % [tag, canon.size()])
	var covered := {}
	for key in DialogueStore.LOCKED_CANON_KEYS:
		var pair: Array = table.get(key, ["", ""])
		var en := _strip_quotes(String(pair[0]))
		var uk := _strip_quotes(String(pair[1]))
		var hit := -1
		for i in canon.size():
			if String(canon[i][0]) == en and String(canon[i][1]) == uk:
				hit = i
		_expect(hit >= 0, "%s %s matches §6 verbatim" % [tag, key])
		covered[hit] = true
	_expect(covered.size() == canon.size() and not covered.has(-1), "%s every §6 line is used by a locked key" % tag)

	var path := ProjectSettings.globalize_path(MANIFEST_PATH).simplify_path()
	_expect(store.export_copy_manifest(path) == OK, "%s copy_manifest.json exported" % tag)
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	_expect(parsed is Dictionary, "%s manifest parses as JSON" % tag)
	if not parsed is Dictionary:
		return
	var entries: Array = (parsed as Dictionary).get("entries", [])
	_expect(entries.size() == table.size() and int(parsed["count"]) == table.size(), "%s manifest lists every key (%d)" % [tag, entries.size()])
	var seen := {}
	var locked := 0
	var problems: Array[String] = []
	for entry: Dictionary in entries:
		for field in ["key", "en", "uk", "speaker", "register", "max_chars", "locked_canon"]:
			if not entry.has(field):
				problems.append("%s missing %s" % [entry.get("key", "?"), field])
		var key := String(entry.get("key", ""))
		if seen.has(key):
			problems.append("duplicate %s" % key)
		seen[key] = true
		if not ["ти", "ви", "none"].has(String(entry.get("register", ""))):
			problems.append("register %s" % key)
		var limit := int(entry.get("max_chars", 0))
		if String(entry.get("en", "")).length() > limit or String(entry.get("uk", "")).length() > limit:
			problems.append("%s over %d chars" % [key, limit])
		if bool(entry.get("locked_canon", false)):
			locked += 1
		if table.has(key) and (String(table[key][0]) != String(entry["en"]) or String(table[key][1]) != String(entry["uk"])):
			problems.append("text drift %s" % key)
	_expect(problems.is_empty(), "%s manifest rows valid %s" % [tag, problems.slice(0, 6)])
	_expect(locked == DialogueStore.LOCKED_CANON_KEYS.size(), "%s %d locked canon rows" % [tag, locked])
	var registers := {}
	for entry: Dictionary in entries:
		registers[entry["register"]] = int(registers.get(entry["register"], 0)) + 1
	print("-- %s manifest %s: %d keys, %d locked canon, registers %s" % [tag, path, entries.size(), locked, registers])


func _strip_quotes(text: String) -> String:
	if (text.begins_with("“") and text.ends_with("”")) or (text.begins_with("«") and text.ends_with("»")):
		return text.substr(1, text.length() - 2)
	return text


## The 11 screen lines + 3 Ban fate lines from docs/concept/untagged.md §6.
func _parse_canon() -> Array:
	var text := FileAccess.get_file_as_string(ProjectSettings.globalize_path(CANON_PATH).simplify_path())
	var start := text.find("## 6.")
	var stop := text.find("## 7.")
	var rows: Array = []
	if start < 0 or stop < 0:
		return rows
	for line in text.substr(start, stop - start).split("\n"):
		if not line.begins_with("|") or line.contains("---"):
			continue
		var cells := line.split("|")
		if cells.size() < 5:
			continue
		var en := cells[2].strip_edges()
		var uk := cells[3].strip_edges()
		if en == "EN":
			continue
		rows.append([en, uk])
	return rows
