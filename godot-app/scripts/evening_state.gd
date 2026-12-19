class_name EveningState
extends RefCounted
## Sole owner of the evening simulation state: Evening 1 (Case 01: Lot 041)
## and Evening 2 (Case 02: Two Signatures), selected by `evening_id`.
##
## `evening_id == 1` keeps the Slice E1 rules exactly. `configure_evening(2, carryover)`
## switches to the Slice E2 rules (spec v2 §§1–2): six wait windows, the hardened
## Audit Trail ability, the Audit Office schedule (21:15–23:30), the E2 flags and
## the Ban fate / Cold Iron / researched-ability carryover from the campaign.
##
## Rules (Slice E1 spec §§1–2, shared by both evenings):
## - The clock moves only on deliberate actions (`spend`, `wait_until_next_window`),
##   never during free walking. Schedule windows are checked at action START time.
## - Paranoia is an internal 0..100 number. Only the tier ever reaches the screen.
## - Abilities are binary: held or not; fragile ones lock above Calm.
## - Endings resolve with strict precedence:
##   BREAKDOWN > CAPTURE > SUCCESS > BITTERSWEET > MIDNIGHT.

signal clock_changed(minutes: int)
signal paranoia_changed(tier: int)
signal curfew_started()
signal ban_departed()
signal naila_departed()
signal last_train_passed()
signal ending_triggered(ending_id: String)
signal state_changed()
## Evening 2 only: the Audit Office opens at 21:15 (Sato leaves the terrace).
signal audit_office_opened()
## Evening 2 only: the Audit Office closes at 23:30 (Sato leaves, safe and ledger lock).
signal audit_office_closed_changed()

const C = preload("res://scripts/evening_contracts.gd")
const SAVE_VERSION := 1

const PARANOIA_MAX := 100
const TIER_TENSE_AT := 35
const TIER_ON_EDGE_AT := 70

const CURFEW_PARANOIA := 10
const LOITER_PARANOIA := 10
const CAMERA_PARANOIA := 15

## Wait jumps to the next of these, never past 24:00.
const WAIT_WINDOWS: Array[int] = [C.TIME_GATE_OPEN, C.TIME_BAN_CLOSE, C.TIME_CURFEW]
## Boundaries that get an amber warning on a choice that crosses them.
const WARNING_BOUNDARIES: Array[int] = [C.TIME_BAN_CLOSE, C.TIME_CURFEW, C.TIME_MIDNIGHT]

const FRAGILE_ABILITIES: Array[String] = [
	C.ABILITY_READ_PEOPLE,
	C.ABILITY_NEGOTIATE,
	C.ABILITY_BLEND_IN,
	C.ABILITY_STEADY_VOICE,
]
const ABILITY_ORDER: Array[String] = [
	C.ABILITY_READ_PEOPLE,
	C.ABILITY_NEGOTIATE,
	C.ABILITY_BLEND_IN,
	C.ABILITY_STEADY_VOICE,
	C.ABILITY_TERMINAL_CRAFT,
]
const RESEARCHABLE_ABILITIES: Array[String] = [C.ABILITY_STEADY_VOICE, C.ABILITY_TERMINAL_CRAFT]

# --- Evening 2 rules (spec v2 §2) ---------------------------------------------
## Six windows, the last one 24:00, so a late wait can never softlock the night.
const WAIT_WINDOWS_E2: Array[int] = [
	C.TIME_GATE_OPEN,
	C.TIME_AUDIT_OPEN,
	C.TIME_BAN_CLOSE,
	C.TIME_CURFEW,
	C.TIME_AUDIT_CLOSE,
	C.TIME_MIDNIGHT,
]
const WARNING_BOUNDARIES_E2: Array[int] = [
	C.TIME_AUDIT_OPEN,
	C.TIME_BAN_CLOSE,
	C.TIME_CURFEW,
	C.TIME_AUDIT_CLOSE,
	C.TIME_MIDNIGHT,
]
const ABILITY_ORDER_E2: Array[String] = [
	C.ABILITY_READ_PEOPLE,
	C.ABILITY_NEGOTIATE,
	C.ABILITY_BLEND_IN,
	C.ABILITY_STEADY_VOICE,
	C.ABILITY_TERMINAL_CRAFT,
	C.ABILITY_AUDIT_TRAIL,
]
const RESEARCHABLE_ABILITIES_E2: Array[String] = [
	C.ABILITY_STEADY_VOICE,
	C.ABILITY_TERMINAL_CRAFT,
	C.ABILITY_AUDIT_TRAIL,
]
const BAN_FATES: Array[String] = ["clean", "logged", "traced"]
## Canonical carryover when Evening 2 starts without a completed Evening 1.
const CARRYOVER_DEFAULTS := {
	"ban_fate": "clean",
	"cold_iron_copied": true,
	"researched_abilities": [],
	"campaign_revision": 0,
}

