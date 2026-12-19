extends SceneTree
## E2-1 headless integration playcheck: Evening 2 (Case 02: Two Signatures)
## simulation, CampaignStore carryover, per-evening saves, Case 02
## reconciliation, encounters, Curiosity Map and copy.
##
## Run (headless only, never windowed, never Metal):
##   godot --headless --audio-driver Dummy --debug --path godot-app \
##     --script res://tools/check_evening2_logic.gd \
##     -- --save-path /tmp/e2_1_qa_save.json --campaign-path /tmp/e2_1_qa_campaign.json
##
## Drives the public API only (Evening2Store.interact/choose, ReconciliationStore,
## SaveStore, CampaignStore), the same contract the router and HUD will call.
## Exports output/e2-1/copy_manifest.json (E2-only keys) and validates it.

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


## One isolated Evening 2 New Game run.
class Run:
	var state: EveningState
	var store: Evening2Store
	var save: SaveStore
	var recon: ReconciliationStore
	var events: Array[String] = []
	var views: Array[Dictionary] = []

	func _init(path: String, carryover: Dictionary = {}, lang: String = "en") -> void:
		state = EveningState.new()
		state.configure_evening(EveningContracts.EVENING_2, carryover)
		store = Evening2Store.new(state)
		store.set_language(lang)
		save = SaveStore.new(path, EveningContracts.EVENING_2)
		save.delete_file()
		save.bind(state, store)
		save.start_new_game(state, store)
		recon = ReconciliationStore.new(state)
		for sig: String in ["ban_departed", "naila_departed", "curfew_started", "last_train_passed",
				"audit_office_opened", "audit_office_closed_changed"]:
			state.connect(sig, _on_event.bind(sig))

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
const MANIFEST_PATH := "res://../output/e2-1/copy_manifest.json"
const RESULT_NAMES := ["MODAL", "INSTANT", "TRANSITION", "DECLINED"]
const E2_IDS: Array[String] = [
	"lira", "ban", "npc_relief_courier", "npc_naila", "npc_guard", "npc_auditor",
	"clue_cafe_receipt", "clue_clinic_notice", "clue_van_manifest", "clue_gate_scanner",
	"obj_cam_terminal", "obj_service_hatch", "door_safehouse", "door_audit_office", "obj_vending_coffee", "obj_wait_bench",
	"npc_storekeeper", "obj_cooler_lot041", "obj_crate_09", "obj_breaker_panel", "obj_cold_iron_desk",
	"door_emergency_exit", "door_to_street_gate", "door_to_street_hatch",
	"obj_audit_intercom", "obj_stamp_safe", "obj_audit_ledger", "door_audit_to_street",
	"obj_safehouse_rest", "obj_safehouse_research", "obj_safehouse_reconcile", "door_to_street",
]

var _logger := CaptureLogger.new()
var _passes := 0
var _fails: Array[String] = []
var _save_path := ""
var _campaign_path := ""
var _all_views: Array[Dictionary] = []
var _routes: Dictionary = {}


func _initialize() -> void:
	OS.add_logger(_logger)
	_run.call_deferred()


func _run() -> void:
	await process_frame
	print("== E2-1 Evening 2 logic headless playcheck · Godot %s" % Engine.get_version_info()["string"])
	_save_path = SaveStore.path_from_cmdline(C.EVENING_2)
	if SaveStore.cmdline_override().is_empty():
		_save_path = "user://e2_1_qa_save_evening2.json"
		print("   no --save-path given; using %s so the player save stays untouched" % _save_path)
	_campaign_path = CampaignStore.path_from_cmdline()
	if _campaign_path == C.DEFAULT_CAMPAIGN_PATH:
		_campaign_path = "user://e2_1_qa_campaign.json"
		print("   no --campaign-path given; using %s so the player campaign stays untouched" % _campaign_path)
	_expect(_save_path != C.DEFAULT_SAVE_PATH and _save_path != C.DEFAULT_SAVE_PATH_E2, "QA E2 save path is isolated from both player saves")
	_expect(_campaign_path != C.DEFAULT_CAMPAIGN_PATH, "QA campaign path is isolated from the player campaign")
	print("-- E2 save path: %s · campaign path: %s" % [_save_path, _campaign_path])

	_has_raw_paranoia("")  # build the shared RegEx before the object baseline
	var objects_before := int(Performance.get_monitor(Performance.OBJECT_COUNT))
	_route_path_a_steady()
	_route_path_a_audit_trail_tense()
	_check_path_a_failure()
	_route_path_b_aud07()
	_route_bittersweet()
	_check_late_expose_bittersweet()
	_route_midnight()
	_route_capture()
	_route_breakdown()
	_check_encounter_matrix()
	_check_ban_carryover()
	_check_cold_iron_carryover()
	_check_research_unlocks()
	_check_windows_signals_and_schedule()
	_check_audit_close_indoor_exit()
	_check_intercom_reset()
	_check_world_action_meta()
	_check_curiosity_and_phone()
	_check_campaign_store()
	_check_save_isolation()
	_check_e1_untouched()
	_check_views_metadata()
	_check_copy_and_manifest()

	SaveStore.new(_save_path, C.EVENING_2).delete_file()
	CampaignStore.new(_campaign_path).delete_file()
	for _i in 3:
		await process_frame
	var objects_after := int(Performance.get_monitor(Performance.OBJECT_COUNT))
	_expect(objects_after <= objects_before, "0 leaked objects after every run is disposed (%d -> %d)" % [objects_before, objects_after])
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


# --- Helpers ------------------------------------------------------------------------------

func _expect(ok: bool, what: String) -> bool:
	if ok:
		_passes += 1
	else:
		_fails.append(what)
	return ok


func _choice(view: Dictionary, id: String) -> Dictionary:
	for c: Dictionary in view.get("choices", []):
		if String(c.get("id", "")) == id:
			return c
	return {}


func _view_of(out: Dictionary) -> Dictionary:
	return out.get("view", out)


func _result(out: Dictionary) -> int:
	return int(out.get("result", -1))


func _finish_run(_tag: String, r: Run) -> void:
	_all_views.append_array(r.views)
	r.dispose()


func _new_run(carryover: Dictionary = {}, lang: String = "en") -> Run:
	return Run.new(_save_path, carryover, lang)


## Pairs every Case 02 row in order (decoys and the optional link included).
func _pair_case02(r: Run, tag: String, with_aud07: bool) -> void:
	var left := r.recon.column_entries(ReconciliationStore.COLUMN_LEFT)
	var right := r.recon.column_entries(ReconciliationStore.COLUMN_RIGHT)
	var links := ["paired_1", "paired_2"]
	if with_aud07:
		links.append("paired_aud07")
	for link: String in links:
		var li := -1
		var ri := -1
		for i in left.size():
			if String(left[i]["link"]) == link:
				li = i
		for i in right.size():
			if String(right[i]["link"]) == link:
				ri = i
		_expect(li >= 0 and ri >= 0, "%s Case 02 board has both %s rows" % [tag, link])
		r.recon.select(ReconciliationStore.COLUMN_LEFT, li)
		var fb := r.recon.select(ReconciliationStore.COLUMN_RIGHT, ri)
		_expect(fb == link, "%s %s pairs (%s)" % [tag, link, fb])


func _check_ending_view(tag: String, r: Run, ending: String, fate: String) -> Dictionary:
	var view := r.store.get_ending_view(r.save.get_restart_clock_text())
	_expect(String(view.get("id", "")) == ending, "%s ending view id %s (%s)" % [tag, ending, view.get("id")])
	_expect(int(view.get("evening_id", 0)) == C.EVENING_2, "%s ending view is Evening 2" % tag)
	_expect(String(view.get("ban_fate", "")) == fate, "%s Ban fate %s (%s)" % [tag, fate, view.get("ban_fate")])
	for field in ["title", "line", "ban_fate_line", "summary"]:
		_expect(not String(view.get(field, "")).is_empty() and not String(view.get(field, "")).begins_with("e2."),
			"%s ending %s is real copy" % [tag, field])
	var ids: Array[String] = []
	for a: Dictionary in view.get("actions", []):
		ids.append(String(a["id"]))
	var expected := ["new_game", "stay"] if ending == C.ENDING_SUCCESS else ["restart", "new_game"]
	_expect(ids == expected, "%s ending actions %s (%s)" % [tag, expected, ids])
	_routes[tag] = {"ending": ending, "clock": r.clock(), "fate": fate, "path": r.state.success_path()}
	return view


## Lira (accept) -> Sato terrace -> Naila: 20:30 -> 21:15.
func _opening(r: Run, tag: String) -> void:
	r.act("lira", ["accept", "leave"])
	r.act("npc_auditor", ["leave"])
	r.act("npc_naila", ["leave"])
	_expect(r.clock() == "21:15", "%s opening Lira + Sato + Naila lands at 21:15 (%s)" % [tag, r.clock()])
	_expect(r.state.flag("sato_terrace_met") and r.state.flag("case_accepted") and r.state.knows("audit_intercom"),
		"%s Sato read, case accepted, intercom learned" % tag)


