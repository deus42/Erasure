class_name CampaignStore
extends RefCounted
## Campaign carryover between evenings (Slice E2 spec v2 §1.2).
##
## One small JSON file, separate from the per-evening run saves:
## {format, evening1_completed, ban_fate, cold_iron_copied,
##  researched_abilities, last_evening, campaign_revision}.
##
## - Written permanently on the FIRST Evening 1 Success (`docs/vision.md` §2.6:
##   a finished night is permanent). Later Evening 1 runs never rewrite it.
## - Evening 2 reads `get_evening2_carryover()`; without a finished Evening 1 it
##   gets the canonical defaults (clean Ban, Cold Iron copied, no research).
## - `last_evening` tells the router which evening a relaunch resumes.
##
## QA passes `--campaign-path <path>` so automated runs never touch the player
## campaign.

signal changed()

const C = preload("res://scripts/evening_contracts.gd")
const FORMAT_VERSION := 1

var campaign_path: String
var evening1_completed: bool = false
var ban_fate: String = "clean"
var cold_iron_copied: bool = true
var researched_abilities: Array[String] = []
var last_evening: int = C.EVENING_1
var campaign_revision: int = 0


## Loads the file at `path` (or `--campaign-path`, or the default) when it exists.
func _init(path: String = "") -> void:
	campaign_path = path if not path.is_empty() else path_from_cmdline()
	load_file()


## `--campaign-path <path>` or `--campaign-path=<path>` from user args (after
## `--`) or engine args; otherwise EveningContracts.DEFAULT_CAMPAIGN_PATH.
static func path_from_cmdline() -> String:
	var args := OS.get_cmdline_user_args() + OS.get_cmdline_args()
	for i in args.size():
		var arg := String(args[i])
		if arg == "--campaign-path" and i + 1 < args.size():
			return String(args[i + 1])
		if arg.begins_with("--campaign-path="):
			return arg.trim_prefix("--campaign-path=")
	return C.DEFAULT_CAMPAIGN_PATH


# --- Evening 1 -> Evening 2 -----------------------------------------------------

## Records the first Evening 1 Success. Returns false (and writes nothing) when
## Evening 1 was already completed, the state is not Evening 1, or the run did
## not end in Success.
func record_evening1_success(state: EveningState) -> bool:
	if evening1_completed:
		return false
	if state == null or state.evening_id != C.EVENING_1 or state.active_ending != C.ENDING_SUCCESS:
		return false
	evening1_completed = true
	ban_fate = state.ban_fate()
	cold_iron_copied = state.flag("cold_iron_copied")
	researched_abilities = []
	for ability in EveningState.RESEARCHABLE_ABILITIES:
		if state.has_ability(ability):
			researched_abilities.append(ability)
	campaign_revision += 1
	_write()
	changed.emit()
	return true


## What Evening 2 starts with: {evening1_completed, ban_fate, cold_iron_copied,
## researched_abilities, campaign_revision}. Feed it to
## EveningState.configure_evening(EveningContracts.EVENING_2, carryover).
func get_evening2_carryover() -> Dictionary:
	if not evening1_completed:
		var defaults := EveningState.CARRYOVER_DEFAULTS.duplicate(true)
		defaults["evening1_completed"] = false
		defaults["campaign_revision"] = campaign_revision
		return defaults
	return {
		"evening1_completed": true,
		"ban_fate": ban_fate,
		"cold_iron_copied": cold_iron_copied,
		"researched_abilities": researched_abilities.duplicate(),
		"campaign_revision": campaign_revision,
	}


## Remembers which evening a relaunch should resume (1 or 2).
func set_last_evening(evening_id: int) -> void:
	var next := C.EVENING_2 if evening_id == C.EVENING_2 else C.EVENING_1
	if next == last_evening and FileAccess.file_exists(campaign_path):
		return
	last_evening = next
	_write()
	changed.emit()


func is_evening2_unlocked() -> bool:
	return evening1_completed


# --- File -----------------------------------------------------------------------

func to_dict() -> Dictionary:
	return {
		"format": FORMAT_VERSION,
		"evening1_completed": evening1_completed,
		"ban_fate": ban_fate,
		"cold_iron_copied": cold_iron_copied,
		"researched_abilities": researched_abilities.duplicate(),
		"last_evening": last_evening,
		"campaign_revision": campaign_revision,
	}


func load_file() -> bool:
	_reset_fields()
	if not FileAccess.file_exists(campaign_path):
		return false
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(campaign_path))
	if not parsed is Dictionary or int((parsed as Dictionary).get("format", -1)) != FORMAT_VERSION:
		push_warning("CampaignStore: ignoring unreadable campaign at %s" % campaign_path)
		return false
	var data := parsed as Dictionary
	evening1_completed = bool(data.get("evening1_completed", false))
	var fate := String(data.get("ban_fate", "clean"))
	ban_fate = fate if EveningState.BAN_FATES.has(fate) else "clean"
	cold_iron_copied = bool(data.get("cold_iron_copied", true))
	researched_abilities = []
	for value: Variant in data.get("researched_abilities", []):
		var ability := String(value)
		if EveningState.RESEARCHABLE_ABILITIES_E2.has(ability) and not researched_abilities.has(ability):
			researched_abilities.append(ability)
	last_evening = C.EVENING_2 if int(data.get("last_evening", C.EVENING_1)) == C.EVENING_2 else C.EVENING_1
	campaign_revision = int(data.get("campaign_revision", 0))
	return true


func delete_file() -> void:
	_reset_fields()
	if FileAccess.file_exists(campaign_path):
		DirAccess.remove_absolute(_absolute(campaign_path))


func _reset_fields() -> void:
	evening1_completed = false
	ban_fate = "clean"
	cold_iron_copied = true
	researched_abilities = []
	last_evening = C.EVENING_1
	campaign_revision = 0


func _write() -> void:
	var base_dir := _absolute(campaign_path).get_base_dir()
	if not DirAccess.dir_exists_absolute(base_dir):
		DirAccess.make_dir_recursive_absolute(base_dir)
	var file := FileAccess.open(campaign_path, FileAccess.WRITE)
	if file == null:
		push_error("CampaignStore: cannot write %s (%s)" % [campaign_path, error_string(FileAccess.get_open_error())])
		return
	file.store_string(JSON.stringify(to_dict(), "\t"))
	file.close()


static func _absolute(path: String) -> String:
	if path.begins_with("user://") or path.begins_with("res://"):
		return ProjectSettings.globalize_path(path)
	return path
