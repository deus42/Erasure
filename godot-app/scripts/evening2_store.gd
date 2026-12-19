class_name Evening2Store
extends DialogueStore
## Case 02 (Two Signatures) dialogue, encounters, Curiosity Map, Phone and
## ending copy for Evening 2 (Slice E2 spec v2).
##
## Rules on top of DialogueStore:
## - The EveningState runs with `evening_id == 2` (configured here when the
##   caller passes none or an Evening 1 state).
## - Copy lives under `e2.*` (dialogue, world, UI) and `recon2.*` (Case 02
##   board). `t(key)` reads `e2.<key>` first, so shared UI keys (HUD warnings,
##   timetable, tier logs) pick up their Evening 2 wording while Evening 1 copy
##   stays untouched. `output/e2-1/copy_manifest.json` lists the E2-only keys.
## - Kenji Sato (`npc_auditor`) moves: Kissa 08 terrace 20:30–21:15, Audit
##   Office 21:15–23:30, gone from 23:30 (safe and ledger lock; the street door
##   always works).
## - The female Gate Guard (`Охоронниця`) handles the gate and every Capture.
## - Two climax paths: Path A turns Sato (15 min) with the pre-stamped slip,
##   Crate 09 inspected and Steady Voice (Calm) or Audit Trail; Path B is the
##   Case 02 Reconciliation board in the safehouse (ReconciliationStore).

const PORTRAIT_AUDITOR := "res://assets/portraits/contact_auditor.png"
const PORTRAIT_RELIEF_COURIER := ""

const NPC_IDS_E2: Array[String] = [
	"lira", "ban", "npc_naila", "npc_guard", "npc_storekeeper", "npc_auditor", "npc_relief_courier",
]
const DOOR_IDS_E2: Array[String] = [
	"door_safehouse",
	"door_emergency_exit",
	"door_to_street_gate",
	"door_to_street_hatch",
	"door_to_street",
	"door_audit_office",
	"door_audit_to_street",
]
## Approaching any of these before accepting Lira's job is the departure.
const DEPARTURE_IDS_E2: Array[String] = [
	"ban", "npc_relief_courier", "npc_naila", "npc_guard", "npc_auditor",
	"obj_cam_terminal", "obj_service_hatch", "door_audit_office",
]
## Scene of every Evening 2 interactable. `npc_auditor` moves (see _scene_of).
const SCENE_OF_E2 := {
	"lira": C.SCENE_STREET,
	"ban": C.SCENE_STREET,
	"npc_relief_courier": C.SCENE_STREET,
	"npc_naila": C.SCENE_STREET,
	"npc_guard": C.SCENE_STREET,
	"npc_auditor": C.SCENE_STREET,
	"clue_cafe_receipt": C.SCENE_STREET,
	"clue_clinic_notice": C.SCENE_STREET,
	"clue_van_manifest": C.SCENE_STREET,
	"clue_gate_scanner": C.SCENE_STREET,
	"obj_cam_terminal": C.SCENE_STREET,
	"obj_service_hatch": C.SCENE_STREET,
	"door_safehouse": C.SCENE_STREET,
	"door_audit_office": C.SCENE_STREET,
	"obj_vending_coffee": C.SCENE_STREET,
	"obj_wait_bench": C.SCENE_STREET,
	"npc_storekeeper": C.SCENE_WAREHOUSE,
	"obj_cooler_lot041": C.SCENE_WAREHOUSE,
	"obj_crate_09": C.SCENE_WAREHOUSE,
	"obj_breaker_panel": C.SCENE_WAREHOUSE,
	"obj_cold_iron_desk": C.SCENE_WAREHOUSE,
	"door_emergency_exit": C.SCENE_WAREHOUSE,
	"door_to_street_gate": C.SCENE_WAREHOUSE,
	"door_to_street_hatch": C.SCENE_WAREHOUSE,
	"obj_audit_intercom": C.SCENE_AUDIT_OFFICE,
	"obj_stamp_safe": C.SCENE_AUDIT_OFFICE,
	"obj_audit_ledger": C.SCENE_AUDIT_OFFICE,
	"door_audit_to_street": C.SCENE_AUDIT_OFFICE,
	"obj_safehouse_rest": C.SCENE_SAFEHOUSE,
	"obj_safehouse_research": C.SCENE_SAFEHOUSE,
	"obj_safehouse_reconcile": C.SCENE_SAFEHOUSE,
	"door_to_street": C.SCENE_SAFEHOUSE,
}

# Evening 2 action costs (spec v2 §2). Minutes are on screen; Paranoia never is.
const MINUTES_AUDIT_ENTRY := 10
const MINUTES_AUDIT_ENTRY_BLIND := 15
const PARANOIA_AUDIT_ENTRY_BLIND := 15
const MINUTES_AUDIT_EXIT := 5
const MINUTES_INTERCOM := 5
const PARANOIA_INTERCOM_BLIND := 10
const AUDIT_MINUTES_BY_TIER := [10, 15, 20, 20]
const MINUTES_CRATE_09 := 10
const MINUTES_AUD07 := 5
const MINUTES_CONFRONT_SATO := 15
const PARANOIA_CONFRONT_FAILED := 20
# enc_audit_confrontation and the Evening 2 warehouse confrontation.
const MINUTES_E2_STEADY := 5
const PARANOIA_E2_STEADY := 15
const MINUTES_E2_BLEND := 5
const MINUTES_E2_BREAK := 10
const PARANOIA_E2_BREAK := 30

const ENC_AUDIT := "enc_audit_confrontation"

## Curiosity Map rows, in Phone order: id -> the flag that resolves it.
const CURIOSITY_ROWS: Array[Dictionary] = [
	{"id": "slot2_signer", "flag": "has_prestamped_slip"},
	{"id": "crate09_contents", "flag": "inspected_audit_ledger"},
	{"id": "personal_batch", "flag": "aud07_discovered"},
]
const CURIOSITY_MAX_CHARS := 40
const PHONE_CONTACTS_MAX := 3


func _init(evening_state: EveningState = null, carryover: Dictionary = {}) -> void:
	super(_prepare_state(evening_state, carryover))
	state.audit_office_opened.connect(_on_audit_office_opened)


## Any state handed in runs Evening 2 rules; an Evening 2 state keeps its run.
static func _prepare_state(evening_state: EveningState, carryover: Dictionary) -> EveningState:
	var prepared := evening_state if evening_state != null else EveningState.new()
	if prepared.evening_id != C.EVENING_2:
		prepared.configure_evening(C.EVENING_2, carryover)
	return prepared


# --- Copy overlay -------------------------------------------------------------

## `e2.<key>` wins over `<key>`; `e2.*`, `recon2.*` and `campaign.*` resolve as is.
func _resolve(key: String) -> String:
	if key.begins_with("e2.") or key.begins_with("recon2.") or key.begins_with("campaign."):
		return key
	var overlay := "e2." + key
	return overlay if _copy.has(overlay) else key


func t(key: String, args: Dictionary = {}) -> String:
	return super.t(_resolve(key), args)


func has_copy(key: String) -> bool:
	return _copy.has(_resolve(key))


func _log_raw(tag: String, key: String, args_en: Dictionary, args_uk: Dictionary, time_text: String = "") -> void:
	super._log_raw(tag, _resolve(key), args_en, args_uk, time_text)


func _log_start() -> void:
	super._log_start()
	_log("LOG", "e2.log.night2")


func _build_copy() -> Dictionary:
	var copy := super._build_copy()
	copy.merge(CAMPAIGN_COPY, true)
	copy.merge(_copy_e2(), true)
	return copy


# --- World labels ---------------------------------------------------------------

func get_label(interact_id: String) -> String:
	var key := "label.%s" % interact_id
	return t(key) if has_copy(key) else interact_id


func get_kind(interact_id: String) -> String:
	if NPC_IDS_E2.has(interact_id):
		return "talk"
	if DOOR_IDS_E2.has(interact_id):
		return "door"
	if CLUE_IDS.has(interact_id) or interact_id == "obj_crate_09" or interact_id == "obj_audit_ledger":
		return "inspect"
	return "use"


func is_inspected(interact_id: String) -> bool:
	match interact_id:
		"npc_auditor":
			return state.flag("sato_terrace_met") or state.met.has("npc_auditor")
		"obj_crate_09":
			return state.flag("inspected_crate_09")
		"obj_audit_ledger":
			return state.flag("inspected_audit_ledger")
		"obj_stamp_safe":
			return state.flag("has_prestamped_slip")
	if NPC_IDS_E2.has(interact_id):
		return state.met.has(interact_id)
	return state.clues.has(interact_id)


## Where an interactable is right now. Sato is on the street until 21:15.
func _scene_of(interact_id: String) -> String:
	if interact_id == "npc_auditor":
		return C.SCENE_STREET if state.auditor_location() == "terrace" else C.SCENE_AUDIT_OFFICE
	return String(SCENE_OF_E2.get(interact_id, ""))


## What a single press on this target commits, as DialogueStore documents, plus
## "press": "talk" | "modal" | "transition". For a device that opens a menu
## first, the cost is its main action (so the hovered tag never undersells it).
## The office street door also names its own verb ("Exit"), which the hovered
## world tag prefers over the generic kind verb.
func get_world_action_meta(interact_id: String) -> Dictionary:
	if not SCENE_OF_E2.has(interact_id) or not _decline_reason(interact_id).is_empty():
		return {"time_cost_min": 0, "stress_hint": "", "boundary_warning": "", "press": ""}
	var cost := _press_cost(interact_id)
	var meta := state.preview(int(cost["minutes"]), int(cost["paranoia"]))
	meta["press"] = String(cost["press"])
	if bool(cost.get("risky", false)):
		meta["stress_hint"] = "up"
	if interact_id == C.ID_DOOR_AUDIT_TO_STREET:
		meta["verb"] = t("e2.verb.exit")
	return meta


func _press_cost(interact_id: String) -> Dictionary:
	var out := {"minutes": 0, "paranoia": 0, "press": "modal", "risky": false}
	if CLUE_IDS.has(interact_id):
		out["minutes"] = 0 if state.clues.has(interact_id) else MINUTES_PER_INSPECTION
		return out
	match interact_id:
		"lira", "ban", "npc_relief_courier", "npc_naila":
			out["press"] = "talk"
			out["minutes"] = 0 if state.met.has(interact_id) else MINUTES_PER_TALK
		"npc_auditor":
			out["press"] = "talk"
			if state.auditor_location() == "terrace":
				out["minutes"] = 0 if state.flag("sato_terrace_met") else MINUTES_PER_TALK
			elif _can_confront_sato():
				out["minutes"] = MINUTES_CONFRONT_SATO
				out["paranoia"] = 0 if _sato_turn_ready() else PARANOIA_CONFRONT_FAILED
		"npc_guard":
			out["press"] = "talk"
			if _guard_can_sign_in():
				out["minutes"] = MINUTES_GATE
				out["paranoia"] = state.camera_exposure_cost()
		"npc_storekeeper":
			out["press"] = "talk"
			out["risky"] = _intruder_at_risk()
		"door_audit_office":
			out["press"] = "transition"
			out["minutes"] = MINUTES_AUDIT_ENTRY if _audit_entry_prepared() else MINUTES_AUDIT_ENTRY_BLIND
			out["paranoia"] = 0 if _audit_entry_prepared() else PARANOIA_AUDIT_ENTRY_BLIND
		"door_audit_to_street":
			out["press"] = "transition"
			out["minutes"] = MINUTES_AUDIT_EXIT
		"door_safehouse", "door_to_street":
			out["press"] = "transition"
			out["minutes"] = MINUTES_DOOR
		"door_emergency_exit":
			out["press"] = "transition"
			out["minutes"] = MINUTES_EXIT
			out["paranoia"] = _emergency_paranoia()
		"door_to_street_gate", "door_to_street_hatch":
			out["press"] = "transition"
			out["minutes"] = MINUTES_EXIT
		"obj_audit_intercom":
			out["minutes"] = MINUTES_INTERCOM
			out["paranoia"] = 0 if _intercom_skilled() else PARANOIA_INTERCOM_BLIND
		"obj_stamp_safe":
			if not state.flag("has_prestamped_slip"):
				out["minutes"] = _audit_minutes()
				out["risky"] = not state.flag("audit_intercom_tripped")
		"obj_audit_ledger":
			if not state.flag("inspected_audit_ledger"):
				out["minutes"] = _audit_minutes()
			elif not state.flag("aud07_discovered"):
				out["minutes"] = MINUTES_AUD07
			out["risky"] = int(out["minutes"]) > 0 and not state.flag("audit_intercom_tripped")
		"obj_crate_09":
			out["minutes"] = 0 if state.flag("inspected_crate_09") else _crate_minutes()
		"obj_cam_terminal":
			if not state.flag("street_cameras_looped"):
				out["minutes"] = MINUTES_TERMINAL
				out["paranoia"] = (0 if _terminal_skilled() else PARANOIA_TERMINAL_LOOP_BLIND) + state.camera_exposure_cost()
		"obj_service_hatch":
			out["minutes"] = MINUTES_HATCH_CODE if state.knows("hatch_code") else MINUTES_HATCH_FORCE
			out["paranoia"] = PARANOIA_HATCH_CODE if state.knows("hatch_code") else PARANOIA_HATCH_FORCE
		"obj_vending_coffee":
			out["minutes"] = MINUTES_VENDING
			out["paranoia"] = PARANOIA_VENDING
		"obj_wait_bench", "obj_safehouse_rest":
			var window := state.next_wait_window()
			if window >= 0:
				out["minutes"] = window - state.clock_minutes
				out["paranoia"] = state.wait_paranoia_cost()
		"obj_safehouse_research":
			out["minutes"] = MINUTES_RESEARCH if not _researchable().is_empty() else 0
		"obj_safehouse_reconcile":
			out["minutes"] = ReconciliationStore.EXPOSE_MINUTES if state.case_ready else 0
		"obj_breaker_panel":
			if not state.flag("warehouse_breaker_tripped"):
				out["minutes"] = MINUTES_BREAKER
				out["paranoia"] = 0 if _breaker_skilled() else PARANOIA_BREAKER_BLIND
	return out