const FLAG_DEFAULTS := {
	"case_accepted": false,
	"ban_cooperated": false,
	"signed_in_as_ban": false,
	"naila_briefed": false,
	"street_cameras_looped": false,
	"warehouse_breaker_tripped": false,
	"ban_trace_recorded": false,
	"has_insulin_box": false,
	"has_clinic_receipt": false,
	"cold_iron_recognized": false,
	"cold_iron_copied": false,
	"vending_used": false,
	"confrontation_breakaways": 0,
	"steady_voice_used": false,
}
## Added on top of FLAG_DEFAULTS in Evening 2 only.
const FLAG_DEFAULTS_E2 := {
	"sato_terrace_met": false,
	"audit_notice_read": false,
	## Sato is away from the glass desk for the current visit only.
	"audit_intercom_tripped": false,
	"has_prestamped_slip": false,
	"inspected_crate_09": false,
	"inspected_audit_ledger": false,
	"aud07_discovered": false,
	"sato_turned_witness": false,
	## A failed Path A attempt: Sato will not testify tonight (Path B stays open).
	"sato_refused": false,
	"audit_office_closed": false,
}

# --- Owned state ----------------------------------------------------------

## 1 = Evening 1 (Lot 041), 2 = Evening 2 (Two Signatures). Survives reset().
var evening_id: int = C.EVENING_1
## Evening 2 carryover from the campaign (ignored in Evening 1). Survives reset().
var carryover_ban_fate: String = "clean"
var carryover_cold_iron_copied: bool = false
var carryover_abilities: Array[String] = []
var campaign_revision: int = 0
var clock_minutes: int = C.TIME_START
var paranoia: int = 0
var current_scene: String = C.SCENE_STREET
var umbrella_open: bool = false
## ability id -> held (bool). Lit/locked is derived from the tier.
var abilities: Dictionary = {}
## Case knowledge learned this run (E0 deduction facts + E1 rules).
var facts: Dictionary = {}
var flags: Dictionary = {}
var active_ending: String = C.ENDING_NONE
var in_encounter: bool = false
var encounter_id: String = ""
## Calm options frozen when the encounter opened (tier checked BEFORE any shock).
var encounter_options: Array[String] = []

## Street clues inspected, in order.
var clues: Array[String] = []
## Contacts the hero has actually spoken to: id -> true.
var met: Dictionary = {}
var case_ready: bool = false
## True once the departure snapshot milestone has passed (Lira accepted or first approach).
var departed: bool = false
## "gate" or "hatch" while inside the warehouse; "" on the street.
var warehouse_entry: String = ""
var had_confrontation: bool = false
var capture_pending: bool = false
var handoff_minutes: int = -1
var reconciled_minutes: int = -1
var recon_pairs: Array[String] = []
## Evening 2 Path A: minute Sato agreed to refuse the signature (-1 = not yet).
var witness_minutes: int = -1
## What the player keeps across Restart (vision §2.6): rules, not flags.
var meta_knowledge: Dictionary = {}


func _init() -> void:
	reset()