## Audit Office: clean entry, intercom, stamp safe, exit.
func _take_slip(r: Run, tag: String, read_ledger: bool = false, trace: bool = false) -> void:
	var entry := r.act("door_audit_office")
	_expect(_result(entry) == C.InteractionResult.TRANSITION and String(entry.get("spawn", "")) == C.SPAWN_AUDIT_ENTRY,
		"%s Audit Office door -> audit_entry" % tag)
	_expect(r.state.current_scene == C.SCENE_AUDIT_OFFICE, "%s inside the Audit Office" % tag)
	r.act("obj_audit_intercom", ["buzz"])
	_expect(r.state.flag("audit_intercom_tripped"), "%s intercom pulls Sato away" % tag)
	var safe := r.act("obj_stamp_safe", ["take"])
	_expect(r.state.flag("has_prestamped_slip") and not r.state.in_encounter, "%s slip taken cleanly (%s)" % [tag, safe.get("toast_key")])
	if read_ledger:
		r.act("obj_audit_ledger", ["read"])
		_expect(r.state.flag("inspected_audit_ledger"), "%s ledger read" % tag)
		if trace:
			r.pick("obj_audit_ledger", "trace")
			_expect(r.state.flag("aud07_discovered"), "%s AUD-07 found" % tag)
		r.pick("obj_audit_ledger", "leave")
	var out := r.act("door_audit_to_street")
	_expect(String(out.get("spawn", "")) == C.SPAWN_STREET_FROM_AUDIT and r.state.current_scene == C.SCENE_STREET,
		"%s exit -> street_from_audit" % tag)


## Hatch (Naila's code) -> Crate 09 -> back out.
func _check_crate(r: Run, tag: String) -> void:
	var hatch := r.act("obj_service_hatch", ["code"] if r.state.knows("hatch_code") else ["force"])
	_expect(_result(hatch) == C.InteractionResult.TRANSITION and r.state.current_scene == C.SCENE_WAREHOUSE, "%s into the warehouse" % tag)
	r.act("obj_crate_09", ["inspect"])
	_expect(r.state.flag("inspected_crate_09"), "%s Crate 09 inspected" % tag)
	r.act("door_to_street_hatch")
	_expect(r.state.current_scene == C.SCENE_STREET, "%s back on the street" % tag)


# --- Routes ---------------------------------------------------------------------------------

func _route_path_a_steady() -> void:
	var tag := "[path-a steady]"
	var r := _new_run({"ban_fate": "clean", "cold_iron_copied": true, "researched_abilities": [C.ABILITY_STEADY_VOICE], "campaign_revision": 1})
	_expect(r.state.evening_id == C.EVENING_2 and r.state.has_ability(C.ABILITY_STEADY_VOICE), "%s Evening 2 starts with carried-over Steady Voice" % tag)
	_expect(not r.state.has_ability(C.ABILITY_AUDIT_TRAIL), "%s Audit Trail not held at start" % tag)
	_opening(r, tag)
	_take_slip(r, tag)
	_expect(r.clock() == "21:45", "%s slip in hand and out by 21:45 (%s)" % [tag, r.clock()])
	_check_crate(r, tag)
	_expect(r.clock() == "22:00", "%s Crate 09 in 0 min with the Cold Iron copy, back at 22:00 (%s)" % [tag, r.clock()])
	r.act("door_audit_office")
	var office := r.open("npc_auditor")
	var confront := _choice(_view_of(office), "confront")
	_expect(not confront.is_empty() and int(confront["time_cost_min"]) == 15 and bool(confront["tag_lit"]),
		"%s confront offered: 15 min, Steady Voice lit" % tag)
	var out := r.pick("npc_auditor", "confront")
	_expect(r.state.active_ending == C.ENDING_SUCCESS and String(out.get("panel", "")) == "ending", "%s Sato turned -> Success" % tag)
	_expect(r.clock() == "22:25", "%s fast clean Path A lands at 22:25 (%s)" % [tag, r.clock()])
	_expect(r.state.success_path() == "refused_signature" and r.state.flag("sato_turned_witness"), "%s success path = refused_signature" % tag)
	var view := _check_ending_view(tag, r, C.ENDING_SUCCESS, "clean")
	_expect(String(view["title"]).contains("Signature refused"), "%s title names the refused signature (%s)" % [tag, view["title"]])
	_expect(not r.save.has_continue(), "%s autosave cleared on ending" % tag)
	_finish_run(tag, r)


func _route_path_a_audit_trail_tense() -> void:
	var tag := "[path-a audit-trail tense]"
	var r := _new_run({"ban_fate": "traced", "cold_iron_copied": false, "researched_abilities": [], "campaign_revision": 1})
	r.act("lira", ["accept", "leave"])
	r.act("clue_clinic_notice", ["close"])
	_expect(r.state.flag("audit_notice_read"), "%s audit notice read" % tag)
	r.act("door_safehouse")
	var research := r.open("obj_safehouse_research")
	_expect(not _choice(_view_of(research), C.ABILITY_AUDIT_TRAIL).is_empty(), "%s Audit Trail researchable after the notice" % tag)
	_expect(_choice(_view_of(research), C.ABILITY_STEADY_VOICE).is_empty(), "%s Steady Voice not researchable yet" % tag)
	r.pick("obj_safehouse_research", C.ABILITY_AUDIT_TRAIL)
	_expect(r.state.has_ability(C.ABILITY_AUDIT_TRAIL) and r.clock() == "21:15", "%s Audit Trail researched by 21:15 (%s)" % [tag, r.clock()])
	r.act("door_to_street")
	var blind := r.state.paranoia
	r.act("door_audit_office")
	_expect(r.state.paranoia - blind == 15 and r.clock() == "21:35", "%s blind entry: 15 min, tension up (%s)" % [tag, r.clock()])
	r.act("obj_audit_intercom", ["buzz"])
	var safe := r.open("obj_stamp_safe")
	var take := _choice(_view_of(safe), "take")
	_expect(int(take.get("time_cost_min", 0)) == 10 and String(take.get("tag_label", "")) != "", "%s Audit Trail flat 10 min on the safe" % tag)
	r.pick("obj_stamp_safe", "take")
	r.act("door_audit_to_street")
	_check_crate(r, tag)
	r.act("obj_vending_coffee", ["drink"])
	r.act("door_audit_office")
	_expect(r.state.get_tier() == C.ParanoiaTier.TENSE, "%s Tense at the confrontation (tier %d)" % [tag, r.state.get_tier()])
	_expect(not r.state.is_ability_lit(C.ABILITY_STEADY_VOICE) and r.state.is_ability_lit(C.ABILITY_AUDIT_TRAIL),
		"%s Audit Trail stays lit while Tense" % tag)
	# Audit Trail keeps paperwork at a flat 10 min while Tense.
	var ledger := r.open("obj_audit_ledger")
	_expect(int(_choice(_view_of(ledger), "read").get("time_cost_min", 0)) == 10, "%s ledger 10 min while Tense with Audit Trail" % tag)
	r.pick("obj_audit_ledger", "leave")
	var out := r.act("npc_auditor", ["confront"])
	_expect(r.state.active_ending == C.ENDING_SUCCESS and r.state.success_path() == "refused_signature", "%s Path A succeeds on Audit Trail" % tag)
	_expect(String(out.get("panel", "")) == "ending", "%s ending panel" % tag)
	_check_ending_view(tag, r, C.ENDING_SUCCESS, "traced")
	_finish_run(tag, r)


func _check_path_a_failure() -> void:
	var tag := "[path-a fails]"
	var r := _new_run({"ban_fate": "clean", "researched_abilities": []})
	_opening(r, tag)
	_take_slip(r, tag, true)
	_check_crate(r, tag)
	r.act("door_audit_office")
	var view := _view_of(r.open("npc_auditor"))
	var confront := _choice(view, "confront")
	_expect(not confront.is_empty() and String(confront["stress_hint"]) == "up" and not bool(confront["tag_lit"]),
		"%s confront shown without Steady Voice or Audit Trail: tension up, no lit tag" % tag)
	var before := r.state.paranoia
	var minutes := r.state.clock_minutes
	var out := r.pick("npc_auditor", "confront")
	_expect(not r.state.is_ended() and r.state.flag("sato_refused"), "%s Sato refuses, no ending" % tag)
	_expect(r.state.paranoia - before == 20 and r.state.clock_minutes - minutes == 15, "%s failed confrontation costs 15 min and tension" % tag)
	_expect(String(out.get("toast_key", "")) == "e2.toast.sato_refused", "%s toast says Path B stays open" % tag)
	_expect(_choice(_view_of(r.open("npc_auditor")), "confront").is_empty(), "%s Path A closed after the refusal" % tag)
	r.pick("npc_auditor", "leave")
	_expect(r.recon.is_unlocked(), "%s Path B reconciliation still unlocked" % tag)
	r.act("door_audit_to_street")
	r.act("door_safehouse")
	var panel := r.open("obj_safehouse_reconcile")
	_expect(String(panel.get("panel", "")) == "reconciliation", "%s safehouse terminal opens the Case 02 board" % tag)
	r.pick("obj_safehouse_reconcile", "leave")
	_pair_case02(r, tag, false)
	var result := r.recon.expose()
	_expect(bool(result["ok"]) and r.state.active_ending == C.ENDING_SUCCESS and r.state.success_path() == "paperwork_exposure",
		"%s Path B success after a failed Path A" % tag)
	_finish_run(tag, r)


