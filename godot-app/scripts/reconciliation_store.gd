class_name ReconciliationStore
extends RefCounted
## Safehouse Reconciliation Terminal logic (Slice E1 spec §1.6, Option B).
##
## Two columns, four rows each: Left = Clinic Receipt [0..3], Right = HIDZU
## Extract [0..3]. Rows are deliberately not aligned, so the player reads the
## entries instead of matching row numbers. Two real discrepancies (seal vs
## destruction, same-minute disposal) and two agreeing decoys (2–8 °C, Bay 04).
## A fifth optional row pair (Cold Iron) appears once the manifest was
## recognized or copied; it adds a link but never counts toward 2/2.
##
## Pure logic: E1-4 owns the panel, focus and key handling. Feedback is a code
## plus a copy key, never prose built here.

signal selection_changed()
signal pair_matched(pair_id: String)
signal exposed(ending_id: String)

const C = preload("res://scripts/evening_contracts.gd")
const COLUMN_LEFT := 0
const COLUMN_RIGHT := 1
const REQUIRED_PAIRS: Array[String] = ["paired_1", "paired_2"]
const EXPOSE_MINUTES := 10

const FB_SELECTED := "selected"
const FB_MATCH_DECOY := "match_decoy"
const FB_UNRELATED := "unrelated"
const FB_PAIRED_1 := "paired_1"
const FB_PAIRED_2 := "paired_2"
const FB_PAIRED_COLD_IRON := "paired_cold_iron"
const FB_ALREADY := "already_paired"
const FB_LOCKED := "locked"
const FB_INVALID := "invalid"

## Each entry: copy key + link id. Same link id across columns = a pair.
## Links starting with "decoy_" agree (no discrepancy).
const LEFT_ENTRIES: Array[Dictionary] = [
	{"key": "recon.left.seal", "link": "paired_1"},
	{"key": "recon.left.received", "link": "paired_2"},
	{"key": "recon.left.cold_chain", "link": "decoy_cold_chain"},
	{"key": "recon.left.sector", "link": "decoy_bay04"},
]
const RIGHT_ENTRIES: Array[Dictionary] = [
	{"key": "recon.right.storage", "link": "decoy_cold_chain"},
	{"key": "recon.right.status", "link": "paired_1"},
	{"key": "recon.right.dispatch", "link": "decoy_bay04"},
	{"key": "recon.right.disposal", "link": "paired_2"},
]
const COLD_IRON_LEFT := {"key": "recon.left.cold_iron", "link": "paired_cold_iron"}
const COLD_IRON_RIGHT := {"key": "recon.right.self_cert", "link": "paired_cold_iron"}

var state: EveningState
var selected_column: int = -1
var selected_index: int = -1
var last_feedback: String = ""


func _init(evening_state: EveningState) -> void:
	state = evening_state


func is_unlocked() -> bool:
	return state.flag("has_clinic_receipt")


func has_cold_iron_link() -> bool:
	return state.flag("cold_iron_recognized") or state.flag("cold_iron_copied")


func column_entries(column: int) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	out.assign(LEFT_ENTRIES if column == COLUMN_LEFT else RIGHT_ENTRIES)
	if has_cold_iron_link():
		out.append(COLD_IRON_LEFT if column == COLUMN_LEFT else COLD_IRON_RIGHT)
	return out


func row_count() -> int:
	return LEFT_ENTRIES.size() + (1 if has_cold_iron_link() else 0)


func is_paired(link: String) -> bool:
	return state.recon_pairs.has(link)


func matched_count() -> int:
	var count := 0
	for pair_id in REQUIRED_PAIRS:
		if is_paired(pair_id):
			count += 1
	return count


func can_expose() -> bool:
	return is_unlocked() and not state.is_ended() and matched_count() == REQUIRED_PAIRS.size()


## Template args for entries with a placeholder (`{time}` = Lira's handoff time).
func format_args() -> Dictionary:
	var minutes := state.handoff_minutes if state.handoff_minutes >= 0 else state.clock_minutes
	return {"time": C.format_clock(minutes)}