## Picks the evening's rules and New Game state. Evening 2 reads `carryover`
## ({ban_fate, cold_iron_copied, researched_abilities, campaign_revision}, as
## CampaignStore.get_evening2_carryover() returns it); missing keys fall back
## to CARRYOVER_DEFAULTS. Evening 1 ignores `carryover`.
func configure_evening(id: int, carryover: Dictionary = {}) -> void:
	evening_id = C.EVENING_2 if id == C.EVENING_2 else C.EVENING_1
	if evening_id == C.EVENING_2:
		var fate := String(carryover.get("ban_fate", CARRYOVER_DEFAULTS["ban_fate"]))
		carryover_ban_fate = fate if BAN_FATES.has(fate) else String(CARRYOVER_DEFAULTS["ban_fate"])
		carryover_cold_iron_copied = bool(carryover.get("cold_iron_copied", CARRYOVER_DEFAULTS["cold_iron_copied"]))
		carryover_abilities = []
		for value: Variant in carryover.get("researched_abilities", []):
			var ability := String(value)
			if RESEARCHABLE_ABILITIES_E2.has(ability) and not carryover_abilities.has(ability):
				carryover_abilities.append(ability)
		campaign_revision = int(carryover.get("campaign_revision", 0))
	else:
		carryover_ban_fate = "clean"
		carryover_cold_iron_copied = false
		carryover_abilities = []
		campaign_revision = 0
	reset()


func is_evening2() -> bool:
	return evening_id == C.EVENING_2


func ability_order() -> Array[String]:
	return ABILITY_ORDER_E2 if is_evening2() else ABILITY_ORDER


func researchable_abilities() -> Array[String]:
	return RESEARCHABLE_ABILITIES_E2 if is_evening2() else RESEARCHABLE_ABILITIES


func wait_windows() -> Array[int]:
	return WAIT_WINDOWS_E2 if is_evening2() else WAIT_WINDOWS


func warning_boundaries() -> Array[int]:
	return WARNING_BOUNDARIES_E2 if is_evening2() else WARNING_BOUNDARIES


func flag_defaults() -> Dictionary:
	if not is_evening2():
		return FLAG_DEFAULTS
	var merged := FLAG_DEFAULTS.duplicate()
	merged.merge(FLAG_DEFAULTS_E2)
	return merged


## New Game for the configured evening. Keeps `evening_id` and the carryover.
func reset() -> void:
	clock_minutes = C.TIME_START
	paranoia = 0
	current_scene = C.SCENE_STREET
	umbrella_open = false
	abilities = {
		C.ABILITY_READ_PEOPLE: true,
		C.ABILITY_NEGOTIATE: true,
		C.ABILITY_BLEND_IN: true,
		C.ABILITY_STEADY_VOICE: false,
		C.ABILITY_TERMINAL_CRAFT: false,
	}
	if is_evening2():
		abilities[C.ABILITY_AUDIT_TRAIL] = false
		for ability in carryover_abilities:
			abilities[ability] = true
	facts = {}
	flags = flag_defaults().duplicate()
	active_ending = C.ENDING_NONE
	in_encounter = false
	encounter_id = ""
	encounter_options = []
	clues = []
	met = {}
	case_ready = false
	departed = false
	warehouse_entry = ""
	had_confrontation = false
	capture_pending = false
	handoff_minutes = -1
	reconciled_minutes = -1
	recon_pairs = []
	witness_minutes = -1
	meta_knowledge = {}


# --- Flags ------------------------------------------------------------------

func flag(name: String) -> bool:
	return bool(flags.get(name, false))


func set_flag(name: String, value: Variant) -> void:
	if not flags.has(name):
		push_error("EveningState: unknown flag '%s'" % name)
		return
	flags[name] = value


func breakaways() -> int:
	return int(flags.get("confrontation_breakaways", 0))


## Knowledge over flags: a rule learned this run OR on a failed earlier attempt.
func knows(rule: String) -> bool:
	return facts.has(rule) or meta_knowledge.has(rule)


func learn_rule(rule: String) -> void:
	facts[rule] = true
	meta_knowledge[rule] = true


func is_ended() -> bool:
	return active_ending != C.ENDING_NONE


