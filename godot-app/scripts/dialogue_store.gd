class_name DialogueStore
extends RefCounted
## Case 01 (Lot 041) dialogue, encounters, clues, Phone and ending copy for
## the full Evening 1 (Slice E1).
##
## Rules:
## - `EveningState` owns the clock, Paranoia, abilities, flags and endings.
##   This store reads and mutates it through deliberate actions only.
## - Knowledge over flags: physical and technical rules work once learned
##   (this run or a failed earlier one); only social consent is a dialogue gate.
## - Binary abilities only. Choices carry time cost, a qualitative stress hint
##   and a boundary warning, never a raw Paranoia number.
## - `ти` for Lira, Ban, Naila, the Phone and UI prompts; polite `ви` for
##   HIDZU notices, the gate scanner, the gate guard and the storekeeper.
## - E0 API stays: `DialogueStore.new()` builds its own EveningState, and
##   `begin_interaction()` / `choose()` keep returning view dictionaries.
##   E1 callers use `interact()`, which returns a typed InteractionResult.

signal state_changed()
signal clue_discovered(clue_id: String)
signal phone_log_added(entry: Dictionary)
signal language_changed(lang: String)
## A non-encounter action finished (or an encounter resolved): autosave point.
signal action_completed(interact_id: String)
## Departure milestone (after accepting Lira, or before the first approach).
signal departure_reached()

const C = preload("res://scripts/evening_contracts.gd")

const CLUE_IDS: Array[String] = [
	"clue_cafe_receipt",
	"clue_clinic_notice",
	"clue_van_manifest",
	"clue_gate_scanner",
]
const NPC_IDS: Array[String] = ["lira", "ban", "npc_naila", "npc_guard", "npc_storekeeper"]
const DOOR_IDS: Array[String] = [
	"door_safehouse",
	"door_emergency_exit",
	"door_to_street_gate",
	"door_to_street_hatch",
	"door_to_street",
]
## Approaching any of these before accepting Lira's job is the departure.
const DEPARTURE_IDS: Array[String] = ["ban", "npc_naila", "npc_guard", "obj_cam_terminal", "obj_service_hatch"]

const SCENE_OF := {
	"lira": C.SCENE_STREET,
	"ban": C.SCENE_STREET,
	"npc_naila": C.SCENE_STREET,
	"npc_guard": C.SCENE_STREET,
	"clue_cafe_receipt": C.SCENE_STREET,
	"clue_clinic_notice": C.SCENE_STREET,
	"clue_van_manifest": C.SCENE_STREET,
	"clue_gate_scanner": C.SCENE_STREET,
	"obj_cam_terminal": C.SCENE_STREET,
	"obj_service_hatch": C.SCENE_STREET,
	"door_safehouse": C.SCENE_STREET,
	"obj_vending_coffee": C.SCENE_STREET,
	"obj_wait_bench": C.SCENE_STREET,
	"npc_storekeeper": C.SCENE_WAREHOUSE,
	"obj_cooler_lot041": C.SCENE_WAREHOUSE,
	"obj_breaker_panel": C.SCENE_WAREHOUSE,
	"obj_cold_iron_desk": C.SCENE_WAREHOUSE,
	"door_emergency_exit": C.SCENE_WAREHOUSE,
	"door_to_street_gate": C.SCENE_WAREHOUSE,
	"door_to_street_hatch": C.SCENE_WAREHOUSE,
	"obj_safehouse_rest": C.SCENE_SAFEHOUSE,
	"obj_safehouse_research": C.SCENE_SAFEHOUSE,
	"obj_safehouse_reconcile": C.SCENE_SAFEHOUSE,
	"door_to_street": C.SCENE_SAFEHOUSE,
}

const PORTRAIT_LIRA := "res://assets/portraits/contact_lira.png"
const PORTRAIT_BAN := "res://assets/portraits/contact_ban.png"
const PORTRAIT_PHONE := "res://assets/portraits/phone.png"
## Delivered by E1-4 (Neon portraits); views reference them by contract.
const PORTRAIT_NAILA := "res://assets/portraits/contact_naila.png"
const PORTRAIT_GUARD := "res://assets/portraits/contact_guard.png"
const PORTRAIT_STOREKEEPER := "res://assets/portraits/contact_storekeeper.png"

const PHONE_LOG_ROWS := 4
## The deduction row stays on the Phone once recorded, even after later logs.
const PINNED_LOG_KEY := "log.mismatch"

# Action costs (spec §2.1). Minutes are on screen; Paranoia deltas never are.
const START_MINUTES := C.TIME_START
const MINUTES_PER_INSPECTION := 5
const MINUTES_PER_TALK := 15
const MINUTES_STAKES_WITHOUT_READ := 5
const MINUTES_GATE := 10
const MINUTES_HATCH_CODE := 10
const MINUTES_HATCH_FORCE := 20
const PARANOIA_HATCH_CODE := 5
const PARANOIA_HATCH_FORCE := 20
const MINUTES_TERMINAL := 10
const MINUTES_TERMINAL_WIPE_BLIND := 15
const PARANOIA_TERMINAL_LOOP_BLIND := 10
const PARANOIA_TERMINAL_WIPE_BLIND := 15
const MINUTES_BREAKER := 5
const PARANOIA_BREAKER_BLIND := 10
const COOLER_MINUTES_BY_TIER := [10, 15, 20, 20]
const MINUTES_COLD_IRON_STUDY := 10
const MINUTES_COLD_IRON_COPY := 15
const MINUTES_EXIT := 5
const PARANOIA_EMERGENCY_UNPREPARED := 15
const MINUTES_VENDING := 10
const PARANOIA_VENDING := -20
const MINUTES_DOOR := 5
const MINUTES_REST := 20
const PARANOIA_REST := -30
const MINUTES_RESEARCH := 20
const MINUTES_HANDOFF := 10
# Encounters (spec §2.2).
const PARANOIA_GRAB_ON_CAMERA := 15
const MINUTES_BLUFF_EXTRA := 10
const PARANOIA_BLUFF_BOX := 10
const PARANOIA_BACK_OFF := 10
const MINUTES_RETREAT := 5
const PARANOIA_RETREAT := 15
const MINUTES_SLIP_OUT := 5
const MINUTES_BREAK_AWAY := 10
const PARANOIA_BREAK_AWAY := 30

const ENC_COOLER_BAN := "enc_cooler_ban"
const ENC_CONFRONTATION := "enc_warehouse_confrontation"

## Verbatim lines from docs/concept/untagged.md §6 (outer speech quotes aside).
const LOCKED_CANON_KEYS: Array[String] = [
	"log.start",
	"lira.first.say2",
	"lira.accept.say2",
	"guard.choice.sign_in",
	"lira.handoff.say1",
	"recon.extract_title",
	"ending.success.line",
	"ending.bittersweet.line",
	"ending.midnight.line",
	"ending.capture.line",
	"ending.breakdown.line",
	"fate.traced",
	"fate.logged",
	"fate.clean",
]

## Campaign-only copy: added to the table only while `campaign_enabled` is on,
## so the isolated Evening 1 copy table and manifest stay unchanged.
const CAMPAIGN_COPY := {
	"campaign.action.evening2": ["Continue to Evening 2", "Далі: Вечір 2"],
	"campaign.pause.evening1": ["Evening 1 · Lot 041", "Вечір 1 · Партія 041"],
	"campaign.pause.evening2": ["Evening 2 · Two Signatures", "Вечір 2 · Два підписи"],
}

var state: EveningState
var lang: String = "uk"
var phone_logs: Array[Dictionary] = []
## Set by the router when a CampaignStore is active: the Success card then
## offers a third action, "evening2" (Continue to Evening 2).
var campaign_enabled: bool = false:
	set(value):
		campaign_enabled = value
		if value:
			_copy.merge(CAMPAIGN_COPY, true)

# key -> [en, uk]
var _copy: Dictionary = {}

# --- E0-compatible read-only views of EveningState ----------------------------

var clock_minutes: int:
	get:
		return state.clock_minutes
var facts: Dictionary:
	get:
		return state.facts
var discovered_clues: Array[String]:
	get:
		return state.clues
var talked_lira: bool:
	get:
		return state.met.has("lira")
var talked_ban: bool:
	get:
		return state.met.has("ban")
var case_accepted: bool:
	get:
		return state.flag("case_accepted")
var ban_cooperated: bool:
	get:
		return state.flag("ban_cooperated")
var case_ready: bool:
	get:
		return state.case_ready


func _init(evening_state: EveningState = null) -> void:
	state = evening_state if evening_state != null else EveningState.new()
	_copy = _build_copy()
	state.state_changed.connect(_on_state_changed)
	state.paranoia_changed.connect(_on_paranoia_changed)
	state.ban_departed.connect(_on_ban_departed)
	state.curfew_started.connect(_on_curfew_started)
	state.last_train_passed.connect(_on_last_train_passed)
	_log_start()


# --- Language -----------------------------------------------------------------

func set_language(code: String) -> void:
	var next := "en" if code == "en" else "uk"
	if next == lang:
		return
	lang = next
	language_changed.emit(lang)
	state_changed.emit()


func toggle_language() -> void:
	set_language("en" if lang == "uk" else "uk")


func t(key: String, args: Dictionary = {}) -> String:
	if not _copy.has(key):
		push_warning("DialogueStore: missing copy key '%s'" % key)
		return key
	var pair: Array = _copy[key]
	var text := String(pair[0] if lang == "en" else pair[1])
	return text.format(args) if not args.is_empty() else text


## True when `key` is in the table (campaign keys only while `campaign_enabled`).
func has_copy(key: String) -> bool:
	return _copy.has(key)


func get_clock_text() -> String:
	return C.format_clock(state.clock_minutes)


# --- World labels ---------------------------------------------------------------

func get_label(interact_id: String) -> String:
	var key := "label.%s" % interact_id
	return t(key) if _copy.has(key) else interact_id


func get_verb(kind: String) -> String:
	match kind:
		"talk", "npc", "person":
			return t("verb.talk")
		"door":
			return t("verb.enter")
		"use":
			return t("verb.use")
		_:
			return t("verb.inspect")


func get_kind(interact_id: String) -> String:
	if NPC_IDS.has(interact_id):
		return "talk"
	if DOOR_IDS.has(interact_id):
		return "door"
	if CLUE_IDS.has(interact_id):
		return "inspect"
	return "use"


func is_inspected(interact_id: String) -> bool:
	if NPC_IDS.has(interact_id):
		return state.met.has(interact_id)
	return state.clues.has(interact_id)


## World prompt metadata: what pressing the interact key here costs right now.
func get_prompt(interact_id: String) -> Dictionary:
	var meta := get_world_action_meta(interact_id)
	var reason := _decline_reason(interact_id)
	meta.merge({
		"id": interact_id,
		"label": get_label(interact_id),
		"kind": get_kind(interact_id),
		"verb": get_verb(get_kind(interact_id)),
		"available": reason.is_empty(),
		"reason_key": reason,
	})
	return meta


## What a single press on this world target commits before any modal shows:
## {time_cost_min, stress_hint ("up" / "down" / ""), boundary_warning ("21:30" /
## "22:00" / "24:00" / "")}. Spec §1.2: the hovered tag shows it before the press.
## A press that would be declined (Ban gone, hatch closed, wrong room) costs nothing.
func get_world_action_meta(interact_id: String) -> Dictionary:
	if not SCENE_OF.has(interact_id) or not _decline_reason(interact_id).is_empty():
		return {"time_cost_min": 0, "stress_hint": "", "boundary_warning": ""}
	var cost := _prompt_cost(interact_id)
	var meta := state.preview(int(cost[0]), int(cost[1]))
	# An untagged intruder walking up to the Storekeeper opens the confrontation at once.
	if interact_id == "npc_storekeeper" and _intruder_at_risk():
		meta["stress_hint"] = "up"
	return meta


# --- Interactions -----------------------------------------------------------------

## E1 entry point. Returns EveningContracts.outcome(result, payload):
## MODAL {view, panel?}, TRANSITION {scene, spawn}, INSTANT {toast_key},
## DECLINED {toast_key, reason}. WorldInteraction locks movement only on
## MODAL / TRANSITION, so a declined or instant press can never deadlock.
func interact(interact_id: String) -> Dictionary:
	if state.is_ended():
		return C.outcome(C.InteractionResult.DECLINED, {"reason": "ended", "toast_key": ""})
	if state.in_encounter:
		return C.outcome(C.InteractionResult.MODAL, {"view": _encounter_view(), "encounter": state.encounter_id})
	var reason := _decline_reason(interact_id)
	if not reason.is_empty():
		return C.outcome(C.InteractionResult.DECLINED, {"reason": reason, "toast_key": reason, "toast": _toast_text(reason)})
	if DEPARTURE_IDS.has(interact_id):
		_mark_departure()
	var out := _open(interact_id)
	return _finish(interact_id, out)


## E0 entry point: the view to show, or {} when nothing opens.
func begin_interaction(interact_id: String) -> Dictionary:
	var out := interact(interact_id)
	return out.get("view", {})


## Pick a choice in the open view. Returns the next view, or a close payload
## {close, result, toast_key, toast, transition?, ending?, panel?}.
func choose(interact_id: String, choice_id: String) -> Dictionary:
	if state.is_ended():
		return _ending_close()
	var out: Dictionary
	if state.in_encounter:
		out = _encounter_choose(choice_id)
	else:
		out = _choose(interact_id, choice_id)
	return _finish(interact_id, out)


func _finish(interact_id: String, out: Dictionary) -> Dictionary:
	if state.is_ended():
		return _ending_close()
	if not state.in_encounter:
		action_completed.emit(interact_id)
	return out


func _decline_reason(interact_id: String) -> String:
	if not SCENE_OF.has(interact_id):
		push_warning("DialogueStore: unknown interactable '%s'" % interact_id)
		return "toast.unknown"
	if String(SCENE_OF[interact_id]) != state.current_scene:
		return "toast.not_here"
	match interact_id:
		"ban":
			if not state.is_ban_present():
				return "toast.ban_gone"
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
		"npc_naila":
			return _modal(_naila_open())
		"npc_guard":
			return _modal(_guard_view(true))
		"obj_cam_terminal":
			return _modal(_terminal_view())
		"obj_service_hatch":
			return _modal(_hatch_view())
		"obj_vending_coffee":
			return _modal(_vending_view())
		"obj_wait_bench":
			return _modal(_wait_view("obj_wait_bench"))
		"door_safehouse":
			return _transition(C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY, MINUTES_DOOR, 0)
		"npc_storekeeper":
			return _modal(_storekeeper_open())
		"obj_cooler_lot041":
			return _modal(_cooler_view())
		"obj_breaker_panel":
			return _modal(_breaker_view())
		"obj_cold_iron_desk":
			return _modal(_cold_iron_view())
		"door_emergency_exit":
			return _transition(C.SCENE_STREET, C.SPAWN_STREET_FROM_EMERGENCY, MINUTES_EXIT, _emergency_paranoia())
		"door_to_street_gate":
			return _transition(C.SCENE_STREET, C.SPAWN_STREET_FROM_GATE, MINUTES_EXIT, 0)
		"door_to_street_hatch":
			return _transition(C.SCENE_STREET, C.SPAWN_STREET_FROM_HATCH, MINUTES_EXIT, 0)
		"obj_safehouse_rest":
			return _modal(_wait_view("obj_safehouse_rest"))
		"obj_safehouse_research":
			return _modal(_research_view())
		"obj_safehouse_reconcile":
			var view := _reconcile_view()
			var panel := "reconciliation" if state.flag("has_clinic_receipt") else ""
			return C.outcome(C.InteractionResult.MODAL, {"view": view, "panel": panel})
		"door_to_street":
			return _transition(C.SCENE_STREET, C.SPAWN_STREET_FROM_SAFEHOUSE, MINUTES_DOOR, 0)
	return C.outcome(C.InteractionResult.DECLINED, {"reason": "toast.unknown", "toast_key": "toast.unknown"})