# --- Interactions -----------------------------------------------------------------

func interact(interact_id: String) -> Dictionary:
	if state.is_ended():
		return C.outcome(C.InteractionResult.DECLINED, {"reason": "ended", "toast_key": ""})
	if state.in_encounter:
		return C.outcome(C.InteractionResult.MODAL, {"view": _encounter_view(), "encounter": state.encounter_id})
	var reason := _decline_reason(interact_id)
	if not reason.is_empty():
		return C.outcome(C.InteractionResult.DECLINED, {"reason": reason, "toast_key": reason, "toast": _toast_text(reason)})
	if DEPARTURE_IDS_E2.has(interact_id):
		_mark_departure()
	return _finish(interact_id, _open(interact_id))


func _decline_reason(interact_id: String) -> String:
	if not SCENE_OF_E2.has(interact_id):
		push_warning("Evening2Store: unknown interactable '%s'" % interact_id)
		return "toast.unknown"
	if interact_id == "npc_auditor":
		var where := state.auditor_location()
		if where == "gone":
			return "e2.toast.sato_gone"
		if where == "office" and state.current_scene == C.SCENE_STREET:
			return "e2.toast.sato_moved"
	if _scene_of(interact_id) != state.current_scene:
		return "toast.not_here"
	match interact_id:
		"ban":
			if not state.is_ban_present():
				return "toast.ban_gone"
		"npc_relief_courier":
			if state.carryover_ban_fate != "traced":
				return "toast.not_here"
			if not state.is_relief_courier_present():
				return "e2.toast.courier_gone"
		"npc_naila":
			if not state.is_naila_present():
				return "toast.naila_gone"
		"obj_cam_terminal":
			if not state.is_service_open():
				return "toast.terminal_closed"
		"obj_service_hatch":
			if not state.is_service_open():
				return "toast.hatch_closed"
		"obj_vending_coffee":
			if state.flag("vending_used"):
				return "toast.coffee_done"
		"door_audit_office":
			if state.clock_minutes < C.TIME_AUDIT_OPEN:
				return "e2.toast.audit_not_open"
			if not state.is_audit_office_open():
				return "e2.toast.audit_closed"
		"obj_audit_intercom":
			if state.auditor_location() == "gone":
				return "e2.toast.office_empty"
			if state.flag("audit_intercom_tripped"):
				return "e2.toast.intercom_done"
		"obj_stamp_safe", "obj_audit_ledger":
			if state.flag("audit_office_closed"):
				return "e2.toast.night_lock"
		"door_to_street_gate":
			if state.warehouse_entry != "gate":
				return "toast.door_wrong"
		"door_to_street_hatch":
			if state.warehouse_entry != "hatch":
				return "toast.door_wrong"
	return ""


func _open(interact_id: String) -> Dictionary:
	if CLUE_IDS.has(interact_id):
		return _modal(_inspect_clue(interact_id))
	match interact_id:
		"lira":
			return _modal(_lira_open())
		"ban":
			return _modal(_ban_open())
		"npc_relief_courier":
			return _modal(_courier_open())
		"npc_naila":
			return _modal(_naila_open())
		"npc_guard":
			return _modal(_guard_view(true))
		"npc_auditor":
			return _modal(_sato_open())
		"door_audit_office":
			var prepared := _audit_entry_prepared()
			_log("LOG", "e2.log.audit_entry" if prepared else "e2.log.audit_entry_blind")
			return _transition(C.SCENE_AUDIT_OFFICE, C.SPAWN_AUDIT_ENTRY,
				MINUTES_AUDIT_ENTRY if prepared else MINUTES_AUDIT_ENTRY_BLIND,
				0 if prepared else PARANOIA_AUDIT_ENTRY_BLIND, "", "e2.toast.audit_entered")
		"door_audit_to_street":
			return _transition(C.SCENE_STREET, C.SPAWN_STREET_FROM_AUDIT, MINUTES_AUDIT_EXIT, 0)
		"obj_audit_intercom":
			return _modal(_intercom_view())
		"obj_stamp_safe":
			return _modal(_safe_view())
		"obj_audit_ledger":
			return _modal(_ledger_view())
		"npc_storekeeper":
			return _modal(_storekeeper_open())
		"obj_crate_09":
			return _modal(_crate_view())
		"obj_cooler_lot041":
			return _modal(_device_view("obj_cooler_lot041", ["e2.obj_cooler_lot041.line1"], [_choice("leave", t("choice.step_away"))]))
		"obj_cold_iron_desk":
			return _modal(_device_view("obj_cold_iron_desk", ["e2.obj_cold_iron_desk.line1"], [_choice("leave", t("choice.step_away"))]))
		"obj_safehouse_research":
			return _modal(_research_view())
		"obj_safehouse_reconcile":
			var panel := "reconciliation" if state.case_ready else ""
			return C.outcome(C.InteractionResult.MODAL, {"view": _reconcile_view(), "panel": panel})
	# Shared Evening 1 devices and doors: camera terminal, hatch, coffee, bench,
	# breaker, warehouse exits, safehouse doors and armchair.
	return super._open(interact_id)


func _choose(interact_id: String, choice_id: String) -> Dictionary:
	if CLUE_IDS.has(interact_id):
		return _close("")
	match interact_id:
		"lira":
			return _lira_choose(choice_id)
		"ban":
			return _ban_choose(choice_id)
		"npc_relief_courier", "npc_naila", "npc_storekeeper", "obj_cooler_lot041", "obj_cold_iron_desk":
			return _close("")
		"npc_guard":
			return _guard_choose(choice_id)
		"npc_auditor":
			return _sato_choose(choice_id)
		"obj_audit_intercom":
			return _intercom_choose(choice_id)
		"obj_stamp_safe":
			return _safe_choose(choice_id)
		"obj_audit_ledger":
			return _ledger_choose(choice_id)
		"obj_crate_09":
			return _crate_choose(choice_id)
		"obj_safehouse_research":
			return _research_choose(choice_id)
	return super._choose(interact_id, choice_id)


# --- Street clues (Night 2 contents) ---------------------------------------------

func _inspect_clue(clue_id: String) -> Dictionary:
	var lines: Array[String] = []
	for i in range(1, 4):
		var key := "e2.%s.line%d" % [clue_id, i]
		if _copy.has(key):
			lines.append(t(key))
	var gesture := ""
	if not state.clues.has(clue_id):
		state.clues.append(clue_id)
		_log("LOG", "e2.%s.log" % clue_id)
		clue_discovered.emit(clue_id)
		match clue_id:
			"clue_clinic_notice":
				state.set_flag("audit_notice_read", true)
				state.learn_rule("two_signature_rule")
			"clue_gate_scanner":
				state.facts["gate_window_2200"] = true
			"clue_van_manifest":
				state.facts["crate09_manifest"] = true
			"clue_cafe_receipt":
				state.facts["sato_terrace_hint"] = true
		state.spend(MINUTES_PER_INSPECTION)
	else:
		gesture = t("clue.already")
	return {
		"id": clue_id,
		"speaker": get_label(clue_id),
		"role": t("%s.role" % clue_id),
		"portrait_path": "",
		"gesture": gesture,
		"lines": lines,
		"choices": [_choice("close", t("choice.put_back"))],
		"kind": "inspect",
	}


# --- Lira -------------------------------------------------------------------------

func _lira_open() -> Dictionary:
	if not state.met.has("lira"):
		state.met["lira"] = true
		_log("LOG", "e2.log.lira_met")
		state.spend(MINUTES_PER_TALK)
		return _lira_view("e2.lira.first.gesture", ["e2.lira.first.say1", "e2.lira.first.say2"])
	var gesture_key := "e2.lira.doorway.gesture" if state.is_curfew() else "e2.lira.return.gesture"
	return _lira_view(gesture_key, [_lira_return_line()])


func _lira_return_line() -> String:
	if state.case_ready:
		return "e2.lira.return.ready"
	if state.flag("has_prestamped_slip"):
		return "e2.lira.return.slip"
	return "e2.lira.return.accepted" if case_accepted else "e2.lira.return.waiting"


func _lira_choose(choice_id: String) -> Dictionary:
	match choice_id:
		"read_people":
			if state.facts.has("lira2_stakes"):
				return _lira_view("", ["e2.lira.read.done"])
			var lit := state.is_ability_lit(C.ABILITY_READ_PEOPLE)
			state.facts["lira2_stakes"] = true
			_log("LOG", "e2.log.lira_stakes")
			state.spend(0 if lit else MINUTES_STAKES_WITHOUT_READ)
			return _lira_view("e2.lira.read.gesture" if lit else "e2.lira.stakes.gesture", ["e2.lira.read.say1"])
		"accept":
			if case_accepted:
				return _lira_view("", ["e2.lira.return.accepted"])
			state.set_flag("case_accepted", true)
			_log("CHECK", "e2.log.case_accepted")
			_changed()
			_mark_departure()
			return _lira_view("e2.lira.accept.gesture", ["e2.lira.accept.say1"])
	if state.case_ready:
		return _close("e2.toast.reconcile")
	return _close("e2.toast.lira_left" if case_accepted else "")


func _lira_view(gesture_key: String, line_keys: Array[String]) -> Dictionary:
	var choices: Array[Dictionary] = []
	if not case_accepted:
		var stakes_used := state.facts.has("lira2_stakes")
		var read_lit := state.is_ability_lit(C.ABILITY_READ_PEOPLE)
		var read := _choice("read_people", t("e2.lira.choice.read"), t("tag.read_people"), "ability", stakes_used,
			0 if read_lit or stakes_used else MINUTES_STAKES_WITHOUT_READ)
		read["tag_lit"] = read_lit and not stakes_used
		choices.append(read)
		choices.append(_choice("accept", t("e2.lira.choice.accept")))
	choices.append(_choice("leave", t("e2.lira.choice.going") if case_accepted else t("e2.lira.choice.later")))
	return _view("lira", PORTRAIT_LIRA, gesture_key, line_keys, choices)


# --- Ban (fate carried over from Evening 1) -----------------------------------------

func _ban_open() -> Dictionary:
	var traced := state.carryover_ban_fate == "traced"
	if not state.met.has("ban"):
		state.met["ban"] = true
		state.facts["ban2_talk"] = true
		state.spend(MINUTES_PER_TALK)
		if traced:
			_log("LOG", "e2.log.ban_traced")
			return _ban_view("e2.ban.traced.gesture", ["e2.ban.traced.say1", "e2.ban.traced.say2"])
		_set_ban_cooperated()
		_log("LOG", "e2.log.ban_met")
		var lines: Array[String] = ["e2.ban.first.say1"]
		if state.carryover_ban_fate == "logged":
			lines.append("e2.ban.logged.say1")
		else:
			lines.append("e2.ban.first.say2")
		return _ban_view("e2.ban.first.gesture", lines)
	return _ban_view("e2.ban.return.gesture", ["e2.ban.traced.return" if traced else "e2.ban.return.say1"])


func _set_ban_cooperated() -> void:
	if ban_cooperated:
		return
	state.set_flag("ban_cooperated", true)
	_log("CHECK", "e2.log.ban_schedule")


func _ban_choose(choice_id: String) -> Dictionary:
	if choice_id == "auditor":
		if state.facts.has("sato_routine"):
			return _ban_view("", ["e2.ban.return.say1"])
		state.facts["sato_routine"] = true
		_log("LOG", "e2.log.sato_routine")
		_changed()
		return _ban_view("e2.ban.auditor.gesture", ["e2.ban.auditor.say1"])
	return _close("e2.toast.ban_schedule" if ban_cooperated else "")


func _ban_view(gesture_key: String, line_keys: Array[String]) -> Dictionary:
	var choices: Array[Dictionary] = []
	if state.carryover_ban_fate != "traced":
		choices.append(_choice("auditor", t("e2.ban.choice.auditor"), "", "", state.facts.has("sato_routine")))
	choices.append(_choice("leave", t("e2.ban.choice.later")))
	var view := _view("ban", PORTRAIT_BAN, gesture_key, line_keys, choices)
	view["role"] = t("e2.ban.role_traced" if state.carryover_ban_fate == "traced" else "e2.ban.role_gate")
	return view


# --- Relief courier (only when Ban was traced) ----------------------------------------

func _courier_open() -> Dictionary:
	var choices: Array[Dictionary] = [_choice("leave", t("e2.courier.choice.later"))]
	if not state.met.has("npc_relief_courier"):
		state.met["npc_relief_courier"] = true
		state.facts["courier_two_signatures"] = true
		_log("LOG", "e2.log.courier_met")
		state.spend(MINUTES_PER_TALK)
		return _view("npc_relief_courier", PORTRAIT_RELIEF_COURIER, "e2.courier.first.gesture",
			["e2.courier.first.say1", "e2.courier.first.say2"], choices)
	return _view("npc_relief_courier", PORTRAIT_RELIEF_COURIER, "e2.courier.return.gesture", ["e2.courier.return.say1"], choices)


# --- Naila --------------------------------------------------------------------------

func _naila_open() -> Dictionary:
	var choices: Array[Dictionary] = [_choice("leave", t("e2.naila.choice.later"))]
	if not state.met.has("npc_naila"):
		state.met["npc_naila"] = true
		state.set_flag("naila_briefed", true)
		state.learn_rule("hatch_code")
		state.learn_rule("terminal_menu")
		state.learn_rule("audit_intercom")
		_log("LOG", "e2.log.naila_met")
		state.spend(MINUTES_PER_TALK)
		return _view("npc_naila", PORTRAIT_NAILA, "e2.naila.first.gesture", ["e2.naila.first.say1", "e2.naila.first.say2"], choices)
	return _view("npc_naila", PORTRAIT_NAILA, "e2.naila.return.gesture", ["e2.naila.return.say1"], choices)


# --- Gate guard (female, polite ви) ----------------------------------------------------

func _guard_can_sign_in() -> bool:
	return state.is_ban_gate_open() and ban_cooperated and state.carryover_ban_fate != "traced"