func _route_path_b_aud07() -> void:
	var tag := "[path-b aud07]"
	var r := _new_run({"ban_fate": "logged", "cold_iron_copied": true, "researched_abilities": [C.ABILITY_TERMINAL_CRAFT]})
	r.act("lira", ["accept", "leave"])
	r.act("clue_clinic_notice", ["close"])
	var ban := r.act("ban")
	var lines: Array = _view_of(ban).get("lines", [])
	_expect(lines.size() == 2 and String(lines[1]).contains("gate log"), "%s logged Ban adds the gate-log remark" % tag)
	r.pick("ban", "leave")
	r.act("npc_naila", ["leave"])
	_expect(r.clock() == "21:20", "%s Lira, notice, Ban, Naila -> 21:20 (%s)" % [tag, r.clock()])
	var before := r.state.paranoia
	_take_slip(r, tag, true, true)
	_expect(r.state.paranoia == before, "%s Ban's schedule makes the entry clean (no tension)" % tag)
	_expect(r.clock() == "22:05", "%s Audit Office pass with AUD-07 done by 22:05 (%s)" % [tag, r.clock()])
	_check_crate(r, tag)
	_expect(r.state.case_ready, "%s Case 02 ready: slip, seal, ledger" % tag)
	r.act("door_safehouse")
	var panel := r.open("obj_safehouse_reconcile")
	_expect(String(panel.get("panel", "")) == "reconciliation", "%s Case 02 board opens" % tag)
	r.pick("obj_safehouse_reconcile", "leave")
	var snap := r.recon.get_snapshot(Callable(r.store, "t"))
	_expect(int(snap["case_id"]) == 2 and bool(snap["aud07_link"]) and not bool(snap["cold_iron_link"]), "%s board is Case 02 with the AUD-07 row" % tag)
	_expect((snap["left"] as Array).size() == 5 and (snap["right"] as Array).size() == 5, "%s 4+1 rows per column" % tag)
	_expect(String((snap["chrome"] as Dictionary)["title"]) == "recon2.title", "%s chrome keys are recon2.*" % tag)
	var texts: Array[String] = []
	for row: Dictionary in (snap["left"] as Array) + (snap["right"] as Array):
		texts.append(String(row["text"]))
		_audit_runtime_text(String(row["text"]), "%s board row" % tag, [])
	_expect(texts.has("Audit notice · Two live human signatures required") and texts.has("Stamp safe · Slot 2 pre-stamped for 23:55"),
		"%s Pair 1 rows are on the board" % tag)
	_expect(texts.has("Audit batch AUD-07 · Off-registry erasure order"), "%s AUD-07 row is a batch code" % tag)
	# Decoy and unrelated feedback.
	var left := r.recon.column_entries(ReconciliationStore.COLUMN_LEFT)
	var right := r.recon.column_entries(ReconciliationStore.COLUMN_RIGHT)
	var decoy_l := -1
	var decoy_r := -1
	for i in left.size():
		if String(left[i]["link"]) == "decoy_gate_window":
			decoy_l = i
	for i in right.size():
		if String(right[i]["link"]) == "decoy_gate_window":
			decoy_r = i
	r.recon.select(0, decoy_l)
	_expect(r.recon.select(1, decoy_r) == ReconciliationStore.FB_MATCH_DECOY, "%s gate window decoy agrees" % tag)
	_expect(r.recon.feedback_key_for(ReconciliationStore.FB_MATCH_DECOY) == "recon2.fb.match_decoy", "%s decoy feedback uses recon2.*" % tag)
	r.recon.select(0, 0)
	_expect(r.recon.select(1, 0) == ReconciliationStore.FB_UNRELATED, "%s unrelated rows" % tag)
	_expect(not r.recon.can_expose(), "%s expose disabled before 2/2" % tag)
	_pair_case02(r, tag, true)
	_expect(r.recon.can_expose() and r.recon.matched_count() == 2, "%s 2/2 matched, AUD-07 linked" % tag)
	var meta := r.recon.get_expose_choice_meta()
	_expect(int(meta["time_cost_min"]) == 10 and bool(meta["enabled"]), "%s expose costs 10 min" % tag)
	var result := r.recon.expose()
	_expect(bool(result["ok"]) and r.state.active_ending == C.ENDING_SUCCESS, "%s expose -> Success" % tag)
	_expect(r.state.success_path() == "paperwork_exposure", "%s success path = paperwork_exposure" % tag)
	var view := _check_ending_view(tag, r, C.ENDING_SUCCESS, "logged")
	_expect(bool(view["aud07_linked"]) and (view["extra"] as Array).size() >= 1, "%s ending carries the AUD-07 line" % tag)
	_expect(String(view["ban_fate_line"]).contains("gate log"), "%s logged fate line" % tag)
	_finish_run(tag, r)


func _route_bittersweet() -> void:
	var tag := "[bittersweet]"
	var r := _new_run()
	_opening(r, tag)
	_take_slip(r, tag)
	r.act("door_safehouse")
	var guard := 0
	while not r.state.is_ended() and guard < 10:
		r.act("obj_safehouse_rest", ["wait"])
		guard += 1
	_expect(r.state.active_ending == C.ENDING_BITTERSWEET, "%s 24:00 with the slip -> Bittersweet (%s)" % [tag, r.state.active_ending])
	_expect(r.clock() == "24:00", "%s ends at 24:00 (%s)" % [tag, r.clock()])
	_check_ending_view(tag, r, C.ENDING_BITTERSWEET, "clean")
	_finish_run(tag, r)


func _check_late_expose_bittersweet() -> void:
	var tag := "[late expose]"
	var r := _new_run()
	_opening(r, tag)
	_take_slip(r, tag, true)
	_check_crate(r, tag)
	r.act("door_safehouse")
	while r.state.clock_minutes < C.TIME_LAST_TRAIN:
		r.act("obj_safehouse_rest", ["wait"])
	r.act("door_to_street")
	r.act("obj_vending_coffee", ["drink"])
	r.act("clue_gate_scanner", ["close"])
	r.act("door_safehouse")
	_expect(r.clock() == "23:55", "%s at the terminal at 23:55 (%s)" % [tag, r.clock()])
	_pair_case02(r, tag, false)
	_expect(r.recon.expose_warning() == "24:00", "%s expose warns about 24:00" % tag)
	r.recon.expose()
	_expect(r.state.active_ending == C.ENDING_BITTERSWEET, "%s expose crossing 24:00 -> Bittersweet (%s)" % [tag, r.state.active_ending])
	_finish_run(tag, r)


func _route_midnight() -> void:
	var tag := "[midnight]"
	var r := _new_run()
	var guard := 0
	while not r.state.is_ended() and guard < 10:
		r.act("obj_wait_bench", ["wait"])
		guard += 1
	_expect(r.state.active_ending == C.ENDING_MIDNIGHT, "%s 24:00 without the slip -> Midnight (%s)" % [tag, r.state.active_ending])
	_expect(r.clock() == "24:00", "%s ends at 24:00" % tag)
	_check_ending_view(tag, r, C.ENDING_MIDNIGHT, "clean")
	_finish_run(tag, r)


func _route_capture() -> void:
	var tag := "[capture]"
	var r := _new_run({"ban_fate": "traced"}, "uk")
	r.act("obj_wait_bench", ["wait"])
	r.act("obj_wait_bench", ["wait"])
	_expect(r.clock() == "21:15", "%s waited to 21:15" % tag)
	r.act("door_audit_office")
	var enc := r.act("obj_stamp_safe", ["take"])
	_expect(r.state.in_encounter and r.state.encounter_id == "enc_audit_confrontation", "%s safe without the intercom -> confrontation" % tag)
	_expect(String(enc.get("id", "")) == "npc_auditor", "%s Sato runs the confrontation" % tag)
	var out := r.pick("obj_stamp_safe", "break")
	_expect(String(out.get("spawn", "")) == C.SPAWN_STREET_FROM_AUDIT and r.state.breakaways() == 1, "%s first breakaway -> street_from_audit" % tag)
	r.act("door_audit_office")
	r.act("obj_audit_ledger", ["read"])
	_expect(r.state.in_encounter, "%s ledger without the intercom -> confrontation again" % tag)
	var final_view := _view_of(r.store.interact("obj_audit_ledger"))
	_expect(int(_choice(final_view, "break").get("time_cost_min", -1)) == 0, "%s cornered: second break shows no time" % tag)
	out = r.pick("obj_audit_ledger", "break")
	_expect(r.state.active_ending == C.ENDING_CAPTURE and String(out.get("panel", "")) == "ending", "%s second breakaway -> Capture" % tag)
	var view := _check_ending_view(tag, r, C.ENDING_CAPTURE, "traced")
	_expect(String(view["line"]).contains("Охоронниця"), "%s female Gate Guard processes custody (UK)" % tag)
	_finish_run(tag, r)