func _choose(interact_id: String, choice_id: String) -> Dictionary:
	if CLUE_IDS.has(interact_id):
		return _close("")
	match interact_id:
		"lira":
			return _lira_choose(choice_id)
		"ban":
			return _ban_choose(choice_id)
		"npc_naila":
			return _naila_choose(choice_id)
		"npc_guard":
			return _guard_choose(choice_id)
		"obj_cam_terminal":
			return _terminal_choose(choice_id)
		"obj_service_hatch":
			return _hatch_choose(choice_id)
		"obj_vending_coffee":
			return _vending_choose(choice_id)
		"obj_wait_bench", "obj_safehouse_rest":
			return _wait_choose(interact_id, choice_id)
		"obj_cooler_lot041":
			return _cooler_choose(choice_id)
		"obj_breaker_panel":
			return _breaker_choose(choice_id)
		"obj_cold_iron_desk":
			return _cold_iron_choose(choice_id)
		"obj_safehouse_research":
			return _research_choose(choice_id)
	return _close("")


func _prompt_cost(interact_id: String) -> Array:
	if CLUE_IDS.has(interact_id):
		return [0 if state.clues.has(interact_id) else MINUTES_PER_INSPECTION, 0]
	match interact_id:
		"lira":
			if not state.met.has(interact_id):
				return [MINUTES_PER_TALK, 0]
			# The box handoff is the one return visit that moves the clock.
			var handoff := state.flag("has_insulin_box") and not state.flag("has_clinic_receipt")
			return [MINUTES_HANDOFF if handoff else 0, 0]
		"ban", "npc_naila":
			return [0 if state.met.has(interact_id) else MINUTES_PER_TALK, 0]
		"door_safehouse", "door_to_street":
			return [MINUTES_DOOR, 0]
		"door_emergency_exit":
			return [MINUTES_EXIT, _emergency_paranoia()]
		"door_to_street_gate", "door_to_street_hatch":
			return [MINUTES_EXIT, 0]
	return [0, 0]


func _mark_departure() -> void:
	if state.departed:
		return
	state.departed = true
	departure_reached.emit()


# --- Clues ------------------------------------------------------------------------

func _inspect_clue(clue_id: String) -> Dictionary:
	var lines: Array[String] = []
	for i in range(1, 4):
		var key := "%s.line%d" % [clue_id, i]
		if _copy.has(key):
			lines.append(t(key))
	var gesture := ""
	if not state.clues.has(clue_id):
		state.clues.append(clue_id)
		_log("LOG", "%s.log" % clue_id)
		clue_discovered.emit(clue_id)
		if clue_id == "clue_gate_scanner":
			state.facts["gate_window_2130"] = true
			state.meta_knowledge["gate_window_2130"] = true
		if _has_bay04_mismatch() and not state.facts.has("bay04_mismatch"):
			state.facts["bay04_mismatch"] = true
			_log("CHECK", "log.mismatch")
		_update_case_ready()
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


func _has_bay04_mismatch() -> bool:
	return state.clues.has("clue_van_manifest") and state.clues.has("clue_clinic_notice")


# --- Lira -------------------------------------------------------------------------

func _lira_open() -> Dictionary:
	if not state.met.has("lira"):
		state.met["lira"] = true
		_log("LOG", "log.lira_met")
		state.spend(MINUTES_PER_TALK)
		return _lira_view("lira.first.gesture", ["lira.first.say1", "lira.first.say2"])
	var gesture_key := "lira.doorway.gesture" if state.is_curfew() else "lira.return.gesture"
	return _lira_view(gesture_key, [_lira_return_line()])


func _lira_return_line() -> String:
	if state.flag("has_clinic_receipt"):
		return "lira.after.say1"
	if state.flag("has_insulin_box"):
		return "lira.box.say1"
	return "lira.return.accepted" if case_accepted else "lira.return.waiting"


func _lira_choose(choice_id: String) -> Dictionary:
	match choice_id:
		"read_people":
			if state.facts.has("lira_stakes"):
				return _lira_view("", ["lira.read.done"])
			var lit := state.is_ability_lit(C.ABILITY_READ_PEOPLE)
			state.facts["lira_stakes"] = true
			_log("LOG", "log.lira_stakes")
			state.spend(0 if lit else MINUTES_STAKES_WITHOUT_READ)
			return _lira_view("lira.read.gesture" if lit else "lira.stakes.gesture", ["lira.read.say1", "lira.read.say2"])
		"evidence":
			var evidence := _lira_evidence()
			if evidence.is_empty() or state.facts.has("lira_contradiction"):
				return _lira_view("", ["lira.read.done"])
			state.facts["lira_contradiction"] = evidence
			_log("CHECK", "log.lira_contradiction")
			_changed()
			if evidence == "clue_van_manifest":
				return _lira_view("lira.evidence.van.gesture", ["lira.evidence.van.say1", "lira.evidence.van.say2"])
			return _lira_view("lira.evidence.notice.gesture", ["lira.evidence.notice.say1", "lira.evidence.notice.say2"])
		"accept":
			if case_accepted:
				return _lira_view("", ["lira.return.accepted"])
			state.set_flag("case_accepted", true)
			_log("CHECK", "log.case_accepted")
			_update_case_ready()
			_changed()
			_mark_departure()
			return _lira_view("lira.accept.gesture", ["lira.accept.say1", "lira.accept.say2"])
		"handoff":
			if not state.flag("has_insulin_box"):
				return _lira_view("", [_lira_return_line()])
			state.set_flag("has_insulin_box", false)
			state.set_flag("has_clinic_receipt", true)
			state.handoff_minutes = state.clock_minutes + MINUTES_HANDOFF
			_log("CHECK", "log.handoff")
			state.spend(MINUTES_HANDOFF)
			return _lira_view("lira.handoff.gesture", ["lira.handoff.say1"])
		"debrief":
			if not _has_cold_iron() or state.facts.has("lira_debrief"):
				return _lira_view("", ["lira.read.done"])
			state.facts["lira_debrief"] = true
			_changed()
			if state.flag("cold_iron_copied"):
				return _lira_view("lira.debrief.gesture", ["lira.debrief.copy.say1", "lira.debrief.copy.say2"])
			return _lira_view("lira.debrief.gesture", ["lira.debrief.seen.say1"])
		_:
			if state.flag("has_clinic_receipt"):
				return _close("toast.reconcile")
			return _close("toast.lira_left" if case_accepted else "")


func _lira_evidence() -> String:
	if state.clues.has("clue_van_manifest"):
		return "clue_van_manifest"
	if state.clues.has("clue_clinic_notice"):
		return "clue_clinic_notice"
	return ""


func _has_cold_iron() -> bool:
	return state.flag("cold_iron_recognized") or state.flag("cold_iron_copied")


func _lira_view(gesture_key: String, line_keys: Array[String]) -> Dictionary:
	var choices: Array[Dictionary] = []
	if state.flag("has_clinic_receipt"):
		if _has_cold_iron():
			choices.append(_choice("debrief", t("lira.choice.debrief"), t("tag.cold_iron"), "clue", state.facts.has("lira_debrief")))
		choices.append(_choice("leave", t("lira.choice.going")))
	elif state.flag("has_insulin_box"):
		choices.append(_choice("handoff", t("lira.choice.handoff"), "", "", false, MINUTES_HANDOFF))
		choices.append(_choice("leave", t("lira.choice.later")))
	else:
		var stakes_used := state.facts.has("lira_stakes")
		var read_lit := state.is_ability_lit(C.ABILITY_READ_PEOPLE)
		var read := _choice("read_people", t("lira.choice.read"), t("tag.read_people"), "ability", stakes_used,
			0 if read_lit or stakes_used else MINUTES_STAKES_WITHOUT_READ)
		read["tag_lit"] = read_lit and not stakes_used
		choices.append(read)
		var evidence := _lira_evidence()
		var told := state.facts.has("lira_contradiction")
		if told:
			evidence = String(state.facts["lira_contradiction"])
		if evidence == "clue_van_manifest":
			choices.append(_choice("evidence", t("lira.choice.van"), t("tag.bay04"), "clue", told))
		elif evidence == "clue_clinic_notice":
			choices.append(_choice("evidence", t("lira.choice.notice"), t("tag.notice"), "clue", told))
		if not case_accepted:
			choices.append(_choice("accept", t("lira.choice.accept")))
		choices.append(_choice("leave", t("lira.choice.going") if case_accepted else t("lira.choice.later")))
	return _view("lira", PORTRAIT_LIRA, gesture_key, line_keys, choices)


# --- Ban ----------------------------------------------------------------------------

func _ban_open() -> Dictionary:
	if not state.met.has("ban"):
		state.met["ban"] = true
		_log("LOG", "log.ban_met")
		_update_case_ready()
		state.spend(MINUTES_PER_TALK)
		return _ban_view("ban.first.gesture", ["ban.first.say1"])
	return _ban_view("ban.return.gesture", ["ban.return.cooperating" if ban_cooperated else "ban.return.waiting"])


func _ban_choose(choice_id: String) -> Dictionary:
	match choice_id:
		"negotiate":
			if state.facts.has("ban_gate_window"):
				return _ban_view("", ["ban.return.cooperating" if ban_cooperated else "ban.return.waiting"])
			state.facts["ban_gate_window"] = true
			_log("LOG", "log.ban_window")
			if not state.is_ability_lit(C.ABILITY_NEGOTIATE):
				_update_case_ready()
				_changed()
				return _ban_view("ban.negotiate.locked.gesture", ["ban.negotiate.locked.say1"])
			# Negotiate lit: Ban lends his name without extra proof.
			_set_ban_cooperated()
			_update_case_ready()
			_changed()
			return _ban_view("ban.negotiate.gesture", ["ban.negotiate.say1", "ban.negotiate.say2"])
		"evidence":
			var evidence := _ban_evidence()
			if evidence.is_empty() or state.facts.has("ban_evidence"):
				return _ban_view("", ["ban.return.cooperating" if ban_cooperated else "ban.return.waiting"])
			state.facts["ban_evidence"] = evidence
			_set_ban_cooperated()
			_update_case_ready()
			_changed()
			if evidence == "clue_van_manifest":
				return _ban_view("ban.evidence.van.gesture", ["ban.evidence.van.say1", "ban.evidence.van.say2"])
			return _ban_view("ban.evidence.scanner.gesture", ["ban.evidence.scanner.say1", "ban.evidence.scanner.say2"])
		_:
			return _close("toast.ban_window" if ban_cooperated else "")


func _set_ban_cooperated() -> void:
	if ban_cooperated:
		return
	state.set_flag("ban_cooperated", true)
	_log("CHECK", "log.ban_cooperated")


func _ban_evidence() -> String:
	if state.clues.has("clue_van_manifest"):
		return "clue_van_manifest"
	if state.clues.has("clue_gate_scanner"):
		return "clue_gate_scanner"
	return ""


func _ban_view(gesture_key: String, line_keys: Array[String]) -> Dictionary:
	var choices: Array[Dictionary] = []
	var negotiated := state.facts.has("ban_gate_window")
	var negotiate := _choice("negotiate", t("ban.choice.negotiate"), t("tag.negotiate"), "ability", negotiated)
	negotiate["tag_lit"] = state.is_ability_lit(C.ABILITY_NEGOTIATE) and not negotiated
	choices.append(negotiate)
	var evidence := _ban_evidence()
	var shown := state.facts.has("ban_evidence")
	if shown:
		evidence = String(state.facts["ban_evidence"])
	if evidence == "clue_van_manifest":
		choices.append(_choice("evidence", t("ban.choice.van"), t("tag.bay04"), "clue", shown))
	elif evidence == "clue_gate_scanner":
		choices.append(_choice("evidence", t("ban.choice.scanner"), t("tag.scanner"), "clue", shown))
	choices.append(_choice("leave", t("ban.choice.later")))
	return _view("ban", PORTRAIT_BAN, gesture_key, line_keys, choices)


# --- Naila --------------------------------------------------------------------------

func _naila_open() -> Dictionary:
	if not state.met.has("npc_naila"):
		state.met["npc_naila"] = true
		state.set_flag("naila_briefed", true)
		state.learn_rule("hatch_code")
		state.learn_rule("terminal_menu")
		state.learn_rule("cold_iron_desk")
		_log("LOG", "log.naila_met")
		state.spend(MINUTES_PER_TALK)
		return _naila_view("naila.first.gesture", ["naila.first.say1", "naila.first.say2", "naila.first.say3"])
	return _naila_view("naila.return.gesture", ["naila.return.say1"])


func _naila_choose(choice_id: String) -> Dictionary:
	if choice_id == "why" and not state.facts.has("naila_why"):
		state.facts["naila_why"] = true
		_changed()
		return _naila_view("naila.why.gesture", ["naila.why.say1"])
	if choice_id == "why":
		return _naila_view("", ["naila.return.say1"])
	return _close("toast.naila_code")


func _naila_view(gesture_key: String, line_keys: Array[String]) -> Dictionary:
	var choices: Array[Dictionary] = [
		_choice("why", t("naila.choice.why"), "", "", state.facts.has("naila_why")),
		_choice("leave", t("naila.choice.later")),
	]
	return _view("npc_naila", PORTRAIT_NAILA, gesture_key, line_keys, choices)


# --- Gate guard (polite ви) ---------------------------------------------------------

func _guard_view(opening: bool) -> Dictionary:
	var gesture_key := ""
	if opening:
		gesture_key = "guard.return.gesture" if state.met.has("npc_guard") else "guard.first.gesture"
		state.met["npc_guard"] = true
	var line_key := "guard.window.say1"
	if state.is_curfew():
		line_key = "guard.curfew.say1"
	elif state.clock_minutes >= C.TIME_BAN_CLOSE:
		line_key = "guard.closed.say1"
	elif state.clock_minutes < C.TIME_GATE_OPEN:
		line_key = "guard.early.say1"
	elif not ban_cooperated:
		line_key = "guard.noname.say1"
	var choices: Array[Dictionary] = []
	if state.is_ban_gate_open() and ban_cooperated:
		choices.append(_choice("sign_in", t("guard.choice.sign_in"), t("tag.ban_name"), "clue", false,
			MINUTES_GATE, state.camera_exposure_cost()))
	choices.append(_choice("leave", t("guard.choice.leave")))
	return _view("npc_guard", PORTRAIT_GUARD, gesture_key, [line_key], choices)


func _guard_choose(choice_id: String) -> Dictionary:
	if choice_id != "sign_in":
		return _close("")
	if not (state.is_ban_gate_open() and ban_cooperated):
		return _guard_view(false)
	var exposure := _camera_exposure()
	state.set_flag("signed_in_as_ban", true)
	_log("CHECK", "log.gate_signin")
	return _transition(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_GATE, MINUTES_GATE, exposure, "gate", "toast.signed_in")


## Camera exposure for the action about to happen; logs the [CAM] line.
func _camera_exposure() -> int:
	var exposure := state.camera_exposure_cost()
	if exposure > 0:
		_log("CAM", "log.cam_face")
	return exposure


# --- Street camera terminal -----------------------------------------------------------

func _terminal_skilled() -> bool:
	return state.knows("terminal_menu") or state.is_ability_lit(C.ABILITY_TERMINAL_CRAFT)