func _guard_view(opening: bool) -> Dictionary:
	var gesture_key := ""
	if opening:
		gesture_key = "e2.guard.return.gesture" if state.met.has("npc_guard") else "e2.guard.first.gesture"
		state.met["npc_guard"] = true
	var line_key := "e2.guard.window.say1"
	if state.is_curfew():
		line_key = "e2.guard.curfew.say1"
	elif state.clock_minutes >= C.TIME_BAN_CLOSE:
		line_key = "e2.guard.closed.say1"
	elif state.clock_minutes < C.TIME_GATE_OPEN:
		line_key = "e2.guard.early.say1"
	elif state.carryover_ban_fate == "traced":
		line_key = "e2.guard.traced.say1"
	elif not ban_cooperated:
		line_key = "e2.guard.noname.say1"
	elif state.carryover_ban_fate == "logged":
		line_key = "e2.guard.logged.say1"
	var choices: Array[Dictionary] = []
	if _guard_can_sign_in():
		choices.append(_choice("sign_in", t("e2.guard.choice.sign_in"), t("tag.ban_name"), "clue", false,
			MINUTES_GATE, state.camera_exposure_cost()))
	choices.append(_choice("leave", t("e2.guard.choice.leave")))
	return _view("npc_guard", PORTRAIT_GUARD, gesture_key, [line_key], choices)


func _guard_choose(choice_id: String) -> Dictionary:
	if choice_id != "sign_in":
		return _close("")
	if not _guard_can_sign_in():
		return _guard_view(false)
	var exposure := _camera_exposure()
	state.set_flag("signed_in_as_ban", true)
	_log("CHECK", "e2.log.gate_signin")
	return _transition(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_GATE, MINUTES_GATE, exposure, "gate", "toast.signed_in")


# --- Audit Office entry ----------------------------------------------------------------------

## Clean 10-minute entry: Ban (clean or logged) shared tonight's two-signature
## courier schedule, or Sato was read on the terrace. Otherwise 15 min, blind.
func _audit_entry_prepared() -> bool:
	var ban_briefed := state.carryover_ban_fate != "traced" and state.facts.has("ban2_talk")
	return ban_briefed or state.flag("sato_terrace_met")


# --- Kenji Sato (duty auditor, polite ви) -------------------------------------------------

## Path A requirements apart from the stress gate.
func _can_confront_sato() -> bool:
	return state.auditor_location() == "office" and state.flag("has_prestamped_slip") \
		and state.flag("inspected_crate_09") and not state.flag("sato_refused")


## Steady Voice lit (Calm) or Audit Trail held (hardened).
func _sato_turn_ready() -> bool:
	return state.is_ability_lit(C.ABILITY_STEADY_VOICE) or state.is_ability_lit(C.ABILITY_AUDIT_TRAIL)


func _sato_open() -> Dictionary:
	if state.auditor_location() == "terrace":
		if not state.flag("sato_terrace_met"):
			state.set_flag("sato_terrace_met", true)
			state.met["npc_auditor"] = true
			state.facts["sato_routine"] = true
			_log("LOG", "e2.log.sato_terrace")
			state.spend(MINUTES_PER_TALK)
			return _sato_terrace_view("e2.sato.terrace.gesture", ["e2.sato.terrace.say1", "e2.sato.terrace.say2"])
		return _sato_terrace_view("e2.sato.terrace.return.gesture", ["e2.sato.terrace.return.say1"])
	state.met["npc_auditor"] = true
	return _sato_office_view(true)


func _sato_terrace_view(gesture_key: String, line_keys: Array[String]) -> Dictionary:
	var used := state.facts.has("sato_doubt")
	var read_lit := state.is_ability_lit(C.ABILITY_READ_PEOPLE)
	var read := _choice("read_people", t("e2.sato.choice.read"), t("tag.read_people"), "ability", used,
		0 if read_lit or used else MINUTES_STAKES_WITHOUT_READ)
	read["tag_lit"] = read_lit and not used
	var choices: Array[Dictionary] = [read, _choice("leave", t("e2.sato.choice.leave"))]
	var view := _view("npc_auditor", PORTRAIT_AUDITOR, gesture_key, line_keys, choices)
	view["role"] = t("e2.npc_auditor.role_terrace")
	return view


func _sato_office_view(opening: bool) -> Dictionary:
	var line_key := "e2.sato.office.say1"
	if state.flag("sato_refused"):
		line_key = "e2.sato.office.refused"
	elif state.flag("audit_intercom_tripped"):
		line_key = "e2.sato.office.intercom"
	elif _can_confront_sato():
		line_key = "e2.sato.office.evidence"
	var choices: Array[Dictionary] = []
	if _can_confront_sato():
		var ready := _sato_turn_ready()
		var tag := ""
		if state.is_ability_lit(C.ABILITY_AUDIT_TRAIL):
			tag = t("tag.audit_trail")
		elif state.is_ability_lit(C.ABILITY_STEADY_VOICE):
			tag = t("tag.steady_voice")
		var confront := _choice("confront", t("e2.sato.choice.confront"), tag, "ability" if ready else "", false,
			MINUTES_CONFRONT_SATO, 0 if ready else PARANOIA_CONFRONT_FAILED)
		confront["tag_lit"] = ready
		choices.append(confront)
	choices.append(_choice("leave", t("e2.sato.choice.leave")))
	var gesture_key := "e2.sato.office.gesture" if opening else ""
	var view := _view("npc_auditor", PORTRAIT_AUDITOR, gesture_key, [line_key], choices)
	view["role"] = t("e2.npc_auditor.role_office")
	return view


func _sato_choose(choice_id: String) -> Dictionary:
	match choice_id:
		"read_people":
			if state.auditor_location() != "terrace" or state.facts.has("sato_doubt"):
				return _sato_terrace_view("", ["e2.sato.terrace.return.say1"])
			var lit := state.is_ability_lit(C.ABILITY_READ_PEOPLE)
			state.facts["sato_doubt"] = true
			_log("LOG", "e2.log.sato_doubt")
			state.spend(0 if lit else MINUTES_STAKES_WITHOUT_READ)
			return _sato_terrace_view("e2.sato.read.gesture", ["e2.sato.read.say1"])
		"confront":
			if not _can_confront_sato():
				return _sato_office_view(false)
			if _sato_turn_ready():
				_log("CHECK", "e2.log.sato_turned")
				state.complete_sato_turn(MINUTES_CONFRONT_SATO)
				return _ending_close()
			state.set_flag("sato_refused", true)
			_log("CHECK", "e2.log.sato_refused")
			state.spend(MINUTES_CONFRONT_SATO, PARANOIA_CONFRONT_FAILED)
			return _close("e2.toast.sato_refused")
	return _close("")


# --- Audit Office devices ------------------------------------------------------------------

func _intercom_skilled() -> bool:
	return state.knows("audit_intercom") or state.knows("terminal_menu") or state.is_ability_lit(C.ABILITY_TERMINAL_CRAFT)


## 10 min Calm or with Audit Trail, 15 Tense, 20 On edge.
func _audit_minutes() -> int:
	if state.is_ability_lit(C.ABILITY_AUDIT_TRAIL):
		return int(AUDIT_MINUTES_BY_TIER[0])
	return int(AUDIT_MINUTES_BY_TIER[state.get_tier()])


func _audit_tag() -> String:
	return t("tag.audit_trail") if state.is_ability_lit(C.ABILITY_AUDIT_TRAIL) else ""


func _intercom_view() -> Dictionary:
	var skilled := _intercom_skilled()
	var line_keys: Array[String] = ["e2.obj_audit_intercom.line1"]
	line_keys.append("e2.obj_audit_intercom.known" if skilled else "e2.obj_audit_intercom.blind")
	var tag := t("tag.terminal_craft") if state.is_ability_lit(C.ABILITY_TERMINAL_CRAFT) else (t("tag.naila_notes") if skilled else "")
	var choices: Array[Dictionary] = [
		_choice("buzz", t("e2.intercom.choice.buzz"), tag, "ability" if skilled else "", false,
			MINUTES_INTERCOM, 0 if skilled else PARANOIA_INTERCOM_BLIND),
		_choice("leave", t("choice.step_away")),
	]
	return _device_view("obj_audit_intercom", line_keys, choices)


func _intercom_choose(choice_id: String) -> Dictionary:
	if choice_id != "buzz" or state.flag("audit_intercom_tripped") or state.auditor_location() != "office":
		return _close("")
	var skilled := _intercom_skilled()
	state.set_flag("audit_intercom_tripped", true)
	_log("SYS", "e2.log.intercom")
	state.spend(MINUTES_INTERCOM, 0 if skilled else PARANOIA_INTERCOM_BLIND)
	return _close("e2.toast.intercom")


func _safe_view() -> Dictionary:
	var line_keys: Array[String] = ["e2.obj_stamp_safe.line1"]
	var choices: Array[Dictionary] = []
	if state.flag("has_prestamped_slip"):
		line_keys.append("e2.obj_stamp_safe.taken")
	else:
		var clear := state.flag("audit_intercom_tripped")
		line_keys.append("e2.obj_stamp_safe.clear" if clear else "e2.obj_stamp_safe.watched")
		var tag := _audit_tag()
		var take := _choice("take", t("e2.safe.choice.take"), tag, "ability" if not tag.is_empty() else "", false, _audit_minutes())
		if not clear:
			take["stress_hint"] = "up"
		choices.append(take)
	choices.append(_choice("leave", t("choice.step_away")))
	return _device_view("obj_stamp_safe", line_keys, choices)


func _safe_choose(choice_id: String) -> Dictionary:
	if choice_id != "take" or state.flag("has_prestamped_slip"):
		return _close("")
	if not state.flag("audit_intercom_tripped"):
		return _open_encounter(ENC_AUDIT)
	var minutes := _audit_minutes()
	state.set_flag("has_prestamped_slip", true)
	state.facts["slot2_prestamped"] = true
	_log("CHECK", "e2.log.slip")
	_update_case_ready()
	state.spend(minutes)
	return _close("e2.toast.slip")


func _ledger_view() -> Dictionary:
	var line_keys: Array[String] = ["e2.obj_audit_ledger.line1"]
	var choices: Array[Dictionary] = []
	var clear := state.flag("audit_intercom_tripped")
	if state.flag("inspected_audit_ledger"):
		line_keys.append("e2.obj_audit_ledger.contents")
		if state.flag("aud07_discovered"):
			line_keys.append("e2.obj_audit_ledger.aud07")
		else:
			var trace := _choice("trace", t("e2.ledger.choice.trace"), "", "", false, MINUTES_AUD07)
			if not clear:
				trace["stress_hint"] = "up"
			choices.append(trace)
	else:
		line_keys.append("e2.obj_audit_ledger.clear" if clear else "e2.obj_audit_ledger.watched")
		var tag := _audit_tag()
		var read := _choice("read", t("e2.ledger.choice.read"), tag, "ability" if not tag.is_empty() else "", false, _audit_minutes())
		if not clear:
			read["stress_hint"] = "up"
		choices.append(read)
	choices.append(_choice("leave", t("choice.step_away")))
	return _device_view("obj_audit_ledger", line_keys, choices)


func _ledger_choose(choice_id: String) -> Dictionary:
	match choice_id:
		"read":
			if state.flag("inspected_audit_ledger"):
				return _ledger_view()
			if not state.flag("audit_intercom_tripped"):
				return _open_encounter(ENC_AUDIT)
			var minutes := _audit_minutes()
			state.set_flag("inspected_audit_ledger", true)
			state.facts["crate09_contents"] = true
			_log("CHECK", "e2.log.ledger")
			_update_case_ready()
			state.spend(minutes)
			return _ledger_view()
		"trace":
			if not state.flag("inspected_audit_ledger") or state.flag("aud07_discovered"):
				return _ledger_view()
			if not state.flag("audit_intercom_tripped"):
				return _open_encounter(ENC_AUDIT)
			state.set_flag("aud07_discovered", true)
			state.facts["aud07"] = true
			_log("CHECK", "e2.log.aud07")
			state.spend(MINUTES_AUD07)
			return _ledger_view()
	return _close("")


# --- Warehouse (Night 2) ---------------------------------------------------------------------

func _storekeeper_open() -> Dictionary:
	var choices: Array[Dictionary] = [_choice("leave", t("e2.storekeeper.choice.leave"))]
	if state.flag("signed_in_as_ban"):
		state.met["npc_storekeeper"] = true
		if not state.facts.has("storekeeper_slot1"):
			state.facts["storekeeper_slot1"] = true
			_log("LOG", "e2.log.storekeeper_slot1")
		return _view("npc_storekeeper", PORTRAIT_STOREKEEPER, "e2.storekeeper.slot1.gesture",
			["e2.storekeeper.slot1.say1", "e2.storekeeper.slot1.say2"], choices)
	if state.flag("warehouse_breaker_tripped"):
		return _view("npc_storekeeper", PORTRAIT_STOREKEEPER, "e2.storekeeper.busy.gesture", ["e2.storekeeper.busy.say1"], choices)
	return _open_encounter(ENC_CONFRONTATION)


func _crate_minutes() -> int:
	return 0 if state.carryover_cold_iron_copied else MINUTES_CRATE_09


func _crate_view() -> Dictionary:
	var line_keys: Array[String] = ["e2.obj_crate_09.line1"]
	var choices: Array[Dictionary] = []
	if state.flag("inspected_crate_09"):
		line_keys.append("e2.obj_crate_09.inspected")
	else:
		var copied := state.carryover_cold_iron_copied
		if copied:
			line_keys.append("e2.obj_crate_09.copied")
		choices.append(_choice("inspect", t("e2.crate.choice.inspect"), t("e2.tag.cold_iron_copy") if copied else "",
			"clue" if copied else "", false, _crate_minutes()))
	choices.append(_choice("leave", t("choice.step_away")))
	return _device_view("obj_crate_09", line_keys, choices)