## Read model for the panel. `translate` maps a copy key to text (DialogueStore.t).
func get_snapshot(translate: Callable = Callable()) -> Dictionary:
	var columns: Array = []
	for column in [COLUMN_LEFT, COLUMN_RIGHT]:
		var rows: Array[Dictionary] = []
		var entries := column_entries(column)
		for i in entries.size():
			var entry: Dictionary = entries[i]
			var key := String(entry["key"])
			var link := String(entry["link"])
			rows.append({
				"index": i,
				"key": key,
				"text": String(translate.call(key)).format(format_args()) if translate.is_valid() else key,
				"paired": is_paired(link),
				"selected": selected_column == column and selected_index == i,
			})
		columns.append(rows)
	return {
		"unlocked": is_unlocked(),
		"left": columns[0],
		"right": columns[1],
		"matched": matched_count(),
		"required": REQUIRED_PAIRS.size(),
		"cold_iron_link": has_cold_iron_link(),
		"cold_iron_paired": is_paired(FB_PAIRED_COLD_IRON),
		"can_expose": can_expose(),
		"expose_warning": expose_warning(),
		"last_feedback": last_feedback,
		"feedback_key": feedback_key(last_feedback),
	}


## Select one cell. The second cell in the opposite column resolves the pair.
func select(column: int, index: int) -> String:
	if not is_unlocked():
		return _feedback(FB_LOCKED)
	if column != COLUMN_LEFT and column != COLUMN_RIGHT:
		return _feedback(FB_INVALID)
	var entries := column_entries(column)
	if index < 0 or index >= entries.size():
		return _feedback(FB_INVALID)
	if is_paired(String(entries[index]["link"])):
		clear_selection()
		return _feedback(FB_ALREADY)
	if selected_column < 0 or selected_column == column:
		selected_column = column
		selected_index = index
		selection_changed.emit()
		return _feedback(FB_SELECTED)
	var other: Dictionary = column_entries(selected_column)[selected_index]
	var link := String(entries[index]["link"])
	var result := FB_UNRELATED
	if link == String(other["link"]):
		result = FB_MATCH_DECOY if link.begins_with("decoy_") else link
	clear_selection()
	if result != FB_UNRELATED and result != FB_MATCH_DECOY:
		state.recon_pairs.append(result)
		state.state_changed.emit()
		pair_matched.emit(result)
	return _feedback(result)


## First Esc clears the selection (returns true); the panel closes on the second.
func clear_selection() -> bool:
	if selected_column < 0:
		return false
	selected_column = -1
	selected_index = -1
	selection_changed.emit()
	return true


func expose_warning() -> String:
	if state.clock_minutes + EXPOSE_MINUTES > C.TIME_MIDNIGHT:
		return C.format_clock(C.TIME_MIDNIGHT)
	return ""


func get_expose_choice_meta() -> Dictionary:
	var meta := state.preview(EXPOSE_MINUTES)
	meta["enabled"] = can_expose()
	meta["hint_key"] = "" if can_expose() else "recon.hint_expose"
	return meta


## Costs 10 minutes. <= 24:00 -> Success; past 24:00 -> Bittersweet.
## While disabled it is a no-op that returns the hint key.
func expose() -> Dictionary:
	if not can_expose():
		return {"ok": false, "hint_key": "recon.hint_expose", "ending": C.ENDING_NONE}
	clear_selection()
	state.complete_reconciliation()
	exposed.emit(state.active_ending)
	return {"ok": true, "hint_key": "", "ending": state.active_ending}


static func feedback_key(code: String) -> String:
	match code:
		FB_MATCH_DECOY, FB_UNRELATED, FB_PAIRED_1, FB_PAIRED_2, FB_PAIRED_COLD_IRON, FB_ALREADY, FB_LOCKED:
			return "recon.fb.%s" % code
	return ""


func _feedback(code: String) -> String:
	last_feedback = code
	return code
