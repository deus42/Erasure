class_name SaveStore
extends RefCounted
## Per-evening save / Continue / Restart contract (Slice E1 spec §1.7,
## Slice E2 spec v2 §1.2).
##
## Each evening owns its own file, so switching evenings never overwrites the
## other evening's autosave or departure snapshot:
## - Evening 1: EveningContracts.DEFAULT_SAVE_PATH (user://save_evening1.json)
## - Evening 2: EveningContracts.DEFAULT_SAVE_PATH_E2 (user://save_evening2.json)
## Every snapshot stamps "evening_id" and "campaign_revision". A file or
## snapshot without "evening_id" predates Evening 2 and migrates as Evening 1.
##
## One JSON file holds two independent blocks:
## - "autosave": the live run for Continue. Written on scene transitions,
##   completed interactions and right AFTER an encounter resolves. Refused
##   mid-encounter. Cleared the moment any ending triggers.
## - "departure": the Restart baseline. Initialized at New Game (20:30) and
##   overwritten exactly once at the departure milestone (after accepting
##   Lira's job, or right before the first Ban/Naila/gate/terminal/hatch
##   approach). Survives endings, so Restart still works after one.
##
## QA passes `--save-path <path>` so automated runs never touch the player save.
## Evening 1 uses that path verbatim; Evening 2 derives a sibling file from it
## (`/tmp/qa.json` -> `/tmp/qa_evening2.json`), so one QA run that plays both
## evenings still keeps two isolated slots. An explicit constructor path is
## always used verbatim.

signal saved(kind: String)
signal cleared()

const C = preload("res://scripts/evening_contracts.gd")
const FORMAT_VERSION := 1

var save_path: String
var evening_id: int = C.EVENING_1
var departure: Dictionary = {}
var departure_locked: bool = false
var autosave_data: Dictionary = {}
var refused_autosaves: int = 0

var _state: EveningState
var _dialogue: DialogueStore


func _init(path: String = "", evening: int = C.EVENING_1) -> void:
	evening_id = C.EVENING_2 if evening == C.EVENING_2 else C.EVENING_1
	save_path = path if not path.is_empty() else path_from_cmdline(evening_id)


## `--save-path <path>` or `--save-path=<path>` from user args (after `--`)
## or engine args (Evening 2 gets the derived sibling, see above); otherwise
## EveningContracts.default_save_path_for(evening).
static func path_from_cmdline(evening: int = C.EVENING_1) -> String:
	var override := cmdline_override()
	if override.is_empty():
		return C.default_save_path_for(evening)
	return override if evening != C.EVENING_2 else evening2_sibling(override)


## The raw `--save-path` value, or "" when none was passed.
static func cmdline_override() -> String:
	var args := OS.get_cmdline_user_args() + OS.get_cmdline_args()
	for i in args.size():
		var arg := String(args[i])
		if arg == "--save-path" and i + 1 < args.size():
			return String(args[i + 1])
		if arg.begins_with("--save-path="):
			return arg.trim_prefix("--save-path=")
	return ""


## `/tmp/qa.json` -> `/tmp/qa_evening2.json` (`/tmp/qa` -> `/tmp/qa_evening2`).
static func evening2_sibling(path: String) -> String:
	var ext := path.get_extension()
	if ext.is_empty():
		return path + "_evening2"
	return "%s_evening2.%s" % [path.get_basename(), ext]


## Wires the store to a run: autosave after completed actions, departure
## snapshot at the milestone, autosave cleared on any ending.
func bind(state: EveningState, dialogue: DialogueStore = null) -> void:
	unbind()
	_state = state
	_dialogue = dialogue
	_state.ending_triggered.connect(_on_ending_triggered)
	if _dialogue != null:
		_dialogue.action_completed.connect(_on_action_completed)
		_dialogue.departure_reached.connect(_on_departure_reached)


func unbind() -> void:
	if _state != null and _state.ending_triggered.is_connected(_on_ending_triggered):
		_state.ending_triggered.disconnect(_on_ending_triggered)
	if _dialogue != null and _dialogue.action_completed.is_connected(_on_action_completed):
		_dialogue.action_completed.disconnect(_on_action_completed)
		_dialogue.departure_reached.disconnect(_on_departure_reached)
	_state = null
	_dialogue = null


# --- New Game / departure -----------------------------------------------------

## Fresh run: 20:30 fallback departure snapshot, no autosave.
func start_new_game(state: EveningState, dialogue: DialogueStore = null) -> void:
	departure = _snapshot(state, dialogue)
	departure_locked = false
	autosave_data = {}
	_write()
	saved.emit("departure")


## Overwrites the fallback snapshot once. Later calls are ignored.
func mark_departure(state: EveningState, dialogue: DialogueStore = null) -> bool:
	if departure_locked:
		return false
	departure = _snapshot(state, dialogue)
	departure_locked = true
	_write()
	saved.emit("departure")
	return true