func _crate_choose(choice_id: String) -> Dictionary:
	if choice_id != "inspect" or state.flag("inspected_crate_09"):
		return _close("")
	var minutes := _crate_minutes()
	state.set_flag("inspected_crate_09", true)
	state.facts["crate09_slot1_signed"] = true
	_log("CHECK", "e2.log.crate_09")
	_update_case_ready()
	if minutes > 0:
		state.spend(minutes)
	else:
		_changed()
	return _close("e2.toast.crate_09")


# --- Tactical encounters (spec v2 §2) ------------------------------------------------------

## Calm options are frozen here, BEFORE any shock is applied.
func _open_encounter(id: String) -> Dictionary:
	var options: Array[String] = []
	if state.has_ability(C.ABILITY_STEADY_VOICE) and state.is_calm() and not state.flag("steady_voice_used"):
		options.append("steady")
	if state.is_ability_lit(C.ABILITY_BLEND_IN):
		options.append("blend")
	state.open_encounter(id, options)
	_log("CAM", "e2.log.audit_confrontation" if id == ENC_AUDIT else "e2.log.wh_confrontation")
	return _encounter_view()


func _encounter_view() -> Dictionary:
	var audit := state.encounter_id == ENC_AUDIT
	var prefix := "e2.enc.audit" if audit else "e2.enc.wh"
	var options := state.encounter_options
	var choices: Array[Dictionary] = []
	if options.has("steady"):
		choices.append(_choice("steady", t(prefix + ".choice.steady"), t("tag.steady_voice"), "ability", false,
			MINUTES_E2_STEADY, PARANOIA_E2_STEADY))
	if options.has("blend"):
		choices.append(_choice("blend", t(prefix + ".choice.blend"), t("tag.blend_in"), "ability", false, MINUTES_E2_BLEND, 0))
	var final_break := state.breakaways() >= 1
	var run := _choice("break", t(prefix + ".choice.break"), "", "", false,
		0 if final_break else MINUTES_E2_BREAK, PARANOIA_E2_BREAK)
	run["stress_hint"] = "up"
	choices.append(run)
	var line_key := prefix + (".say_cornered" if final_break else ".say1")
	var speaker := "npc_auditor" if audit else "npc_storekeeper"
	var portrait := PORTRAIT_AUDITOR if audit else PORTRAIT_STOREKEEPER
	var view := _view(speaker, portrait, prefix + ".gesture", [line_key], choices, "encounter")
	if audit:
		view["role"] = t("e2.npc_auditor.role_office")
	return view


func _encounter_choose(choice_id: String) -> Dictionary:
	var options := state.encounter_options.duplicate()
	var audit := state.encounter_id == ENC_AUDIT
	var exit_spawn := C.SPAWN_STREET_FROM_AUDIT if audit else C.SPAWN_STREET_FROM_EMERGENCY
	var tag := "audit" if audit else "wh"
	match choice_id:
		"steady":
			if not options.has("steady"):
				return _encounter_view()
			state.close_encounter()
			state.set_flag("steady_voice_used", true)
			_log("LOG", "e2.log.%s_steady" % tag)
			state.spend(MINUTES_E2_STEADY, PARANOIA_E2_STEADY)
			return _close("e2.toast.%s_steady" % tag)
		"blend":
			if not options.has("blend"):
				return _encounter_view()
			state.close_encounter()
			_log("LOG", "e2.log.%s_blend" % tag)
			return _transition(C.SCENE_STREET, exit_spawn, MINUTES_E2_BLEND, 0, "", "e2.toast.%s_blend" % tag)
		"break":
			var final_break := state.breakaways() >= 1
			state.set_flag("confrontation_breakaways", state.breakaways() + 1)
			state.close_encounter()
			if final_break:
				_log("CAM", "e2.log.captured")
				state.trigger_capture()
				return _ending_close()
			_log("CAM", "e2.log.%s_break" % tag)
			return _transition(C.SCENE_STREET, exit_spawn, MINUTES_E2_BREAK, PARANOIA_E2_BREAK, "", "e2.toast.%s_break" % tag)
	return _encounter_view()


# --- Safehouse ----------------------------------------------------------------------------------

## Research unlocks: Steady Voice from Ban's Night 2 talk or Sato's terrace talk;
## Terminal Craft from Naila's notes; Audit Trail from the audit notice or Sato.
func _can_research(ability: String) -> bool:
	if state.has_ability(ability):
		return false
	match ability:
		C.ABILITY_STEADY_VOICE:
			return state.facts.has("ban2_talk") or state.flag("sato_terrace_met")
		C.ABILITY_TERMINAL_CRAFT:
			return state.knows("terminal_menu")
		C.ABILITY_AUDIT_TRAIL:
			return state.flag("audit_notice_read") or state.flag("sato_terrace_met")
	return false


func _researchable() -> Array[String]:
	var out: Array[String] = []
	for ability in state.researchable_abilities():
		if _can_research(ability):
			out.append(ability)
	return out


func _research_view() -> Dictionary:
	var line_keys: Array[String] = ["obj_safehouse_research.line1"]
	var choices: Array[Dictionary] = []
	for ability in _researchable():
		choices.append(_choice(ability, t("research.choice." + ability), t("tag." + ability), "ability", false, MINUTES_RESEARCH))
	if choices.is_empty():
		line_keys.append("research.none")
	choices.append(_choice("leave", t("choice.step_away")))
	return _device_view("obj_safehouse_research", line_keys, choices)


func _research_choose(choice_id: String) -> Dictionary:
	if not state.researchable_abilities().has(choice_id) or not _can_research(choice_id):
		return _close("")
	state.learn_ability(choice_id)
	var name_pair: Array = _copy[_resolve("tag." + choice_id)]
	_log_raw("LOG", "log.learned", {"ability": String(name_pair[0])}, {"ability": String(name_pair[1])})
	state.spend(MINUTES_RESEARCH)
	return _close("toast.learned", {"ability": t("tag." + choice_id)})


func _reconcile_view() -> Dictionary:
	var choices: Array[Dictionary] = [_choice("leave", t("choice.step_away"))]
	var line_keys: Array[String] = ["e2.obj_safehouse_reconcile.line1"]
	line_keys.append("recon2.subtitle" if state.case_ready else "recon2.locked")
	return _device_view("obj_safehouse_reconcile", line_keys, choices)


# --- Case progression ----------------------------------------------------------------------------

## Case 02 is ready for Path B once the slip, Crate 09 and the ledger are in hand.
func _update_case_ready() -> void:
	if state.case_ready:
		return
	if state.flag("has_prestamped_slip") and state.flag("inspected_crate_09") and state.flag("inspected_audit_ledger"):
		state.case_ready = true
		_log("CHECK", "e2.log.case_ready")


# --- Endings ----------------------------------------------------------------------------------------

func get_ending_view(restart_clock_text: String = "") -> Dictionary:
	var ending := state.active_ending
	if ending == C.ENDING_NONE:
		return {}
	var restart_text := restart_clock_text if not restart_clock_text.is_empty() else C.format_clock(C.TIME_START)
	var fate := state.ban_fate()
	var path := state.success_path()
	var key_id := ending
	if ending == C.ENDING_SUCCESS:
		key_id = "success_refused" if path == "refused_signature" else "success_paperwork"
	var aud07_linked := state.recon_pairs.has(ReconciliationStore.FB_PAIRED_AUD07)
	var extra: Array[String] = []
	if aud07_linked:
		extra.append(t("e2.ending.aud07.linked"))
	elif state.flag("aud07_discovered"):
		extra.append(t("e2.ending.aud07.found"))
	if ending == C.ENDING_MIDNIGHT and state.flag("inspected_crate_09"):
		extra.append(t("e2.ending.midnight.seen"))
	var actions: Array[Dictionary] = []
	if ending == C.ENDING_SUCCESS:
		actions.append({"id": "new_game", "text": t("ending.action.new_game")})
		actions.append({"id": "stay", "text": t("ending.action.stay")})
	else:
		actions.append({"id": "restart", "text": t("ending.action.restart", {"time": restart_text})})
		actions.append({"id": "new_game", "text": t("ending.action.new_game")})
	return {
		"id": ending,
		"evening_id": C.EVENING_2,
		"success_path": path,
		"aud07_linked": aud07_linked,
		"title": t("e2.ending.%s.title" % key_id),
		"line": t("e2.ending.%s.line" % key_id),
		"ban_fate": fate,
		"ban_fate_line": t("e2.fate.%s" % fate),
		"playstyle": state.playstyle(),
		"summary": t("e2.summary.%s" % state.playstyle()),
		"extra": extra,
		"actions": actions,
		"clock": get_clock_text(),
		"scene": C.SCENE_STREET if ending == C.ENDING_BREAKDOWN else state.current_scene,
		"spawn": C.SPAWN_STREET_BENCH if ending == C.ENDING_BREAKDOWN else "",
	}


# --- Phone ------------------------------------------------------------------------------------------

## Evening 2 Phone read model. Same keys as Evening 1 plus `curiosity_map`
## (3 single-line rows replacing the clue strip), `layout = "curiosity"`, at
## most 3 contacts (Lira, Ban, Sato), 6 abilities, and no trace row.
func get_phone_snapshot() -> Dictionary:
	var contacts: Array[Dictionary] = [
		{"id": "lira", "name": get_label("lira"), "portrait_path": PORTRAIT_LIRA, "met": talked_lira, "state": t(_lira_contact_key())},
		{"id": "ban", "name": get_label("ban"), "portrait_path": PORTRAIT_BAN, "met": talked_ban, "state": t(_ban_contact_key())},
		{"id": "npc_auditor", "name": get_label("npc_auditor"), "portrait_path": PORTRAIT_AUDITOR,
			"met": is_inspected("npc_auditor"), "state": t(_sato_contact_key())},
	]
	var logs: Array[Dictionary] = []
	for i in _phone_log_rows():
		var entry: Dictionary = phone_logs[i]
		logs.append({
			"tag": entry["tag"],
			"time": entry["time"],
			"text": String(entry["en"] if lang == "en" else entry["uk"]),
			"pinned": false,
		})
	var curiosity := get_curiosity_map()
	var resolved := 0
	for row: Dictionary in curiosity:
		if bool(row["resolved"]):
			resolved += 1
	return {
		"evening_id": C.EVENING_2,
		"layout": "curiosity",
		"title": t("phone.case_title"),
		"status": t(_case_status_key()),
		"curiosity_map": curiosity,
		"curiosity_resolved": resolved,
		"clues": [],
		"contacts": contacts.slice(0, PHONE_CONTACTS_MAX),
		"logs": logs,
		"clue_count": resolved,
		"clue_total": CURIOSITY_ROWS.size(),
		"portrait_path": PORTRAIT_PHONE,
		"case_ready": state.case_ready,
		"clock": get_clock_text(),
		"tier": state.get_tier(),
		"tier_label": get_tier_label(),
		"tier_segments": mini(state.get_tier() + 1, 3),
		"abilities": get_ability_rows(),
		"timetable": get_timetable_rows(),
		"trace": {"visible": false, "recorded": false, "label": "", "state": ""},
		"umbrella_open": state.umbrella_open,
	}


## Three rows: {id, resolved, marker ("?" / "✓"), text}. Each text is one line
## of at most CURIOSITY_MAX_CHARS characters.
func get_curiosity_map() -> Array[Dictionary]:
	var rows: Array[Dictionary] = []
	for row in CURIOSITY_ROWS:
		var id := String(row["id"])
		var resolved := state.flag(String(row["flag"]))
		var text := t("e2.curiosity.%s.%s" % [id, "resolved" if resolved else "open"])
		if text.length() > CURIOSITY_MAX_CHARS:
			text = text.substr(0, CURIOSITY_MAX_CHARS - 1) + "…"
		rows.append({"id": id, "resolved": resolved, "marker": "✓" if resolved else "?", "text": text})
	return rows


func get_ability_rows() -> Array[Dictionary]:
	var rows: Array[Dictionary] = []
	for id in state.ability_order():
		var held := state.has_ability(id)
		var lit := state.is_ability_lit(id)
		var state_key := "ability.lit" if lit else ("ability.locked" if held else "ability.missing")
		rows.append({
			"id": id,
			"label": t("tag." + id),
			"held": held,
			"lit": lit,
			"fragile": state.is_fragile(id),
			"state": t(state_key),
			"desc": t("ability.%s.desc" % id),
		})
	return rows


func get_timetable_rows() -> Array[Dictionary]:
	var rows: Array[Dictionary] = []
	for mark: int in state.wait_windows():
		var key := "tt.%s" % C.format_clock(mark).replace(":", "")
		rows.append({"time": C.format_clock(mark), "text": t(key), "past": state.clock_minutes >= mark})
	return rows


func _case_status_key() -> String:
	# After the ending (Stay walks the quarter at 24:00) nothing is left to do.
	if state.is_ended():
		return "e2.status.done_success" if state.active_ending == C.ENDING_SUCCESS else "e2.status.done_other"
	if state.case_ready:
		return "e2.status.ready"
	if state.flag("has_prestamped_slip") and not state.flag("inspected_crate_09"):
		return "e2.status.crate"
	if state.flag("has_prestamped_slip"):
		return "e2.status.ledger"
	if case_accepted:
		return "e2.status.accepted"
	return "e2.status.open"


func _lira_contact_key() -> String:
	if state.is_curfew():
		return "e2.contact.lira.doorway"
	if case_accepted:
		return "e2.contact.lira.accepted"
	if talked_lira:
		return "e2.contact.lira.met"
	return "e2.contact.lira.waiting"


func _ban_contact_key() -> String:
	var traced := state.carryover_ban_fate == "traced"
	if not state.is_ban_present():
		return "e2.contact.ban.gone_traced" if traced else "e2.contact.ban.gone"
	if traced:
		return "e2.contact.ban.traced"
	if state.carryover_ban_fate == "logged":
		return "e2.contact.ban.logged"
	return "e2.contact.ban.clean"


func _sato_contact_key() -> String:
	if state.flag("sato_turned_witness"):
		return "e2.contact.sato.turned"
	if state.flag("sato_refused"):
		return "e2.contact.sato.refused"
	match state.auditor_location():
		"terrace":
			return "e2.contact.sato.terrace"
		"office":
			return "e2.contact.sato.office"
	return "e2.contact.sato.gone"