func _terminal_view() -> Dictionary:
	var looped := state.flag("street_cameras_looped")
	var traced := state.flag("ban_trace_recorded")
	var line_keys: Array[String] = ["obj_cam_terminal.line1"]
	line_keys.append("obj_cam_terminal.known" if _terminal_skilled() else "obj_cam_terminal.blind")
	if looped and not traced:
		line_keys.append("obj_cam_terminal.looped")
	var skilled := _terminal_skilled()
	var exposure := state.camera_exposure_cost()
	var choices: Array[Dictionary] = []
	if not looped:
		choices.append(_choice("loop", t("terminal.choice.loop"), _skill_tag(), "ability" if skilled else "", false,
			MINUTES_TERMINAL, (0 if skilled else PARANOIA_TERMINAL_LOOP_BLIND) + exposure))
	if traced:
		choices.append(_choice("wipe", t("terminal.choice.wipe"), _skill_tag(), "ability" if skilled else "", false,
			MINUTES_TERMINAL if skilled else MINUTES_TERMINAL_WIPE_BLIND,
			(0 if skilled else PARANOIA_TERMINAL_WIPE_BLIND) + exposure))
	choices.append(_choice("leave", t("choice.step_away")))
	return _device_view("obj_cam_terminal", line_keys, choices)


func _skill_tag() -> String:
	if state.is_ability_lit(C.ABILITY_TERMINAL_CRAFT):
		return t("tag.terminal_craft")
	if state.knows("terminal_menu"):
		return t("tag.naila_notes")
	return ""


func _terminal_choose(choice_id: String) -> Dictionary:
	var skilled := _terminal_skilled()
	match choice_id:
		"loop":
			if state.flag("street_cameras_looped"):
				return _terminal_view()
			var exposure := _camera_exposure()
			state.set_flag("street_cameras_looped", true)
			_log("CAM", "log.cams_looped")
			state.spend(MINUTES_TERMINAL, (0 if skilled else PARANOIA_TERMINAL_LOOP_BLIND) + exposure)
			return _close("toast.cams_looped")
		"wipe":
			if not state.flag("ban_trace_recorded"):
				return _terminal_view()
			var exposure := _camera_exposure()
			state.set_flag("ban_trace_recorded", false)
			state.set_flag("street_cameras_looped", true)
			_log("CAM", "log.trace_wiped")
			state.spend(MINUTES_TERMINAL if skilled else MINUTES_TERMINAL_WIPE_BLIND,
				(0 if skilled else PARANOIA_TERMINAL_WIPE_BLIND) + exposure)
			return _close("toast.trace_wiped")
	return _close("")


# --- Service hatch --------------------------------------------------------------------

func _hatch_view() -> Dictionary:
	var line_keys: Array[String] = ["obj_service_hatch.line1"]
	var choices: Array[Dictionary] = []
	if state.knows("hatch_code"):
		line_keys.append("obj_service_hatch.code")
		choices.append(_choice("code", t("hatch.choice.code"), t("tag.naila_code"), "clue", false,
			MINUTES_HATCH_CODE, PARANOIA_HATCH_CODE))
	else:
		line_keys.append("obj_service_hatch.blind")
	choices.append(_choice("force", t("hatch.choice.force"), "", "", false, MINUTES_HATCH_FORCE, PARANOIA_HATCH_FORCE))
	choices.append(_choice("leave", t("choice.step_away")))
	return _device_view("obj_service_hatch", line_keys, choices)


func _hatch_choose(choice_id: String) -> Dictionary:
	match choice_id:
		"code":
			if not state.knows("hatch_code"):
				return _hatch_view()
			_log("LOG", "log.hatch_code")
			return _transition(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, MINUTES_HATCH_CODE, PARANOIA_HATCH_CODE, "hatch")
		"force":
			_log("LOG", "log.hatch_forced")
			return _transition(C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH, MINUTES_HATCH_FORCE, PARANOIA_HATCH_FORCE, "hatch")
	return _close("")


# --- Vending coffee & waiting -----------------------------------------------------------

func _vending_view() -> Dictionary:
	var choices: Array[Dictionary] = [
		_choice("drink", t("vending.choice.drink"), "", "", false, MINUTES_VENDING, PARANOIA_VENDING),
		_choice("leave", t("choice.step_away")),
	]
	var line_keys: Array[String] = ["obj_vending_coffee.line1"]
	return _device_view("obj_vending_coffee", line_keys, choices)


func _vending_choose(choice_id: String) -> Dictionary:
	if choice_id != "drink" or state.flag("vending_used"):
		return _close("")
	state.set_flag("vending_used", true)
	_log("BIO", "log.coffee")
	state.spend(MINUTES_VENDING, PARANOIA_VENDING)
	return _close("toast.coffee")


func _wait_view(interact_id: String) -> Dictionary:
	var line_keys: Array[String] = ["%s.line1" % interact_id]
	var choices: Array[Dictionary] = []
	if interact_id == "obj_safehouse_rest" and state.paranoia > 0 and state.clock_minutes <= C.TIME_MIDNIGHT:
		choices.append(_choice("rest", t("rest.choice.rest"), "", "", false, MINUTES_REST, PARANOIA_REST))
	var window := state.next_wait_window()
	if window >= 0:
		var wait_text := t("choice.wait_until", {"time": C.format_clock(window)})
		var blend := interact_id == "obj_wait_bench" and state.wait_paranoia_cost() == 0
		choices.append(_choice("wait", wait_text, t("tag.blend_in") if blend else "", "ability" if blend else "", false,
			window - state.clock_minutes, state.wait_paranoia_cost()))
	else:
		line_keys.append("wait.none")
	choices.append(_choice("leave", t("choice.step_away")))
	return _device_view(interact_id, line_keys, choices)


func _wait_choose(interact_id: String, choice_id: String) -> Dictionary:
	match choice_id:
		"rest":
			if interact_id != "obj_safehouse_rest" or state.paranoia <= 0 or state.clock_minutes > C.TIME_MIDNIGHT:
				return _wait_view(interact_id)
			_log("BIO", "log.rest")
			state.spend(MINUTES_REST, PARANOIA_REST)
			return _close("toast.rested")
		"wait":
			var result := state.wait_until_next_window()
			if not bool(result["ok"]):
				return _wait_view(interact_id)
			var time_text := C.format_clock(int(result["window"]))
			_log("CLOCK", "log.waited", {"time": time_text})
			return _close("toast.waited", {"time": time_text})
	return _close("")


# --- Warehouse ----------------------------------------------------------------------------

func _storekeeper_open() -> Dictionary:
	var choices: Array[Dictionary] = [_choice("leave", t("storekeeper.choice.leave"))]
	if state.flag("signed_in_as_ban"):
		state.met["npc_storekeeper"] = true
		return _view("npc_storekeeper", PORTRAIT_STOREKEEPER, "storekeeper.courier.gesture", ["storekeeper.courier.say1"], choices)
	if state.flag("warehouse_breaker_tripped"):
		return _view("npc_storekeeper", PORTRAIT_STOREKEEPER, "storekeeper.busy.gesture", ["storekeeper.busy.say1"], choices)
	# An untagged intruder walking up to him under a live camera is cornering himself.
	return _open_encounter(ENC_CONFRONTATION)


func _cooler_minutes() -> int:
	return int(COOLER_MINUTES_BY_TIER[state.get_tier()])


func _intruder_at_risk() -> bool:
	return not state.flag("warehouse_breaker_tripped") and not state.flag("signed_in_as_ban")


func _cooler_view() -> Dictionary:
	var line_keys: Array[String] = []
	var choices: Array[Dictionary] = []
	if state.flag("has_insulin_box") or state.flag("has_clinic_receipt"):
		var silent := state.flag("warehouse_breaker_tripped")
		line_keys.append("obj_cooler_lot041.empty_dark" if silent else "obj_cooler_lot041.empty")
	else:
		var dark := state.flag("warehouse_breaker_tripped")
		line_keys.append("obj_cooler_lot041.dark" if dark else "obj_cooler_lot041.line1")
		if not dark:
			line_keys.append("obj_cooler_lot041.camera")
		if state.get_tier() >= C.ParanoiaTier.TENSE:
			line_keys.append("obj_cooler_lot041.shaky")
		var take := _choice("take", t("cooler.choice.take"), "", "", false, _cooler_minutes())
		if not dark:
			take["stress_hint"] = "up"
		choices.append(take)
	choices.append(_choice("leave", t("choice.step_away")))
	return _device_view("obj_cooler_lot041", line_keys, choices)


func _cooler_choose(choice_id: String) -> Dictionary:
	if choice_id != "take" or state.flag("has_insulin_box") or state.flag("has_clinic_receipt"):
		return _close("")
	if state.flag("warehouse_breaker_tripped"):
		state.set_flag("has_insulin_box", true)
		_log("CHECK", "log.box")
		state.spend(_cooler_minutes())
		return _close("toast.box")
	if state.flag("signed_in_as_ban"):
		return _open_encounter(ENC_COOLER_BAN)
	return _open_encounter(ENC_CONFRONTATION)


func _breaker_skilled() -> bool:
	return state.knows("terminal_menu") or state.is_ability_lit(C.ABILITY_TERMINAL_CRAFT)


func _breaker_view() -> Dictionary:
	var choices: Array[Dictionary] = []
	var line_keys: Array[String] = ["obj_breaker_panel.line1"]
	if state.flag("warehouse_breaker_tripped"):
		line_keys.append("obj_breaker_panel.tripped")
	else:
		var skilled := _breaker_skilled()
		choices.append(_choice("trip", t("breaker.choice.trip"), _skill_tag(), "ability" if skilled else "", false,
			MINUTES_BREAKER, 0 if skilled else PARANOIA_BREAKER_BLIND))
	choices.append(_choice("leave", t("choice.step_away")))
	return _device_view("obj_breaker_panel", line_keys, choices)


func _breaker_choose(choice_id: String) -> Dictionary:
	if choice_id != "trip" or state.flag("warehouse_breaker_tripped"):
		return _close("")
	state.set_flag("warehouse_breaker_tripped", true)
	_log("SYS", "log.breaker")
	state.spend(MINUTES_BREAKER, 0 if _breaker_skilled() else PARANOIA_BREAKER_BLIND)
	return _close("toast.breaker")


func _cold_iron_view() -> Dictionary:
	var line_keys: Array[String] = ["obj_cold_iron_desk.line1"]
	var choices: Array[Dictionary] = []
	if state.flag("cold_iron_copied"):
		line_keys.append("obj_cold_iron_desk.copied")
	else:
		if state.flag("cold_iron_recognized"):
			line_keys.append("obj_cold_iron_desk.seen")
		var risky := _intruder_at_risk()
		if not state.flag("cold_iron_recognized"):
			var study := _choice("study", t("cold_iron.choice.study"), t("tag.naila_notes") if state.knows("cold_iron_desk") else "",
				"clue" if state.knows("cold_iron_desk") else "", false, _cold_iron_study_minutes())
			if risky:
				study["stress_hint"] = "up"
			choices.append(study)
		var copy := _choice("copy", t("cold_iron.choice.copy"), "", "", false, MINUTES_COLD_IRON_COPY)
		if risky:
			copy["stress_hint"] = "up"
		choices.append(copy)
	choices.append(_choice("leave", t("choice.step_away")))
	return _device_view("obj_cold_iron_desk", line_keys, choices)


func _cold_iron_study_minutes() -> int:
	return 0 if state.knows("cold_iron_desk") else MINUTES_COLD_IRON_STUDY


func _cold_iron_choose(choice_id: String) -> Dictionary:
	if (choice_id != "study" and choice_id != "copy") or state.flag("cold_iron_copied"):
		return _close("")
	if _intruder_at_risk():
		return _open_encounter(ENC_CONFRONTATION)
	if choice_id == "study":
		if state.flag("cold_iron_recognized"):
			return _cold_iron_view()
		state.set_flag("cold_iron_recognized", true)
		_log("CHECK", "log.cold_iron_seen")
		state.spend(_cold_iron_study_minutes())
		return _cold_iron_view()
	state.set_flag("cold_iron_recognized", true)
	state.set_flag("cold_iron_copied", true)
	_log("CHECK", "log.cold_iron_copied")
	state.spend(MINUTES_COLD_IRON_COPY)
	return _close("toast.cold_iron")


func _emergency_paranoia() -> int:
	if state.is_ability_lit(C.ABILITY_BLEND_IN) or state.flag("warehouse_breaker_tripped"):
		return 0
	return PARANOIA_EMERGENCY_UNPREPARED


# --- Tactical encounters (spec §2.2) -------------------------------------------------------

## Calm options are frozen here, BEFORE any shock is applied.
func _open_encounter(id: String) -> Dictionary:
	var options: Array[String] = []
	var steady_ready := state.has_ability(C.ABILITY_STEADY_VOICE) and state.is_calm() and not state.flag("steady_voice_used")
	if steady_ready:
		options.append("steady")
	if id == ENC_CONFRONTATION and state.is_ability_lit(C.ABILITY_BLEND_IN):
		options.append("blend")
	state.open_encounter(id, options)
	if id == ENC_CONFRONTATION:
		_log("CAM", "log.confrontation")
	else:
		_log("CAM", "log.cooler_camera")
	return _encounter_view()


func _encounter_view() -> Dictionary:
	var choices: Array[Dictionary] = []
	var options := state.encounter_options
	if state.encounter_id == ENC_COOLER_BAN:
		var cooler := _cooler_minutes()
		choices.append(_choice("grab", t("enc.cooler_ban.choice.grab"), "", "", false, cooler, PARANOIA_GRAB_ON_CAMERA))
		if options.has("steady"):
			choices.append(_choice("steady", t("enc.cooler_ban.choice.steady"), t("tag.steady_voice"), "ability", false,
				cooler + MINUTES_BLUFF_EXTRA, PARANOIA_BLUFF_BOX))
		choices.append(_choice("back_off", t("enc.cooler_ban.choice.back_off"), "", "", false, 0, PARANOIA_BACK_OFF))
		return _view("npc_storekeeper", PORTRAIT_STOREKEEPER, "enc.cooler_ban.gesture", ["enc.cooler_ban.say1"], choices, "encounter")
	if options.has("steady"):
		choices.append(_choice("steady", t("enc.confront.choice.steady"), t("tag.steady_voice"), "ability", false,
			MINUTES_RETREAT, PARANOIA_RETREAT))
	if options.has("blend"):
		choices.append(_choice("blend", t("enc.confront.choice.blend"), t("tag.blend_in"), "ability", false, MINUTES_SLIP_OUT, 0))
	var final_break := state.breakaways() >= 1 or options.is_empty()
	var run := _choice("break", t("enc.confront.choice.break"), "", "", false,
		0 if final_break else MINUTES_BREAK_AWAY, PARANOIA_BREAK_AWAY)
	run["stress_hint"] = "up"
	choices.append(run)
	var line_key := "enc.confront.say_cornered" if final_break else "enc.confront.say1"
	return _view("npc_storekeeper", PORTRAIT_STOREKEEPER, "enc.confront.gesture", [line_key], choices, "encounter")