# --- Paranoia & abilities -------------------------------------------------

static func tier_for(value: int) -> int:
	if value >= PARANOIA_MAX:
		return C.ParanoiaTier.BREAKDOWN
	if value >= TIER_ON_EDGE_AT:
		return C.ParanoiaTier.ON_EDGE
	if value >= TIER_TENSE_AT:
		return C.ParanoiaTier.TENSE
	return C.ParanoiaTier.CALM


func get_tier() -> int:
	return tier_for(paranoia)


func is_calm() -> bool:
	return get_tier() == C.ParanoiaTier.CALM


func add_paranoia(delta: int) -> void:
	if delta == 0:
		return
	var before := get_tier()
	paranoia = clampi(paranoia + delta, 0, PARANOIA_MAX)
	var after := get_tier()
	if after != before:
		paranoia_changed.emit(after)


func has_ability(id: String) -> bool:
	return bool(abilities.get(id, false))


func is_fragile(id: String) -> bool:
	return FRAGILE_ABILITIES.has(id)


## Held and not locked by stress. Terminal Craft is hardened (lit at every tier).
func is_ability_lit(id: String) -> bool:
	if not has_ability(id):
		return false
	if is_fragile(id):
		return is_calm()
	return get_tier() != C.ParanoiaTier.BREAKDOWN


func learn_ability(id: String) -> void:
	if not abilities.has(id):
		push_error("EveningState: unknown ability '%s'" % id)
		return
	abilities[id] = true


# --- Scenes & umbrella ------------------------------------------------------

func is_outdoors() -> bool:
	return current_scene == C.SCENE_STREET


func set_umbrella(open: bool) -> bool:
	var next := open and is_outdoors()
	if next == umbrella_open:
		return next == open
	umbrella_open = next
	state_changed.emit()
	return next == open


func enter_scene(scene: String, entry: String = "") -> void:
	if current_scene == C.SCENE_WAREHOUSE and scene != C.SCENE_WAREHOUSE:
		# The breaker only covers the visit in progress; the storekeeper resets it.
		set_flag("warehouse_breaker_tripped", false)
		warehouse_entry = ""
	if current_scene == C.SCENE_AUDIT_OFFICE and scene != C.SCENE_AUDIT_OFFICE and is_evening2():
		# The intercom only pulls Sato away for the visit in progress.
		set_flag("audit_intercom_tripped", false)
	current_scene = scene
	if scene == C.SCENE_WAREHOUSE:
		warehouse_entry = entry
	if not is_outdoors():
		umbrella_open = false
	state_changed.emit()


## Paranoia a camera adds right now: closed umbrella under un-looped street cameras.
func camera_exposure_cost() -> int:
	if is_outdoors() and not umbrella_open and not flag("street_cameras_looped"):
		return CAMERA_PARANOIA
	return 0


# --- Schedule ---------------------------------------------------------------

func is_ban_present() -> bool:
	return clock_minutes < C.TIME_BAN_CLOSE


func is_naila_present() -> bool:
	return clock_minutes < C.TIME_CURFEW


func is_curfew() -> bool:
	return clock_minutes >= C.TIME_CURFEW


## Ban's public gate: 21:00 <= start < 21:30.
func is_ban_gate_open() -> bool:
	return clock_minutes >= C.TIME_GATE_OPEN and clock_minutes < C.TIME_BAN_CLOSE


## Service hatch and street camera terminal: 21:00 <= start < 24:00. No Naila lock.
func is_service_open() -> bool:
	return clock_minutes >= C.TIME_GATE_OPEN and clock_minutes < C.TIME_MIDNIGHT


## Evening 2: the Audit Office door takes visitors 21:15 <= start < 23:30.
func is_audit_office_open() -> bool:
	return is_evening2() and clock_minutes >= C.TIME_AUDIT_OPEN and clock_minutes < C.TIME_AUDIT_CLOSE