# --- Signal handlers ----------------------------------------------------------------------------

func _on_audit_office_opened() -> void:
	_log_raw("CLOCK", "e2.log.clock_2115", {}, {}, C.format_clock(C.TIME_AUDIT_OPEN))


# --- Copy manifest (E2-only keys) -------------------------------------------------------------

## The Evening 2 additions only: every `e2.*`, `recon2.*` and `campaign.*` key.
func get_e2_copy_keys() -> Array[String]:
	var keys: Array[String] = []
	for key: String in _copy:
		if key.begins_with("e2.") or key.begins_with("recon2.") or key.begins_with("campaign."):
			keys.append(key)
	keys.sort()
	return keys


func get_copy_manifest() -> Array[Dictionary]:
	var rows: Array[Dictionary] = []
	for key in get_e2_copy_keys():
		var pair: Array = _copy[key]
		rows.append({
			"key": key,
			"en": String(pair[0]),
			"uk": String(pair[1]),
			"speaker": _manifest_speaker(key),
			"register": _manifest_register(key),
			"max_chars": _manifest_max_chars(key),
			"locked_canon": false,
		})
	return rows


func export_copy_manifest(path: String) -> Error:
	var base_dir := path.get_base_dir()
	if not DirAccess.dir_exists_absolute(base_dir):
		DirAccess.make_dir_recursive_absolute(base_dir)
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		return FileAccess.get_open_error()
	var rows := get_copy_manifest()
	file.store_string(JSON.stringify({
		"manifest": "e2-1-copy",
		"version": 1,
		"source": "godot-app/scripts/evening2_store.gd (_copy_e2) + DialogueStore.CAMPAIGN_COPY",
		"overlay": "Evening2Store.t(key) reads e2.<key> before <key>; e2.* keys that shadow an Evening 1 key are listed here, the Evening 1 key is not",
		"placeholders": "{time} = HH:MM, {ability} = ability name",
		"rules": "female Gate Guard (Охоронниця); zero kanji; zero raw Paranoia numbers; AUD-07 is a batch code, never a person's name",
		"count": rows.size(),
		"locked_canon_count": 0,
		"entries": rows,
	}, "\t") + "\n")
	file.close()
	return OK


func _manifest_speaker(key: String) -> String:
	if key.begins_with("recon2.") or key.begins_with("campaign."):
		return "ui"
	var bare := key.trim_prefix("e2.")
	if bare.ends_with(".gesture"):
		return "narrator"
	if bare.contains(".choice.") or bare.begins_with("choice."):
		return "player"
	var head := bare.get_slice(".", 0)
	match head:
		"sato", "npc_auditor":
			return "auditor"
		"courier", "npc_relief_courier":
			return "relief_courier"
		"enc":
			return "auditor" if bare.begins_with("enc.audit") else "storekeeper"
		"curiosity", "contact", "status":
			return "ui"
	return super._manifest_speaker(bare)


func _manifest_register(key: String) -> String:
	if key.begins_with("recon2.") or key.begins_with("campaign."):
		return "none"
	var bare := key.trim_prefix("e2.")
	var head := bare.get_slice(".", 0)
	if bare.ends_with(".gesture") or bare.contains(".choice."):
		return "ти"
	if bare.ends_with(".role") or bare.contains(".role_"):
		return "none"
	if head in ["sato", "npc_auditor", "enc"]:
		return "ви"
	if bare in ["clue_clinic_notice.line2", "clue_gate_scanner.line2", "obj_crate_09.line1", "obj_cooler_lot041.line1"]:
		return "ви"
	if head == "curiosity":
		return "none"
	return super._manifest_register(bare)


func _manifest_max_chars(key: String) -> int:
	if key.begins_with("e2.curiosity."):
		return CURIOSITY_MAX_CHARS
	if key.begins_with("recon2.left.") or key.begins_with("recon2.right."):
		return 64
	if key.begins_with("recon2."):
		return 120
	if key.begins_with("campaign."):
		return 32
	return super._manifest_max_chars(key.trim_prefix("e2."))


# --- Evening 2 copy ---------------------------------------------------------------------------------
# Draft EN/UK copy for E2-5a's pipe-write pass. `ти` for Lira, Ban, Naila, the
# relief courier, the Phone and UI prompts; polite `ви` for Sato, the female
# Gate Guard, the storekeeper and HIDZU notices. No raw Paranoia numbers.

func _copy_e2() -> Dictionary:
	var copy := {}
	copy.merge(_copy_e2_people())
	copy.merge(_copy_e2_world())
	copy.merge(_copy_e2_ui())
	return copy


func _copy_e2_people() -> Dictionary:
	return {
		# Labels and roles
		"e2.label.npc_auditor": ["Kenji Sato", "Кендзі Сато"],
		"e2.label.npc_relief_courier": ["Relief courier", "Підмінний кур’єр"],
		"e2.npc_auditor.role": ["Duty auditor · HIDZU", "Черговий аудитор · HIDZU"],
		"e2.npc_auditor.role_terrace": ["Duty auditor · Kissa 08 terrace", "Черговий аудитор · тераса Kissa 08"],
		"e2.npc_auditor.role_office": ["Duty auditor · HIDZU Audit Office", "Черговий аудитор · офіс аудиту HIDZU"],
		"e2.npc_relief_courier.role": ["Relief shift · HIDZU gate", "Підмінна зміна · брама HIDZU"],
		"e2.ban.role_gate": ["Courier · HIDZU gate", "Кур’єр · брама HIDZU"],
		"e2.ban.role_traced": ["Route pulled · Kissa 08 pavement", "Без маршруту · тротуар біля Kissa 08"],

		# Lira
		"e2.lira.first.gesture": [
			"Lira stands under the same awning, holding a folder she won’t open in the rain.",
			"Ліра стоїть під тим самим навісом із текою, якої під дощем не розкриє.",
		],
		"e2.lira.first.say1": [
			"“Because of us, every release needs a second signature. Tonight they’re using it to ship Crate 09.”",
			"«Через нас на кожну видачу тепер треба другий підпис. Сьогодні з цим підписом вивозять ящик 09.»",
		],
		"e2.lira.first.say2": [
			"“The manifest says old hardware. One of my patients is in that crate. Her file, I mean. They erased her and kept the paperwork.”",
			"«У накладній — старе залізо. А в тому ящику моя пацієнтка. Тобто її картка. Саму її стерли, а папери зберегли.»",
		],
		"e2.lira.read.gesture": [
			"Lira starts to say a name, then settles for “my patient.”",
			"Ліра починає вимовляти ім’я, але зупиняється на «моїй пацієнтці».",
		],
		"e2.lira.stakes.gesture": [
			"She smooths a wet corner of the folder before she answers.",
			"Перш ніж відповісти, вона розгладжує мокрий ріжок теки.",
		],
		"e2.lira.read.say1": [
			"“She was a registry clerk. She knew which drawer the erasures were filed in. Then they filed her.”",
			"«Вона працювала в реєстрі. Знала, у яку шухляду складають стирання. Потім туди склали і її.»",
		],
		"e2.lira.read.done": [
			"“That’s all I know. The truck leaves at midnight.”",
			"«Це все, що я знаю. Вантажівка виїжджає опівночі.»",
		],
		"e2.lira.accept.gesture": [
			"Lira exhales and slips the folder inside her coat.",
			"Ліра видихає й ховає теку під пальто.",
		],
		"e2.lira.accept.say1": [
			"“Slot 2 is the auditor’s. Get me a name and a time.”",
			"«Графа 2 — за аудитором. Дістань мені ім’я й час.»",
		],
		"e2.lira.return.gesture": [
			"Lira looks up from the folder.",
			"Ліра підводить очі від теки.",
		],
		"e2.lira.doorway.gesture": [
			"At the safehouse door, Lira keeps just clear of the curfew lights.",
			"Біля дверей сховку Ліра тримається за крок від вогнів комендантської години.",
		],
		"e2.lira.return.waiting": [
			"“Crate 09 goes at midnight. I’d like to tell her we tried.”",
			"«Ящик 09 їде опівночі. Я хотіла б сказати їй, що ми спробували.»",
		],
		"e2.lira.return.accepted": [
			"“Slot 2 gets signed in the Audit Office. It opens at quarter past nine.”",
			"«Графу 2 підписують в офісі аудиту. Він відчиняється о чверть на десяту.»",
		],
		"e2.lira.return.slip": [
			"“Stamped already? So nobody reads what’s inside. Did you see the crate?”",
			"«Уже проштампований? Тобто ніхто й не читає, що всередині. Ти бачив ящик?»",
		],
		"e2.lira.return.ready": [
			"“That’s enough to stop it. Get it on the record before midnight.”",
			"«Цього досить, щоб його зупинити. Зафіксуй це на папері до півночі.»",
		],
		"e2.lira.choice.read": ["“You haven’t said her name.”", "«Ти не назвала її імені.»"],
		"e2.lira.choice.accept": ["“I’ll stop the crate.”", "«Я зупиню ящик.»"],
		"e2.lira.choice.later": ["“Not yet.”", "«Ще ні.»"],
		"e2.lira.choice.going": ["“I’m going.”", "«Іду.»"],

		# Ban
		"e2.ban.first.gesture": [
			"Ban is back at the gate, rain dripping off the hem of his vest.",
			"Бан знову біля брами, з краю жилета крапає дощ.",
		],
		"e2.ban.first.say1": [
			"“Since last night, anything going out needs two names on it. Storekeeper first, then the auditor in that new office.”",
			"«Від учора на все, що звідси виїжджає, треба два імені. Спершу комірник, потім аудитор у тому новому офісі.»",
		],
		"e2.ban.first.say2": [
			"“I’m on the gate sheet till half past nine. If you need a name, you know where I stand.”",
			"«Я в списку брами до пів на десяту. Треба буде ім’я — знаєш, де я стою.»",
		],
		"e2.ban.logged.say1": [
			"“My name’s still in their gate log from last night. One more line won’t make it worse. Till half past nine.”",
			"«Моє ім’я з учора так і стоїть у їхньому журналі брами. Ще один рядок гірше не зробить. До пів на десяту.»",
		],
		"e2.ban.traced.gesture": [
			"Ban stands on the open pavement by Kissa 08 with no vest and no route sheet.",
			"Бан стоїть на відкритому тротуарі біля Kissa 08, без жилета й без маршрутного листа.",
		],
		"e2.ban.traced.say1": [
			"“They ran the tape, matched my name to that box, and pulled my route this morning. That kid’s working my gate.”",
			"«Прокрутили запис, прив’язали моє ім’я до тієї коробки, а сьогодні зранку забрали в мене маршрут. Тепер на моїй брамі працює он той малий.»",
		],
		"e2.ban.traced.say2": [
			"“Takes two signatures to get anything out now. Second one’s in the new office. Leave my name off it.”",
			"«Тепер, щоб щось звідти вивезти, треба два підписи. Другий ставлять у новому офісі. Мого імені туди не вписуй.»",
		],
		"e2.ban.traced.return": [
			"“I used to get paid to stand around out here.”",
			"«Раніше мені платили за те, що я тут стовбичу.»",
		],
		"e2.ban.return.gesture": [
			"Ban glances at the gate clock.",
			"Бан позирає на годинник брами.",
		],
		"e2.ban.return.say1": [
			"“Half past nine, they cross me off.”",
			"«О пів на десяту мене викреслять.»",
		],
		"e2.ban.auditor.gesture": [
			"Ban tips his chin at the Kissa 08 terrace.",
			"Бан показує підборіддям на терасу Kissa 08.",
		],
		"e2.ban.auditor.say1": [
			"“That’s Sato. Coffee out there till quarter past nine, then he goes in and signs whatever they bring him.”",
			"«Це Сато. До чверті на десяту п’є там каву, потім заходить до себе й підписує все, що йому принесуть.»",
		],
		"e2.ban.choice.auditor": ["“Who’s the auditor?”", "«А хто аудитор?»"],
		"e2.ban.choice.later": ["“Later.”", "«Пізніше.»"],

		# Relief courier (only when Ban was traced)
		"e2.courier.first.gesture": [
			"A young courier keeps checking his scanner, his vest still creased from the packet.",
			"Молодий кур’єр раз у раз перевіряє сканер, а жилет на ньому ще в згинах від упаковки.",
		],
		"e2.courier.first.say1": [
			"“First night on this gate. They say the last guy got caught with a box.”",
			"«Перша ніч на цій брамі. Кажуть, хлопця, що був тут до мене, спіймали з якоюсь коробкою.»",
		],
		"e2.courier.first.say2": [
			"“Storekeeper signs, auditor countersigns. I can’t lend you my name. You’ll have to use your own.”",
			"«Комірник підписує, аудитор візує. Свого імені я тобі позичити не можу. Доведеться обійтися власним.»",
		],
		"e2.courier.return.gesture": [
			"The courier studies an empty corner of his screen.",
			"Кур’єр вивчає порожній куток свого екрана.",
		],
		"e2.courier.return.say1": [
			"“I said no. I need this route.”",
			"«Я сказав: ні. Мені потрібен цей маршрут.»",
		],
		"e2.courier.choice.later": ["“Good luck.”", "«Щасти.»"],

		# Naila
		"e2.naila.first.gesture": [
			"At the shelter, Naila clips a new ID tag to her tool bag.",
			"На зупинці Найла чіпляє до сумки з інструментами новий бейдж.",
		],
		"e2.naila.first.say1": [
			"“Hatch is still 0415. All that money went into the office.”",
			"«Прохід досі 0415. Усі ті гроші пішли на офіс.»",
		],
		"e2.naila.first.say2": [
			"“I wired their lobby intercom. It rings at the desk and answers at the door. Buzz it and he has to walk.”",
			"«Інтерком у їхньому холі підключала я. Дзвонить на столі, відповідає біля дверей. Натиснеш, і йому доведеться пройтися.»",
		],
		"e2.naila.return.gesture": [
			"Naila tightens a strap on her tool bag.",
			"Найла затягує ремінець на сумці з інструментами.",
		],
		"e2.naila.return.say1": [
			"“Hatch, 0415. Intercom, lobby door.”",
			"«Прохід, 0415. Інтерком, двері холу.»",
		],
		"e2.naila.choice.later": ["“Thanks.”", "«Дякую.»"],

		# Gate guard (female, polite ви)
		"e2.guard.first.gesture": [
			"The guard looks up from a gate log that now has two signature columns.",
			"Охоронниця підводить очі від журналу брами, у якому тепер дві колонки для підписів.",
		],
		"e2.guard.return.gesture": [
			"She lays her pen across the open log.",
			"Вона кладе ручку впоперек розгорнутого журналу.",
		],
		"e2.guard.early.say1": [
			"“Courier check-in opens at 21:00. Please wait clear of the gate.”",
			"«Реєстрація кур’єрів відкривається о 21:00. Будь ласка, зачекайте осторонь від брами.»",
		],
		"e2.guard.window.say1": [
			"“Your name as it appears on the list, please.”",
			"«Назвіть, будь ласка, своє ім’я так, як воно записане в списку.»",
		],
		"e2.guard.noname.say1": [
			"“Registered couriers only. Are you on tonight’s sheet?”",
			"«Лише для зареєстрованих кур’єрів. Ви є в сьогоднішньому списку?»",
		],
		"e2.guard.logged.say1": [
			"“Kenta. I have you here for last night as well. Sign beside your name, please.”",
			"«Кента. Ви записані в мене й за вчорашній вечір. Розпишіться біля свого імені, будь ласка.»",
		],
		"e2.guard.traced.say1": [
			"“Kenta is no longer listed. Entry is for registered couriers only.”",
			"«Кенти в списку більше немає. Вхід лише для зареєстрованих кур’єрів.»",
		],
		"e2.guard.closed.say1": [
			"“Courier check-in closed at 21:30. Please clear the gate.”",
			"«Реєстрацію кур’єрів закрито о 21:30. Будь ласка, відійдіть від брами.»",
		],
		"e2.guard.curfew.say1": [
			"“Curfew is in effect. Please keep moving.”",
			"«Діє комендантська година. Будь ласка, не зупиняйтеся.»",
		],
		"e2.guard.choice.sign_in": ["Sign in as BAN KENTA", "Записатися як BAN KENTA"],
		"e2.guard.choice.leave": ["Step back", "Відступити"],

		# Kenji Sato (duty auditor, polite ви)
		"e2.sato.terrace.gesture": [
			"A man in a pressed gray coat drinks his coffee standing up, a stamp case under one arm.",
			"Чоловік у випрасуваному сірому пальті п’є каву стоячи, під пахвою в нього футляр із печаткою.",
		],
		"e2.sato.terrace.say1": [
			"“Kenji Sato, duty auditor. Since yesterday nothing leaves that warehouse without my signature. I have never been so popular.”",
			"«Кендзі Сато, черговий аудитор. Від учора без мого підпису з того складу не виходить нічого. Я ще ніколи не був таким популярним.»",
		],
		"e2.sato.terrace.say2": [
			"“The office opens at a quarter past nine. They allow a minute per signature. I take two, because I read the form.”",
			"«Офіс відчиняється о чверть на десяту. На кожен підпис мені відводять хвилину. Я витрачаю дві, бо читаю те, що підписую.»",
		],
		"e2.sato.terrace.return.gesture": [
			"Sato slides his cuff back to check his watch.",
			"Сато відсуває манжет і дивиться на годинник.",
		],
		"e2.sato.terrace.return.say1": [
			"“My office opens at a quarter past nine.”",
			"«Мій офіс відчиняється о чверть на десяту.»",
		],
		"e2.sato.read.gesture": [
			"Sato works his thumb under the clasp of his stamp case.",
			"Сато підчіплює великим пальцем застібку футляра з печаткою.",
		],
		"e2.sato.read.say1": [
			"“Some slips reach me with Slot 2 already stamped. I am told it saves me time.”",
			"«Деякі бланки надходять до мене з уже проштампованою графою 2. Мені кажуть, що це заощаджує мені час.»",
		],
		"e2.sato.office.gesture": [
			"Sato sits behind frosted glass between two trays, SIGNED and PENDING.",
			"Сато сидить за матовим склом між двома лотками: ПІДПИСАНО та НА ПІДПИС.",
		],
		"e2.sato.office.say1": [
			"“Both signatures are required for release. If you have nothing to submit, please step outside.”",
			"«Для видачі потрібні обидва підписи. Якщо вам нічого подати, прошу вийти.»",
		],
		"e2.sato.office.intercom": [
			"“Excuse me. I am required to answer that in person.”",
			"«Перепрошую. Я зобов’язаний відповісти на це особисто.»",
		],
		"e2.sato.office.evidence": [
			"“That slip belongs in my safe. May I ask how you came to have it?”",
			"«Місце цього бланка — у моєму сейфі. Дозвольте запитати, як він опинився у вас?»",
		],
		"e2.sato.office.refused": [
			"“I will make no statement. Please leave my office.”",
			"«Я не робитиму жодних заяв. Прошу залишити мій офіс.»",
		],
		"e2.sato.choice.read": ["“What do you check before you sign?”", "«Що ви перевіряєте, перш ніж підписати?»"],
		"e2.sato.choice.confront": [
			"Put the pre-stamped slip next to the Crate 09 seal number",
			"Покласти проштампований наперед бланк поруч із номером пломби ящика 09",
		],
		"e2.sato.choice.leave": ["Step back", "Відступити"],

		# Storekeeper (polite ви)
		"e2.storekeeper.slot1.gesture": [
			"The storekeeper talks to the toes of his boots.",
			"Комірник розмовляє з носаками власних черевиків.",
		],
		"e2.storekeeper.slot1.say1": [
			"“Crate 09. Slot 1’s mine. They said, ‘Cold Iron. Sign it.’ So I did.”",
			"«Ящик 09. Графа 1 — моя. Мені сказали: „Cold Iron. Підписуй“. Я й підписав.»",
		],
		"e2.storekeeper.slot1.say2": [
			"“Slot 2’s the auditor’s. Try the Audit Office. Keep me out of it.”",
			"«Графа 2 — аудиторова. Спитайте в офісі аудиту. А мене в це не вплутуйте.»",
		],
		"e2.storekeeper.busy.gesture": [
			"The storekeeper is on the west wall with a flashlight, swearing at the breaker.",
			"Комірник стоїть біля західної стіни з ліхтариком і лає щиток.",
		],
		"e2.storekeeper.busy.say1": [
			"“Not now. The lights are out.”",
			"«Не зараз. Світла немає.»",
		],
		"e2.storekeeper.choice.leave": ["Step back", "Відступити"],

		# Audit Office confrontation (Sato, polite ви)
		"e2.enc.audit.gesture": [
			"Sato is out from behind the glass before you hear the chair move.",
			"Сато опиняється по цей бік скла раніше, ніж ти чуєш, як зрушив стілець.",
		],
		"e2.enc.audit.say1": [
			"“Step away from the desk, please. Your name and department?”",
			"«Відійдіть від столу, будь ласка. Ваше ім’я та відділ?»",
		],
		"e2.enc.audit.say_cornered": [
			"“You again. Stay where you are, please. I am calling the gate.”",
			"«Знову ви. Залишайтеся на місці, будь ласка. Я телефоную на браму.»",
		],
		"e2.enc.audit.choice.steady": [
			"“Night inventory. I just need the seal count.”",
			"«Нічна інвентаризація. Мені потрібна тільки кількість пломб.»",
		],
		"e2.enc.audit.choice.blend": ["Say “wrong door” and walk out", "Сказати «не ті двері» й вийти"],
		"e2.enc.audit.choice.break": ["Run for the street door", "Кинутися до дверей на вулицю"],

		# Warehouse confrontation, Night 2 (storekeeper, polite ви)
		"e2.enc.wh.gesture": [
			"The storekeeper blocks the gap between the outbound pallets.",
			"Комірник затуляє собою проміжок між палетами на відправлення.",
		],
		"e2.enc.wh.say1": [
			"“Nobody goes near Crate 09 tonight. Who sent you?”",
			"«Сьогодні до ящика 09 ніхто не підходить. Хто вас прислав?»",
		],
		"e2.enc.wh.say_cornered": [
			"“Stay put. I’ve called security.”",
			"«Стійте, де стоїте. Я викликав охорону.»",
		],
		"e2.enc.wh.choice.steady": [
			"“Audit Office. I need the seal number before we sign Slot 2.”",
			"«Офіс аудиту. Мені потрібен номер пломби, перш ніж ми підпишемо графу 2.»",
		],
		"e2.enc.wh.choice.blend": ["Slip out through the emergency exit", "Вислизнути через аварійний вихід"],
		"e2.enc.wh.choice.break": ["Run for the emergency exit", "Кинутися до аварійного виходу"],
	}