func _encounter_choose(choice_id: String) -> Dictionary:
	var options := state.encounter_options.duplicate()
	if state.encounter_id == ENC_COOLER_BAN:
		match choice_id:
			"grab":
				state.close_encounter()
				state.set_flag("has_insulin_box", true)
				_log("CHECK", "log.box")
				if not state.flag("street_cameras_looped") and state.flag("signed_in_as_ban"):
					state.set_flag("ban_trace_recorded", true)
					_log("CAM", "log.trace_recorded")
				state.spend(_cooler_minutes(), PARANOIA_GRAB_ON_CAMERA)
				return _close("toast.box")
			"steady":
				if not options.has("steady"):
					return _encounter_view()
				state.close_encounter()
				state.set_flag("steady_voice_used", true)
				state.set_flag("has_insulin_box", true)
				_log("CHECK", "log.bluff_box")
				state.spend(_cooler_minutes() + MINUTES_BLUFF_EXTRA, PARANOIA_BLUFF_BOX)
				return _close("toast.bluff_box")
			"back_off":
				state.close_encounter()
				state.spend(0, PARANOIA_BACK_OFF)
				return _close("toast.backed_off")
		return _encounter_view()
	match choice_id:
		"steady":
			if not options.has("steady"):
				return _encounter_view()
			state.close_encounter()
			state.set_flag("steady_voice_used", true)
			_log("LOG", "log.bluff_retreat")
			state.spend(MINUTES_RETREAT, PARANOIA_RETREAT)
			return _close("toast.bluff_retreat")
		"blend":
			if not options.has("blend"):
				return _encounter_view()
			state.close_encounter()
			_log("LOG", "log.slipped")
			return _transition(C.SCENE_STREET, C.SPAWN_STREET_FROM_EMERGENCY, MINUTES_SLIP_OUT, 0, "", "toast.slipped")
		"break":
			var final_break := state.breakaways() >= 1 or options.is_empty()
			state.set_flag("confrontation_breakaways", state.breakaways() + 1)
			state.close_encounter()
			if final_break:
				_log("CAM", "log.captured")
				state.trigger_capture()
				return _ending_close()
			_log("CAM", "log.broke_away")
			return _transition(C.SCENE_STREET, C.SPAWN_STREET_FROM_EMERGENCY, MINUTES_BREAK_AWAY, PARANOIA_BREAK_AWAY, "", "toast.broke_away")
	return _encounter_view()


# --- Safehouse ------------------------------------------------------------------------------

func _research_view() -> Dictionary:
	var line_keys: Array[String] = ["obj_safehouse_research.line1"]
	var choices: Array[Dictionary] = []
	if _can_research(C.ABILITY_STEADY_VOICE):
		choices.append(_choice("steady_voice", t("research.choice.steady_voice"), t("tag.steady_voice"), "ability", false, MINUTES_RESEARCH))
	if _can_research(C.ABILITY_TERMINAL_CRAFT):
		choices.append(_choice("terminal_craft", t("research.choice.terminal_craft"), t("tag.terminal_craft"), "ability", false, MINUTES_RESEARCH))
	if choices.is_empty():
		line_keys.append("research.none")
	choices.append(_choice("leave", t("choice.step_away")))
	return _device_view("obj_safehouse_research", line_keys, choices)


## Steady Voice needs Ban's courier protocol; Terminal Craft needs Naila's notes.
func _can_research(ability: String) -> bool:
	if state.has_ability(ability):
		return false
	if ability == C.ABILITY_STEADY_VOICE:
		return state.facts.has("ban_gate_window") or ban_cooperated
	if ability == C.ABILITY_TERMINAL_CRAFT:
		return state.knows("terminal_menu")
	return false


func _research_choose(choice_id: String) -> Dictionary:
	if not EveningState.RESEARCHABLE_ABILITIES.has(choice_id) or not _can_research(choice_id):
		return _close("")
	state.learn_ability(choice_id)
	var ability_name := {"en": String(_copy["tag." + choice_id][0]), "uk": String(_copy["tag." + choice_id][1])}
	_log_raw("LOG", "log.learned", {"ability": ability_name["en"]}, {"ability": ability_name["uk"]})
	state.spend(MINUTES_RESEARCH)
	return _close("toast.learned", {"ability": t("tag." + choice_id)})


func _reconcile_view() -> Dictionary:
	var choices: Array[Dictionary] = [_choice("leave", t("choice.step_away"))]
	if not state.flag("has_clinic_receipt"):
		var locked: Array[String] = ["obj_safehouse_reconcile.line1", "recon.locked"]
		return _device_view("obj_safehouse_reconcile", locked, choices)
	var ready: Array[String] = ["obj_safehouse_reconcile.line1", "recon.extract_title"]
	return _device_view("obj_safehouse_reconcile", ready, choices)


# --- Endings ------------------------------------------------------------------------------------

## Ending card read model. `restart_clock_text` comes from SaveStore.get_restart_clock_text().
func get_ending_view(restart_clock_text: String = "") -> Dictionary:
	var ending := state.active_ending
	if ending == C.ENDING_NONE:
		return {}
	var restart_text := restart_clock_text if not restart_clock_text.is_empty() else C.format_clock(C.TIME_START)
	var fate := state.ban_fate()
	var extra: Array[String] = []
	if ending == C.ENDING_MIDNIGHT:
		extra.append(t("ending.midnight.carried" if state.flag("has_insulin_box") else "ending.midnight.cooler"))
	if state.flag("cold_iron_copied"):
		extra.append(t("ending.cold_iron.copied"))
	elif state.flag("cold_iron_recognized"):
		extra.append(t("ending.cold_iron.seen"))
	var actions: Array[Dictionary] = []
	if ending == C.ENDING_SUCCESS:
		actions.append({"id": "new_game", "text": t("ending.action.new_game")})
		actions.append({"id": "stay", "text": t("ending.action.stay")})
		if campaign_enabled:
			actions.append({"id": "evening2", "text": t("campaign.action.evening2")})
	else:
		actions.append({"id": "restart", "text": t("ending.action.restart", {"time": restart_text})})
		actions.append({"id": "new_game", "text": t("ending.action.new_game")})
	var payload := {
		"id": ending,
		"title": t("ending.%s.title" % ending),
		"line": t("ending.%s.line" % ending),
		"ban_fate": fate,
		"ban_fate_line": t("fate.%s" % fate),
		"playstyle": state.playstyle(),
		"summary": t("summary.%s" % state.playstyle()),
		"extra": extra,
		"actions": actions,
		"clock": get_clock_text(),
		"scene": C.SCENE_STREET if ending == C.ENDING_BREAKDOWN else state.current_scene,
		"spawn": C.SPAWN_STREET_BENCH if ending == C.ENDING_BREAKDOWN else "",
	}
	return payload


func _ending_close() -> Dictionary:
	var ending := state.active_ending
	var out := {
		"close": true,
		"result": C.InteractionResult.MODAL,
		"panel": "ending",
		"ending": ending,
		"toast_key": "",
		"toast": "",
	}
	if ending == C.ENDING_BREAKDOWN:
		# Breakdown always cuts to the street bench so the §6 line matches the frame.
		state.current_scene = C.SCENE_STREET
		out["transition"] = {"scene": C.SCENE_STREET, "spawn": C.SPAWN_STREET_BENCH}
	return out


# --- Case progression ------------------------------------------------------------------------------

func _update_case_ready() -> void:
	if state.case_ready:
		return
	# Knowledge, not flags: the player must hold the Bay 04 proof (what) and
	# the 21:30 gate window (how) before the case can move.
	var knows_bay04 := state.clues.has("clue_van_manifest")
	var knows_window := state.clues.has("clue_gate_scanner") or state.facts.has("gate_window_2130") \
		or state.facts.has("ban_gate_window") or ban_cooperated
	if case_accepted and knows_bay04 and knows_window:
		state.case_ready = true
		_log("CHECK", "log.case_ready")


# --- Phone ---------------------------------------------------------------------------------------------

func get_phone_snapshot() -> Dictionary:
	var clues: Array[Dictionary] = []
	for clue_id in CLUE_IDS:
		var found := state.clues.has(clue_id)
		clues.append({
			"id": clue_id,
			"found": found,
			"title": get_label(clue_id) if found else t("phone.clue_missing"),
			"note": t("%s.note" % clue_id) if found else "",
		})
	var contacts: Array[Dictionary] = [
		{"id": "lira", "name": get_label("lira"), "portrait_path": PORTRAIT_LIRA, "met": talked_lira, "state": t(_lira_state_key())},
		{"id": "ban", "name": get_label("ban"), "portrait_path": PORTRAIT_BAN, "met": talked_ban, "state": t(_ban_state_key())},
	]
	if state.met.has("npc_naila"):
		contacts.append({"id": "npc_naila", "name": get_label("npc_naila"), "portrait_path": PORTRAIT_NAILA,
			"met": true, "state": t("contact.naila.gone" if not state.is_naila_present() else "contact.naila.briefed")})
	var logs: Array[Dictionary] = []
	for i in _phone_log_rows():
		var entry: Dictionary = phone_logs[i]
		logs.append({
			"tag": entry["tag"],
			"time": entry["time"],
			"text": String(entry["en"] if lang == "en" else entry["uk"]),
			"pinned": String(entry.get("key", "")) == PINNED_LOG_KEY,
		})
	return {
		"title": t("phone.case_title"),
		"status": t(_case_status_key()),
		"clues": clues,
		"contacts": contacts,
		"logs": logs,
		"clue_count": state.clues.size(),
		"clue_total": CLUE_IDS.size(),
		"portrait_path": PORTRAIT_PHONE,
		"case_ready": state.case_ready,
		# E1 additions (E1-4 renders within the <= 520 px, zero-scroll budget).
		"clock": get_clock_text(),
		"tier": state.get_tier(),
		"tier_label": get_tier_label(),
		"tier_segments": mini(state.get_tier() + 1, 3),
		"abilities": get_ability_rows(),
		"timetable": get_timetable_rows(),
		"trace": {
			"visible": state.flag("signed_in_as_ban"),
			"recorded": state.flag("ban_trace_recorded"),
			"label": t("phone.trace"),
			"state": t("phone.trace.recorded" if state.flag("ban_trace_recorded") else "phone.trace.clear"),
		},
		"umbrella_open": state.umbrella_open,
	}


func get_tier_label() -> String:
	match state.get_tier():
		C.ParanoiaTier.TENSE:
			return t("hud.tier.tense")
		C.ParanoiaTier.ON_EDGE:
			return t("hud.tier.on_edge")
		C.ParanoiaTier.BREAKDOWN:
			return t("hud.tier.breakdown")
	return t("hud.tier.calm")


func get_ability_rows() -> Array[Dictionary]:
	var rows: Array[Dictionary] = []
	for id in EveningState.ABILITY_ORDER:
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
	var marks := [C.TIME_GATE_OPEN, C.TIME_BAN_CLOSE, C.TIME_CURFEW, C.TIME_LAST_TRAIN, C.TIME_MIDNIGHT]
	for mark: int in marks:
		var key := "tt.%s" % C.format_clock(mark).replace(":", "")
		rows.append({"time": C.format_clock(mark), "text": t(key), "past": state.clock_minutes >= mark})
	return rows


## Indices of the Phone log rows: the latest PHONE_LOG_ROWS entries, except
## that the latest Bay 04 mismatch keeps the first row once it would scroll
## out. Always chronological and never more than PHONE_LOG_ROWS rows.
func _phone_log_rows() -> Array[int]:
	var rows: Array[int] = []
	var start := maxi(0, phone_logs.size() - PHONE_LOG_ROWS)
	var pinned := -1
	for i in range(phone_logs.size() - 1, -1, -1):
		if String(phone_logs[i].get("key", "")) == PINNED_LOG_KEY:
			pinned = i
			break
	if pinned >= 0 and pinned < start:
		rows.append(pinned)
		start += 1
	for i in range(start, phone_logs.size()):
		rows.append(i)
	return rows


func _case_status_key() -> String:
	if state.flag("has_clinic_receipt"):
		return "status.reconcile"
	if state.flag("has_insulin_box"):
		return "status.box"
	if state.case_ready:
		return "status.ready"
	if case_accepted:
		return "status.accepted"
	return "status.open"


func _lira_state_key() -> String:
	if state.flag("has_clinic_receipt"):
		return "contact.lira.receipt"
	if state.is_curfew():
		return "contact.lira.doorway"
	if case_accepted:
		return "contact.lira.accepted"
	if talked_lira:
		return "contact.lira.met"
	return "contact.lira.waiting"


func _ban_state_key() -> String:
	if not state.is_ban_present():
		return "contact.ban.gone"
	if ban_cooperated:
		return "contact.ban.cooperating"
	if state.facts.has("ban_gate_window"):
		return "contact.ban.window"
	if talked_ban:
		return "contact.ban.met"
	return "contact.ban.unmet"


# --- Serialization (SaveStore) --------------------------------------------------------------------

## Phone history only. Language is a player setting and is not restored.
func to_dict() -> Dictionary:
	return {"phone_logs": phone_logs.duplicate(true)}


## New Game: a fresh Phone log over the (already reset) EveningState.
func reset_run() -> void:
	phone_logs = []
	_log_start()
	state_changed.emit()


func from_dict(data: Dictionary) -> void:
	var logs: Array[Dictionary] = []
	for entry: Variant in data.get("phone_logs", []):
		if entry is Dictionary:
			logs.append((entry as Dictionary).duplicate())
	phone_logs = logs
	state_changed.emit()


# --- Helpers ----------------------------------------------------------------------------------------------

func _view(id: String, portrait: String, gesture_key: String, line_keys: Array[String], choices: Array[Dictionary], kind: String = "talk") -> Dictionary:
	var lines: Array[String] = []
	for key in line_keys:
		lines.append(t(key))
	return {
		"id": id,
		"speaker": get_label(id),
		"role": t("%s.role" % id),
		"portrait_path": portrait,
		"gesture": t(gesture_key) if not gesture_key.is_empty() else "",
		"lines": lines,
		"choices": choices,
		"kind": kind,
	}


func _device_view(id: String, line_keys: Array[String], choices: Array[Dictionary]) -> Dictionary:
	var view := _view(id, "", "", line_keys, choices, "inspect")
	return view


func _modal(view: Dictionary) -> Dictionary:
	var payload := {"view": view}
	if state.in_encounter:
		payload["encounter"] = state.encounter_id
	return C.outcome(C.InteractionResult.MODAL, payload)


## Spends at the origin (so the outdoor curfew rule sees the street), then
## moves the simulation to the target scene. The router performs the swap.
func _transition(scene: String, spawn: String, minutes: int, paranoia_delta: int, entry: String = "", toast_key: String = "") -> Dictionary:
	state.spend(minutes, paranoia_delta)
	if state.is_ended():
		return _ending_close()
	state.enter_scene(scene, entry)
	return {
		"result": C.InteractionResult.TRANSITION,
		"close": true,
		"scene": scene,
		"spawn": spawn,
		"transition": {"scene": scene, "spawn": spawn},
		"toast_key": toast_key,
		"toast": _toast_text(toast_key),
	}


func _choice(id: String, text: String, tag_label: String = "", tag_kind: String = "", used: bool = false,
		minutes: int = 0, paranoia_delta: int = 0) -> Dictionary:
	var choice := {
		"id": id,
		"text": text,
		"tag_label": tag_label,
		"tag_kind": tag_kind,
		"tag_lit": not tag_label.is_empty() and not used,
		"used": used,
	}
	choice.merge(state.preview(0 if used else minutes, 0 if used else paranoia_delta))
	return choice


func _close(toast_key: String, toast_args: Dictionary = {}) -> Dictionary:
	# The HUD translates toast_key when it shows the toast, so a queued toast
	# follows a later UK/EN switch. "toast" stays for older callers.
	return {
		"close": true,
		"result": C.InteractionResult.INSTANT,
		"toast_key": toast_key,
		"toast_args": toast_args,
		"toast": _toast_text(toast_key, toast_args),
	}


func _toast_text(toast_key: String, args: Dictionary = {}) -> String:
	return t(toast_key, args) if not toast_key.is_empty() else ""


## The first two Phone log rows of a fresh run. Evening2Store overrides it.
func _log_start() -> void:
	_log("SYS", "log.registry")
	_log("LOG", "log.start")


func _changed() -> void:
	state.state_changed.emit()