func _route_breakdown() -> void:
	var tag := "[breakdown]"
	var r := _new_run({"ban_fate": "traced"})
	r.act("obj_wait_bench", ["wait"])
	r.act("obj_wait_bench", ["wait"])
	var last := {}
	var guard := 0
	while not r.state.is_ended() and guard < 20:
		guard += 1
		if r.state.current_scene == C.SCENE_STREET:
			last = r.act("door_audit_office")
		else:
			last = r.act("door_audit_to_street")
	_expect(r.state.active_ending == C.ENDING_BREAKDOWN, "%s repeated blind entries -> Breakdown (%s)" % [tag, r.state.active_ending])
	var transition: Dictionary = last.get("transition", {})
	_expect(String(transition.get("spawn", "")) == C.SPAWN_STREET_BENCH, "%s Breakdown cuts to street_bench" % tag)
	var view := _check_ending_view(tag, r, C.ENDING_BREAKDOWN, "traced")
	_expect(String(view["spawn"]) == C.SPAWN_STREET_BENCH, "%s ending view spawn street_bench" % tag)
	_finish_run(tag, r)


# --- Encounter matrix -----------------------------------------------------------------------

func _enter_unwatched(r: Run) -> void:
	r.act("obj_wait_bench", ["wait"])
	r.act("obj_wait_bench", ["wait"])
	r.act("door_audit_office")


func _check_encounter_matrix() -> void:
	var tag := "[enc_audit]"
	# Steady Voice: 5 min, tension up, stays inside, no slip.
	var r := _new_run({"researched_abilities": [C.ABILITY_STEADY_VOICE]})
	r.act("npc_auditor", ["leave"])
	r.act("obj_wait_bench", ["wait"])
	r.act("obj_wait_bench", ["wait"])
	r.act("door_audit_office")
	_expect(r.state.current_scene == C.SCENE_AUDIT_OFFICE and r.clock() == "21:25", "%s inside at 21:25 (%s)" % [tag, r.clock()])
	var view := _view_of(r.act("obj_stamp_safe", ["take"]))
	var steady := _choice(view, "steady")
	var blend := _choice(view, "blend")
	var brk := _choice(view, "break")
	_expect(int(steady.get("time_cost_min", 0)) == 5 and String(steady.get("stress_hint", "")) == "up", "%s steady: 5 min, tension up" % tag)
	_expect(int(blend.get("time_cost_min", 0)) == 5 and String(blend.get("stress_hint", "x")) == "", "%s blend: 5 min, no tension" % tag)
	_expect(int(brk.get("time_cost_min", 0)) == 10 and String(brk.get("stress_hint", "")) == "up", "%s break: 10 min, tension up" % tag)
	var p := r.state.paranoia
	var m := r.state.clock_minutes
	var out := r.pick("obj_stamp_safe", "steady")
	_expect(r.state.current_scene == C.SCENE_AUDIT_OFFICE and not r.state.flag("has_prestamped_slip"), "%s steady backs off inside, no slip" % tag)
	_expect(r.state.paranoia - p == 15 and r.state.clock_minutes - m == 5 and r.state.flag("steady_voice_used"), "%s steady costs 5 min, used once" % tag)
	_expect(_result(out) == C.InteractionResult.INSTANT, "%s steady closes as INSTANT" % tag)
	view = _view_of(r.act("obj_audit_ledger", ["read"]))
	_expect(_choice(view, "steady").is_empty(), "%s Steady Voice gone for the rest of the evening" % tag)
	r.pick("obj_audit_ledger", "blend")
	_expect(r.state.current_scene == C.SCENE_STREET and r.state.breakaways() == 0, "%s blend exits cleanly, no breakaway" % tag)
	_finish_run(tag, r)
	# Blend In: 0 tension, exits to street_from_audit.
	r = _new_run()
	_enter_unwatched(r)
	p = r.state.paranoia
	out = r.act("obj_stamp_safe", ["take", "blend"])
	_expect(String(out.get("spawn", "")) == C.SPAWN_STREET_FROM_AUDIT and r.state.paranoia == p, "%s blend: street_from_audit, no tension" % tag)
	_finish_run(tag, r)
	# Tier is checked BEFORE the shock: a Tense hero gets no Calm options.
	r = _new_run()
	_enter_unwatched(r)
	r.state.add_paranoia(40 - r.state.paranoia)
	_expect(r.state.get_tier() == C.ParanoiaTier.TENSE, "%s Tense before the safe" % tag)
	view = _view_of(r.act("obj_stamp_safe", ["take"]))
	_expect(_choice(view, "blend").is_empty() and _choice(view, "steady").is_empty(), "%s Tense: no Calm options" % tag)
	_expect(int(_choice(view, "break").get("time_cost_min", 0)) == 10, "%s Tense first break still 10 min" % tag)
	p = r.state.paranoia
	r.pick("obj_stamp_safe", "break")
	_expect(r.state.paranoia - p >= 30 and r.state.current_scene == C.SCENE_STREET, "%s break: tension up, back on the street" % tag)
	_finish_run(tag, r)
	# Warehouse confrontation (Night 2): breakaways are shared per evening.
	tag = "[enc_warehouse e2]"
	r = _new_run()
	r.act("obj_wait_bench", ["wait"])
	r.act("obj_service_hatch", ["force"])
	view = _view_of(r.act("npc_storekeeper"))
	_expect(r.state.encounter_id == "enc_warehouse_confrontation" and String(view.get("kind", "")) == "encounter", "%s intruder at the storekeeper -> confrontation" % tag)
	out = r.pick("npc_storekeeper", "break")
	_expect(String(out.get("spawn", "")) == C.SPAWN_STREET_FROM_EMERGENCY and r.state.breakaways() == 1, "%s break -> street_from_emergency" % tag)
	r.act("obj_wait_bench", ["wait"])
	r.act("door_audit_office")
	r.act("obj_stamp_safe", ["take"])
	view = _view_of(r.store.interact("obj_stamp_safe"))
	_expect(int(_choice(view, "break").get("time_cost_min", -1)) == 0, "%s shared count: audit break is now the last" % tag)
	r.pick("obj_stamp_safe", "break")
	_expect(r.state.active_ending == C.ENDING_CAPTURE, "%s warehouse + audit breakaway -> Capture" % tag)
	_finish_run(tag, r)


# --- Carryover ----------------------------------------------------------------------------------

func _check_ban_carryover() -> void:
	for fate: String in ["clean", "logged", "traced"]:
		var tag := "[ban %s]" % fate
		var r := _new_run({"ban_fate": fate}, "uk")
		_expect(r.state.ban_fate() == fate and r.state.carryover_ban_fate == fate, "%s carryover fate" % tag)
		_expect(r.state.ban_spot() == ("kissa" if fate == "traced" else "gate"), "%s Ban stands at %s" % [tag, r.state.ban_spot()])
		_expect(r.state.is_relief_courier_present() == (fate == "traced"), "%s relief courier only when traced" % tag)
		var courier := r.store.interact("npc_relief_courier")
		if fate == "traced":
			_expect(_result(courier) == C.InteractionResult.MODAL, "%s relief courier talks" % tag)
			r.pick("npc_relief_courier", "leave")
		else:
			_expect(_result(courier) == C.InteractionResult.DECLINED, "%s no relief courier" % tag)
		var phone := r.store.get_phone_snapshot()
		var ban_card: Dictionary = (phone["contacts"] as Array)[1]
		_expect(String(ban_card["id"]) == "ban" and not String(ban_card["state"]).is_empty(), "%s Ban's status lives on his contact card" % tag)
		r.act("ban", ["leave"])
		_expect(r.state.flag("ban_cooperated") == (fate != "traced"), "%s Ban vouches at the gate unless traced" % tag)
		r.act("obj_wait_bench", ["wait"])
		var guard := _view_of(r.act("npc_guard"))
		var sign_in := _choice(guard, "sign_in")
		_expect(sign_in.is_empty() == (fate == "traced"), "%s gate sign-in %s" % [tag, "closed" if fate == "traced" else "open"])
		_expect(String(guard["speaker"]) == "Охоронниця", "%s Gate Guard is female (UK label)" % tag)
		if fate == "traced":
			r.pick("npc_guard", "leave")
			_expect(_audit_prepared_cost(r) == 15, "%s audit entry blind without Sato's read" % tag)
		else:
			r.pick("npc_guard", "sign_in")
			_expect(r.state.current_scene == C.SCENE_WAREHOUSE and r.state.flag("signed_in_as_ban"), "%s signed in as Ban" % tag)
			var keeper := _view_of(r.act("npc_storekeeper"))
			_expect(String(keeper.get("kind", "")) == "talk" and r.state.facts.has("storekeeper_slot1"), "%s storekeeper admits Slot 1" % tag)
			r.pick("npc_storekeeper", "leave")
			r.act("door_to_street_gate")
			_expect(_audit_prepared_cost(r) == 10, "%s audit entry clean thanks to Ban" % tag)
		_finish_run(tag, r)


func _audit_prepared_cost(r: Run) -> int:
	if r.state.clock_minutes < C.TIME_AUDIT_OPEN:
		r.act("obj_wait_bench", ["wait"])
	return int(r.store.get_world_action_meta("door_audit_office").get("time_cost_min", -1))