func _copy_e2_world() -> Dictionary:
	return {
		# Night 2 street clues (same anchors, new contents)
		"e2.label.clue_cafe_receipt": ["Coffee receipt", "Чек за каву"],
		"e2.label.clue_clinic_notice": ["Audit notice", "Оголошення про аудит"],
		"e2.clue_cafe_receipt.role": ["Inspect · Kissa 08 counter", "Огляд · стійка Kissa 08"],
		"e2.clue_clinic_notice.role": ["Inspect · Bus 18 shelter", "Огляд · зупинка автобуса 18"],
		"e2.clue_van_manifest.role": ["Inspect · HIDZU loading bay", "Огляд · вантажна рампа HIDZU"],
		"e2.clue_gate_scanner.role": ["Inspect · HIDZU gate booth", "Огляд · будка на брамі HIDZU"],
		"e2.clue_cafe_receipt.line1": [
			"A damp receipt is stuck to the counter: one black coffee, billed to HIDZU Audit.",
			"До стійки прилип вогкий чек: одна чорна кава, на рахунок аудиту HIDZU.",
		],
		"e2.clue_cafe_receipt.line2": [
			"Under it, on the spike, the same order at the same minute every evening this week.",
			"Під ним, на шпичці для чеків, — те саме замовлення, хвилина в хвилину, щовечора цього тижня.",
		],
		"e2.clue_clinic_notice.line1": [
			"A corner of last night’s clinic notice sticks out from under a fresh sheet: TWO-SIGNATURE AUDIT.",
			"Ріжок учорашнього оголошення клініки визирає з-під свіжого аркуша: АУДИТ ДВОХ ПІДПИСІВ.",
		],
		"e2.clue_clinic_notice.line2": [
			"“Every release now requires two live human signatures: the storekeeper and the duty auditor. Thank you for your patience.”",
			"«Відтепер кожна видача потребує двох живих людських підписів: комірника та чергового аудитора. Дякуємо за терпіння.»",
		],
		"e2.clue_van_manifest.line1": [
			"The van manifest lists one item for Bay 04: COLD IRON · Crate 09 · decommissioned hardware.",
			"У накладній фургона для рампи 04 один пункт: COLD IRON · Ящик 09 · списане обладнання.",
		],
		"e2.clue_van_manifest.line2": [
			"Departure is printed as 24:00, and both signature lines are blank.",
			"Відправлення надруковано на 24:00, а обидва рядки для підписів порожні.",
		],
		"e2.clue_gate_scanner.line1": [
			"A new line glows under the courier list on the gate scanner.",
			"На сканері брами під списком кур’єрів світиться новий рядок.",
		],
		"e2.clue_gate_scanner.line2": [
			"“Outbound gate window 21:00–22:00. Releases without two signatures will be refused. Have a verified evening.”",
			"«Вікно виїзду через браму: 21:00–22:00. Видачі без двох підписів буде відхилено. Верифікованого вам вечора.»",
		],
		"e2.clue_cafe_receipt.log": ["Coffee receipt · HIDZU Audit account, same order at the same time every evening.", "Чек за каву · Рахунок аудиту HIDZU, те саме замовлення в той самий час щовечора."],
		"e2.clue_clinic_notice.log": ["Audit notice · Two live signatures per release, storekeeper and duty auditor.", "Оголошення про аудит · Два живі підписи на кожну видачу: комірник і черговий аудитор."],
		"e2.clue_van_manifest.log": ["Van manifest · COLD IRON · Crate 09, decommissioned hardware, departs 24:00.", "Накладна фургона · COLD IRON · Ящик 09, списане обладнання, відправлення о 24:00."],
		"e2.clue_gate_scanner.log": ["Gate scanner · Outbound window 21:00–22:00, two signatures or no release.", "Сканер брами · Вікно виїзду 21:00–22:00, два підписи або жодної видачі."],
		"e2.clue_cafe_receipt.note": ["Auditor’s coffee · Kissa 08 terrace", "Кава аудитора · тераса Kissa 08"],
		"e2.clue_clinic_notice.note": ["Two live signatures per release", "Два живі підписи на видачу"],
		"e2.clue_van_manifest.note": ["Crate 09 · departs 24:00", "Ящик 09 · відправлення о 24:00"],
		"e2.clue_gate_scanner.note": ["Outbound gate · 21:00–22:00", "Виїзд через браму · 21:00–22:00"],

		# Audit Office door and devices
		"e2.label.door_audit_office": ["Audit Office", "Офіс аудиту"],
		"e2.label.door_audit_to_street": ["Street door", "Двері на вулицю"],
		"e2.label.obj_audit_intercom": ["Lobby intercom", "Інтерком у холі"],
		"e2.label.obj_stamp_safe": ["Stamp safe", "Сейф із печатками"],
		"e2.label.obj_audit_ledger": ["Audit ledger", "Книга аудиту"],
		"e2.label.obj_crate_09": ["Crate 09", "Ящик 09"],
		"e2.door_audit_office.role": ["Door · HIDZU frontage", "Двері · фасад HIDZU"],
		"e2.door_audit_to_street.role": ["Door · Audit Office lobby", "Двері · хол офісу аудиту"],
		"e2.obj_audit_intercom.role": ["Device · Audit Office lobby", "Пристрій · хол офісу аудиту"],
		"e2.obj_stamp_safe.role": ["Audit Office · behind the glass", "Офіс аудиту · за склом"],
		"e2.obj_audit_ledger.role": ["Audit Office · glass desk", "Офіс аудиту · скляний стіл"],
		"e2.obj_crate_09.role": ["Outbound · Bay 04", "Відправлення · рампа 04"],
		"e2.obj_audit_intercom.line1": [
			"A brushed steel panel by the lobby door: one button, one speaker grille.",
			"Панель зі шліфованої сталі біля дверей холу: одна кнопка, одна решітка динаміка.",
		],
		"e2.obj_audit_intercom.known": [
			"Naila’s wiring rings at the desk, and the desk has to walk out here to answer it.",
			"Найлині дроти дзвонять на столі, а щоб відповісти, стіл мусить вийти сюди.",
		],
		"e2.obj_audit_intercom.blind": [
			"You don’t know where it rings, so pressing it is a guess in front of the lobby camera.",
			"Ти не знаєш, де він дзвонить, тож натискати доведеться навмання, на очах у камери холу.",
		],
		"e2.intercom.choice.buzz": ["Buzz the lobby intercom", "Натиснути кнопку інтеркому в холі"],
		"e2.obj_stamp_safe.line1": [
			"The squat safe behind the glass desk stays on the latch during office hours.",
			"У робочі години присадкуватий сейф за скляним столом тримають лише на защіпці.",
		],
		"e2.obj_stamp_safe.watched": [
			"Sato sits close enough to hear the hinge.",
			"Сато сидить так близько, що почує рип завіс.",
		],
		"e2.obj_stamp_safe.clear": [
			"The desk is empty. Out in the lobby, Sato is asking the intercom, “Hello?”",
			"За столом нікого. У холі Сато питає в інтеркому: «Алло?»",
		],
		"e2.obj_stamp_safe.taken": [
			"One Slot 2 slip is missing from the stack.",
			"У стосі бракує одного бланка графи 2.",
		],
		"e2.safe.choice.take": [
			"Take a Slot 2 slip already stamped for 23:55",
			"Взяти бланк графи 2, уже проштампований на 23:55",
		],
		"e2.obj_audit_ledger.line1": [
			"A bound ledger lies open on the glass desk, one ruled row per release.",
			"На скляному столі лежить розгорнута прошита книга: на кожну видачу один розлінований рядок.",
		],
		"e2.obj_audit_ledger.watched": [
			"Sato keeps the tip of his pen on today’s line.",
			"Сато тримає кінчик ручки на сьогоднішньому рядку.",
		],
		"e2.obj_audit_ledger.clear": [
			"The chair is still turning beside today’s open page.",
			"Стілець іще крутиться біля розгорнутої сьогоднішньої сторінки.",
		],
		"e2.obj_audit_ledger.contents": [
			"The ledger lists Crate 09 as a registry transfer: Clinic file #09, an erased patient’s frozen record, sent off the books.",
			"У книзі аудиту ящик 09 записано як передачу з реєстру: картка клініки №09, заморожений запис стертої пацієнтки, відправлений поза обліком.",
		],
		"e2.obj_audit_ledger.aud07": [
			"Under the transfer is the authorizing batch: AUD-07. The same batch erased your entry fourteen months ago.",
			"Під передачею вказано партію, яка її санкціонувала: AUD-07. Та сама партія чотирнадцять місяців тому стерла твій запис.",
		],
		"e2.ledger.choice.read": ["Read the Crate 09 entry", "Прочитати запис про ящик 09"],
		"e2.ledger.choice.trace": ["Trace the transfer back to its batch", "Простежити передачу до її партії"],

		# Warehouse, Night 2
		"e2.obj_crate_09.line1": [
			"A dual-signature tag hangs from the sealed crate: Slot 1 signed, Slot 2 blank.",
			"На запечатаному ящику висить бирка на два підписи: графу 1 підписано, графа 2 порожня.",
		],
		"e2.obj_crate_09.copied": [
			"Last night’s copy of the Cold Iron manifest gives you the seal prefix at a glance.",
			"Учорашня копія накладної Cold Iron з першого погляду підказує тобі префікс пломби.",
		],
		"e2.obj_crate_09.inspected": [
			"The seal on COLD IRON · Crate 09 matches the manifest, but the crate is too light for hardware.",
			"Пломба на COLD IRON · Ящик 09 збігається з накладною, але як на обладнання ящик надто легкий.",
		],
		"e2.crate.choice.inspect": ["Compare the seal with the release tag", "Звірити пломбу з биркою видачі"],
		"e2.tag.cold_iron_copy": ["Cold Iron copy", "Копія Cold Iron"],
		"e2.obj_cooler_lot041.line1": [
			"The Lot 041 cooler display blinks amber: AUDIT HOLD · 2 SIG.",
			"Дисплей холодильника партії 041 блимає бурштиновим: AUDIT HOLD · 2 SIG.",
		],
		"e2.obj_cold_iron_desk.line1": [
			"The manifest desk has been cleared to bare metal except for a taped note: ALL RELEASES VIA AUDIT OFFICE.",
			"Стіл із накладними прибрано до голого металу, лишилася тільки приклеєна скотчем записка: УСІ ВИДАЧІ ЧЕРЕЗ ОФІС АУДИТУ.",
		],

		# Safehouse, Night 2
		"e2.obj_safehouse_reconcile.line1": [
			"The old terminal lights up with two columns of fine print.",
			"Старий термінал засвічується двома колонками дрібного шрифту.",
		],
		"e2.research.choice.steady_voice": [
			"Rehearse the flat, bored voice of someone allowed to be here",
			"Відрепетирувати рівний, знуджений голос людини, якій сюди можна",
		],
		"e2.research.choice.audit_trail": [
			"Walk a release through both signatures, line by line",
			"Провести одну видачу через обидва підписи, рядок за рядком",
		],
		"e2.tag.audit_trail": ["Audit Trail", "Аудиторський слід"],
		"e2.ability.audit_trail.desc": [
			"Read audit files fast and push back, even when your hands shake",
			"Швидко читати папери аудиту й не відступати, хоч руки тремтять",
		],

		# Case 02 reconciliation board
		"recon2.title": ["Case 02 · Reconciliation", "Справа 02 · Звірка"],
		"recon2.subtitle": ["Two signatures against one paper trail.", "Два підписи проти одного паперового сліду."],
		"recon2.locked": [
			"Take the pre-stamped slip, check the Crate 09 seal and read its ledger entry.",
			"Візьми проштампований наперед бланк, перевір пломбу ящика 09 і прочитай запис про нього в книзі аудиту.",
		],
		"recon2.col_left": ["Declared", "Задекларовано"],
		"recon2.col_right": ["Evidence", "Докази"],
		"recon2.left.rule": ["Audit notice · Two live human signatures required", "Оголошення про аудит · Потрібні два живі людські підписи"],
		"recon2.left.gate_window": ["Gate window · 21:00–22:00", "Вікно брами · 21:00–22:00"],
		"recon2.left.manifest": ["Bay 04 · COLD IRON · Crate 09 (decommissioned hardware)", "Рампа 04 · COLD IRON · Ящик 09 (списане обладнання)"],
		"recon2.left.bay": ["Receiving bay · 04", "Рампа приймання · 04"],
		"recon2.left.hero_registry": ["Your registry entry · UNTAGGED (erased 14 months ago)", "Твій запис у реєстрі · UNTAGGED (стерто 14 місяців тому)"],
		"recon2.right.loading_bay": ["Loading bay · 04", "Вантажна рампа · 04"],
		"recon2.right.contents": ["Audit ledger · Clinic file #09 (erased patient’s record)", "Книга аудиту · Картка клініки №09 (запис стертої пацієнтки)"],
		"recon2.right.shift": ["Shift roster · 21:00–22:00", "Графік зміни · 21:00–22:00"],
		"recon2.right.prestamp": ["Stamp safe · Slot 2 pre-stamped for 23:55", "Сейф із печатками · Графу 2 проштамповано наперед на 23:55"],
		"recon2.right.aud07": ["Audit batch AUD-07 · Off-registry erasure order", "Партія аудиту AUD-07 · Наказ про стирання поза реєстром"],
		"recon2.fb.match_decoy": ["Match · Not a discrepancy", "Збіг · Це не розбіжність"],
		"recon2.fb.unrelated": ["Unrelated entries", "Записи не пов’язані"],
		"recon2.fb.paired_1": [
			"Discrepancy · The rule demands a live second signature. Slot 2 was stamped for 23:55 before anyone looked at the crate.",
			"Розбіжність · Правило вимагає живого другого підпису. Графу 2 проштамповано на 23:55, перш ніж хтось глянув на ящик.",
		],
		"recon2.fb.paired_2": [
			"Discrepancy · Declared as decommissioned hardware. The ledger records an erased patient’s registry file.",
			"Розбіжність · Задекларовано як списане обладнання. У книзі аудиту — реєстрова картка стертої пацієнтки.",
		],
		"recon2.fb.paired_aud07": [
			"Personal link · Batch AUD-07 authorized this transfer. The same batch erased you.",
			"Особистий зв’язок · Цю передачу санкціонувала партія AUD-07. Та сама партія стерла тебе.",
		],
		"recon2.fb.already_paired": ["Already paired", "Уже зіставлено"],
		"recon2.fb.locked": ["Take the slip, check the seal and read the ledger first", "Спершу візьми бланк, перевір пломбу й прочитай книгу аудиту"],
		"recon2.counter": ["Discrepancies {n}/2", "Розбіжності {n}/2"],
		"recon2.expose": ["File both discrepancies and expose", "Подати обидві розбіжності й викрити"],
		"recon2.hint_expose": ["Match 2 discrepancies to expose", "Зістав 2 розбіжності, щоб викрити"],
		"recon2.close": ["Close", "Закрити"],
	}