func _log(tag: String, key: String, args: Dictionary = {}) -> void:
	_log_raw(tag, key, args, args)


func _log_raw(tag: String, key: String, args_en: Dictionary, args_uk: Dictionary, time_text: String = "") -> void:
	var pair: Array = _copy[key]
	var entry := {
		"tag": tag,
		"key": key,
		"en": String(pair[0]).format(args_en) if not args_en.is_empty() else String(pair[0]),
		"uk": String(pair[1]).format(args_uk) if not args_uk.is_empty() else String(pair[1]),
		"time": time_text if not time_text.is_empty() else get_clock_text(),
	}
	phone_logs.append(entry)
	phone_log_added.emit(entry)


# --- EveningState signal handlers -------------------------------------------------------------------

func _on_state_changed() -> void:
	state_changed.emit()


func _on_paranoia_changed(tier: int) -> void:
	var keys := ["log.tier_calm", "log.tier_tense", "log.tier_edge", "log.tier_breakdown"]
	_log("BIO", String(keys[clampi(tier, 0, keys.size() - 1)]))


func _on_ban_departed() -> void:
	_log_raw("CLOCK", "log.clock_2130", {}, {}, C.format_clock(C.TIME_BAN_CLOSE))


func _on_curfew_started() -> void:
	_log_raw("CLOCK", "log.clock_2200", {}, {}, C.format_clock(C.TIME_CURFEW))


func _on_last_train_passed() -> void:
	_log_raw("CLOCK", "log.clock_2330", {}, {}, C.format_clock(C.TIME_LAST_TRAIN))


# --- Copy registry ----------------------------------------------------------------------------------

## Every string pair (EN, UK). Used by the headless audits and the manifest.
func get_all_copy() -> Dictionary:
	return _copy


## One manifest row per key: {key, en, uk, speaker, register, max_chars, locked_canon}.
func get_copy_manifest() -> Array[Dictionary]:
	var keys: Array = _copy.keys()
	keys.sort()
	var rows: Array[Dictionary] = []
	for key: String in keys:
		var pair: Array = _copy[key]
		rows.append({
			"key": key,
			"en": String(pair[0]),
			"uk": String(pair[1]),
			"speaker": _manifest_speaker(key),
			"register": _manifest_register(key),
			"max_chars": _manifest_max_chars(key),
			"locked_canon": LOCKED_CANON_KEYS.has(key),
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
		"manifest": "e1-1-copy",
		"version": 1,
		"source": "godot-app/scripts/dialogue_store.gd",
		"canon_source": "docs/concept/untagged.md §6",
		"placeholders": "{time} = HH:MM, {ability} = ability name; toast.clue keeps the E0 %s slot",
		"count": rows.size(),
		"locked_canon_count": LOCKED_CANON_KEYS.size(),
		"entries": rows,
	}, "\t") + "\n")
	file.close()
	return OK


func _manifest_speaker(key: String) -> String:
	if key.ends_with(".gesture"):
		return "narrator"
	if key.contains(".choice.") or key.begins_with("choice."):
		return "player"
	var head := key.get_slice(".", 0)
	match head:
		"lira":
			return "lira"
		"ban":
			return "ban"
		"naila", "npc_naila":
			return "naila"
		"guard", "npc_guard":
			return "gate_guard"
		"storekeeper", "npc_storekeeper", "enc":
			return "storekeeper"
		"log":
			return "phone"
		"ending", "fate", "summary":
			return "narrator"
	if head.begins_with("clue_") or head.begins_with("obj_") or head.begins_with("door_") or head == "clue" \
			or head == "wait" or head == "research":
		return "narrator"
	return "ui"


func _manifest_register(key: String) -> String:
	var head := key.get_slice(".", 0)
	if key.ends_with(".gesture") or key.contains(".choice."):
		return "ти"
	if head in ["guard", "npc_guard", "storekeeper", "npc_storekeeper", "enc"]:
		return "ви"
	if key in ["clue_gate_scanner.line2", "clue_clinic_notice.line2"]:
		return "ви"
	if head in ["label", "tag", "verb", "dock", "pause", "tt", "hud", "ability"] or key.ends_with(".role") \
			or key.ends_with(".title") or key.ends_with(".note"):
		return "none"
	return "ти"


func _manifest_max_chars(key: String) -> int:
	var head := key.get_slice(".", 0)
	var short_ui := head in ["label", "tag", "verb", "dock", "pause", "hud"] \
		or key in ["status.place", "status.untagged"] or key.ends_with(".title")
	if short_ui and not key.begins_with("phone."):
		return 32
	if key.ends_with(".role") or key.ends_with(".note") or head in ["tt", "ability", "contact", "phone", "toast"]:
		return 64
	if head == "status":
		return 72
	if key.contains(".choice.") or key.begins_with("choice."):
		return 110
	if head in ["recon", "log"]:
		return 120
	return 240


func _build_copy() -> Dictionary:
	var copy := {}
	copy.merge(_copy_e0())
	copy.merge(_copy_e1_people())
	copy.merge(_copy_e1_world())
	copy.merge(_copy_e1_ui())
	return copy


func _copy_e0() -> Dictionary:
	return {
		# Labels and verbs
		"label.lira": ["Lira", "Ліра"],
		"label.ban": ["Ban", "Бан"],
		"label.clue_cafe_receipt": ["Pharmacy receipt", "Аптечний чек"],
		"label.clue_clinic_notice": ["Clinic notice", "Оголошення клініки"],
		"label.clue_van_manifest": ["Van manifest", "Накладна фургона"],
		"label.clue_gate_scanner": ["Gate scanner", "Сканер брами"],
		"verb.talk": ["Talk", "Поговорити"],
		"verb.inspect": ["Inspect", "Оглянути"],
		"lira.role": ["Clinic · Kissa 08 awning", "Клініка · навіс Kissa 08"],
		"ban.role": ["Courier · HIDZU booth", "Кур’єр · будка HIDZU"],

		# Ability and evidence tags
		"tag.read_people": ["Read People", "Читати людей"],
		"tag.negotiate": ["Negotiate", "Перемовини"],
		"tag.bay04": ["Bay 04 Log", "Журнал рампи 04"],
		"tag.notice": ["Clinic Notice", "Оголошення клініки"],
		"tag.scanner": ["Gate Scanner", "Сканер брами"],

		# Clues
		"clue_cafe_receipt.role": ["Inspect · Kissa 08 counter", "Огляд · стійка Kissa 08"],
		"clue_cafe_receipt.line1": [
			"Someone started folding a pharmacy receipt into a crane and stopped at the wings.",
			"Хтось почав складати з аптечного чека журавлика й зупинився на крилах.",
		],
		"clue_cafe_receipt.line2": [
			"Lot 041 · insulin · cold chain 2–8 °C. Two clinic stamps, the second pressed hard enough to feel from the back.",
			"Партія 041 · інсулін · холодовий ланцюг 2–8 °C. Дві печатки клініки, другу втиснуто так, що її можна намацати зі звороту.",
		],
		"clue_cafe_receipt.note": ["Lot 041 · insulin · 2–8 °C", "Партія 041 · інсулін · 2–8 °C"],
		"clue_cafe_receipt.log": [
			"Pharmacy receipt · Lot 041, insulin, 2–8 °C. Clinic seal stamped twice.",
			"Аптечний чек · Партія 041, інсулін, 2–8 °C. Печатку клініки поставлено двічі.",
		],

		"clue_clinic_notice.role": ["Inspect · Bus 18 shelter", "Огляд · зупинка автобуса 18"],
		"clue_clinic_notice.line1": [
			"The city taped the notice inside the shelter glass, facing out. You have to stand in the rain to read it.",
			"Місто приклеїло оголошення до скла зупинки зсередини, лицем назовні. Щоб прочитати, мусиш стати під дощ.",
		],
		"clue_clinic_notice.line2": [
			"“Insulin will be rationed until further notice. The warehouse has certified the destruction of Lot 041. Thank you for your patience.”",
			"«Видачу інсуліну обмежено до окремого розпорядження. Склад засвідчив знищення партії 041. Дякуємо за терпіння.»",
		],
		"clue_clinic_notice.note": ["Lot 041 · “destroyed” · rationing", "Партія 041 · «знищено» · обмеження"],
		"clue_clinic_notice.log": [
			"Shelter notice · Insulin rationed. Warehouse reports Lot 041 destroyed.",
			"Оголошення на зупинці · Видачу інсуліну обмежено. Склад звітує: партію 041 знищено.",
		],

		"clue_van_manifest.role": ["Inspect · HIDZU van", "Огляд · фургон HIDZU"],
		"clue_van_manifest.line1": [
			"A dispatch clipboard rests on the wet roof of the HIDZU van. The pen is tied to the clip with a bootlace.",
			"На мокрому даху фургона HIDZU лежить диспетчерська планшетка. Ручку прив’язано до затискача шнурком від черевика.",
		],
		"clue_van_manifest.line2": [
			"20:10 · Bay 04 · Lot 041 received at 4 °C.",
			"20:10 · Рампа 04 · Партію 041 прийнято, 4 °C.",
		],
		"clue_van_manifest.line3": [
			"Four degrees. Exactly right for insulin the warehouse says it destroyed.",
			"Чотири градуси. Саме стільки й треба інсуліну, який склад, за його ж словами, знищив.",
		],
		"clue_van_manifest.note": ["20:10 · received · Bay 04", "20:10 · прийнято · рампа 04"],
		"clue_van_manifest.log": [
			"Van manifest · Bay 04 received Lot 041 at 20:10, 4 °C.",
			"Накладна фургона · Рампа 04 прийняла партію 041 о 20:10, 4 °C.",
		],

		"clue_gate_scanner.role": ["Inspect · HIDZU gate registry", "Огляд · реєстр брами HIDZU"],
		"clue_gate_scanner.line1": [
			"The scanner draws a box around your face and thinks it over.",
			"Сканер обводить твоє обличчя рамкою й замислюється.",
		],
		"clue_gate_scanner.line2": [
			"“Registry: UNTAGGED. Please provide a verified name. Have a verified evening.”",
			"«Реєстр: UNTAGGED. Будь ласка, назвіть верифіковане ім’я. Верифікованого вам вечора.»",
		],
		"clue_gate_scanner.line3": [
			"The courier roster under the glass reads KENTA, BAN · gate access until 21:30.",
			"У списку кур’єрів під склом написано: KENTA, BAN · допуск на браму до 21:30.",
		],
		"clue_gate_scanner.note": ["Ban Kenta · gate until 21:30", "Бан Кента · брама до 21:30"],
		"clue_gate_scanner.log": [
			"Gate scan · UNTAGGED. Ban Kenta on courier list until 21:30.",
			"Скан брами · UNTAGGED. Бан Кента в списку кур’єрів до 21:30.",
		],

		"clue.already": ["Nothing’s changed since you last looked.", "Від минулого разу тут нічого не змінилося."],
		"choice.put_back": ["Step back", "Відступити"],

		# Lira
		"lira.first.gesture": [
			"Lira is folding a pharmacy receipt into a crane. There’s an unfinished one on the café counter.",
			"Ліра складає з аптечного чека журавлика. Ще один, недороблений, лежить на стійці кав’ярні.",
		],
		"lira.first.say1": [
			"“HIDZU took our clinic off the delivery list on Tuesday. They’re still keeping our insulin cold.”",
			"«У вівторок HIDZU викреслила нашу клініку зі списку доставки. А наш інсулін досі тримає в холоді.»",
		],
		"lira.first.say2": [
			"“Eleven people need that insulin before midnight. Bring me the box, and find out where the warehouse says it went.”",
			"«Одинадцятьом людям цей інсулін потрібен до півночі. Принеси мені коробку і дізнайся, куди вона ділася, якщо вірити складу.»",
		],
		"lira.return.gesture": [
			"She cups a hand over the finished crane to keep the rain off.",
			"Вона прикриває готового журавлика долонею від дощу.",
		],
		"lira.return.waiting": [
			"“Eleven people. Midnight. I’m still here.”",
			"«Одинадцятеро людей. Північ. Я досі тут.»",
		],
		"lira.return.accepted": [
			"“It’s still in their cooler. They take very good care of it. I need it here by midnight.”",
			"«Коробка досі в їхньому холодильнику. Про неї там дуже добре дбають. Мені вона потрібна тут до півночі.»",
		],
		"lira.choice.read": ["“You keep checking the time.”", "«Ти весь час дивишся на годинник.»"],
		"lira.choice.van": ["“Bay 04 signed for Lot 041 at 20:10.”", "«Рампа 04 розписалася за партію 041 о 20:10.»"],
		"lira.choice.notice": [
			"“The notice at the shelter says they destroyed Lot 041.”",
			"«В оголошенні на зупинці написано, що партію 041 знищили.»",
		],
		"lira.choice.accept": ["“I’ll get the insulin.”", "«Я дістану інсулін.»"],
		"lira.choice.going": ["“I’m going.”", "«Іду.»"],
		"lira.choice.later": ["“Not yet.”", "«Ще ні.»"],
		"lira.read.gesture": [
			"Her thumb moves down the list of names on the receipt. It stops at the third.",
			"Її великий палець спускається списком імен на чеку. Зупиняється на третьому.",
		],
		"lira.read.say1": [
			"“Eleven need it by midnight. Three won’t make it till morning without it.”",
			"«Одинадцятьом він потрібен до півночі. Троє без нього до ранку не дотягнуть.»",
		],
		"lira.read.say2": [
			"“That’s the first time I’ve said that out loud since Tuesday.”",
			"«Від вівторка я вперше кажу це вголос.»",
		],
		"lira.read.done": [
			"She has already told you more than she meant to.",
			"Вона вже сказала тобі більше, ніж збиралася.",
		],
		"lira.evidence.van.gesture": [
			"She puts a finger under the time on your screen.",
			"Вона ставить палець під годиною на твоєму екрані.",
		],
		"lira.evidence.van.say1": [
			"“Ten past eight. They’d barely signed for it before they wrote it off.”",
			"«Десять по восьмій. Ледве встигли розписатися, як уже списали.»",
		],
		"lira.evidence.van.say2": [
			"“They’re quick with paperwork. Less so with insulin.”",
			"«З паперами вони швидкі. З інсуліном — не дуже.»",
		],
		"lira.evidence.notice.gesture": [
			"Only her eyes move toward the shelter.",
			"У бік зупинки рухаються тільки її очі.",
		],
		"lira.evidence.notice.say1": [
			"“Destroyed. They put it behind glass so the word stays dry.”",
			"«Знищено. Сховали за скло, щоб слово не намокло.»",
		],
		"lira.evidence.notice.say2": [
			"“I’d stake what’s left of my license on that box still being cold.”",
			"«Ставлю те, що лишилося від моєї ліцензії: та коробка досі холодна.»",
		],
		"lira.accept.gesture": [
			"Lira nods and sets the crane on the rail, facing the warehouse.",
			"Ліра киває й ставить журавлика на поруччя, головою до складу.",
		],
		"lira.accept.say1": [
			"“It’s in the warehouse cooler, past the delivery post. Look for our clinic number on the seal.”",
			"«Він у складському холодильнику, за постом доставки. Шукай на пломбі номер нашої клініки.»",
		],
		"lira.accept.say2": [
			"“Ban’s under the lamp by the HIDZU booth. His name gets you through the gate until 21:30, and he pays for it if a camera sees you leave with the box. Naila’s at the shelter. She knows a back way.”",
			"«Бан під ліхтарем біля будки HIDZU. Його ім’я проведе тебе крізь браму до 21:30, а платити за це йому, якщо камера побачить, як ти виходиш із коробкою. Найла на зупинці. Вона знає чорний хід.»",
		],

		# Ban
		"ban.first.gesture": [
			"Ban taps the scanner slot like it still owes him change.",
			"Бан постукує по щілині сканера, ніби той досі винен йому решту.",
		],
		"ban.first.say1": [
			"“No tag? The guard at the gate wants a name. She isn’t fussy whose, as long as it’s on tonight’s sheet.”",
			"«Без запису? Охоронниці на брамі потрібне ім’я. Чиє — вона не перебирає, аби було в сьогоднішньому списку.»",
		],
		"ban.return.gesture": [
			"He tucks his badge inside his collar. A moment later it’s out again.",
			"Він ховає бейдж за комір. За мить той знову назовні.",
		],
		"ban.return.waiting": [
			"“Still need a name for the gate?”",
			"«Досі потрібне ім’я для брами?»",
		],
		"ban.return.cooperating": [
			"“Half past nine, my name goes cold. Use it before then.”",
			"«О пів на десяту моє ім’я вистигне. Скористайся ним до того.»",
		],
		"ban.choice.negotiate": ["“One delivery. Your name, my risk.”", "«Одна доставка. Ім’я твоє, ризик мій.»"],
		"ban.choice.van": [
			"“Bay 04 took in Lot 041 at 20:10. The warehouse says it was destroyed.”",
			"«Рампа 04 прийняла партію 041 о 20:10. А склад каже, що її знищено.»",
		],
		"ban.choice.scanner": [
			"“The scanner has you down till 21:30. All I get is UNTAGGED.”",
			"«Сканер тримає тебе в списку до 21:30. А мені видає тільки UNTAGGED.»",
		],
		"ban.choice.later": ["“Later.”", "«Пізніше.»"],
		"ban.negotiate.gesture": [
			"He turns his badge face down against his shirt.",
			"Він перевертає бейдж лицем до сорочки.",
		],
		"ban.negotiate.say1": [
			"“One run, then. Tell her you’re Ban Kenta. After 21:30 I’m off the list, same as you.”",
			"«Тоді одна доставка. Скажи їй, що ти Бан Кента. Після 21:30 мене в списку нема, як і тебе.»",
		],
		"ban.negotiate.say2": [
			"“If they get you on camera with that box, somebody else gets my next run.”",
			"«Якщо тебе з тією коробкою знімуть на камеру, мою наступну доставку віддадуть комусь іншому.»",
		],
		"ban.negotiate.locked.gesture": [
			"Ban keeps his badge face out. His hands stay in his pockets.",
			"Бейдж Бана так і лишається лицем назовні. Руки — в кишенях.",
		],
		"ban.negotiate.locked.say1": [
			"“Your risk, my name on the log. Show me why that box is worth my next run. I’m on the gate list till 21:30.”",
			"«Ризик твій, а в журналі — моє ім’я. Покажи, чому ця коробка варта моєї наступної доставки. Я в списку брами до 21:30.»",
		],
		"ban.evidence.van.gesture": [
			"He spreads two fingers on the photo until the time fills the screen.",
			"Він двома пальцями розтягує фото, доки час не займе весь екран.",
		],
		"ban.evidence.van.say1": [
			"“That’s my van. Bay 04, ten past eight, four degrees. Nothing got destroyed on my shift.”",
			"«Це мій фургон. Рампа 04, десять по восьмій, чотири градуси. На моїй зміні нічого не знищували.»",
		],
		"ban.evidence.van.say2": [
			"“Use my name. Keep the box off camera, will you? I need the next run.”",
			"«Бери моє ім’я. Тільки коробку камерам не показуй, добре? Наступна доставка мені потрібна.»",
		],
		"ban.evidence.scanner.gesture": [
			"Ban leans sideways to read the scanner without getting his face in the frame.",
			"Бан перехиляється вбік, щоб прочитати сканер і не потрапити обличчям у кадр.",
		],
		"ban.evidence.scanner.say1": [
			"“Polite to everybody, that thing. Even to nobody.”",
			"«З усіма ввічлива, ця штука. Навіть із ніким.»",
		],
		"ban.evidence.scanner.say2": [
			"“Fine. Till half past nine, you’re me in a wet jacket.”",
			"«Гаразд. До пів на десяту ти — це я в мокрій куртці.»",
		],

		# Phone logs
		"log.registry": ["Registry: UNTAGGED.", "Реєстр: UNTAGGED."],
		"log.start": [
			"The camera finds your face. The name field comes back UNTAGGED.",
			"Камера знаходить твоє обличчя. Поле імені відповідає: UNTAGGED.",
		],
		"log.lira_met": ["Lira’s clinic delisted Tuesday. Lot 041 due by midnight.", "Клініку Ліри викреслено зі списку у вівторок. Партія 041 потрібна до півночі."],
		"log.lira_stakes": ["Lira reports three of eleven need insulin to survive the night.", "Ліра повідомляє: троє з одинадцяти без інсуліну не переживуть ночі."],
		"log.lira_contradiction": ["Lot 041 paperwork shown to Lira.", "Папери на партію 041 показано Лірі."],
		"log.case_accepted": ["Case 01 accepted. Deliver Lot 041 before midnight.", "Справу 01 прийнято. Достав партію 041 до півночі."],
		"log.ban_met": ["Ban Kenta · HIDZU courier. Wants a reason to lend his name.", "Бан Кента · кур’єр HIDZU. Хоче почути причину, щоб позичити ім’я."],
		"log.ban_window": ["Ban on gate list until 21:30. Theft on camera costs him a delivery.", "Бан у списку брами до 21:30. Крадіжка на відео коштуватиме йому доставки."],
		"log.ban_cooperated": ["Ban lent his name for one delivery. Valid until 21:30.", "Бан позичив ім’я на одну доставку. Чинне до 21:30."],
		"log.mismatch": [
			"Lot 041 · Notice says destroyed. Bay 04 logged arrival at 20:10.",
			"Партія 041 · В оголошенні: знищено. Рампа 04 записала прибуття о 20:10.",
		],
		"log.case_ready": ["Case 01 · Bay 04 confirmed. Ban’s gate window ends at 21:30.", "Справа 01 · Рампу 04 підтверджено. Вікно Бана на брамі закривається о 21:30."],

		# Phone card
		"phone.title": ["Phone", "Телефон"],
		"phone.case_title": ["Case 01 · Lot 041", "Справа 01 · Партія 041"],
		"phone.clues": ["Clues", "Докази"],
		"phone.contacts": ["Contacts", "Контакти"],
		"phone.log": ["Log", "Журнал"],
		"phone.close": ["Close", "Закрити"],
		"phone.clue_missing": ["Not found yet", "Ще не знайдено"],
		"status.open": ["Find Lira at Kissa 08.", "Знайди Ліру біля Kissa 08."],
		"status.accepted": ["Find Lot 041 and check the warehouse record.", "Знайди партію 041 і перевір запис складу."],
		"status.ready": ["Bay 04 received Lot 041. Check the warehouse cooler.", "Рампа 04 прийняла партію 041. Перевір холодильник складу."],
		"contact.lira.waiting": ["Under the Kissa 08 awning", "Під навісом Kissa 08"],
		"contact.lira.met": ["Waiting for an answer", "Чекає на відповідь"],
		"contact.lira.accepted": ["Needs Lot 041 before midnight", "Їй потрібна партія 041 до півночі"],
		"contact.ban.unmet": ["By the HIDZU booth", "Біля будки HIDZU"],
		"contact.ban.met": ["Needs a reason to lend his name", "Йому потрібна причина, щоб позичити ім’я"],
		"contact.ban.window": ["On the gate list until 21:30", "У списку брами до 21:30"],
		"contact.ban.cooperating": ["Use his name until 21:30", "Називайся його іменем до 21:30"],

		# Dock, status and pause
		"dock.highlight": ["Highlight", "Підсвітка"],
		"dock.phone": ["Phone", "Телефон"],
		"dock.umbrella": ["Umbrella", "Парасоля"],
		"dock.menu": ["Menu", "Меню"],
		"status.place": ["HIDZU", "HIDZU"],
		"status.untagged": ["UNTAGGED", "UNTAGGED"],
		"pause.title": ["Paused", "Пауза"],
		"pause.master": ["Master volume", "Загальна гучність"],
		"pause.music": ["Music", "Музика"],
		"pause.world": ["World & FX", "Світ і ефекти"],
		"pause.mute": ["Mute", "Вимкнути звук"],
		"pause.unmute": ["Unmute", "Увімкнути звук"],
		"pause.language": ["Language", "Мова"],
		"pause.resume": ["Resume", "Продовжити"],
		"pause.continue": [
			"Load last save",
			"Завантажити останнє збереження",
		],
		"dialogue.close": ["Close", "Закрити"],

		# Toasts
		"toast.clue": ["Recorded · %s", "Записано · %s"],
		"toast.case_ready": ["Case 01 · Lot 041 traced to Bay 04", "Справа 01 · слід партії 041 веде на рампу 04"],
		"toast.lira_left": ["Get Lot 041 to Lira before midnight", "Достав партію 041 Лірі до півночі"],
		"toast.ban_window": ["Use Ban’s name before 21:30", "Скористайся іменем Бана до 21:30"],
		"toast.muted": ["Sound off", "Звук вимкнено"],
		"toast.unmuted": ["Sound on", "Звук увімкнено"],
	}