func _check_cold_iron_carryover() -> void:
	for copied: bool in [true, false]:
		var tag := "[cold iron %s]" % ("copied" if copied else "missing")
		var r := _new_run({"cold_iron_copied": copied})
		r.act("obj_wait_bench", ["wait"])
		r.act("obj_service_hatch", ["force"])
		var expected := 0 if copied else 10
		_expect(int(r.store.get_world_action_meta("obj_crate_09")["time_cost_min"]) == expected, "%s Crate 09 hover cost %d" % [tag, expected])
		var view := _view_of(r.open("obj_crate_09"))
		var inspect := _choice(view, "inspect")
		_expect(int(inspect.get("time_cost_min", -1)) == expected, "%s inspect choice %d min" % [tag, expected])
		_expect((String(inspect.get("tag_label", "")) != "") == copied, "%s Cold Iron copy tag" % tag)
		var m := r.state.clock_minutes
		r.pick("obj_crate_09", "inspect")
		_expect(r.state.clock_minutes - m == expected and r.state.flag("inspected_crate_09"), "%s inspection spends %d min" % [tag, expected])
		_finish_run(tag, r)


func _check_research_unlocks() -> void:
	var tag := "[research e2]"
	var r := _new_run({"ban_fate": "traced"})
	r.act("npc_auditor", ["leave"])
	r.act("door_safehouse")
	var view := _view_of(r.open("obj_safehouse_research"))
	_expect(not _choice(view, C.ABILITY_STEADY_VOICE).is_empty() and not _choice(view, C.ABILITY_AUDIT_TRAIL).is_empty(),
		"%s traced run: Sato's terrace talk unlocks Steady Voice and Audit Trail" % tag)
	_expect(_choice(view, C.ABILITY_TERMINAL_CRAFT).is_empty(), "%s Terminal Craft still needs Naila" % tag)
	r.pick("obj_safehouse_research", C.ABILITY_STEADY_VOICE)
	_expect(r.state.has_ability(C.ABILITY_STEADY_VOICE), "%s Steady Voice researched in Evening 2" % tag)
	var rows := r.store.get_ability_rows()
	_expect(rows.size() == 6 and String(rows[5]["id"]) == C.ABILITY_AUDIT_TRAIL and not bool(rows[5]["fragile"]), "%s 6 abilities, Audit Trail hardened" % tag)
	_finish_run(tag, r)


# --- Schedule, signals, indoor safety ---------------------------------------------------------------

func _check_windows_signals_and_schedule() -> void:
	var tag := "[windows e2]"
	var r := _new_run()
	_expect(r.state.wait_windows() == EveningState.WAIT_WINDOWS_E2, "%s six E2 windows" % tag)
	var seen: Array[String] = []
	var guard := 0
	while not r.state.is_ended() and guard < 10:
		var window := r.state.next_wait_window()
		seen.append(C.format_clock(window))
		r.act("obj_wait_bench", ["wait"])
		guard += 1
	_expect(seen == ["21:00", "21:15", "21:30", "22:00", "23:30", "24:00"], "%s waits stop at 21:00/21:15/21:30/22:00/23:30/24:00 (%s)" % [tag, seen])
	_expect(r.events.count("audit_office_opened") == 1 and r.events.count("audit_office_closed_changed") == 1,
		"%s audit_office_opened and audit_office_closed_changed fire once (%s)" % [tag, r.events])
	for sig in ["ban_departed", "naila_departed", "curfew_started", "last_train_passed"]:
		_expect(r.events.count(sig) == 1, "%s %s still fires once" % [tag, sig])
	_expect(r.state.flag("audit_office_closed"), "%s audit_office_closed set at 23:30" % tag)
	_finish_run(tag, r)
	var e1 := EveningState.new()
	_expect(e1.evening_id == C.EVENING_1 and e1.wait_windows() == EveningState.WAIT_WINDOWS, "[windows e1] Evening 1 keeps 21:00/21:30/22:00")
	_expect(e1.ability_order().size() == 5 and not e1.abilities.has(C.ABILITY_AUDIT_TRAIL), "[windows e1] Evening 1 keeps 5 abilities")
	_expect(not e1.flags.has("has_prestamped_slip"), "[windows e1] Evening 1 has no E2 flags")
	# Sato's moves.
	tag = "[sato schedule]"
	r = _new_run()
	_expect(r.state.auditor_location() == "terrace" and _result(r.store.interact("npc_auditor")) == C.InteractionResult.MODAL, "%s terrace at 20:30" % tag)
	r.pick("npc_auditor", "leave")
	_expect(_result(r.store.interact("door_audit_office")) == C.InteractionResult.DECLINED, "%s office shut before 21:15" % tag)
	r.act("obj_wait_bench", ["wait"])
	r.act("obj_wait_bench", ["wait"])
	var moved := r.store.interact("npc_auditor")
	_expect(String(moved.get("reason", "")) == "e2.toast.sato_moved", "%s gone from the terrace at 21:15" % tag)
	r.act("door_audit_office")
	_expect(_result(r.store.interact("npc_auditor")) == C.InteractionResult.MODAL, "%s behind the glass in the office" % tag)
	r.pick("npc_auditor", "leave")
	_finish_run(tag, r)


func _check_audit_close_indoor_exit() -> void:
	var tag := "[23:30 exit]"
	var r := _new_run()
	r.act("npc_auditor", ["leave"])
	r.act("door_safehouse")
	r.act("obj_safehouse_rest", ["wait"])  # 21:00
	r.act("obj_safehouse_rest", ["wait"])  # 21:15
	r.act("obj_safehouse_rest", ["wait"])  # 21:30
	r.act("obj_safehouse_rest", ["wait"])  # 22:00
	r.act("obj_safehouse_research", [C.ABILITY_AUDIT_TRAIL])  # 22:20
	r.act("obj_safehouse_research", [C.ABILITY_STEADY_VOICE])  # 22:40
	r.act("door_to_street")  # 22:45
	r.act("clue_cafe_receipt", ["close"])  # 22:50
	r.act("clue_van_manifest", ["close"])  # 22:55
	r.act("clue_gate_scanner", ["close"])  # 23:00
	r.act("clue_clinic_notice", ["close"])  # 23:05
	r.act("door_audit_office")  # 23:15
	_expect(r.clock() == "23:15" and r.state.current_scene == C.SCENE_AUDIT_OFFICE, "%s inside the office at 23:15 (%s)" % [tag, r.clock()])
	r.act("obj_audit_intercom", ["buzz"])  # 23:20
	r.act("obj_audit_ledger", ["read"])  # 23:30 (Audit Trail: 10 min)
	_expect(r.clock() == "23:30" and r.state.flag("audit_office_closed"), "%s 23:30 passes while inside" % tag)
	r.pick("obj_audit_ledger", "leave")
	_expect(r.events.has("audit_office_closed_changed"), "%s audit_office_closed_changed emitted" % tag)
	_expect(String(r.store.interact("obj_stamp_safe").get("reason", "")) == "e2.toast.night_lock", "%s stamp safe locked for the night" % tag)
	_expect(String(r.store.interact("obj_audit_ledger").get("reason", "")) == "e2.toast.night_lock", "%s ledger locked for the night" % tag)
	_expect(String(r.store.interact("obj_audit_intercom").get("reason", "")) == "e2.toast.office_empty", "%s intercom: nobody to answer" % tag)
	_expect(String(r.store.interact("npc_auditor").get("reason", "")) == "e2.toast.sato_gone", "%s Sato gone" % tag)
	_expect(int(r.store.get_world_action_meta("door_audit_to_street")["time_cost_min"]) == 5, "%s street door still 5 min" % tag)
	var out := r.store.interact("door_audit_to_street")
	_expect(_result(out) == C.InteractionResult.TRANSITION and String(out["spawn"]) == C.SPAWN_STREET_FROM_AUDIT, "%s street door always works after 23:30" % tag)
	_expect(String(r.store.interact("door_audit_office").get("reason", "")) == "e2.toast.audit_closed", "%s office closed from the street" % tag)
	_finish_run(tag, r)


func _check_intercom_reset() -> void:
	var tag := "[intercom reset]"
	var r := _new_run()
	_opening(r, tag)
	r.act("door_audit_office")
	r.act("obj_audit_intercom", ["buzz"])
	_expect(r.state.flag("audit_intercom_tripped"), "%s tripped" % tag)
	_expect(String(r.store.interact("obj_audit_intercom").get("reason", "")) == "e2.toast.intercom_done", "%s second buzz declined" % tag)
	r.act("door_audit_to_street")
	_expect(not r.state.flag("audit_intercom_tripped"), "%s resets when leaving the office" % tag)
	r.act("door_audit_office")
	_expect(String(_choice(_view_of(r.open("obj_stamp_safe")), "take").get("stress_hint", "")) == "up", "%s safe is watched again" % tag)
	r.pick("obj_stamp_safe", "leave")
	_finish_run(tag, r)