func _copy_e2_ui() -> Dictionary:
	return {
		# Toasts
		"e2.toast.sato_moved": ["Sato has gone into the Audit Office", "Сато вже зайшов до офісу аудиту"],
		"e2.toast.sato_gone": ["Sato has left for the night", "Сато пішов до ранку"],
		"e2.toast.courier_gone": ["The relief courier’s shift is over", "Зміна підмінного кур’єра скінчилася"],
		"e2.toast.audit_not_open": ["Audit Office opens at 21:15", "Офіс аудиту відчиняється о 21:15"],
		"e2.toast.audit_closed": ["Audit Office closed for the night", "Офіс аудиту зачинено на ніч"],
		"e2.toast.audit_entered": ["Audit Office · frosted glass, one desk", "Офіс аудиту · матове скло, один стіл"],
		"e2.toast.office_empty": ["No one at the desk to answer", "За столом нікому відповісти"],
		"e2.toast.intercom_done": ["Sato is already at the lobby door", "Сато вже біля дверей холу"],
		"e2.toast.intercom": ["Sato walks out to the lobby intercom", "Сато виходить до інтеркому в холі"],
		"e2.toast.night_lock": ["Locked for the night shift", "Замкнено на нічну зміну"],
		"e2.toast.slip": ["Slot 2 slip · pre-stamped for 23:55", "Бланк графи 2 · проштамповано наперед на 23:55"],
		"e2.toast.crate_09": ["Crate 09 · Slot 1 signed, Slot 2 blank", "Ящик 09 · графу 1 підписано, графа 2 порожня"],
		"e2.toast.sato_refused": ["Sato won’t testify · the safehouse terminal is still open", "Сато не свідчитиме · термінал у сховку ще доступний"],
		"e2.toast.audit_steady": ["Sato goes back behind the glass", "Сато повертається за скло"],
		"e2.toast.audit_blend": ["Out of the Audit Office · no one followed", "Офіс аудиту позаду · ніхто не пішов слідом"],
		"e2.toast.audit_break": ["Back on the street · Sato is calling the gate", "Знову на вулиці · Сато телефонує на браму"],
		"e2.toast.wh_steady": ["He waves you past the pallets", "Помахом руки він пропускає тебе повз палети"],
		"e2.toast.wh_blend": ["Through the emergency exit · no one followed", "Через аварійний вихід · ніхто не пішов слідом"],
		"e2.toast.wh_break": ["Back on the street · the storekeeper’s on the phone", "Знову на вулиці · комірник телефонує"],
		"e2.toast.lira_left": ["Stop Crate 09 before midnight", "Зупини ящик 09 до півночі"],
		"e2.toast.ban_schedule": ["Ban’s on the gate list until 21:30", "Бан у списку брами до 21:30"],
		"e2.toast.ban_gone": ["Ban’s gone for the night", "Бан пішов до ранку"],
		"e2.toast.reconcile": ["Safehouse · match the slip and the ledger before midnight", "Сховок · звір бланк із книгою аудиту до півночі"],
		"e2.toast.case_ready": ["Case 02 · safehouse desk or confront Sato", "Справа 02 · стіл у сховку або до Сато"],

		# Phone log
		"e2.log.night2": [
			"Evening 2. HIDZU releases now need two signatures.",
			"Вечір 2. Тепер на кожну видачу HIDZU потрібні два підписи.",
		],
		"e2.log.lira_met": ["Lira · Crate 09 leaves at 24:00 with a clinic file inside.", "Ліра · Ящик 09 виїде о 24:00. Усередині картка з клініки."],
		"e2.log.lira_stakes": ["Lira · Her patient worked at the registry before she was erased.", "Ліра · Її пацієнтка працювала в реєстрі, доки її не стерли."],
		"e2.log.case_accepted": ["Case 02 open: stop Crate 09 before midnight.", "Справу 02 відкрито: зупини ящик 09 до півночі."],
		"e2.log.ban_met": ["Ban · Two signatures per release: storekeeper, then auditor.", "Бан · Два підписи на видачу: комірник, потім аудитор."],
		"e2.log.ban_traced": ["Ban · Route pulled. Relief courier on his gate.", "Бан · Маршрут забрали. На його брамі підмінний кур’єр."],
		"e2.log.ban_schedule": ["Ban Kenta on the gate list until 21:30.", "Бан Кента в списку брами до 21:30."],
		"e2.log.sato_routine": ["Auditor Sato · Kissa 08 terrace until 21:15.", "Аудитор Сато · Тераса Kissa 08 до 21:15."],
		"e2.log.courier_met": ["Relief courier · Won’t lend his name.", "Підмінний кур’єр · Імені не позичає."],
		"e2.log.naila_met": ["Naila · Hatch 0415. Lobby intercom pulls the auditor from his desk.", "Найла · Прохід 0415. Інтерком у холі виманює аудитора з-за столу."],
		"e2.log.gate_signin": ["Gate entry: BAN KENTA, courier. Your face, his name.", "Запис на брамі: BAN KENTA, кур’єр. Обличчя твоє, ім’я його."],
		"e2.log.sato_terrace": ["Sato · Countersigns every release. Says he reads the form first.", "Сато · Візує кожну видачу. Каже, що спершу читає документ."],
		"e2.log.sato_doubt": ["Some Slot 2 slips reach Sato already stamped.", "Деякі бланки графи 2 доходять до Сато вже проштампованими."],
		"e2.log.sato_turned": ["Sato refuses Slot 2. Municipal audit requested.", "Сато відмовляється підписати графу 2. Подано запит на міський аудит."],
		"e2.log.sato_refused": ["Sato will not testify. Safehouse terminal still open.", "Сато не свідчитиме. Термінал у сховку ще доступний."],
		"e2.log.audit_entry": ["Audit Office entered. Lobby camera logged a routine visit.", "Вхід до офісу аудиту. Камера холу записала звичайний візит."],
		"e2.log.audit_entry_blind": ["Audit Office entered. Lobby camera returned UNTAGGED.", "Вхід до офісу аудиту. Камера холу відповіла: UNTAGGED."],
		"e2.log.intercom": ["Lobby intercom buzzed. Desk unattended.", "Інтерком у холі спрацював. Стіл без нагляду."],
		"e2.log.slip": ["Slot 2 slip taken. Pre-stamped for 23:55.", "Бланк графи 2 забрано. Проштамповано наперед на 23:55."],
		"e2.log.ledger": ["Crate 09 holds Clinic file #09. Erased patient’s record, moved off the books.", "У ящику 09 картка клініки №09. Запис стертої пацієнтки, виведений з обліку."],
		"e2.log.aud07": ["Batch AUD-07 authorized the transfer. Same batch erased your entry 14 months ago.", "Передачу санкціонувала партія AUD-07. Та сама партія 14 місяців тому стерла твій запис."],
		"e2.log.storekeeper_slot1": ["Storekeeper signed Slot 1 under orders.", "Комірник підписав графу 1 за наказом."],
		"e2.log.crate_09": ["Crate 09 seal checked. Slot 1 signed, Slot 2 blank.", "Пломбу ящика 09 перевірено. Графу 1 підписано, графа 2 порожня."],
		"e2.log.case_ready": ["Slip, seal and ledger checked. Case 02 ready at the safehouse terminal.", "Бланк, пломбу й книгу аудиту перевірено. Справа 02 готова до звірки на терміналі сховку."],
		"e2.log.audit_confrontation": ["Visitor stopped by the auditor at the glass desk.", "Аудитор зупинив відвідувача біля скляного столу."],
		"e2.log.wh_confrontation": ["UNTAGGED person stopped by storekeeper near Crate 09.", "Комірник зупинив особу UNTAGGED біля ящика 09."],
		"e2.log.audit_steady": ["Inventory story accepted. Auditor back at his desk.", "Версію з інвентаризацією прийнято. Аудитор знову за столом."],
		"e2.log.audit_blend": ["Visitor left the Audit Office. No name logged.", "Відвідувач вийшов з офісу аудиту. Імені не записано."],
		"e2.log.audit_break": ["Visitor fled the Audit Office. Auditor calling the gate.", "Відвідувач утік з офісу аудиту. Аудитор телефонує на браму."],
		"e2.log.wh_steady": ["Audit story accepted at Bay 04.", "Версію з аудитом прийнято на рампі 04."],
		"e2.log.wh_blend": ["Emergency exit used. No name logged.", "Використано аварійний вихід. Імені не записано."],
		"e2.log.wh_break": ["Bay exit confirmed. Storekeeper making a call.", "Вихід із рампи підтверджено. Комірник телефонує."],
		"e2.log.captured": ["Doors locked. Gate guard called in.", "Двері замкнено. Охоронницю викликано."],
		"e2.log.clock_2115": ["Audit Office open. Sato behind the glass.", "Офіс аудиту відчинено. Сато за склом."],
		"e2.log.clock_2130": ["Courier window closed at the HIDZU gate.", "Вікно кур’єрів на брамі HIDZU закрито."],
		"e2.log.clock_2200": ["Curfew. Kissa 08 closed. Lira at the safehouse door.", "Комендантська година. Kissa 08 зачинено. Ліра біля дверей сховку."],
		"e2.log.clock_2330": ["Last train passed. Audit Office closed. Safe and ledger locked.", "Останній потяг пройшов. Офіс аудиту зачинено. Сейф і книгу аудиту замкнено."],
		"e2.log.tier_edge": ["Hand tremor. Allow extra time for audit paperwork.", "Тремор рук. Заклади додатковий час на папери аудиту."],

		# Phone, status, contacts
		"e2.phone.case_title": ["Case 02 · Two Signatures", "Справа 02 · Два підписи"],
		"e2.phone.curiosity": ["Open questions", "Відкриті питання"],
		"e2.status.open": ["Find Lira at Kissa 08.", "Знайди Ліру біля Kissa 08."],
		"e2.status.accepted": ["Find out who signs Slot 2 before Crate 09 leaves at 24:00.", "Дізнайся, хто підписує графу 2, доки ящик 09 не виїхав о 24:00."],
		"e2.status.crate": ["Check the seal on Crate 09 in the warehouse.", "Перевір на складі пломбу ящика 09."],
		"e2.status.ledger": ["Read the Crate 09 entry in the audit ledger.", "Прочитай запис про ящик 09 у книзі аудиту."],
		"e2.status.ready": ["Confront Sato, or reconcile at the safehouse before midnight.", "Постав Сато перед фактами або зроби звірку в сховку до півночі."],
		"e2.status.done_success": ["Crate 09 stopped · quarter stays open", "Ящик 09 зупинено · квартал відкритий"],
		"e2.status.done_other": ["Midnight passed · quarter stays open", "Північ минула · квартал відкритий"],
		"e2.contact.lira.waiting": ["Under the Kissa 08 awning", "Під навісом Kissa 08"],
		"e2.contact.lira.met": ["Waiting for an answer", "Чекає на відповідь"],
		"e2.contact.lira.accepted": ["Stop Crate 09 by midnight", "Їй треба зупинити ящик 09 до півночі"],
		"e2.contact.lira.doorway": ["At the safehouse door", "Біля дверей сховку"],
		"e2.contact.ban.clean": ["At the gate until 21:30", "Біля брами до 21:30"],
		"e2.contact.ban.logged": ["At the gate · name still in the log", "Біля брами · ім’я досі в журналі"],
		"e2.contact.ban.traced": ["By Kissa 08 · route pulled", "Біля Kissa 08 · маршрут забрали"],
		"e2.contact.ban.gone": ["Off shift · gate window closed", "Зміну закінчив · вікно на брамі закрито"],
		"e2.contact.ban.gone_traced": ["Gone home · no route", "Пішов додому · без маршруту"],
		"e2.contact.sato.terrace": ["Kissa 08 terrace · 20:30–21:15", "Тераса Kissa 08 · 20:30–21:15"],
		"e2.contact.sato.office": ["Audit Office · until 23:30", "Офіс аудиту · до 23:30"],
		"e2.contact.sato.gone": ["Gone for the night", "Пішов до ранку"],
		"e2.contact.sato.refused": ["Won’t testify", "Не свідчитиме"],
		"e2.contact.sato.turned": ["Refused to sign Slot 2", "Відмовився підписати графу 2"],

		# Curiosity Map rows (one line each)
		"e2.curiosity.slot2_signer.open": ["Who signs Slot 2?", "Хто підписує графу 2?"],
		"e2.curiosity.slot2_signer.resolved": ["Kenji Sato · pre-stamped 23:55", "Кендзі Сато · штамп наперед на 23:55"],
		"e2.curiosity.crate09_contents.open": ["What’s in Crate 09?", "Що в ящику 09?"],
		"e2.curiosity.crate09_contents.resolved": ["Erased patient’s file · 24:00", "Картка стертої пацієнтки · 24:00"],
		"e2.curiosity.personal_batch.open": ["Who erased you?", "Хто тебе стер?"],
		"e2.curiosity.personal_batch.resolved": ["Batch AUD-07 · 14 months ago", "Партія AUD-07 · 14 місяців тому"],

		# Timetable and HUD boundary warnings
		"e2.tt.2100": ["Deliveries start · service hatch opens", "Початок доставок · відчиняється службовий прохід"],
		"e2.tt.2115": ["Audit Office opens · Sato leaves the terrace", "Відчиняється офіс аудиту · Сато йде з тераси"],
		"e2.tt.2130": ["Courier gate window closes", "Вікно кур’єрів на брамі закривається"],
		"e2.tt.2200": ["Curfew · Kissa 08 closes", "Комендантська година · Kissa 08 зачиняється"],
		"e2.tt.2330": ["Last train · Audit Office closes", "Останній потяг · офіс аудиту зачиняється"],
		"e2.tt.2400": ["Crate 09 leaves", "Ящик 09 виїжджає"],
		"e2.hud.warn.2115": ["Sato leaves the terrace at 21:15", "Сато піде з тераси о 21:15"],
		"e2.hud.warn.2130": ["Gate shift ends 21:30", "Зміна брами до 21:30"],
		"e2.hud.warn.2330": ["Audit Office closes at 23:30", "Офіс аудиту зачинять о 23:30"],
		"e2.hud.warn.2400": ["Crate 09 leaves at 24:00", "Ящик 09 виїде о 24:00"],
		"e2.verb.exit": ["Exit", "Вийти"],

		# Endings
		"e2.ending.success_refused.title": ["Success · Signature refused", "Успіх · У підписі відмовлено"],
		"e2.ending.success_paperwork.title": ["Success · Sham audit exposed", "Успіх · Фіктивний аудит викрито"],
		"e2.ending.bittersweet.title": ["Bittersweet", "Гіркий фінал"],
		"e2.ending.midnight.title": ["Midnight", "Північ"],
		"e2.ending.capture.title": ["Capture", "Затримання"],
		"e2.ending.breakdown.title": ["Breakdown", "Зрив"],
		"e2.ending.success_refused.line": [
			"Sato capped his pen and asked for a municipal audit. Crate 09 stays in Bay 04 with one signature.",
			"Сато надів на ручку ковпачок і попросив міського аудиту. Ящик 09 лишається на рампі 04 з одним підписом.",
		],
		"e2.ending.success_paperwork.line": [
			"The pre-stamped slip and the ledger row went out in one report. Crate 09 never reached the gate.",
			"Проштампований наперед бланк і рядок із книги аудиту пішли одним звітом. Ящик 09 до брами так і не доїхав.",
		],
		"e2.ending.bittersweet.line": [
			"Without its Slot 2 slip, Crate 09 waits another day in Bay 04. Nobody writes down why.",
			"Без бланка графи 2 ящик 09 чекає на рампі 04 ще добу. Чому — ніхто не записує.",
		],
		"e2.ending.midnight.line": [
			"At midnight the truck takes Crate 09 through the gate on two signatures, one of them stamped in advance.",
			"Опівночі вантажівка вивозить ящик 09 через браму з двома підписами, один із них проштамповано заздалегідь.",
		],
		"e2.ending.capture.line": [
			"The gate guard takes your arm in the doorway. In the custody log she writes UNTAGGED, and nothing after it.",
			"Охоронниця бере тебе за лікоть у дверях. У журналі затримань вона пише UNTAGGED, і більше нічого.",
		],
		"e2.ending.breakdown.line": [
			"Your hands lock on the wet slats of the street bench. The rain keeps working.",
			"Руки намертво стискають мокрі планки вуличної лавки. Дощ працює далі.",
		],
		"e2.ending.aud07.linked": [
			"AUD-07 is in the case file now: your erasure had a batch number, like any other release.",
			"AUD-07 тепер у справі: твоє стирання мало номер партії, як і будь-яка інша видача.",
		],
		"e2.ending.aud07.found": [
			"You saw AUD-07 in the ledger, but it never made it into the case file.",
			"Ти бачив AUD-07 у книзі аудиту, але до справи цей код так і не потрапив.",
		],
		"e2.ending.midnight.seen": [
			"You checked the seal yourself, but the gate log still calls it a routine release.",
			"Ти сам перевірив пломбу, але в журналі брами це й далі звичайна видача.",
		],
		"e2.fate.clean": [
			"Ban finished his shift with his route and his name intact.",
			"Бан допрацював зміну, а маршрут та ім’я лишилися при ньому.",
		],
		"e2.fate.logged": [
			"Ban kept his route, though his name is still on last night’s page of the gate log.",
			"Маршрут Бан зберіг, хоча його ім’я досі стоїть на вчорашній сторінці журналу брами.",
		],
		"e2.fate.traced": [
			"Ban spent the evening on the pavement by Kissa 08, watching a stranger work his gate.",
			"Бан провів вечір на тротуарі біля Kissa 08 і дивився, як на його брамі працює чужий.",
		],
		"e2.summary.clean": [
			"Nobody at HIDZU stopped you tonight, so the incident report stays blank.",
			"Сьогодні в HIDZU тебе ніхто не зупинив, тож звіт про інциденти лишається порожнім.",
		],
		"e2.summary.confrontation": [
			"Someone at HIDZU can describe you now, right down to your wet shoes.",
			"Тепер хтось у HIDZU може описати тебе аж до мокрих черевиків.",
		],
	}