func _copy_e1_people() -> Dictionary:
	return {
		# Labels and roles
		"label.npc_naila": ["Naila", "Найла"],
		"label.npc_guard": ["Gate guard", "Охоронниця"],
		"label.npc_storekeeper": ["Storekeeper", "Комірник"],
		"npc_naila.role": ["Maintenance contractor · Bus 18 shelter", "Підрядниця з обслуговування · зупинка автобуса 18"],
		"npc_guard.role": ["HIDZU security · gate booth", "Охорона HIDZU · будка на брамі"],
		"npc_storekeeper.role": ["HIDZU storekeeper · receiving bay", "Комірник HIDZU · рампа приймання"],
		"tag.cold_iron": ["Cold Iron", "Cold Iron"],
		"tag.ban_name": ["Ban’s name", "Ім’я Бана"],
		"tag.naila_code": ["Naila’s code", "Код Найли"],
		"tag.naila_notes": ["Naila’s notes", "Нотатки Найли"],

		# Lira (E1 additions)
		"lira.stakes.gesture": [
			"You have to ask twice. The second time, she answers the receipt instead of you.",
			"Доводиться питати двічі. Удруге вона відповідає не тобі, а чеку.",
		],
		"lira.doorway.gesture": [
			"The shutters are down at Kissa 08. Lira waits under the light by the safehouse door, the crane tucked inside her coat.",
			"Ролети Kissa 08 опущено. Ліра чекає під лампою біля дверей сховку, журавлик у неї під пальтом.",
		],
		"lira.box.say1": [
			"“That’s it. Leave it sealed. Let me see the number.”",
			"«Це вона. Не розпечатуй. Дай глянути на номер.»",
		],
		"lira.choice.handoff": ["“Lot 041. Here’s the seal.”", "«Партія 041. Ось пломба.»"],
		"lira.handoff.gesture": [
			"She checks the seal against her receipt, digit by digit. Then she checks it again and presses the receipt into your palm.",
			"Вона звіряє пломбу зі своєю квитанцією, цифра за цифрою. Потім звіряє ще раз і втискає квитанцію тобі в долоню.",
		],
		"lira.handoff.say1": [
			"“Lot 041, seal intact. Take the receipt and match it against their record before midnight. As far as they know, this box was destroyed.”",
			"«Партія 041, пломба ціла. Візьми квитанцію і до півночі звір її з їхнім записом. Наскільки їм відомо, цю коробку знищено.»",
		],
		"lira.after.say1": [
			"“The insulin’s where it belongs now. Make their paperwork admit it before midnight.”",
			"«Інсулін тепер там, де має бути. До півночі змусь їхні папери це визнати.»",
		],
		"lira.choice.debrief": [
			"“There was a second manifest on the desk. Stamped Cold Iron.”",
			"«На столі лежала ще одна накладна. З печаткою Cold Iron.»",
		],
		"lira.debrief.gesture": [
			"She runs a thumbnail down a crease that’s already flat.",
			"Вона проводить нігтем великого пальця по згину, який і так уже рівний.",
		],
		"lira.debrief.copy.say1": [
			"“You copied all of it? Then someone will come looking for that copy. Not tonight, but they will.”",
			"«Ти переписав її всю? Тоді цю копію хтось шукатиме. Не сьогодні, але шукатиме.»",
		],
		"lira.debrief.copy.say2": [
			"“Keep it dry. Cold Iron is how they move freight without putting it on the registry.”",
			"«Не дай їй намокнути. Через Cold Iron вони возять вантажі, яких не вписують у реєстр.»",
		],
		"lira.debrief.seen.say1": [
			"“Just the stamp? Then remember the desk. It isn’t going anywhere.”",
			"«Тільки печатка? Тоді запам’ятай стіл. Він нікуди не дінеться.»",
		],

		# Naila
		"naila.first.gesture": [
			"Naila props a tool bag between her boots and snaps a rice cracker in half.",
			"Найла ставить сумку з інструментами між черевиками й розламує рисовий крекер навпіл.",
		],
		"naila.first.say1": [
			"“Service hatch on the HIDZU wall. Opens at nine for the night shift. Code’s 0415. They fired the man who set it and kept the code.”",
			"«Службовий прохід у стіні HIDZU. Відчиняється о дев’ятій для нічної зміни. Код 0415. Чоловіка, який його ставив, звільнили, а код лишили.»",
		],
		"naila.first.say2": [
			"“Camera terminal’s on the same wall. Loop the street feed before you carry anything out. For the bay camera, trip the breaker inside.”",
			"«Термінал камер на тій самій стіні. Закільцюй вуличні камери, перш ніж щось виносити. А для камери на рампі вимкни щиток усередині.»",
		],
		"naila.first.say3": [
			"“Desk by the east wall. Look for manifests stamped Cold Iron. If you’ve got time, copy every line.”",
			"«Стіл біля східної стіни. Шукай накладні з печаткою Cold Iron. Матимеш час — перепиши кожен рядок.»",
		],
		"naila.return.gesture": [
			"Three crackers left. She breaks one into quarters.",
			"Лишилося три крекери. Один вона ламає на четвертинки.",
		],
		"naila.return.say1": [
			"“0415. Loop the street feed, trip the breaker inside. Don’t wave at the cameras. They answer in writing.”",
			"«0415. Закільцюй вуличні камери, вимкни щиток усередині. Камерам не махай. Вони відповідають письмово.»",
		],
		"naila.choice.why": ["“Why help me?”", "«Чому допомагаєш?»"],
		"naila.choice.later": ["“Thanks.”", "«Дякую.»"],
		"naila.why.gesture": [
			"She brushes the crumbs off her tool bag.",
			"Вона струшує крихти із сумки з інструментами.",
		],
		"naila.why.say1": [
			"“HIDZU fired my cousin by email. Same email thanked her.”",
			"«HIDZU звільнила мою двоюрідну сестру електронним листом. Тим самим листом їй і подякували.»",
		],

		# Gate guard (polite ви)
		"guard.first.gesture": [
			"Behind the glass, her tablet reads HAVE A VERIFIED EVENING. Her thumbprint is smudged right across VERIFIED.",
			"За склом на її планшеті написано HAVE A VERIFIED EVENING. Відбиток великого пальця розмазано якраз по VERIFIED.",
		],
		"guard.return.gesture": [
			"She looks up from the tablet for exactly as long as procedure requires.",
			"Вона підводить очі від планшета рівно на стільки, скільки вимагає процедура.",
		],
		"guard.early.say1": [
			"“Deliveries begin at 21:00. Please keep the entrance clear while you wait.”",
			"«Доставки починаються о 21:00. Будь ласка, не загороджуйте вхід, поки чекаєте.»",
		],
		"guard.window.say1": [
			"“We’re accepting deliveries. May I have the courier’s name for the log?”",
			"«Доставки приймаємо. Скажіть, будь ласка, ім’я кур’єра для журналу.»",
		],
		"guard.noname.say1": [
			"“Entry is limited to verified couriers. Please return with a name from tonight’s list. Have a verified evening.”",
			"«Вхід лише для верифікованих кур’єрів. Будь ласка, поверніться з іменем із сьогоднішнього списку. Верифікованого вам вечора.»",
		],
		"guard.closed.say1": [
			"“Courier check-in closed at 21:30. Thank you for your understanding.”",
			"«Реєстрацію кур’єрів закрито о 21:30. Дякуємо за розуміння.»",
		],
		"guard.curfew.say1": [
			"“Curfew is in effect. The public gate will reopen in the morning.”",
			"«Діє комендантська година. Публічна брама відчиниться вранці.»",
		],
		"guard.choice.sign_in": ["Sign in as Ban", "Записатися під іменем Бана"],
		"guard.choice.leave": ["“Never mind.”", "«Та ні, нічого.»"],

		# Storekeeper (polite ви)
		"storekeeper.courier.gesture": [
			"He taps a stack of forms against the edge of his desk until the corners line up.",
			"Він постукує стосом бланків об край столу, доки кути не зійдуться.",
		],
		"storekeeper.courier.say1": [
			"“Courier? Pickups at the counter, please. Leave those where they are. I just got them in order.”",
			"«Кур’єр? Видача біля стійки, будь ласка. Ці залиште, де лежать. Я щойно дав їм лад.»",
		],
		"storekeeper.busy.gesture": [
			"At the west wall, he takes the flashlight out of his teeth to answer you.",
			"Біля західної стіни він виймає ліхтарик із зубів, щоб тобі відповісти.",
		],
		"storekeeper.busy.say1": [
			"“One moment, please. The light over the breakers is on this breaker.”",
			"«Хвилинку, будь ласка. Лампа над щитком — на цьому ж щитку.»",
		],
		"storekeeper.choice.leave": ["“Sorry. Wrong door.”", "«Перепрошую. Не ті двері.»"],

		# Encounter: cooler under the bay camera, signed in as Ban
		"enc.cooler_ban.gesture": [
			"The red light above the cooler stays on. The storekeeper looks up from his desk.",
			"Червоний вогник над холодильником не гасне. Комірник підводить очі від столу.",
		],
		"enc.cooler_ban.say1": [
			"“Mr. Kenta? Pickups at the counter, please. I have to account for every hand that goes in there.”",
			"«Пане Кенто? Видача біля стійки, будь ласка. Я мушу звітувати про кожну руку, яка туди потрапляє.»",
		],
		"enc.cooler_ban.choice.grab": ["Take the box anyway", "Усе одно забрати коробку"],
		"enc.cooler_ban.choice.steady": [
			"“I’m on the night list for Bay 04. Check it. I’ll wait.”",
			"«Я в нічному списку на рампу 04. Перевір. Я почекаю.»",
		],
		"enc.cooler_ban.choice.back_off": ["Put the box back and step away", "Покласти коробку назад і відійти"],

		# Encounter: untagged intruder confronted by the storekeeper
		"enc.confront.gesture": [
			"The storekeeper steps in front of you. His pen hovers over a blank line.",
			"Комірник заступає тобі дорогу. Його ручка зависає над порожнім рядком.",
		],
		"enc.confront.say1": [
			"“Verified staff only. What name do I put down, please?”",
			"«Лише для верифікованого персоналу. Яке ім’я мені записати, будь ласка?»",
		],
		"enc.confront.say_cornered": [
			"“I’ve called the guard. She asked me to ask you to wait.”",
			"«Я викликав охоронницю. Вона попросила мене попросити вас зачекати.»",
		],
		"enc.confront.choice.steady": [
			"“Clinic inspection. Do you need to see the forms?”",
			"«Інспекція клініки. Показати бланки?»",
		],
		"enc.confront.choice.blend": ["Walk out like you’re on shift", "Вийти так, ніби ти на зміні"],
		"enc.confront.choice.break": ["Run past him", "Пробігти повз нього"],
	}