## Evening 2: where Kenji Sato is right now: "terrace" (20:30–21:15),
## "office" (21:15–23:30) or "gone" (>= 23:30). "" in Evening 1.
func auditor_location() -> String:
	if not is_evening2():
		return ""
	if clock_minutes < C.TIME_AUDIT_OPEN:
		return "terrace"
	if clock_minutes < C.TIME_AUDIT_CLOSE:
		return "office"
	return "gone"


## Evening 2: Ban stands at the gate ("gate") unless his route was traced ("kissa").
func ban_spot() -> String:
	if not is_evening2():
		return "gate"
	return "kissa" if carryover_ban_fate == "traced" else "gate"


## Evening 2: the relief courier covers Ban's gate spot only when Ban was traced.
func is_relief_courier_present() -> bool:
	return is_evening2() and carryover_ban_fate == "traced" and clock_minutes < C.TIME_BAN_CLOSE


func next_wait_window() -> int:
	for window in wait_windows():
		if window > clock_minutes and window <= C.TIME_MIDNIGHT:
			return window
	return -1


func wait_paranoia_cost() -> int:
	if current_scene == C.SCENE_SAFEHOUSE:
		return 0
	if is_ability_lit(C.ABILITY_BLEND_IN) and clock_minutes < C.TIME_CURFEW:
		return 0
	return LOITER_PARANOIA


## Jumps to the next window. Returns {ok, minutes, paranoia, window}.
func wait_until_next_window() -> Dictionary:
	var window := next_wait_window()
	if window < 0 or is_ended():
		return {"ok": false, "minutes": 0, "paranoia": 0, "window": -1}
	var minutes := window - clock_minutes
	var cost := wait_paranoia_cost()
	spend(minutes, cost)
	return {"ok": true, "minutes": minutes, "paranoia": cost, "window": window}


# --- Clock ------------------------------------------------------------------

## Applies one deliberate action: time first (with schedule milestones and the
## outdoor curfew surcharge), then Paranoia, then ending resolution.
func spend(minutes: int, paranoia_delta: int = 0) -> void:
	if is_ended():
		return
	_advance(maxi(minutes, 0))
	add_paranoia(paranoia_delta)
	check_endings()
	state_changed.emit()


func _advance(minutes: int) -> void:
	if minutes == 0:
		return
	var before := clock_minutes
	var after := before + minutes
	var outdoors := is_outdoors()
	clock_minutes = after
	if _crossed(before, after, C.TIME_BAN_CLOSE):
		ban_departed.emit()
	if _crossed(before, after, C.TIME_CURFEW):
		if outdoors:
			add_paranoia(CURFEW_PARANOIA)
		naila_departed.emit()
		curfew_started.emit()
	if _crossed(before, after, C.TIME_LAST_TRAIN):
		last_train_passed.emit()
	if is_evening2():
		if _crossed(before, after, C.TIME_AUDIT_OPEN):
			audit_office_opened.emit()
		if _crossed(before, after, C.TIME_AUDIT_CLOSE):
			flags["audit_office_closed"] = true
			audit_office_closed_changed.emit()
	clock_changed.emit(clock_minutes)


static func _crossed(before: int, after: int, mark: int) -> bool:
	return before < mark and after >= mark


## Choice metadata for an action that would cost `minutes` and `paranoia_delta`
## right now. Never exposes the raw Paranoia number.
func preview(minutes: int, paranoia_delta: int = 0) -> Dictionary:
	var delta := paranoia_delta
	var after := clock_minutes + maxi(minutes, 0)
	if is_outdoors() and _crossed(clock_minutes, after, C.TIME_CURFEW):
		delta += CURFEW_PARANOIA
	var hint := ""
	if delta > 0:
		hint = "up"
	elif delta < 0 and paranoia > 0:
		hint = "down"
	return {
		"time_cost_min": maxi(minutes, 0),
		"stress_hint": hint,
		"boundary_warning": boundary_warning(minutes),
	}