func get_restart_minutes() -> int:
	var state_data: Dictionary = departure.get("state", {})
	return int(state_data.get("clock_minutes", C.TIME_START))


func get_restart_clock_text() -> String:
	return C.format_clock(get_restart_minutes())


func has_restart() -> bool:
	return not departure.is_empty()


## Restores the departure baseline while keeping what the player learned
## (rules in meta_knowledge), as `docs/vision.md` §2.6 asks.
func restart(state: EveningState, dialogue: DialogueStore = null) -> bool:
	if departure.is_empty() and not load_file():
		return false
	var kept := state.meta_knowledge.duplicate(true)
	if not _restore(departure, state, dialogue):
		return false
	for rule: String in kept:
		state.meta_knowledge[rule] = kept[rule]
	autosave_data = {}
	_write()
	return true


# --- Autosave / Continue ------------------------------------------------------

## Refuses mid-encounter (no save-scumming) and after an ending.
func autosave(state: EveningState, dialogue: DialogueStore = null) -> bool:
	if state.in_encounter or state.is_ended():
		refused_autosaves += 1
		return false
	autosave_data = _snapshot(state, dialogue)
	_write()
	saved.emit("autosave")
	return true


func clear_autosave() -> void:
	autosave_data = {}
	_write()
	cleared.emit()


func has_continue() -> bool:
	if autosave_data.is_empty():
		load_file()
	return not autosave_data.is_empty()


func load_continue(state: EveningState, dialogue: DialogueStore = null) -> bool:
	if not has_continue():
		return false
	return _restore(autosave_data, state, dialogue)


# --- File ---------------------------------------------------------------------

func load_file() -> bool:
	if not FileAccess.file_exists(save_path):
		return false
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(save_path))
	if not parsed is Dictionary or int((parsed as Dictionary).get("format", -1)) != FORMAT_VERSION:
		push_warning("SaveStore: ignoring unreadable save at %s" % save_path)
		return false
	var data := parsed as Dictionary
	if int(data.get("evening_id", C.EVENING_1)) != evening_id:
		# Another evening's file (wrong --save-path wiring): never adopt its runs.
		departure = {}
		departure_locked = false
		autosave_data = {}
		return false
	departure = _own_snapshot(data.get("departure", {}))
	departure_locked = bool(data.get("departure_locked", false)) and not departure.is_empty()
	autosave_data = _own_snapshot(data.get("autosave", {}))
	return true


## A snapshot of this store's evening, or {}. Missing "evening_id" = Evening 1.
func _own_snapshot(value: Variant) -> Dictionary:
	if not value is Dictionary:
		return {}
	var snapshot := value as Dictionary
	if snapshot.is_empty():
		return {}
	var state_data: Dictionary = snapshot.get("state", {})
	var tagged := int(snapshot.get("evening_id", state_data.get("evening_id", C.EVENING_1)))
	return snapshot if tagged == evening_id else {}


func delete_file() -> void:
	departure = {}
	departure_locked = false
	autosave_data = {}
	if FileAccess.file_exists(save_path):
		DirAccess.remove_absolute(_absolute(save_path))


func _write() -> void:
	var base_dir := _absolute(save_path).get_base_dir()
	if not DirAccess.dir_exists_absolute(base_dir):
		DirAccess.make_dir_recursive_absolute(base_dir)
	var file := FileAccess.open(save_path, FileAccess.WRITE)
	if file == null:
		push_error("SaveStore: cannot write %s (%s)" % [save_path, error_string(FileAccess.get_open_error())])
		return
	file.store_string(JSON.stringify({
		"format": FORMAT_VERSION,
		"evening_id": evening_id,
		"departure": departure,
		"departure_locked": departure_locked,
		"autosave": autosave_data,
	}, "\t"))
	file.close()


static func _absolute(path: String) -> String:
	if path.begins_with("user://") or path.begins_with("res://"):
		return ProjectSettings.globalize_path(path)
	return path


func _snapshot(state: EveningState, dialogue: DialogueStore) -> Dictionary:
	if state.evening_id != evening_id:
		push_error("SaveStore: evening %d state written to the evening %d slot" % [state.evening_id, evening_id])
	var data := {
		"evening_id": state.evening_id,
		"campaign_revision": state.campaign_revision,
		"state": state.to_dict(),
	}
	if dialogue != null:
		data["dialogue"] = dialogue.to_dict()
	return data


func _restore(data: Dictionary, state: EveningState, dialogue: DialogueStore) -> bool:
	if not state.from_dict(data.get("state", {})):
		return false
	if dialogue != null and data.has("dialogue"):
		dialogue.from_dict(data["dialogue"])
	return true


# --- Signal handlers ----------------------------------------------------------

func _on_action_completed(_interact_id: String) -> void:
	autosave(_state, _dialogue)


func _on_departure_reached() -> void:
	mark_departure(_state, _dialogue)


func _on_ending_triggered(_ending_id: String) -> void:
	clear_autosave()