func _copy_e1_world() -> Dictionary:
	return {
		# Labels
		"label.obj_cam_terminal": ["Street camera terminal", "Термінал вуличних камер"],
		"label.obj_service_hatch": ["Service hatch", "Службовий прохід"],
		"label.door_safehouse": ["Safehouse door", "Двері сховку"],
		"label.obj_vending_coffee": ["Coffee machine", "Кавовий автомат"],
		"label.obj_wait_bench": ["Bench", "Лавка"],
		"label.obj_cooler_lot041": ["Lot 041 cooler", "Холодильник партії 041"],
		"label.obj_breaker_panel": ["Breaker panel", "Щиток"],
		"label.obj_cold_iron_desk": ["Manifest desk", "Стіл із накладними"],
		"label.door_emergency_exit": ["Emergency exit", "Аварійний вихід"],
		"label.door_to_street_gate": ["Gate", "Брама"],
		"label.door_to_street_hatch": ["Service hatch", "Службовий прохід"],
		"label.obj_safehouse_rest": ["Armchair", "Крісло"],
		"label.obj_safehouse_research": ["Research table", "Робочий стіл"],
		"label.obj_safehouse_reconcile": ["Reconciliation terminal", "Термінал звірки"],
		"label.door_to_street": ["Street door", "Двері на вулицю"],
		"obj_cam_terminal.role": ["Device · HIDZU frontage", "Пристрій · фасад HIDZU"],
		"obj_service_hatch.role": ["Door · HIDZU frontage", "Двері · фасад HIDZU"],
		"obj_vending_coffee.role": ["Vending A · street", "Автомат A · вулиця"],
		"obj_wait_bench.role": ["Kissa 08 terrace", "Тераса Kissa 08"],
		"obj_cooler_lot041.role": ["Receiving bay · Lot 041", "Рампа приймання · партія 041"],
		"obj_breaker_panel.role": ["Receiving bay · west wall", "Рампа приймання · західна стіна"],
		"obj_cold_iron_desk.role": ["Receiving bay · east wall", "Рампа приймання · східна стіна"],
		"obj_safehouse_rest.role": ["Safehouse · window", "Сховок · вікно"],
		"obj_safehouse_research.role": ["Safehouse · lamp", "Сховок · лампа"],
		"obj_safehouse_reconcile.role": ["Safehouse · desk", "Сховок · стіл"],

		# Street camera terminal
		"obj_cam_terminal.line1": [
			"Rain beads on the unmarked keypad of a gray service box on the HIDZU wall.",
			"На стіні HIDZU сіра сервісна шафка. Дощ збирається краплями на її клавіатурі без жодної позначки.",
		],
		"obj_cam_terminal.blind": [
			"The service menu is in English. Most of it is apologies.",
			"Сервісне меню англійською. Здебільшого це вибачення.",
		],
		"obj_cam_terminal.known": [
			"The camera loop is under Maintenance. It forgets whatever it’s told to.",
			"Закільцювання камер — у розділі «Обслуговування». Забуває все, що йому велять забути.",
		],
		"obj_cam_terminal.looped": [
			"The same drop hits the pavement again. The loop is running.",
			"Та сама крапля знову падає на тротуар. Запис іде по колу.",
		],
		"terminal.choice.loop": ["Loop the street cameras", "Закільцювати вуличні камери"],
		"terminal.choice.wipe": ["Erase footage linked to Ban and loop the street cameras", "Стерти відео, пов’язане з Баном, і закільцювати вуличні камери"],

		# Service hatch
		"obj_service_hatch.line1": [
			"An unmarked steel hatch by the loading dock. Four buttons on the keypad are worn shiny.",
			"Сталевий люк без позначок біля вантажної рампи. Чотири кнопки на клавіатурі витерто до блиску.",
		],
		"obj_service_hatch.code": [
			"Naila’s code, 0415, fits the wear on the keypad.",
			"Код Найли, 0415, збігається з витертими кнопками на клавіатурі.",
		],
		"obj_service_hatch.blind": [
			"The old latch will give. You’ll hear it go.",
			"Стара засувка піддасться. Ти це почуєш.",
		],
		"hatch.choice.code": ["Enter Naila’s code", "Ввести код Найли"],
		"hatch.choice.force": ["Force the latch", "Зірвати засувку"],

		# Vending, bench, waiting
		"obj_vending_coffee.line1": [
			"The only button says COFFEE. You can warm both hands on the cup before it’s safe to take a sip.",
			"На єдиній кнопці написано COFFEE. Обидві руки встигнуть зігрітися об стаканчик, перш ніж із нього можна буде відпити.",
		],
		"vending.choice.drink": ["Buy a coffee", "Купити каву"],
		"obj_wait_bench.line1": [
			"One end of the Kissa 08 bench is dry. At the other, a newspaper has given up and stuck to the slats.",
			"Один край лавки біля Kissa 08 сухий. На другому газета здалася й прилипла до планок.",
		],
		"obj_safehouse_rest.line1": [
			"A sagging armchair by the window. For once the rain is on the other side of the glass.",
			"Просиджене крісло біля вікна. Хоч раз дощ лишився по той бік скла.",
		],
		"rest.choice.rest": ["Sit and breathe", "Сісти й подихати"],
		"choice.wait_until": ["Wait until {time}", "Чекати до {time}"],
		"wait.none": [
			"Nothing else opens tonight.",
			"Сьогодні більше нічого не відчиниться.",
		],
		"choice.step_away": ["Step away", "Відійти"],

		# Warehouse: cooler, breaker, Cold Iron desk
		"obj_cooler_lot041.line1": [
			"The steel cooler hums beneath a red beacon. Lot 041 sits on the second shelf, seal intact, the clinic number facing out.",
			"Сталевий холодильник гуде під червоним маячком. Партія 041 стоїть на другій полиці: пломба ціла, номер клініки назовні.",
		],
		# Breaker tripped: the compressor shares the bay circuit and falls silent.
		"obj_cooler_lot041.dark": [
			"The steel cooler has gone quiet. Lot 041 sits on the second shelf, seal intact, the clinic number facing out.",
			"Сталевий холодильник затих. Партія 041 стоїть на другій полиці: пломба ціла, номер клініки назовні.",
		],
		"obj_cooler_lot041.camera": [
			"A red light glows on the bay camera. The lens points straight at the latch.",
			"На камері рампи світиться червоний вогник. Об’єктив дивиться просто на защіпку.",
		],
		"obj_cooler_lot041.shaky": [
			"Your fingers slip on the latch. This will take longer.",
			"Пальці зісковзують із защіпки. Це забере більше часу.",
		],
		"obj_cooler_lot041.empty": [
			"The second shelf is empty. The cooler sounds exactly the same.",
			"Друга полиця порожня. Холодильник гуде точнісінько так само.",
		],
		# Breaker tripped: the compressor is off, so the empty shelf sits in silence.
		"obj_cooler_lot041.empty_dark": [
			"The second shelf is empty. The cooler stays silent in the dark.",
			"Друга полиця порожня. Холодильник мовчить у темряві.",
		],
		"cooler.choice.take": ["Take Lot 041", "Забрати партію 041"],
		"obj_breaker_panel.line1": [
			"Three labels in neat handwriting share one breaker on the west wall. Bay lights, bay camera, cooler alarm.",
			"На західній стіні три підписи охайним почерком ділять один вимикач. Світло рампи, камера рампи, сигналізація холодильника.",
		],
		"obj_breaker_panel.tripped": [
			"The bay lights are out. The cooler’s hum winds down with them.",
			"Світло на рампі згасло. Разом із ним стихає гул холодильника.",
		],
		"breaker.choice.trip": ["Trip the bay breaker", "Вимкнути щиток рампи"],
		"obj_cold_iron_desk.line1": [
			"On the metal desk by the east wall, a coffee ring circles the words COLD IRON. The route on the manifest bypasses the registry.",
			"На металевому столі біля східної стіни кружальце від кави обводить слова COLD IRON. Маршрут у накладній іде в обхід реєстру.",
		],
		"obj_cold_iron_desk.seen": [
			"Same warehouse stamp as the destruction record. Different handwriting.",
			"Та сама печатка складу, що й на записі про знищення. Почерк інший.",
		],
		"obj_cold_iron_desk.copied": [
			"You’ve copied every line by hand.",
			"Кожен рядок переписано твоєю рукою.",
		],
		"cold_iron.choice.study": ["Read the manifest", "Прочитати накладну"],
		"cold_iron.choice.copy": ["Copy the whole manifest", "Переписати всю накладну"],

		# Safehouse
		"obj_safehouse_research.line1": [
			"Under the desk lamp, someone’s pencil rests in the fold of an open notebook.",
			"Під настільною лампою чийсь олівець лежить у згині розгорнутого записника.",
		],
		"research.choice.steady_voice": ["Rehearse Ban’s check-in routine", "Відрепетирувати, як Бан реєструється на брамі"],
		"research.choice.terminal_craft": ["Practice the steps in Naila’s terminal notes", "Відпрацювати кроки з нотаток Найли про термінал"],
		"research.none": [
			"Nothing new to practice here.",
			"Тут більше нема чого відпрацьовувати.",
		],
		"obj_safehouse_reconcile.line1": [
			"An old terminal. The metal around the receipt slot is worn smooth.",
			"Старий термінал. Метал довкола щілини для квитанцій затерся до гладкості.",
		],
	}