func _check_world_action_meta() -> void:
	var tag := "[world meta]"
	var r := _new_run({"ban_fate": "clean"})
	for id in E2_IDS:
		var meta := r.store.get_world_action_meta(id)
		var ok := meta.has("time_cost_min") and meta.has("stress_hint") and meta.has("boundary_warning") and meta.has("press")
		_expect(ok, "%s %s has the full meta" % [tag, id])
		var prompt := r.store.get_prompt(id)
		_expect(not String(prompt["label"]).is_empty() and String(prompt["label"]) != id, "%s %s has a label" % [tag, id])
	_expect(int(r.store.get_world_action_meta("lira")["time_cost_min"]) == 15, "%s first talk 15 min" % tag)
	_expect(int(r.store.get_world_action_meta("clue_van_manifest")["time_cost_min"]) == 5, "%s clue 5 min" % tag)
	_expect(int(r.store.get_world_action_meta("obj_stamp_safe")["time_cost_min"]) == 0, "%s other-room target costs nothing" % tag)
	# Boundary warnings at each E2 mark.
	r.act("obj_wait_bench", ["wait"])  # 21:00
	_expect(String(r.store.get_world_action_meta("lira")["boundary_warning"]) == "21:15", "%s 21:00 + 15 min warns 21:15" % tag)
	r.act("lira", ["leave"])  # 21:15
	_expect(int(r.store.get_world_action_meta("door_audit_office")["time_cost_min"]) == 15
		and String(r.store.get_world_action_meta("door_audit_office")["stress_hint"]) == "up", "%s blind entry 15 min, tension up" % tag)
	r.act("ban", ["leave"])  # 21:30 (Ban met before 21:30)
	_expect(r.clock() == "21:30", "%s at 21:30" % tag)
	_expect(int(r.store.get_world_action_meta("door_audit_office")["time_cost_min"]) == 10
		and String(r.store.get_world_action_meta("door_audit_office")["stress_hint"]) == "", "%s Ban's schedule: entry 10 min, no tension" % tag)
	r.act("clue_van_manifest", ["close"])  # 21:35
	r.act("clue_gate_scanner", ["close"])  # 21:40
	r.act("clue_cafe_receipt", ["close"])  # 21:45
	r.act("clue_clinic_notice", ["close"])  # 21:50
	_expect(String(r.store.get_world_action_meta("door_audit_office")["boundary_warning"]) == "22:00", "%s 21:50 + 10 min warns 22:00" % tag)
	r.act("door_audit_office")  # 22:00
	var intercom := r.store.get_world_action_meta("obj_audit_intercom")
	_expect(int(intercom["time_cost_min"]) == 5 and String(intercom["stress_hint"]) == "up" and String(intercom["press"]) == "modal",
		"%s blind intercom: 5 min, tension up" % tag)
	var safe := r.store.get_world_action_meta("obj_stamp_safe")
	_expect(int(safe["time_cost_min"]) == 10 and String(safe["stress_hint"]) == "up", "%s watched safe: 10 min Calm, tension up" % tag)
	_expect(String(r.store.get_world_action_meta("door_audit_to_street")["press"]) == "transition", "%s exit is a transition" % tag)
	_finish_run(tag, r)
	tag = "[world meta late]"
	r = _new_run()
	r.act("npc_auditor", ["leave"])
	r.act("door_safehouse")
	for _i in 4:
		r.act("obj_safehouse_rest", ["wait"])  # 22:00
	r.act("obj_safehouse_research", [C.ABILITY_AUDIT_TRAIL])  # 22:20
	r.act("obj_safehouse_research", [C.ABILITY_STEADY_VOICE])  # 22:40
	r.act("door_to_street")  # 22:45
	r.act("clue_cafe_receipt", ["close"])
	r.act("clue_van_manifest", ["close"])
	r.act("clue_gate_scanner", ["close"])
	r.act("clue_clinic_notice", ["close"])  # 23:05
	r.act("door_audit_office")  # 23:15
	r.act("obj_audit_intercom", ["buzz"])  # 23:20
	r.act("obj_stamp_safe", ["take"])  # 23:30? 10 min -> 23:30
	_expect(r.clock() == "23:30", "%s at 23:30 (%s)" % [tag, r.clock()])
	r.act("door_audit_to_street")  # 23:35
	r.act("obj_vending_coffee", ["drink"])  # 23:45
	r.act("door_safehouse")  # 23:50
	_expect(String(r.store.get_world_action_meta("obj_safehouse_rest")["boundary_warning"]) == "", "%s waiting up to 24:00 arrives in time" % tag)
	_expect(String(r.state.preview(15)["boundary_warning"]) == "24:00", "%s crossing midnight warns 24:00" % tag)
	_finish_run(tag, r)
	var early := _new_run()
	early.act("obj_wait_bench", ["wait"])  # 21:00
	early.act("obj_wait_bench", ["wait"])  # 21:15
	early.act("clue_cafe_receipt", ["close"])  # 21:20
	_expect(String(early.store.get_world_action_meta("lira")["boundary_warning"]) == "21:30", "[world meta] 21:20 + 15 min warns 21:30")
	_finish_run("[world meta]", early)
	var close := _new_run()
	close.act("npc_auditor", ["leave"])
	close.act("door_safehouse")
	for _i in 4:
		close.act("obj_safehouse_rest", ["wait"])
	close.act("obj_safehouse_research", [C.ABILITY_AUDIT_TRAIL])
	close.act("obj_safehouse_research", [C.ABILITY_STEADY_VOICE])
	close.act("door_to_street")
	close.act("clue_cafe_receipt", ["close"])
	close.act("clue_van_manifest", ["close"])
	close.act("clue_gate_scanner", ["close"])
	close.act("clue_clinic_notice", ["close"])
	close.act("door_audit_office")  # 23:15
	close.act("obj_audit_intercom", ["buzz"])  # 23:20
	_expect(String(close.store.get_world_action_meta("obj_stamp_safe")["boundary_warning"]) == "23:30", "[world meta] 23:20 + 10 min warns 23:30")
	_finish_run("[world meta]", close)


# --- Curiosity Map & Phone ----------------------------------------------------------------------------

func _check_curiosity_and_phone() -> void:
	var tag := "[curiosity]"
	for lang: String in ["en", "uk"]:
		var r := _new_run({}, lang)
		var map := r.store.get_curiosity_map()
		_expect(map.size() == 3, "%s[%s] 3 rows" % [tag, lang])
		for row: Dictionary in map:
			_expect(not bool(row["resolved"]) and String(row["marker"]) == "?", "%s[%s] %s starts open" % [tag, lang, row["id"]])
		_opening(r, tag)
		_take_slip(r, tag)
		map = r.store.get_curiosity_map()
		_expect(bool(map[0]["resolved"]) and String(map[0]["marker"]) == "✓" and not bool(map[1]["resolved"]), "%s[%s] slip resolves Slot 2 signer" % [tag, lang])
		if lang == "en":
			_expect(String(map[0]["text"]) == "Kenji Sato · pre-stamped 23:55", "%s Slot 2 row text (%s)" % [tag, map[0]["text"]])
		r.act("door_audit_office")
		r.act("obj_audit_intercom", ["buzz"])
		r.act("obj_audit_ledger", ["read"])
		map = r.store.get_curiosity_map()
		_expect(bool(map[1]["resolved"]) and not bool(map[2]["resolved"]), "%s[%s] ledger resolves Crate 09 contents" % [tag, lang])
		r.pick("obj_audit_ledger", "trace")
		map = r.store.get_curiosity_map()
		_expect(bool(map[2]["resolved"]), "%s[%s] AUD-07 resolves the personal batch" % [tag, lang])
		if lang == "en":
			_expect(String(map[1]["text"]) == "Erased patient’s file · 24:00" and String(map[2]["text"]) == "Batch AUD-07 · 14 months ago",
				"%s resolved row texts" % tag)
		for row: Dictionary in map:
			var text := String(row["text"])
			_expect(text.length() <= Evening2Store.CURIOSITY_MAX_CHARS and not text.contains("\n"), "%s[%s] %s single clipped line (%d)" % [tag, lang, row["id"], text.length()])
		var phone := r.store.get_phone_snapshot()
		_expect(String(phone["layout"]) == "curiosity" and int(phone["evening_id"]) == 2, "%s[%s] Phone layout = curiosity" % [tag, lang])
		_expect((phone["contacts"] as Array).size() == 3, "%s[%s] 3 contacts (Lira, Ban, Sato)" % [tag, lang])
		var ids: Array[String] = []
		for c: Dictionary in phone["contacts"]:
			ids.append(String(c["id"]))
		_expect(ids == ["lira", "ban", "npc_auditor"], "%s[%s] contact order %s" % [tag, lang, ids])
		_expect((phone["abilities"] as Array).size() == 6, "%s[%s] 6 abilities" % [tag, lang])
		_expect((phone["timetable"] as Array).size() == 6, "%s[%s] 6 timetable rows" % [tag, lang])
		_expect(not bool((phone["trace"] as Dictionary)["visible"]), "%s[%s] no trace row in Evening 2" % [tag, lang])
		_expect(int(phone["curiosity_resolved"]) == 3, "%s[%s] 3/3 resolved" % [tag, lang])
		_audit_runtime_text(JSON.stringify(phone), "%s[%s] phone" % [tag, lang], [])
		var bad: Array[String] = []
		for field in ["title", "status", "tier_label"]:
			_audit_runtime_text(String(phone[field]), field, bad)
		for c: Dictionary in phone["contacts"]:
			_audit_runtime_text(String(c["state"]), "contact", bad)
		for row: Dictionary in phone["timetable"]:
			_audit_runtime_text(String(row["text"]), "timetable", bad)
		for row: Dictionary in phone["logs"]:
			_audit_runtime_text(String(row["text"]), "log", bad)
		_expect(bad.is_empty(), "%s[%s] Phone text clean %s" % [tag, lang, bad])
		_finish_run(tag, r)