## "21:30", "22:00" or "24:00" when the action crosses that boundary
## (Evening 2 adds "21:15" and "23:30").
## Every mark but 24:00 closes on arrival; 24:00 closes only when passed (<= 24:00 is in time).
func boundary_warning(minutes: int) -> String:
	var after := clock_minutes + maxi(minutes, 0)
	for mark in warning_boundaries():
		var reaches := after > mark if mark == C.TIME_MIDNIGHT else after >= mark
		if clock_minutes < mark and reaches:
			return C.format_clock(mark)
	return ""


# --- Endings ----------------------------------------------------------------

func trigger_capture() -> void:
	capture_pending = true
	check_endings()


func complete_reconciliation() -> void:
	if is_ended():
		return
	reconciled_minutes = clock_minutes + 10
	spend(10)


## Evening 2 Path A: Sato refuses to validate Crate 09 (15 min). The caller
## checks the requirements; this only records the outcome.
func complete_sato_turn(minutes: int = 15) -> void:
	if is_ended() or not is_evening2():
		return
	witness_minutes = clock_minutes + minutes
	flags["sato_turned_witness"] = true
	spend(minutes)


## Which Evening 2 success this is: "refused_signature" (Path A),
## "paperwork_exposure" (Path B) or "" before a success.
func success_path() -> String:
	if active_ending != C.ENDING_SUCCESS:
		return ""
	if witness_minutes >= 0:
		return "refused_signature"
	return "paperwork_exposure"


## Evening 1: holding the clinic receipt. Evening 2: holding the pre-stamped slip.
func _bittersweet_evidence() -> bool:
	return flag("has_prestamped_slip") if is_evening2() else flag("has_clinic_receipt")


func _success_in_time() -> bool:
	if reconciled_minutes >= 0 and reconciled_minutes <= C.TIME_MIDNIGHT:
		return true
	return is_evening2() and witness_minutes >= 0 and witness_minutes <= C.TIME_MIDNIGHT


## Resolves the highest-precedence ending that currently holds.
func check_endings() -> String:
	if is_ended():
		return active_ending
	var ending := C.ENDING_NONE
	if paranoia >= PARANOIA_MAX:
		ending = C.ENDING_BREAKDOWN
	elif capture_pending:
		ending = C.ENDING_CAPTURE
	elif _success_in_time():
		ending = C.ENDING_SUCCESS
	elif clock_minutes >= C.TIME_MIDNIGHT and _bittersweet_evidence():
		ending = C.ENDING_BITTERSWEET
	elif clock_minutes >= C.TIME_MIDNIGHT:
		ending = C.ENDING_MIDNIGHT
	if ending != C.ENDING_NONE:
		active_ending = ending
		in_encounter = false
		encounter_id = ""
		encounter_options = []
		ending_triggered.emit(ending)
	return ending


## "traced" (name used + theft on camera), "logged" (name used, no theft record), "clean".
## Evening 2 reports the fate carried over from Evening 1.
func ban_fate() -> String:
	if is_evening2():
		return carryover_ban_fate
	if flag("signed_in_as_ban") and flag("ban_trace_recorded"):
		return "traced"
	if flag("signed_in_as_ban"):
		return "logged"
	return "clean"


## Playstyle summary: traced_to_ban > confrontation > clean.
func playstyle() -> String:
	if ban_fate() == "traced" and not is_evening2():
		return "traced_to_ban"
	if had_confrontation:
		return "confrontation"
	return "clean"


# --- Encounters ---------------------------------------------------------------

func open_encounter(id: String, calm_options: Array[String]) -> void:
	in_encounter = true
	encounter_id = id
	encounter_options = calm_options.duplicate()
	if id == "enc_warehouse_confrontation" or id == "enc_audit_confrontation":
		had_confrontation = true
	state_changed.emit()


func close_encounter() -> void:
	in_encounter = false
	encounter_id = ""
	encounter_options = []
	state_changed.emit()


# --- Serialization ------------------------------------------------------------