func _copy_e1_ui() -> Dictionary:
	return {
		# Verbs
		"verb.enter": ["Enter", "Увійти"],
		"verb.use": ["Use", "Скористатися"],

		# Toasts
		"toast.unknown": ["Nothing here", "Тут нічого немає"],
		"toast.not_here": ["Not here", "Не тут"],
		"toast.ban_gone": ["Ban’s gone · courier window closed", "Бан пішов · вікно кур’єрів закрито"],
		"toast.naila_gone": ["Curfew · Naila’s gone home", "Комендантська година · Найла пішла додому"],
		"toast.naila_code": ["Service hatch · code 0415", "Службовий прохід · код 0415"],
		"toast.terminal_closed": ["Camera terminal available from 21:00", "Термінал камер доступний з 21:00"],
		"toast.hatch_closed": ["Service hatch opens at 21:00", "Службовий прохід відчиняється о 21:00"],
		"toast.coffee": ["Hot coffee · hands steadier", "Гаряча кава · руки спокійніші"],
		"toast.coffee_done": ["You’ve had your coffee for tonight", "Свою каву на цей вечір ти вже випив"],
		"toast.cams_looped": ["Street cameras looped for the night", "Вуличні камери закільцьовано на всю ніч"],
		"toast.trace_wiped": ["Footage erased · Ban’s name stays in the gate log", "Відео стерто · ім’я Бана лишається в журналі брами"],
		"toast.signed_in": ["Signed in as BAN KENTA", "Записано як BAN KENTA"],
		"toast.box": ["Lot 041 · seal intact", "Партія 041 · пломба ціла"],
		"toast.bluff_box": ["He checks the list and lets you take the box.", "Він перевіряє список і дозволяє тобі забрати коробку."],
		"toast.backed_off": ["The box stays on the shelf", "Коробка лишається на полиці"],
		"toast.bluff_retreat": ["He apologizes for asking. You step back.", "Він перепрошує за запитання. Ти відступаєш."],
		"toast.slipped": ["Through the emergency exit · no one followed", "Через аварійний вихід · ніхто не пішов слідом"],
		"toast.broke_away": ["Back on the street · the storekeeper’s on the phone", "Знову на вулиці · комірник телефонує"],
		"toast.breaker": ["Bay camera off · storekeeper heading west", "Камеру рампи вимкнено · комірник іде на захід"],
		"toast.cold_iron": ["Cold Iron manifest copied", "Накладну Cold Iron переписано"],
		"toast.rested": ["Breathing easier", "Дихати легше"],
		"toast.waited": ["Waited until {time}", "Чекав до {time}"],
		"toast.learned": ["Learned · {ability}", "Вивчено · {ability}"],
		"toast.reconcile": ["Safehouse · match the receipt before midnight", "Сховок · звір квитанцію до півночі"],
		"toast.door_wrong": ["Use the way you came in or the emergency exit", "Вертайся тим самим шляхом або через аварійний вихід"],

		# Phone logs
		"log.naila_met": ["Naila · Hatch 0415. Street terminal outside, bay breaker inside.", "Найла · Прохід 0415. Вуличний термінал надворі, щиток рампи всередині."],
		"log.gate_signin": ["Gate entry: BAN KENTA, courier. Your face, his name.", "Запис на брамі: BAN KENTA, кур’єр. Обличчя твоє, ім’я його."],
		"log.cam_face": ["UNTAGGED face logged.", "Обличчя UNTAGGED записано."],
		"log.cams_looped": ["Street feeds looped. Playback shows wet pavement.", "Вуличні камери закільцьовано. На записі — мокрий тротуар."],
		"log.trace_wiped": ["Footage erased. Street feeds looped. Ban’s sign-in remains.", "Відео стерто. Вуличні камери закільцьовано. Запис Бана в журналі брами лишається."],
		"log.trace_recorded": ["Lot 041 on bay footage. Gate log links it to Ban.", "Партія 041 є на відео з рампи. Журнал брами пов’язує її з Баном."],
		"log.cooler_camera": ["Bay camera live. Storekeeper watching.", "Камера рампи працює. Комірник дивиться."],
		"log.hatch_code": ["Service hatch opened with Naila’s code. No sign-in.", "Службовий прохід відчинено кодом Найли. Без запису в журналі."],
		"log.hatch_forced": ["Service hatch forced. Code bypassed.", "Службовий прохід відчинено силою. Код обійдено."],
		"log.breaker": ["Bay breaker tripped. Camera offline.", "Щиток рампи вимкнено. Камера не в мережі."],
		"log.box": ["Lot 041 collected. Seal intact.", "Партію 041 забрано. Пломба ціла."],
		"log.bluff_box": ["Night list checked. Lot 041 released.", "Нічний список перевірено. Партію 041 видано."],
		"log.cold_iron_seen": ["Cold Iron · Warehouse stamp. Route absent from registry.", "Cold Iron · Печатка складу. Маршруту в реєстрі немає."],
		"log.cold_iron_copied": ["Cold Iron manifest copied in full by hand.", "Накладну Cold Iron повністю переписано від руки."],
		"log.handoff": ["Lira received Lot 041 intact. Clinic receipt obtained.", "Ліра отримала партію 041 цілою. Квитанцію клініки одержано."],
		"log.confrontation": ["UNTAGGED person stopped by storekeeper in Receiving.", "Комірник зупинив особу UNTAGGED на прийманні."],
		"log.bluff_retreat": ["Inspection story accepted. No further questions.", "Версію з інспекцією прийнято. Запитань більше немає."],
		"log.slipped": ["Emergency exit used. No name logged.", "Використано аварійний вихід. Імені не записано."],
		"log.broke_away": ["Bay exit confirmed. Storekeeper making a call.", "Вихід із рампи підтверджено. Комірник телефонує."],
		"log.captured": ["Bay locked. Gate guard called to Receiving.", "Рампу замкнено. Охоронницю викликано на приймання."],
		"log.learned": ["{ability} learned.", "Вивчено: {ability}."],
		"log.coffee": ["Coffee consumed. Pulse down.", "Каву спожито. Пульс знизився."],
		"log.rest": ["Rest complete · 20 min. Breathing slower.", "Відпочинок завершено · 20 хв. Дихання сповільнилося."],
		"log.waited": ["Wait ended at {time}.", "Очікування завершилося о {time}."],
		"log.clock_2130": ["Ban off shift. Courier window closed. Booth lamp unattended.", "Бан закінчив зміну. Вікно кур’єрів закрито. Ліхтар біля будки лишився без нагляду."],
		"log.clock_2200": ["Curfew. Kissa 08 closed. Lira at the safehouse door.", "Комендантська година. Kissa 08 зачинено. Ліра біля дверей сховку."],
		"log.clock_2330": ["Last train passed.", "Останній потяг пройшов."],
		"log.tier_calm": ["Breathing steady.", "Дихання рівне."],
		"log.tier_tense": ["Pulse elevated. Some abilities unavailable until calm.", "Пульс підвищений. Деякі вміння недоступні, поки не заспокоїшся."],
		"log.tier_edge": ["Hand tremor. Allow extra time for the cooler latch.", "Тремор рук. Заклади додатковий час на защіпку холодильника."],
		"log.tier_breakdown": ["Unable to stand.", "Встати неможливо."],

		# Phone status and contacts
		"status.box": ["Take the sealed box to Lira.", "Віднеси запечатану коробку Лірі."],
		"status.reconcile": ["Compare Lira’s receipt with the extract before midnight.", "До півночі звір квитанцію Ліри з витягом."],
		"contact.lira.doorway": ["At the safehouse door", "Біля дверей сховку"],
		"contact.lira.receipt": ["Has the insulin · you have the receipt", "Інсулін у неї · квитанція в тебе"],
		"contact.ban.gone": ["Off shift · gate window closed", "Зміну закінчив · вікно на брамі закрито"],
		"contact.naila.briefed": ["At the shelter · hatch code 0415", "На зупинці · код проходу 0415"],
		"contact.naila.gone": ["Gone home · hatch code 0415", "Пішла додому · код проходу 0415"],
		"phone.abilities": ["Abilities", "Уміння"],
		"phone.timetable": ["Tonight", "Цього вечора"],
		"phone.trace": ["Ban’s gate entry", "Запис Бана на брамі"],
		"phone.trace.recorded": ["Linked to footage of Lot 041", "Пов’язано з відео партії 041"],
		"phone.trace.clear": ["No theft on file", "Крадіжки в записах немає"],

		# HUD: Paranoia tier pill, cost, stress, boundary warnings
		"hud.tier.calm": ["Calm", "Спокій"],
		"hud.tier.tense": ["Tense", "Напруга"],
		"hud.tier.on_edge": ["On the edge", "На межі"],
		"hud.tier.breakdown": ["Breakdown", "Зрив"],
		"hud.cost_minutes": ["+{n} min", "+{n} хв"],
		"hud.stress_up": ["+tension", "+напруга"],
		"hud.stress_down": ["−tension", "−напруга"],
		"hud.warn.2130": ["Ban’s window closes at 21:30", "Вікно Бана закриється о 21:30"],
		"hud.warn.2200": ["Curfew at 22:00", "Комендантська година о 22:00"],
		"hud.warn.2400": ["Ledger closes at 24:00", "Відомість закриють о 24:00"],

		# Timetable
		"tt.2100": ["Deliveries start · service hatch opens", "Початок доставок · відчиняється службовий прохід"],
		"tt.2130": ["Ban’s gate window closes", "Вікно Бана на брамі закривається"],
		"tt.2200": ["Curfew · Kissa 08 closes", "Комендантська година · Kissa 08 зачиняється"],
		"tt.2330": ["Last train", "Останній потяг"],
		"tt.2400": ["Ledger closes", "Відомість закривають"],

		# Abilities
		"tag.blend_in": ["Blend In", "Злитися з натовпом"],
		"tag.steady_voice": ["Steady Voice", "Рівний голос"],
		"tag.terminal_craft": ["Terminal Craft", "Робота з терміналом"],
		"ability.lit": ["Ready", "Готово"],
		"ability.locked": ["Too tense", "Забагато напруги"],
		"ability.missing": ["Not learned", "Не вивчено"],
		"ability.read_people.desc": ["Hear what people leave out", "Чути, що люди недоговорюють"],
		"ability.negotiate.desc": ["Get a yes without showing proof", "Отримати згоду, не показуючи доказів"],
		"ability.blend_in.desc": ["Wait or slip out without drawing attention", "Чекати чи вислизнути, не привертаючи уваги"],
		"ability.steady_voice.desc": ["Bluff once while you’re calm", "Зблефувати один раз, поки зберігаєш спокій"],
		"ability.terminal_craft.desc": ["Handle cameras and breakers even when your hands shake", "Давати раду камерам і щиткам, навіть коли тремтять руки"],

		# Reconciliation terminal
		"recon.title": ["Reconciliation", "Звірка"],
		"recon.locked": ["Give Lira the box to get the clinic receipt.", "Віддай Лірі коробку, щоб отримати квитанцію клініки."],
		"recon.extract_title": [
			"HIDZU warehouse manifest · Insulin, Lot 041. Destruction certified by the warehouse.",
			"Складська накладна HIDZU · Інсулін, партія 041. Знищення засвідчено складом.",
		],
		"recon.col_left": ["Clinic receipt", "Квитанція клініки"],
		"recon.col_right": ["HIDZU extract", "Витяг HIDZU"],
		"recon.left.seal": ["Seal LOT-041-C · Intact (clinic handoff)", "Пломба LOT-041-C · Ціла (передано клініці)"],
		"recon.left.received": ["Received by clinic · {time}", "Отримано клінікою · {time}"],
		"recon.left.cold_chain": ["Cold chain · 2–8 °C", "Холодовий ланцюг · 2–8 °C"],
		"recon.left.sector": ["Sector · Bay 04", "Сектор · рампа 04"],
		"recon.left.cold_iron": ["Cold Iron manifest · off-registry", "Накладна Cold Iron · поза реєстром"],
		"recon.right.status": ["Status LOT-041-C · Destruction certified by warehouse", "Статус LOT-041-C · Знищення засвідчено складом"],
		"recon.right.disposal": ["Disposal certified · 20:10 (same minute as Bay 04 arrival)", "Утилізацію засвідчено · 20:10 (тієї ж хвилини, що й прибуття на рампу 04)"],
		"recon.right.storage": ["Storage · 2–8 °C (nominal)", "Зберігання · 2–8 °C (номінально)"],
		"recon.right.dispatch": ["Dispatch · Bay 04", "Відправлення · рампа 04"],
		"recon.right.self_cert": ["Extract · warehouse self-certification", "Витяг · склад засвідчує сам себе"],
		"recon.fb.match_decoy": ["Match · Not a discrepancy", "Збіг · Це не розбіжність"],
		"recon.fb.unrelated": ["Unrelated entries", "Записи не пов’язані"],
		"recon.fb.paired_1": ["Discrepancy · The clinic received the box with seal LOT-041-C intact. HIDZU lists it as destroyed.", "Розбіжність · Клініка отримала коробку з цілою пломбою LOT-041-C. У HIDZU вона значиться знищеною."],
		"recon.fb.paired_2": ["Discrepancy · Bay 04 arrival and disposal both recorded at 20:10.", "Розбіжність · І прибуття на рампу 04, і утилізацію записано о 20:10."],
		"recon.fb.paired_cold_iron": ["Cold Iron link · The warehouse certifies its own unregistered shipments.", "Зв’язок Cold Iron · Склад сам засвідчує власні незареєстровані вантажі."],
		"recon.fb.already_paired": ["Already paired", "Уже зіставлено"],
		"recon.fb.locked": ["Bring Lira’s receipt first", "Спершу принеси квитанцію Ліри"],
		"recon.counter": ["Discrepancies {n}/2", "Розбіжності {n}/2"],
		"recon.expose": ["Log discrepancy and expose", "Записати розбіжність і викрити"],
		"recon.hint_expose": ["Match 2 discrepancies to expose", "Зістав 2 розбіжності, щоб викрити"],
		"recon.close": ["Close", "Закрити"],

		# Endings (titles, verbatim §6 lines, Ban fate, playstyle)
		"ending.success.title": ["Success", "Успіх"],
		"ending.bittersweet.title": ["Bittersweet", "Гіркий фінал"],
		"ending.midnight.title": ["Midnight", "Північ"],
		"ending.capture.title": ["Capture", "Затримання"],
		"ending.breakdown.title": ["Breakdown", "Зрив"],
		"ending.success.line": [
			"Lira received Lot 041. The warehouse signed for its destruction. From tomorrow, releasing a shipment takes two signatures.",
			"Ліра отримала партію 041. Склад розписався за її знищення. Від завтра на видачу вантажу потрібні два підписи.",
		],
		"ending.bittersweet.line": [
			"Lira has the insulin. Midnight closed the ledger with the receipt still in your pocket.",
			"Інсулін у Ліри. Північ закрила відомість, а квитанція так і лишилася в тебе в кишені.",
		],
		"ending.midnight.line": [
			"Midnight. Eleven patients are still waiting for their insulin.",
			"Північ. Одинадцять пацієнтів досі чекають на свій інсулін.",
		],
		"ending.capture.line": [
			"The guard knew your face. The custody record has a photo where the name should be.",
			"Охоронниця знала твоє обличчя. У протоколі затримання на місці імені стоїть фото.",
		],
		"ending.breakdown.line": [
			"You sit on the bench, and your legs won’t get you up.",
			"Ти сидиш на лавці, а ноги не хочуть тебе піднімати.",
		],
		"ending.midnight.cooler": [
			"Lot 041 is still on the second shelf. The cooler keeps it perfectly cold.",
			"Партія 041 досі на другій полиці. Холодильник тримає її в ідеальному холоді.",
		],
		"ending.midnight.carried": [
			"The clinic is locked for the night. You still have Lot 041.",
			"Клініку замкнено на ніч. Партія 041 досі в тебе.",
		],
		"ending.cold_iron.copied": [
			"You have the whole Cold Iron manifest in your pocket, copied out in your own hand.",
			"У тебе в кишені вся накладна Cold Iron, переписана твоєю рукою.",
		],
		"ending.cold_iron.seen": [
			"You remember the Cold Iron stamp. Next time you’ll know which desk to read.",
			"Ти пам’ятаєш печатку Cold Iron. Наступного разу знатимеш, який стіл читати.",
		],
		"fate.traced": [
			"HIDZU gave Ban's next delivery to someone else. The footage is filed under his name.",
			"HIDZU віддала наступну доставку Бана комусь іншому. Відео підшито під його іменем.",
		],
		"fate.logged": [
			"Ban's name is in the gate log. His next delivery is still on the board.",
			"У журналі брами є рядок з іменем Бана. Його наступна доставка досі висить на дошці.",
		],
		"fate.clean": [
			"Ban keeps his next delivery. His name stayed out of the gate log for Lot 041.",
			"Наступна доставка лишається за Баном. У журналі брами за партією 041 його імені немає.",
		],
		"summary.traced_to_ban": [
			"HIDZU now has the footage, the gate log, and Ban’s name in one tidy folder.",
			"Тепер у HIDZU є відео, журнал брами й ім’я Бана в одній охайній теці.",
		],
		"summary.confrontation": [
			"The storekeeper can tell the morning shift what you were wearing. He’ll be polite about it.",
			"Комірник зможе розповісти ранковій зміні, що на тобі було. Він зробить це ввічливо.",
		],
		"summary.clean": [
			"The night shift has no incident to report.",
			"У звіті нічної зміни — жодного інциденту.",
		],
		"ending.action.restart": ["Restart ({time})", "Почати знову ({time})"],
		"ending.action.new_game": ["New Game", "Нова гра"],
		"ending.action.stay": ["Stay in the quarter", "Лишитися в кварталі"],
	}