# --- CampaignStore -----------------------------------------------------------------------------------

func _e1_success_state(fate: String, copied: bool, abilities: Array[String]) -> EveningState:
	var s := EveningState.new()
	if fate != "clean":
		s.set_flag("signed_in_as_ban", true)
	if fate == "traced":
		s.set_flag("ban_trace_recorded", true)
	s.set_flag("cold_iron_copied", copied)
	for a in abilities:
		s.learn_ability(a)
	s.set_flag("has_clinic_receipt", true)
	s.complete_reconciliation()
	return s


func _check_campaign_store() -> void:
	var tag := "[campaign]"
	_expect(CampaignStore.path_from_cmdline() == _campaign_path or SaveStore.cmdline_override().is_empty(),
		"%s --campaign-path read from the command line" % tag)
	var store := CampaignStore.new(_campaign_path)
	store.delete_file()
	var defaults := store.get_evening2_carryover()
	_expect(not bool(defaults["evening1_completed"]) and String(defaults["ban_fate"]) == "clean" and bool(defaults["cold_iron_copied"])
		and (defaults["researched_abilities"] as Array).is_empty(), "%s canonical defaults without Evening 1" % tag)
	var lost := EveningState.new()
	lost.spend(C.TIME_MIDNIGHT - lost.clock_minutes)
	_expect(not store.record_evening1_success(lost), "%s a Midnight ending is not recorded" % tag)
	var e2_state := EveningState.new()
	e2_state.configure_evening(C.EVENING_2)
	_expect(not store.record_evening1_success(e2_state), "%s an Evening 2 state is not recorded" % tag)
	var abilities: Array[String] = [C.ABILITY_STEADY_VOICE]
	var win := _e1_success_state("logged", false, abilities)
	_expect(win.active_ending == C.ENDING_SUCCESS and win.ban_fate() == "logged", "%s E1 success state (logged)" % tag)
	_expect(store.record_evening1_success(win), "%s first Evening 1 Success recorded" % tag)
	var none: Array[String] = []
	var second := _e1_success_state("traced", true, none)
	_expect(not store.record_evening1_success(second), "%s a finished night is permanent: second Success ignored" % tag)
	var reloaded := CampaignStore.new(_campaign_path)
	var carry := reloaded.get_evening2_carryover()
	_expect(bool(carry["evening1_completed"]) and String(carry["ban_fate"]) == "logged" and not bool(carry["cold_iron_copied"]),
		"%s carryover persisted: logged, no Cold Iron copy" % tag)
	_expect((carry["researched_abilities"] as Array) == [C.ABILITY_STEADY_VOICE] and int(carry["campaign_revision"]) == 1,
		"%s researched abilities + revision 1" % tag)
	_expect(reloaded.last_evening == C.EVENING_1, "%s last_evening defaults to 1" % tag)
	reloaded.set_last_evening(C.EVENING_2)
	_expect(CampaignStore.new(_campaign_path).last_evening == C.EVENING_2, "%s last_evening = 2 persists for relaunch" % tag)
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(_campaign_path))
	var keys := (parsed as Dictionary).keys() if parsed is Dictionary else []
	keys.sort()
	var expected := ["ban_fate", "campaign_revision", "cold_iron_copied", "evening1_completed", "format", "last_evening", "researched_abilities"]
	_expect(keys == expected, "%s file schema %s" % [tag, keys])
	# The carryover drives a real Evening 2 New Game.
	var r := _new_run(carry)
	_expect(r.state.ban_fate() == "logged" and r.state.has_ability(C.ABILITY_STEADY_VOICE) and not r.state.carryover_cold_iron_copied
		and r.state.campaign_revision == 1, "%s Evening 2 starts from the campaign carryover" % tag)
	_expect(int(r.save.departure.get("campaign_revision", -1)) == 1, "%s departure snapshot stamps campaign_revision" % tag)
	_finish_run(tag, r)
	# Evening 1 Success card gains action #3 only when the campaign is on.
	var plain := DialogueStore.new(_e1_success_state("clean", true, none))
	var ids: Array[String] = []
	for a: Dictionary in plain.get_ending_view()["actions"]:
		ids.append(String(a["id"]))
	_expect(ids == ["new_game", "stay"], "%s isolated E1 Success keeps 2 actions (%s)" % [tag, ids])
	_expect(not plain.get_all_copy().has("campaign.action.evening2"), "%s isolated E1 copy table unchanged" % tag)
	var campaign := DialogueStore.new(_e1_success_state("clean", true, none))
	campaign.campaign_enabled = true
	ids = []
	var texts: Array[String] = []
	for a: Dictionary in campaign.get_ending_view()["actions"]:
		ids.append(String(a["id"]))
		texts.append(String(a["text"]))
	_expect(ids == ["new_game", "stay", "evening2"], "%s campaign E1 Success adds Continue to Evening 2 (%s)" % [tag, ids])
	_expect(texts[2] == "Далі: Вечір 2", "%s UK Continue label (%s)" % [tag, texts[2]])
	var midnight := DialogueStore.new()
	midnight.campaign_enabled = true
	midnight.state.spend(C.TIME_MIDNIGHT - midnight.state.clock_minutes)
	ids = []
	for a: Dictionary in midnight.get_ending_view()["actions"]:
		ids.append(String(a["id"]))
	_expect(ids == ["restart", "new_game"], "%s non-success E1 endings unchanged" % tag)
	store.delete_file()


# --- Per-evening saves -----------------------------------------------------------------------------

func _check_save_isolation() -> void:
	var tag := "[saves]"
	_expect(C.default_save_path_for(1) == C.DEFAULT_SAVE_PATH and C.default_save_path_for(2) == C.DEFAULT_SAVE_PATH_E2, "%s default slots differ" % tag)
	var override := SaveStore.cmdline_override()
	if not override.is_empty():
		_expect(SaveStore.path_from_cmdline(1) == override, "%s E1 uses --save-path verbatim" % tag)
		_expect(SaveStore.path_from_cmdline(2) == SaveStore.evening2_sibling(override) and SaveStore.path_from_cmdline(2) != override,
			"%s E2 uses a sibling of --save-path (%s)" % [tag, SaveStore.path_from_cmdline(2)])
	_expect(SaveStore.evening2_sibling("/tmp/qa.json") == "/tmp/qa_evening2.json", "%s sibling naming" % tag)
	var e1_path := SaveStore.path_from_cmdline(1) if not override.is_empty() else "user://e2_1_qa_save.json"
	var e2_path := _save_path
	_expect(e1_path != e2_path, "%s E1 and E2 QA slots differ" % tag)
	# Evening 1 run with an autosave.
	var e1_state := EveningState.new()
	var e1_store := DialogueStore.new(e1_state)
	var e1_save := SaveStore.new(e1_path)
	e1_save.delete_file()
	e1_save.bind(e1_state, e1_store)
	e1_save.start_new_game(e1_state, e1_store)
	e1_store.interact("lira")
	e1_store.choose("lira", "accept")
	e1_store.choose("lira", "leave")
	var e1_clock := e1_state.clock_minutes
	_expect(e1_save.has_continue() and e1_save.departure_locked, "%s E1 autosave + departure written" % tag)
	var e1_bytes := FileAccess.get_file_as_string(e1_path)
	# Evening 2 run in its own slot.
	var r := Run.new(e2_path, {"ban_fate": "traced"})
	_opening(r, tag)
	var e2_clock := r.state.clock_minutes
	_expect(r.save.has_continue(), "%s E2 autosave written" % tag)
	_expect(FileAccess.get_file_as_string(e1_path) == e1_bytes, "%s E2 play never touches the E1 file" % tag)
	var e2_data: Variant = JSON.parse_string(FileAccess.get_file_as_string(e2_path))
	_expect(e2_data is Dictionary and int((e2_data as Dictionary)["evening_id"]) == 2, "%s E2 file stamps evening_id 2" % tag)
	var auto: Dictionary = (e2_data as Dictionary).get("autosave", {})
	_expect(int(auto.get("evening_id", 0)) == 2 and auto.has("campaign_revision") and int((auto["state"] as Dictionary)["evening_id"]) == 2,
		"%s E2 snapshot stamps evening_id and campaign_revision" % tag)
	var e1_data: Variant = JSON.parse_string(e1_bytes)
	_expect(int(((e1_data as Dictionary)["autosave"] as Dictionary)["evening_id"]) == 1, "%s E1 snapshot stamps evening_id 1" % tag)
	# Continue each evening from its own slot.
	var back1 := EveningState.new()
	var load1 := SaveStore.new(e1_path)
	_expect(load1.load_continue(back1) and back1.evening_id == 1 and back1.clock_minutes == e1_clock, "%s E1 Continue restores E1" % tag)
	var back2 := EveningState.new()
	var load2 := SaveStore.new(e2_path, C.EVENING_2)
	_expect(load2.load_continue(back2) and back2.evening_id == 2 and back2.clock_minutes == e2_clock and back2.carryover_ban_fate == "traced",
		"%s E2 Continue restores E2 with its carryover" % tag)
	_expect(back2.flag("sato_terrace_met") and back2.has_ability(C.ABILITY_READ_PEOPLE) and back2.abilities.has(C.ABILITY_AUDIT_TRAIL),
		"%s E2 flags and abilities survive the round trip" % tag)
	# Restart keeps Evening 2 and the learned rules.
	_expect(r.save.restart(r.state, r.store) and r.state.evening_id == 2 and r.state.knows("audit_intercom"),
		"%s E2 Restart stays in Evening 2 and keeps learned rules" % tag)
	# A wrong-evening file is never adopted.
	var cross := SaveStore.new(e1_path, C.EVENING_2)
	_expect(not cross.load_file() and not cross.has_continue(), "%s E2 store refuses the E1 file" % tag)
	# Legacy E1 save (no evening_id anywhere) migrates as Evening 1.
	var legacy_state := EveningState.new()
	legacy_state.spend(15)
	var legacy_snapshot := {"state": legacy_state.to_dict()}
	(legacy_snapshot["state"] as Dictionary).erase("evening_id")
	var legacy := FileAccess.open(e1_path, FileAccess.WRITE)
	legacy.store_string(JSON.stringify({"format": 1, "departure": legacy_snapshot, "departure_locked": true, "autosave": legacy_snapshot}))
	legacy.close()
	var migrated := EveningState.new()
	migrated.configure_evening(C.EVENING_2)
	_expect(SaveStore.new(e1_path).load_continue(migrated) and migrated.evening_id == 1 and migrated.clock_minutes == C.TIME_START + 15,
		"%s legacy save without evening_id loads as Evening 1" % tag)
	_expect(not SaveStore.new(e1_path, C.EVENING_2).has_continue(), "%s legacy E1 save never feeds Evening 2" % tag)
	e1_save.unbind()
	e1_save.delete_file()
	_finish_run(tag, r)