func to_dict() -> Dictionary:
	return {
		"version": SAVE_VERSION,
		"evening_id": evening_id,
		"carryover_ban_fate": carryover_ban_fate,
		"carryover_cold_iron_copied": carryover_cold_iron_copied,
		"carryover_abilities": carryover_abilities.duplicate(),
		"campaign_revision": campaign_revision,
		"witness_minutes": witness_minutes,
		"clock_minutes": clock_minutes,
		"paranoia": paranoia,
		"current_scene": current_scene,
		"umbrella_open": umbrella_open,
		"abilities": abilities.duplicate(),
		"facts": facts.duplicate(true),
		"flags": flags.duplicate(),
		"active_ending": active_ending,
		"in_encounter": in_encounter,
		"encounter_id": encounter_id,
		"encounter_options": encounter_options.duplicate(),
		"clues": clues.duplicate(),
		"met": met.duplicate(),
		"case_ready": case_ready,
		"departed": departed,
		"warehouse_entry": warehouse_entry,
		"had_confrontation": had_confrontation,
		"capture_pending": capture_pending,
		"handoff_minutes": handoff_minutes,
		"reconciled_minutes": reconciled_minutes,
		"recon_pairs": recon_pairs.duplicate(),
		"meta_knowledge": meta_knowledge.duplicate(true),
	}


func from_dict(data: Dictionary) -> bool:
	if int(data.get("version", -1)) != SAVE_VERSION:
		push_warning("EveningState: unsupported save version %s" % str(data.get("version")))
		return false
	# A save without "evening_id" predates Evening 2: it is an Evening 1 run.
	var saved_evening := int(data.get("evening_id", C.EVENING_1))
	configure_evening(saved_evening, {
		"ban_fate": data.get("carryover_ban_fate", CARRYOVER_DEFAULTS["ban_fate"]),
		"cold_iron_copied": data.get("carryover_cold_iron_copied", CARRYOVER_DEFAULTS["cold_iron_copied"]),
		"researched_abilities": data.get("carryover_abilities", []),
		"campaign_revision": data.get("campaign_revision", 0),
	})
	clock_minutes = int(data.get("clock_minutes", C.TIME_START))
	paranoia = clampi(int(data.get("paranoia", 0)), 0, PARANOIA_MAX)
	current_scene = String(data.get("current_scene", C.SCENE_STREET))
	umbrella_open = bool(data.get("umbrella_open", false))
	var saved_abilities: Dictionary = data.get("abilities", {})
	for id in ability_order():
		abilities[id] = bool(saved_abilities.get(id, abilities[id]))
	facts = (data.get("facts", {}) as Dictionary).duplicate(true)
	var saved_flags: Dictionary = data.get("flags", {})
	var defaults := flag_defaults()
	for name: String in defaults:
		var fallback: Variant = defaults[name]
		if fallback is int:
			flags[name] = int(saved_flags.get(name, fallback))
		else:
			flags[name] = bool(saved_flags.get(name, fallback))
	active_ending = String(data.get("active_ending", C.ENDING_NONE))
	in_encounter = bool(data.get("in_encounter", false))
	encounter_id = String(data.get("encounter_id", ""))
	encounter_options = _strings(data.get("encounter_options", []))
	clues = _strings(data.get("clues", []))
	met = (data.get("met", {}) as Dictionary).duplicate()
	case_ready = bool(data.get("case_ready", false))
	departed = bool(data.get("departed", false))
	warehouse_entry = String(data.get("warehouse_entry", ""))
	had_confrontation = bool(data.get("had_confrontation", false))
	capture_pending = bool(data.get("capture_pending", false))
	handoff_minutes = int(data.get("handoff_minutes", -1))
	reconciled_minutes = int(data.get("reconciled_minutes", -1))
	recon_pairs = _strings(data.get("recon_pairs", []))
	witness_minutes = int(data.get("witness_minutes", -1))
	meta_knowledge = (data.get("meta_knowledge", {}) as Dictionary).duplicate(true)
	clock_changed.emit(clock_minutes)
	paranoia_changed.emit(get_tier())
	state_changed.emit()
	return true


static func _strings(values: Variant) -> Array[String]:
	var out: Array[String] = []
	if values is Array:
		for value: Variant in values:
			out.append(String(value))
	return out