func _check_e1_untouched() -> void:
	var tag := "[e1 intact]"
	var e1 := DialogueStore.new()
	var table := e1.get_all_copy()
	var leaked := 0
	for key: String in table:
		if key.begins_with("e2.") or key.begins_with("recon2."):
			leaked += 1
	_expect(leaked == 0, "%s E1 copy table has no E2 keys" % tag)
	var e2 := Evening2Store.new()
	var e2_table := e2.get_all_copy()
	var drift: Array[String] = []
	for key: String in table:
		if not e2_table.has(key) or String(e2_table[key][0]) != String(table[key][0]) or String(e2_table[key][1]) != String(table[key][1]):
			drift.append(key)
	_expect(drift.is_empty(), "%s E1 strings identical inside Evening2Store %s" % [tag, drift.slice(0, 4)])
	e1.set_language("en")
	_expect(e1.t("hud.warn.2400") == "Ledger closes at 24:00" and e1.get_label("npc_auditor") == "npc_auditor", "%s E1 lookups unchanged" % tag)
	var e1_recon := ReconciliationStore.new(e1.state)
	_expect(e1_recon.case_id() == 1 and e1_recon.chrome_key("title") == "recon.title" and ReconciliationStore.feedback_key("paired_1") == "recon.fb.paired_1",
		"%s E1 board stays Case 01" % tag)
	var start_logs := e2.phone_logs.size()
	_expect(start_logs == 3, "%s Evening 2 opens with registry, canon start line and the night-two line (%d)" % [tag, start_logs])


func _check_views_metadata() -> void:
	var tag := "[views]"
	var bad: Array[String] = []
	var missing: Array[String] = []
	for view: Dictionary in _all_views:
		for line: Variant in view.get("lines", []):
			_audit_runtime_text(String(line), String(view.get("id", "?")), bad)
		_audit_runtime_text(String(view.get("gesture", "")), String(view.get("id", "?")), bad)
		_audit_runtime_text(String(view.get("speaker", "")), String(view.get("id", "?")), bad)
		_audit_runtime_text(String(view.get("role", "")), String(view.get("id", "?")), bad)
		for c: Dictionary in view.get("choices", []):
			_audit_runtime_text(String(c.get("text", "")), String(view.get("id", "?")), bad)
			for field in ["time_cost_min", "stress_hint", "boundary_warning", "tag_label", "tag_kind", "tag_lit", "used"]:
				if not c.has(field):
					missing.append("%s.%s.%s" % [view.get("id", "?"), c.get("id", "?"), field])
	_expect(_all_views.size() > 150, "%s audited %d E2 views" % [tag, _all_views.size()])
	_expect(bad.is_empty(), "%s every view: zero kanji, zero raw Paranoia, no stray keys %s" % [tag, bad.slice(0, 6)])
	_expect(missing.is_empty(), "%s every choice carries cost/stress/boundary metadata %s" % [tag, missing.slice(0, 6)])


func _audit_runtime_text(text: String, where: String, bad: Array[String]) -> void:
	if _has_cjk(text):
		bad.append("CJK in %s" % where)
	if _has_raw_paranoia(text):
		bad.append("raw Paranoia number in %s: %s" % [where, text])
	if text.contains("{") or text.contains("}"):
		bad.append("unformatted placeholder in %s: %s" % [where, text])
	if text.begins_with("e2.") or text.begins_with("recon2.") or text.contains(" e2."):
		bad.append("raw key in %s: %s" % [where, text])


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
	var tag := "[copy e2]"
	var store := Evening2Store.new()
	var keys := store.get_e2_copy_keys()
	var table := store.get_all_copy()
	var bad: Array[String] = []
	var male_guard := RegEx.create_from_string("(?i)охоронець|охоронця|охоронцем|охоронцю")
	for key in keys:
		var pair: Array = table[key]
		for text: String in [String(pair[0]), String(pair[1])]:
			if text.strip_edges().is_empty():
				bad.append("empty %s" % key)
			if _has_cjk(text):
				bad.append("CJK %s" % key)
			if _has_raw_paranoia(text):
				bad.append("raw Paranoia %s" % key)
			if text.contains("%"):
				bad.append("percent %s" % key)
			var lower := text.to_lower()
			if lower.contains("george") or lower.contains("джордж"):
				bad.append("george %s" % key)
			if lower.contains("morita") or lower.contains("моріта"):
				bad.append("culprit name %s" % key)
			if male_guard.search(text) != null:
				bad.append("male guard form %s" % key)
	_expect(keys.size() > 200, "%s %d E2-only keys" % [tag, keys.size()])
	_expect(bad.is_empty(), "%s zero kanji, zero raw Paranoia numbers, no culprit name, female guard only %s" % [tag, bad.slice(0, 6)])
	var path := ProjectSettings.globalize_path(MANIFEST_PATH).simplify_path()
	_expect(store.export_copy_manifest(path) == OK, "%s copy_manifest.json exported" % tag)
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	_expect(parsed is Dictionary, "%s manifest parses as JSON" % tag)
	if not parsed is Dictionary:
		return
	var entries: Array = (parsed as Dictionary).get("entries", [])
	_expect(entries.size() == keys.size() and int(parsed["count"]) == keys.size(), "%s manifest lists every E2 key (%d)" % [tag, entries.size()])
	var problems: Array[String] = []
	var seen := {}
	var registers := {}
	for entry: Dictionary in entries:
		for field in ["key", "en", "uk", "speaker", "register", "max_chars", "locked_canon"]:
			if not entry.has(field):
				problems.append("%s missing %s" % [entry.get("key", "?"), field])
		var key := String(entry.get("key", ""))
		if seen.has(key):
			problems.append("duplicate %s" % key)
		seen[key] = true
		if not (key.begins_with("e2.") or key.begins_with("recon2.") or key.begins_with("campaign.")):
			problems.append("non-E2 key %s" % key)
		var register := String(entry.get("register", ""))
		if not ["ти", "ви", "none"].has(register):
			problems.append("register %s" % key)
		registers[register] = int(registers.get(register, 0)) + 1
		var limit := int(entry.get("max_chars", 0))
		if String(entry.get("en", "")).length() > limit or String(entry.get("uk", "")).length() > limit:
			problems.append("%s over %d chars" % [key, limit])
		if table.has(key) and (String(table[key][0]) != String(entry["en"]) or String(table[key][1]) != String(entry["uk"])):
			problems.append("text drift %s" % key)
		if key.begins_with("e2.sato.") and not key.contains(".choice.") and not key.ends_with(".gesture") and register != "ви":
			problems.append("Sato not ви %s" % key)
		if key.begins_with("e2.guard.") and key.contains(".say") and register != "ви":
			problems.append("guard not ви %s" % key)
	_expect(problems.is_empty(), "%s manifest rows valid %s" % [tag, problems.slice(0, 6)])
	print("-- %s manifest %s: %d keys, registers %s" % [tag, path, entries.size(), registers])
