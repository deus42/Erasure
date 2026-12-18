extends SceneTree
## Headless audit for E1-4: Evening 1 HUD, Paranoia dock pill, Phone budget,
## Reconciliation Terminal, five ending cards, Pause run controls, portraits,
## E1 audio stems and soundscape routing.
##
## Run (never windowed, never Metal):
##   godot --headless --audio-driver Dummy --path godot-app --script res://tools/check_evening1_ui_audio.gd
## Writes output/e1-4/checks.json next to the console summary.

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
const NEW_PORTRAITS := {
	"naila": "res://assets/portraits/contact_naila.png",
	"guard": "res://assets/portraits/contact_guard.png",
	"storekeeper": "res://assets/portraits/contact_storekeeper.png",
}
const NEW_STEMS: Array[String] = ["warehouse_chiller", "safehouse_rain", "shutter_close", "breaker_trip", "paranoia_pulse"]
const LOOP_STEMS: Array[String] = ["warehouse_chiller", "safehouse_rain", "paranoia_pulse"]
const FFMPEG := "/opt/homebrew/bin/ffmpeg"
const RESOLUTIONS: Array[Vector2i] = [Vector2i(1280, 720), Vector2i(1920, 1080), Vector2i(2560, 1440)]
const SAVE_PATH := "user://e1-4-check/save_evening1.json"
const KEY_LABELS := ["TAB", "ESC", "J", "M", "1", "2", "3", "4", "UK", "EN", "|", "·", "[CHECK]"]

var _logger := CaptureLogger.new()
var _fails: Array[String] = []
var _passes := 0
var _metrics: Dictionary = {}
var _copy_values: Dictionary = {}
var _copy_patterns: Array[RegEx] = []


func _initialize() -> void:
	OS.add_logger(_logger)
	_run.call_deferred()


func _run() -> void:
	await process_frame
	print("== E1-4 Evening 1 UI/audio headless audit · Godot %s" % Engine.get_version_info()["string"])
	_index_copy()
	_check_portraits()
	await _check_dock_pill()
	await _check_choice_costs()
	await _check_world_tag_costs()
	await _check_interaction_results()
	for size in RESOLUTIONS:
		await _check_phone(size)
	await _check_reconciliation()
	await _check_endings()
	await _check_ending_centering()
	await _check_pause()
	_check_stem_files()
	await _check_audio_routing()

	for n in root.get_children():
		n.queue_free()
	NoirTheme.clear_cache()
	await create_timer(0.5).timeout
	DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE_PATH))
	print("-- engine errors captured: %d · warnings: %d" % [_logger.errors.size(), _logger.warnings.size()])
	for e in _logger.errors:
		print("   ERROR ", e)
	for w in _logger.warnings:
		print("   WARN  ", w)
	_expect(_logger.errors.is_empty(), "0 engine errors")
	_expect(_logger.warnings.is_empty(), "0 engine warnings")
	_metrics["passed"] = _passes
	_metrics["failed"] = _fails.size()
	_metrics["fails"] = _fails
	_write_metrics()
	print("== RESULT: %d passed, %d failed" % [_passes, _fails.size()])
	for f in _fails:
		print("   FAIL ", f)
	quit(0 if _fails.is_empty() else 1)


# --- helpers -------------------------------------------------------------

func _expect(ok: bool, what: String) -> void:
	if ok:
		_passes += 1
	else:
		_fails.append(what)


func _frames(n: int) -> void:
	for i in n:
		await process_frame


func _key(code: Key) -> void:
	var ev := InputEventKey.new()
	ev.physical_keycode = code
	ev.keycode = code
	ev.pressed = true
	root.push_input(ev)
	var up := ev.duplicate() as InputEventKey
	up.pressed = false
	root.push_input(up)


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


func _resize(size: Vector2i) -> void:
	root.size = size
	await _frames(2)


func _make(lang: String = "uk", save: SaveStore = null) -> Dictionary:
	var state := EveningState.new()
	var store := DialogueStore.new(state)
	store.set_language(lang)
	var hud := (load("res://ui/corner_hud.tscn") as PackedScene).instantiate() as CornerHud
	root.add_child(hud)
	hud.setup(store, null, state, null, save)
	await _frames(3)
	return {"state": state, "store": store, "hud": hud}


func _free_hud(ctx: Dictionary) -> void:
	(ctx["hud"] as Node).queue_free()
	await _frames(2)


func _has_digit(text: String) -> bool:
	for i in text.length():
		var c := text.unicode_at(i)
		if c >= 0x30 and c <= 0x39:
			return true
	return false


func _labels(node: Node) -> Array[Label]:
	var out: Array[Label] = []
	for l in node.find_children("*", "Label", true, false):
		if (l as Label).is_visible_in_tree():
			out.append(l as Label)
	return out


func _label_texts(node: Node) -> Array[String]:
	var out: Array[String] = []
	for l in _labels(node):
		out.append(l.text)
	return out


# Every EN/UK copy value, plus templates as regexes, so the audit can prove
# each visible HUD string came from DialogueStore.t().
func _index_copy() -> void:
	var store := DialogueStore.new()
	var table := store.get_all_copy()
	for key: String in table:
		for value in table[key]:
			var text := String(value)
			_copy_values[text.to_upper()] = true
			if text.contains("{") or text.contains("%s"):
				var pattern := "^" + _regex_escape(text).replace("\\{time\\}", ".+").replace("\\{n\\}", "\\d+") \
					.replace("\\{ability\\}", ".+").replace("%s", ".+") + "$"
				var re := RegEx.new()
				if re.compile(pattern) == OK:
					_copy_patterns.append(re)
	print("-- copy index: %d values, %d templates" % [_copy_values.size(), _copy_patterns.size()])


func _regex_escape(text: String) -> String:
	var out := ""
	for ch in text:
		if "\\^$.|?*+()[]{}".contains(ch):
			out += "\\" + ch
		else:
			out += ch
	return out


func _is_copy_part(part: String) -> bool:
	var p := part.strip_edges()
	if p.is_empty() or KEY_LABELS.has(p):
		return true
	if RegEx.create_from_string("^[0-9:/ +]+$").search(p) != null:
		return true
	if RegEx.create_from_string("^\\[[A-Z]+\\]$").search(p) != null:
		return true
	if _copy_values.has(p.to_upper()):
		return true
	for re in _copy_patterns:
		if re.search(p) != null:
			return true
	return false


func _audit_copy(node: Node, where: String) -> void:
	var bad: Array[String] = []
	for text in _label_texts(node):
		if _is_copy_part(text):
			continue
		var ok := true
		for part in text.split(" · "):
			if not _is_copy_part(part):
				ok = false
		if not ok:
			bad.append(text)
	_expect(bad.is_empty(), "%s: every label comes from copy keys %s" % [where, bad])


# --- 1. Portraits ----------------------------------------------------------

func _check_portraits() -> void:
	var reference := _import_params("res://assets/portraits/contact_lira.png.import")
	for id: String in NEW_PORTRAITS:
		var path: String = NEW_PORTRAITS[id]
		var tex := load(path) as Texture2D
		_expect(tex != null, "portrait loads: %s" % path)
		if tex != null:
			_expect(tex.get_width() == 256 and tex.get_height() == 256, "portrait 256x256: %s (%dx%d)" % [path, tex.get_width(), tex.get_height()])
			_expect(tex.get_image() != null and tex.get_image().has_mipmaps(), "portrait has mipmaps: %s" % path)
		_expect(_import_params(path + ".import") == reference, "portrait import params match contact_lira: %s" % path)
	_expect(DialogueStore.PORTRAIT_NAILA == NEW_PORTRAITS["naila"] and DialogueStore.PORTRAIT_GUARD == NEW_PORTRAITS["guard"] \
		and DialogueStore.PORTRAIT_STOREKEEPER == NEW_PORTRAITS["storekeeper"], "DialogueStore portrait contract paths")
	_metrics["portraits"] = NEW_PORTRAITS.values()
	print("-- portraits: 3 new contacts at 256x256 with mipmaps, import params = contact_lira")


func _import_params(path: String) -> Dictionary:
	var cfg := ConfigFile.new()
	if cfg.load(path) != OK:
		return {}
	var out := {}
	for key in cfg.get_section_keys("params"):
		out[key] = cfg.get_value("params", key)
	return out


# --- 2. Dock pill ----------------------------------------------------------

func _check_dock_pill() -> void:
	await _resize(Vector2i(1920, 1080))
	for lang in ["uk", "en"]:
		var ctx := await _make(lang)
		var hud := ctx["hud"] as CornerHud
		var state := ctx["state"] as EveningState
		var store := ctx["store"] as DialogueStore
		var tag := "[pill %s]" % lang
		var pill := hud.get_tier_pill()
		_expect(pill != null and pill.is_visible_in_tree(), "%s pill visible in the dock" % tag)
		var dock := hud.find_child("Dock", true, false) as Control
		_expect(pill != null and dock.get_global_rect().encloses(pill.get_global_rect()), "%s pill sits inside the bottom dock" % tag)
		var clock := hud.find_child("Clock", true, false) as Label
		_expect(clock != null and clock.text == store.get_clock_text(), "%s clock beside the pill (%s)" % [tag, clock.text if clock else "?"])
		if clock != null and pill != null:
			_expect(absf(clock.get_global_rect().get_center().y - pill.get_global_rect().get_center().y) <= 1.0 \
				and pill.get_global_rect().position.x > clock.get_global_rect().end.x, "%s pill right next to the clock" % tag)
		var chip := hud.find_child("StatusChip", true, false) as Control
		var vp := root.get_visible_rect().size
		var clear := 1.0 - (chip.get_global_rect().get_area() + dock.get_global_rect().get_area()) / (vp.x * vp.y)
		_expect(clear >= 0.95, "%s >= 95%% world clear (%.2f%%)" % [tag, clear * 100.0])
		var steps := [
			[0, C.ParanoiaTier.CALM, "hud.tier.calm", 1, NoirTheme.SLATE],
			[40, C.ParanoiaTier.TENSE, "hud.tier.tense", 2, NoirTheme.AMBER],
			[75, C.ParanoiaTier.ON_EDGE, "hud.tier.on_edge", 3, NoirTheme.CRIMSON],
		]
		var seen: Array[String] = []
		for step: Array in steps:
			state.paranoia = 0
			state.add_paranoia(int(step[0]))
			state.state_changed.emit()
			await _frames(1)
			_expect(state.get_tier() == int(step[1]), "%s tier %d at hidden %d" % [tag, step[1], step[0]])
			_expect(hud.get_tier_pill_text() == store.t(String(step[2])), "%s label %s (%s)" % [tag, step[2], hud.get_tier_pill_text()])
			_expect(hud.get_tier_segments_lit() == int(step[3]), "%s %d segments lit (%d)" % [tag, step[3], hud.get_tier_segments_lit()])
			_expect(hud.get_tier_color() == step[4], "%s tier colour %s" % [tag, step[2]])
			for text in _label_texts(pill):
				_expect(not _has_digit(text), "%s zero digits in the pill: '%s'" % [tag, text])
			seen.append(hud.get_tier_pill_text())
		_audit_copy(dock, "%s dock" % tag)
		_metrics["pill_%s" % lang] = seen
		print("-- %s Calm -> Tense -> On edge: %s · world clear %.2f%%" % [tag, " -> ".join(seen), clear * 100.0])
		await _free_hud(ctx)


# --- 3. Choice cost / stress / boundary rows --------------------------------

func _cost_row_texts(row: Control) -> Dictionary:
	var out := {}
	for name in ["Cost", "Stress"]:
		var l := row.find_child(name, true, false) as Label
		if l != null:
			out[name] = l.text
	var warn := row.find_child("Warning", true, false)
	if warn != null:
		out["Warning"] = (warn.get_child(0) as Label).text
	return out


func _check_choice_costs() -> void:
	for lang in ["uk", "en"]:
		await _resize(Vector2i(1280, 720) if lang == "uk" else Vector2i(1920, 1080))
		var ctx := await _make(lang)
		var hud := ctx["hud"] as CornerHud
		var state := ctx["state"] as EveningState
		var store := ctx["store"] as DialogueStore
		var tag := "[cost %s]" % lang
		state.clock_minutes = 1285
		state.paranoia = 40
		var result := hud.open_interaction(C.ID_WAIT_BENCH)
		await _frames(2)
		_expect(result == C.InteractionResult.MODAL and hud.get_mode() == "dialogue", "%s wait bench opens MODAL" % tag)
		var dlg := hud.find_child("Dialogue", true, false) as Control
		_expect(Rect2(Vector2.ZERO, root.get_visible_rect().size).encloses(dlg.get_global_rect()), "%s dialogue with cost rows fits %s" % [tag, dlg.get_global_rect()])
		var rows := dlg.find_children("CostRow", "HBoxContainer", true, false)
		_expect(rows.size() == 1, "%s exactly one cost row (wait) (%d)" % [tag, rows.size()])
		if rows.size() == 1:
			var texts := _cost_row_texts(rows[0] as Control)
			_expect(texts.get("Cost", "") == store.t("hud.cost_minutes", {"n": 5}), "%s +5 min cost (%s)" % [tag, texts.get("Cost", "")])
			_expect(texts.get("Stress", "") == store.t("hud.stress_up"), "%s +tension hint (%s)" % [tag, texts.get("Stress", "")])
			_expect(texts.get("Warning", "") == store.t("hud.warn.2130"), "%s amber 21:30 warning (%s)" % [tag, texts.get("Warning", "")])
			_expect(not _has_digit(String(texts.get("Stress", "x"))), "%s stress hint has zero digits" % tag)
			_metrics["cost_row_%s" % lang] = texts
		_audit_copy(dlg, "%s dialogue" % tag)
		_key(KEY_ESCAPE)
		await _frames(2)
		# Vending coffee: -tension, and a 22:00 boundary when it crosses curfew.
		state.clock_minutes = 1315
		hud.open_interaction(C.ID_VENDING_COFFEE)
		await _frames(2)
		rows = dlg.find_children("CostRow", "HBoxContainer", true, false)
		if rows.size() >= 1:
			var texts := _cost_row_texts(rows[0] as Control)
			_expect(texts.get("Stress", "") == store.t("hud.stress_down"), "%s coffee shows -tension (%s)" % [tag, texts])
			_expect(texts.get("Warning", "") == store.t("hud.warn.2200"), "%s coffee warns 22:00 (%s)" % [tag, texts])
		else:
			_expect(false, "%s coffee cost row present" % tag)
		_key(KEY_ESCAPE)
		await _frames(2)
		await _free_hud(ctx)
	print("-- choice rows: cost, qualitative stress and amber boundary pill render from hud.* keys")


## Gameplay P1-A: single-press world actions show their cost on the hovered
## tag before the press; Tab-only tags stay name-only.
func _check_world_tag_costs() -> void:
	for lang in ["uk", "en"]:
		await _resize(Vector2i(1280, 720) if lang == "uk" else Vector2i(1920, 1080))
		var ctx := await _make(lang)
		var hud := ctx["hud"] as CornerHud
		var state := ctx["state"] as EveningState
		var store := ctx["store"] as DialogueStore
		var tag := "[world-tag %s]" % lang
		var mid := root.get_visible_rect().size * 0.5
		var hover := func(id: String) -> Dictionary:
			hud.update_world_tags(false, [], id, store.get_kind(id), mid)
			await _frames(1)
			var row := hud.get_hovered_tag_cost_row()
			return {} if row == null else _cost_row_texts(row)
		var minutes := func(n: int) -> String: return store.t("hud.cost_minutes", {"n": n})

		var lira: Dictionary = await hover.call(C.ID_LIRA)
		_expect(lira.get("Cost", "") == minutes.call(15) and not lira.has("Warning"), "%s first Lira talk +15 (%s)" % [tag, lira])
		hud.update_world_tags(true, [{"id": C.ID_LIRA, "screen_pos": mid}, {"id": C.ID_BAN, "screen_pos": mid + Vector2(0, 120)}], "", "", Vector2.ZERO)
		await _frames(1)
		_expect(hud.get_visible_tag_count() == 2 and hud.get_hovered_tag_cost_row() == null, "%s Tab-only tags carry no cost row" % tag)
		state.clock_minutes = 1280
		var ban: Dictionary = await hover.call(C.ID_BAN)
		_expect(ban.get("Cost", "") == minutes.call(15) and ban.get("Warning", "") == store.t("hud.warn.2130"),
			"%s 21:20 first Ban talk warns 21:30 (%s)" % [tag, ban])
		state.clock_minutes = 1236
		var receipt: Dictionary = await hover.call(C.ID_CLUE_RECEIPT)
		_expect(receipt.get("Cost", "") == minutes.call(5) and not receipt.has("Warning"), "%s uninspected clue +5 (%s)" % [tag, receipt])
		state.clues.append(C.ID_CLUE_RECEIPT)
		var inspected: Dictionary = await hover.call(C.ID_CLUE_RECEIPT)
		_expect(inspected.is_empty(), "%s inspected clue is free (%s)" % [tag, inspected])
		state.clock_minutes = 1436
		var door: Dictionary = await hover.call(C.ID_SAFEHOUSE_DOOR)
		_expect(door.get("Cost", "") == minutes.call(5) and door.get("Warning", "") == store.t("hud.warn.2400"),
			"%s 23:56 safehouse door shows the 24:00 pill (%s)" % [tag, door])
		state.clock_minutes = 1316
		door = await hover.call(C.ID_SAFEHOUSE_DOOR)
		_expect(door.get("Stress", "") == store.t("hud.stress_up") and door.get("Warning", "") == store.t("hud.warn.2200"),
			"%s 21:56 outdoor door: +tension curfew and 22:00 pill (%s)" % [tag, door])
		var gone: Dictionary = await hover.call(C.ID_BAN)
		_expect(gone.is_empty(), "%s Ban gone: declined press shows no cost (%s)" % [tag, gone])

		state.enter_scene(C.SCENE_WAREHOUSE, "hatch")
		state.clock_minutes = 1300
		state.paranoia = 85
		var exit_row: Dictionary = await hover.call(C.ID_DOOR_EMERGENCY)
		_expect(exit_row.get("Cost", "") == minutes.call(5) and exit_row.get("Stress", "") == store.t("hud.stress_up"),
			"%s unprepared emergency exit +5 and +tension (%s)" % [tag, exit_row])
		_expect(not exit_row.values().any(func(v: String) -> bool: return v.contains("15") or v.contains("85")),
			"%s no raw Paranoia numbers on the tag (%s)" % [tag, exit_row])
		var keeper: Dictionary = await hover.call(C.ID_STOREKEEPER)
		_expect(keeper.get("Stress", "") == store.t("hud.stress_up") and not keeper.has("Cost"), "%s intruder at the Storekeeper: +tension (%s)" % [tag, keeper])
		state.set_flag("warehouse_breaker_tripped", true)
		exit_row = await hover.call(C.ID_DOOR_EMERGENCY)
		_expect(exit_row.get("Cost", "") == minutes.call(5) and not exit_row.has("Stress"), "%s breaker tripped: clean exit (%s)" % [tag, exit_row])
		var busy: Dictionary = await hover.call(C.ID_STOREKEEPER)
		_expect(busy.is_empty(), "%s breaker tripped: Storekeeper busy, no hint (%s)" % [tag, busy])
		hud.update_world_tags(false, [], C.ID_DOOR_TO_STREET_HATCH, "door", mid)
		await _frames(1)
		var hatch_row := hud.get_hovered_tag_cost_row()
		_expect(hatch_row != null, "%s hatch exit tag shows +5" % tag)
		if hatch_row != null:
			_audit_copy(hatch_row, "%s cost row" % tag)
		_metrics["world_tag_%s" % lang] = {"door_2356": door, "emergency": exit_row, "ban_2120": ban}
		await _free_hud(ctx)
	print("-- world tags: hovered tag shows cost, ±tension and amber 21:30/22:00/24:00 before a single-press action")


# --- 4. Typed interaction results + close payload signals ---------------------

func _check_interaction_results() -> void:
	await _resize(Vector2i(1920, 1080))
	var ctx := await _make("en")
	var hud := ctx["hud"] as CornerHud
	var state := ctx["state"] as EveningState
	var _store := ctx["store"] as DialogueStore
	var transitions: Array[String] = []
	var endings: Array[String] = []
	var closed: Array[String] = []
	hud.transition_requested.connect(func(scene: String, spawn: String) -> void: transitions.append("%s/%s" % [scene, spawn]))
	hud.ending_opened.connect(func(id: String) -> void: endings.append(id))
	hud.interaction_closed.connect(func(id: String) -> void: closed.append(id))

	var r := hud.open_interaction(C.ID_LIRA)
	_expect(r == C.InteractionResult.MODAL and hud.get_mode() == "dialogue", "[result] Lira -> MODAL")
	_key(KEY_ESCAPE)
	await _frames(2)
	_expect(closed == [C.ID_LIRA], "[result] Esc closes Lira (closed=%s)" % [closed])

	r = hud.open_interaction(C.ID_CAM_TERMINAL)
	await _frames(1)
	_expect(r == C.InteractionResult.DECLINED and not hud.is_modal_open(), "[result] terminal at 20:45 -> DECLINED, no modal")
	_expect(hud._toast_queue.size() + (1 if hud._toast_busy else 0) >= 1, "[result] decline shows a toast")

	r = hud.open_interaction(C.ID_SAFEHOUSE_DOOR)
	await _frames(1)
	_expect(r == C.InteractionResult.TRANSITION and not hud.is_modal_open(), "[result] safehouse door -> TRANSITION")
	_expect(transitions == ["%s/%s" % [C.SCENE_SAFEHOUSE, C.SPAWN_SAFEHOUSE_ENTRY]], "[result] transition_requested(safehouse) %s" % [transitions])
	_expect(state.current_scene == C.SCENE_SAFEHOUSE, "[result] store moved the run to the safehouse")

	r = hud.open_interaction(C.ID_DOOR_TO_STREET)
	await _frames(1)
	_expect(r == C.InteractionResult.TRANSITION and state.current_scene == C.SCENE_STREET, "[result] safehouse exit -> TRANSITION street")

	# Choose close with a transition (service hatch, forced).
	state.clock_minutes = 1265
	transitions.clear()
	closed.clear()
	r = hud.open_interaction(C.ID_SERVICE_HATCH)
	await _frames(2)
	_expect(r == C.InteractionResult.MODAL, "[result] hatch opens MODAL")
	var choices: Array = hud._current_view.get("choices", [])
	var force := -1
	for i in choices.size():
		if String((choices[i] as Dictionary)["id"]) == "force":
			force = i
	_key(KEY_1 + force as Key)
	await _frames(2)
	_expect(not hud.is_modal_open() and closed == [C.ID_SERVICE_HATCH], "[result] hatch choice closes and unlocks (%s)" % [closed])
	_expect(transitions == ["%s/%s" % [C.SCENE_WAREHOUSE, C.SPAWN_WAREHOUSE_FROM_HATCH]], "[result] hatch emits warehouse transition %s" % [transitions])

	# Encounter: Esc cannot walk away. On the edge there is no calm option, so
	# breaking away is final: the storekeeper locks the bay -> Capture.
	state.paranoia = 75
	r = hud.open_interaction(C.ID_STOREKEEPER)
	await _frames(2)
	_expect(r == C.InteractionResult.MODAL and state.in_encounter, "[result] storekeeper corners the intruder (encounter)")
	_key(KEY_ESCAPE)
	await _frames(2)
	_expect(hud.get_mode() == "dialogue" and state.in_encounter, "[result] Esc never escapes an encounter")
	choices = hud._current_view.get("choices", [])
	var brk := -1
	for i in choices.size():
		if String((choices[i] as Dictionary)["id"]) == "break":
			brk = i
	transitions.clear()
	closed.clear()
	_key(KEY_1 + brk as Key)
	await _frames(3)
	_expect(state.active_ending == C.ENDING_CAPTURE and transitions.is_empty(), "[result] final break-away -> Capture, no room cut (%s)" % state.active_ending)
	_expect(hud.get_mode() == "ending" and endings == [C.ENDING_CAPTURE], "[result] Capture card opened once %s" % [endings])
	_expect(closed == [C.ID_STOREKEEPER], "[result] encounter dialogue unlocked before the card (%s)" % [closed])
	_key(KEY_1)
	await _frames(2)
	_expect(not hud.is_modal_open(), "[result] Capture card action closes it")
	await _free_hud(ctx)

	# Breakdown from a choice: forcing the hatch On the edge tips Paranoia to
	# 100; the payload cuts to the street bench and opens the card.
	ctx = await _make("en")
	hud = ctx["hud"] as CornerHud
	state = ctx["state"] as EveningState
	transitions.clear()
	endings.clear()
	hud.transition_requested.connect(func(scene: String, spawn: String) -> void: transitions.append("%s/%s" % [scene, spawn]))
	hud.ending_opened.connect(func(id: String) -> void: endings.append(id))
	state.clock_minutes = 1265
	state.paranoia = 85
	hud.open_interaction(C.ID_SERVICE_HATCH)
	await _frames(2)
	choices = hud._current_view.get("choices", [])
	for i in choices.size():
		if String((choices[i] as Dictionary)["id"]) == "force":
			force = i
	_key(KEY_1 + force as Key)
	await _frames(3)
	_expect(state.active_ending == C.ENDING_BREAKDOWN, "[result] forced hatch at the edge -> Breakdown (%s)" % state.active_ending)
	_expect(transitions == ["%s/%s" % [C.SCENE_STREET, C.SPAWN_STREET_BENCH]], "[result] Breakdown cuts to the street bench %s" % [transitions])
	_expect(hud.get_mode() == "ending" and endings == [C.ENDING_BREAKDOWN], "[result] ending card opened once %s" % [endings])
	hud.close_modals()
	await _frames(1)
	_expect(hud.get_mode() == "ending", "[result] router close_modals() keeps the ending card")
	_expect(hud.open_interaction(C.ID_LIRA) == C.InteractionResult.DECLINED, "[result] interactions decline under the ending card")
	_key(KEY_ESCAPE)
	await _frames(1)
	_expect(hud.get_mode() == "ending", "[result] Esc never dismisses an ending")
	_audit_copy(hud.get_ending_panel(), "[result] breakdown card")
	_metrics["typed_results"] = "MODAL/DECLINED/TRANSITION/INSTANT + transition/ending payloads"
	await _free_hud(ctx)
	print("-- typed results: MODAL, DECLINED (+toast), TRANSITION (+signal), choose transition, encounter lock, Breakdown bench cut")


# --- 5. Phone: <= 520 u, zero scroll, zero tabs ------------------------------

func _check_phone(size: Vector2i) -> void:
	await _resize(size)
	var vp := root.get_visible_rect().size
	var tag := "[phone %dx%d]" % [size.x, size.y]
	var worst := 0.0
	for lang in ["uk", "en"]:
		var ctx := await _make(lang)
		var hud := ctx["hud"] as CornerHud
		var state := ctx["state"] as EveningState
		var store := ctx["store"] as DialogueStore
		# Worst case: three contacts, Ban's trace recorded, Tense tier, long logs.
		store.begin_interaction(C.ID_LIRA)
		store.choose(C.ID_LIRA, "accept")
		store.choose(C.ID_LIRA, "leave")
		for id in DialogueStore.CLUE_IDS:
			store.begin_interaction(id)
			store.choose(id, "close")
		store.begin_interaction(C.ID_BAN)
		store.choose(C.ID_BAN, "leave")
		store.begin_interaction(C.ID_NAILA)
		store.choose(C.ID_NAILA, "leave")
		state.set_flag("signed_in_as_ban", true)
		state.set_flag("ban_trace_recorded", true)
		state.learn_ability(C.ABILITY_TERMINAL_CRAFT)
		state.add_paranoia(45)
		state.state_changed.emit()
		var u := hud.get_hud_unit()
		_key(KEY_J)
		await _frames(3)
		_expect(hud.get_mode() == "phone", "%s[%s] J opens the Phone" % [tag, lang])
		var phone := hud.find_child("Phone", true, false) as Control
		var r := phone.get_global_rect()
		var units := r.size.y / u
		worst = maxf(worst, units)
		_expect(units <= 520.0, "%s[%s] height %.1f u <= 520 u (%.0f px)" % [tag, lang, units, r.size.y])
		_expect(absf(r.size.x - 520.0 * u) <= 1.0, "%s[%s] width 520 u" % [tag, lang])
		_expect(Rect2(Vector2.ZERO, vp).encloses(r), "%s[%s] fits the viewport" % [tag, lang])
		_expect(phone.find_children("*", "ScrollContainer", true, false).is_empty() \
			and phone.find_children("*", "TabContainer", true, false).is_empty() \
			and phone.find_children("*", "TabBar", true, false).is_empty(), "%s[%s] zero scroll/tab containers" % [tag, lang])
		var pill := phone.find_child("PhoneTierPill", true, false)
		_expect(pill != null, "%s[%s] tier pill in the Phone header" % [tag, lang])
		if pill != null:
			for text in _label_texts(pill):
				_expect(not _has_digit(text), "%s[%s] Phone pill has zero digits" % [tag, lang])
				_expect(text == store.t("hud.tier.tense"), "%s[%s] Phone pill says Tense (%s)" % [tag, lang, text])
		var lit := 0
		var locked := 0
		for chip in phone.find_children("Ability_*", "PanelContainer", true, false):
			if bool(chip.get_meta("lit", false)):
				lit += 1
			elif bool(chip.get_meta("held", false)):
				locked += 1
		_expect(lit == 1 and locked == 3, "%s[%s] chips: Terminal Craft lit, 3 fragile locked (lit %d, locked %d)" % [tag, lang, lit, locked])
		_expect(phone.find_child("PhoneTimetable", true, false) != null, "%s[%s] timetable row" % [tag, lang])
		var trace := phone.find_child("PhoneTrace", true, false)
		_expect(trace != null and _label_texts(trace).has(store.t("phone.trace.recorded")), "%s[%s] Ban trace alert line" % [tag, lang])
		var contacts := phone.find_child("PhoneContacts", true, false)
		_expect(contacts != null and contacts.find_children("*", "TextureRect", true, false).size() == 3, "%s[%s] 3 contact portraits" % [tag, lang])
		var textures_ok := true
		if contacts != null:
			for t in contacts.find_children("*", "TextureRect", true, false):
				textures_ok = textures_ok and (t as TextureRect).texture != null
		_expect(textures_ok, "%s[%s] contact portraits all loaded (Naila incl.)" % [tag, lang])
		var log_list := phone.find_child("PhoneLog", true, false)
		_expect(log_list != null and log_list.get_child_count() == 4, "%s[%s] 4 log rows" % [tag, lang])
		_expect(log_list != null and _label_texts(log_list).has(store.t("log.mismatch")), "%s[%s] pinned Bay 04 deduction row" % [tag, lang])
		_audit_copy(phone, "%s[%s] phone" % [tag, lang])
		_metrics["phone_%dx%d_%s" % [size.x, size.y, lang]] = {"px": r.size.y, "units": snappedf(units, 0.1)}
		print("-- %s[%s] Phone %s · %.1f u tall (%.0f px)" % [tag, lang, r, units, r.size.y])
		_key(KEY_J)
		await _frames(2)
		await _free_hud(ctx)
	_metrics["phone_worst_units_%dx%d" % [size.x, size.y]] = snappedf(worst, 0.1)


# --- 6. Reconciliation Terminal ---------------------------------------------

func _cell_code(hud: CornerHud) -> String:
	var row := hud.get_reconciliation_panel().find_child("Feedback", true, false)
	return String(row.get_meta("code", "")) if row != null and row.has_meta("code") else ""


func _check_reconciliation() -> void:
	for lang in ["uk", "en"]:
		# UK (longest copy) at the smallest supported viewport, EN at 1080p.
		await _resize(Vector2i(1280, 720) if lang == "uk" else Vector2i(1920, 1080))
		var save := SaveStore.new(SAVE_PATH)
		var ctx := await _make(lang, save)
		var hud := ctx["hud"] as CornerHud
		var state := ctx["state"] as EveningState
		var store := ctx["store"] as DialogueStore
		var recon := hud.get_reconciliation()
		var tag := "[recon %s]" % lang
		var closed: Array[String] = []
		var endings: Array[String] = []
		hud.interaction_closed.connect(func(id: String) -> void: closed.append(id))
		hud.ending_opened.connect(func(id: String) -> void: endings.append(id))
		state.enter_scene(C.SCENE_SAFEHOUSE)

		# Locked until Lira's receipt.
		var r := hud.open_interaction(C.ID_SAFEHOUSE_RECONCILE)
		await _frames(2)
		var panel := hud.get_reconciliation_panel()
		_expect(r == C.InteractionResult.MODAL and hud.get_mode() == "reconciliation", "%s terminal opens as its own modal" % tag)
		_expect(panel.find_children("*", "ScrollContainer", true, false).is_empty() and panel.find_children("*", "TabContainer", true, false).is_empty(), "%s zero scroll/tab containers" % tag)
		_expect(hud.find_child("Phone", true, false).visible == false, "%s never a Phone tab" % tag)
		_expect(panel.find_child("Locked", true, false) != null and panel.find_children("Cell_*", "PanelContainer", true, false).is_empty(), "%s locked state without receipt" % tag)
		_key(KEY_ESCAPE)
		await _frames(2)
		_expect(not hud.is_modal_open() and closed == [C.ID_SAFEHOUSE_RECONCILE], "%s Esc closes the locked terminal (%s)" % [tag, closed])

		state.set_flag("has_clinic_receipt", true)
		state.set_flag("cold_iron_copied", true)
		state.handoff_minutes = 1350
		state.clock_minutes = 1380
		hud.open_interaction(C.ID_SAFEHOUSE_RECONCILE)
		await _frames(2)
		var cells := panel.find_children("Cell_*", "PanelContainer", true, false)
		var recon_rect := panel.get_global_rect()
		_expect(Rect2(Vector2.ZERO, root.get_visible_rect().size).encloses(recon_rect), "%s terminal fits the viewport %s" % [tag, recon_rect])
		_metrics["recon_rect_%s" % lang] = [recon_rect.size.x, recon_rect.size.y]
		print("-- %s terminal rect %s at %s" % [tag, recon_rect, root.get_visible_rect().size])
		_expect(cells.size() == 10, "%s 4+4 cells + Cold Iron pair (%d)" % [tag, cells.size()])
		_expect(panel.get_cursor() == Vector2i(0, 0), "%s cursor starts on Clinic Receipt row 0" % tag)
		_expect(not panel.is_expose_enabled(), "%s expose disabled at 0/2" % tag)
		var received := (panel.get_cell(0, 1).find_child("Text", true, false) as Label).text
		_expect(received == store.t("recon.left.received").format({"time": "22:30"}), "%s receipt time filled (%s)" % [tag, received])

		# Keyboard: seal (L0) -> storage (R0) = unrelated.
		_key(KEY_ENTER)
		await _frames(2)
		_expect(recon.selected_column == 0 and recon.selected_index == 0, "%s Enter selects L0" % tag)
		_key(KEY_RIGHT)
		await _frames(1)
		_expect(panel.get_cursor() == Vector2i(1, 0), "%s Right switches to HIDZU column" % tag)
		_key(KEY_SPACE)
		await _frames(2)
		_expect(_cell_code(hud) == ReconciliationStore.FB_UNRELATED and recon.matched_count() == 0, "%s [CHECK] unrelated (%s)" % [tag, _cell_code(hud)])
		_expect(_label_texts(panel).has(store.t("recon.fb.unrelated")) and _label_texts(panel).has("[CHECK]"), "%s unrelated feedback text" % tag)

		# Keyboard: cold chain (L2) <-> storage (R0) = agreeing decoy.
		_key(KEY_TAB)
		_key(KEY_DOWN)
		_key(KEY_DOWN)
		await _frames(1)
		_expect(panel.get_cursor() == Vector2i(0, 2), "%s Tab + Down Down reach L2 (%s)" % [tag, panel.get_cursor()])
		_key(KEY_ENTER)
		_key(KEY_LEFT)
		_key(KEY_UP)
		_key(KEY_UP)
		_key(KEY_ENTER)
		await _frames(2)
		_expect(_cell_code(hud) == ReconciliationStore.FB_MATCH_DECOY and recon.matched_count() == 0, "%s [CHECK] match decoy (%s)" % [tag, _cell_code(hud)])

		# Disabled expose: a click is a no-op with the hint.
		var clock_before := state.clock_minutes
		_click(panel.get_expose_button())
		await _frames(3)
		_expect(_cell_code(hud) == "hint" and _label_texts(panel).has(store.t("recon.hint_expose")), "%s disabled expose shows the hint" % tag)
		_expect(state.clock_minutes == clock_before and not state.is_ended(), "%s disabled expose costs nothing" % tag)

		# Mouse: seal (L0) <-> status (R1) = discrepancy 1.
		_click(panel.get_cell(0, 0))
		await _frames(3)
		_click(panel.get_cell(1, 1))
		await _frames(3)
		_expect(_cell_code(hud) == ReconciliationStore.FB_PAIRED_1 and recon.matched_count() == 1, "%s mouse pairs discrepancy 1 (%s)" % [tag, _cell_code(hud)])
		_expect(bool(panel.get_cell(0, 0).get_meta("paired")) and bool(panel.get_cell(1, 1).get_meta("paired")), "%s paired cells marked" % tag)
		var counter := panel.find_child("Counter", true, false) as Label
		_expect(counter != null and counter.text == store.t("recon.counter", {"n": 1}), "%s counter 1/2" % tag)
		_expect(not panel.is_expose_enabled(), "%s expose still disabled at 1/2" % tag)
		_click(panel.get_expose_button())
		await _frames(3)
		_expect(not state.is_ended() and state.clock_minutes == clock_before, "%s 1/2 click is a no-op" % tag)

		# Two-step Esc: first clears the selection, second closes.
		_click(panel.get_cell(0, 1))
		await _frames(3)
		_expect(recon.selected_column == 0 and recon.selected_index == 1, "%s click selects L1" % tag)
		closed.clear()
		_key(KEY_ESCAPE)
		await _frames(2)
		_expect(hud.get_mode() == "reconciliation" and recon.selected_column < 0, "%s first Esc clears the selection" % tag)
		_key(KEY_ESCAPE)
		await _frames(2)
		_expect(not hud.is_modal_open() and closed == [C.ID_SAFEHOUSE_RECONCILE], "%s second Esc closes (%s)" % [tag, closed])

		# Reopen, pair discrepancy 2 by keyboard: received (L1) <-> disposal (R3).
		hud.open_interaction(C.ID_SAFEHOUSE_RECONCILE)
		await _frames(2)
		_key(KEY_DOWN)
		_key(KEY_ENTER)
		_key(KEY_RIGHT)
		_key(KEY_DOWN)
		_key(KEY_DOWN)
		_key(KEY_ENTER)
		await _frames(2)
		_expect(_cell_code(hud) == ReconciliationStore.FB_PAIRED_2 and recon.matched_count() == 2, "%s keyboard pairs discrepancy 2 (%s)" % [tag, _cell_code(hud)])
		_expect(panel.is_expose_enabled(), "%s expose enabled at 2/2" % tag)
		var cost := panel.find_child("CostRow", true, false)
		_expect(cost != null and _cost_row_texts(cost as Control).get("Cost", "") == store.t("hud.cost_minutes", {"n": 10}), "%s expose shows +10 min" % tag)

		# Cold Iron link (5th row).
		_click(panel.get_cell(0, 4))
		await _frames(3)
		_click(panel.get_cell(1, 4))
		await _frames(3)
		_expect(_cell_code(hud) == ReconciliationStore.FB_PAIRED_COLD_IRON, "%s Cold Iron link (%s)" % [tag, _cell_code(hud)])
		_audit_copy(panel, "%s terminal" % tag)

		# Down past the last row reaches the button; Enter exposes -> Success.
		panel.set_cursor(1, 4)
		_key(KEY_DOWN)
		await _frames(1)
		_expect(panel.get_cursor().y == ReconciliationPanel.EXPOSE_ROW, "%s Down reaches the expose button" % tag)
		closed.clear()
		_key(KEY_ENTER)
		await _frames(3)
		_expect(state.active_ending == C.ENDING_SUCCESS and state.clock_minutes == 1390, "%s expose -> Success at 23:10 (%s)" % [tag, state.active_ending])
		_expect(hud.get_mode() == "ending" and endings == [C.ENDING_SUCCESS], "%s ending card opens (%s)" % [tag, endings])
		_expect(closed == [C.ID_SAFEHOUSE_RECONCILE], "%s terminal unlocks the interaction (%s)" % [tag, closed])
		var ids := hud.get_ending_panel().get_action_ids()
		_expect(ids == ["new_game", "stay"], "%s Success offers New Game + Stay (%s)" % [tag, ids])
		_metrics["recon_%s" % lang] = "unrelated, match_decoy, hint@0/2, paired_1(mouse), no-op@1/2, 2-step Esc, paired_2(kbd), cold_iron, expose->success"
		save.delete_file()
		await _free_hud(ctx)
	print("-- reconciliation: keyboard + mouse pairing, decoy/unrelated feedback, 0/2 & 1/2 gate, 2/2 + Cold Iron expose, two-step Esc")


# --- 7. All five endings ----------------------------------------------------

func _check_endings() -> void:
	var cases := [C.ENDING_SUCCESS, C.ENDING_BITTERSWEET, C.ENDING_MIDNIGHT, C.ENDING_CAPTURE, C.ENDING_BREAKDOWN]
	var heights := {}
	for lang in ["uk", "en"]:
		await _resize(Vector2i(1280, 720) if lang == "uk" else Vector2i(1920, 1080))
		for ending: String in cases:
			var save := SaveStore.new(SAVE_PATH)
			var ctx := await _make(lang, save)
			var hud := ctx["hud"] as CornerHud
			var state := ctx["state"] as EveningState
			var store := ctx["store"] as DialogueStore
			var tag := "[ending %s %s]" % [ending, lang]
			save.start_new_game(state, store)
			state.clock_minutes = 1245
			save.mark_departure(state, store)
			var signals: Array[String] = []
			hud.ending_opened.connect(func(id: String) -> void: signals.append("opened:" + id))
			hud.restart_requested.connect(func() -> void: signals.append("restart"))
			hud.new_game_requested.connect(func() -> void: signals.append("new_game"))
			hud.stay_requested.connect(func() -> void: signals.append("stay"))
			state.clock_minutes = 1380
			match ending:
				C.ENDING_SUCCESS:
					state.set_flag("has_clinic_receipt", true)
					state.complete_reconciliation()
				C.ENDING_BITTERSWEET:
					state.set_flag("has_clinic_receipt", true)
					state.set_flag("signed_in_as_ban", true)
					state.clock_minutes = 1435
					state.spend(10)
				C.ENDING_MIDNIGHT:
					state.set_flag("has_insulin_box", true)
					state.clock_minutes = 1435
					state.spend(10)
				C.ENDING_CAPTURE:
					state.had_confrontation = true
					state.trigger_capture()
				C.ENDING_BREAKDOWN:
					state.paranoia = 95
					state.spend(0, 10)
			await _frames(3)
			_expect(state.active_ending == ending, "%s state resolved (%s)" % [tag, state.active_ending])
			_expect(hud.get_mode() == "ending" and signals == ["opened:" + ending], "%s card opens from the state signal %s" % [tag, signals])
			var card := hud.get_ending_panel()
			var view := card.get_view()
			var texts := _label_texts(card)
			_expect(texts.has(store.t("ending.%s.title" % ending)), "%s title" % tag)
			_expect(texts.has(store.t("ending.%s.line" % ending)), "%s verbatim §6 line" % tag)
			_expect(texts.has(store.t("fate.%s" % state.ban_fate())), "%s Ban fate line (%s)" % [tag, state.ban_fate()])
			_expect(texts.has(store.t("summary.%s" % state.playstyle())), "%s playstyle summary" % tag)
			if ending == C.ENDING_MIDNIGHT:
				_expect(texts.has(store.t("ending.midnight.carried")), "%s Midnight distinguishes carried box" % tag)
			var ids := card.get_action_ids()
			var expected: Array[String] = []
			expected.assign(["new_game", "stay"] if ending == C.ENDING_SUCCESS else ["restart", "new_game"])
			_expect(ids == expected, "%s actions %s" % [tag, ids])
			if ending != C.ENDING_SUCCESS:
				var restart_text := store.t("ending.action.restart", {"time": "20:45"})
				_expect(texts.has(restart_text), "%s Restart (20:45) from the departure snapshot (%s)" % [tag, restart_text])
			_expect(Rect2(Vector2.ZERO, root.get_visible_rect().size).encloses(card.get_card().get_global_rect()), "%s card fits" % tag)
			_expect_card_centered(card, tag)
			_audit_copy(card, tag)
			heights["%s_%s" % [ending, lang]] = card.get_card().get_global_rect().size.y
			# Second action by key 2, first by mouse on a fresh card.
			_key(KEY_2)
			await _frames(2)
			var second := "stay" if ending == C.ENDING_SUCCESS else "new_game"
			_expect(signals.size() == 2 and signals[1] == second and not hud.is_modal_open(), "%s key 2 -> %s %s" % [tag, second, signals])
			hud._open_ending(true)
			await _frames(2)
			_click(card.get_action_row(0))
			await _frames(3)
			var first := "new_game" if ending == C.ENDING_SUCCESS else "restart"
			_expect(signals.size() >= 3 and signals[-1] == first, "%s click row 1 -> %s %s" % [tag, first, signals])
			_expect(not view.is_empty(), "%s view rendered" % tag)
			save.delete_file()
			await _free_hud(ctx)
	_metrics["ending_card_heights_px"] = heights
	print("-- endings: 5 × 2 languages · §6 line, Ban fate, summary, exact actions, Restart (HH:MM), key + mouse")


## The ending card sits in the middle of the viewport at every target size,
## never pinned to (0, 0) (E1-6 centering fix in `ui/ending_panel.gd`).
func _check_ending_centering() -> void:
	var offsets := {}
	for size in RESOLUTIONS:
		await _resize(size)
		for ending: String in [C.ENDING_CAPTURE, C.ENDING_SUCCESS]:
			var save := SaveStore.new(SAVE_PATH)
			var ctx := await _make("uk", save)
			var hud := ctx["hud"] as CornerHud
			var state := ctx["state"] as EveningState
			save.start_new_game(state, ctx["store"] as DialogueStore)
			if ending == C.ENDING_SUCCESS:
				state.set_flag("has_clinic_receipt", true)
				state.complete_reconciliation()
			else:
				state.had_confrontation = true
				state.trigger_capture()
			await _frames(3)
			var tag := "[ending-center %s %dx%d]" % [ending, size.x, size.y]
			var card := hud.get_ending_panel()
			_expect(hud.get_mode() == "ending" and card.visible, "%s card open" % tag)
			offsets[tag] = _expect_card_centered(card, tag)
			save.delete_file()
			await _free_hud(ctx)
	_metrics["ending_card_center_offsets_px"] = offsets
	print("-- ending card centred at %s: %s" % [RESOLUTIONS, offsets.values()])


## Returns the card centre's offset from the viewport centre, in px.
func _expect_card_centered(panel: EndingPanel, tag: String) -> Array:
	var rect := panel.get_card().get_global_rect()
	var view := root.get_visible_rect().size
	var offset := rect.get_center() - view * 0.5
	_expect(rect.position.x > 1.0 and rect.position.y > 1.0 and absf(offset.x) <= 2.0 and absf(offset.y) <= 2.0,
		"%s card centred (pos %s, size %s, offset %s in %s)" % [tag, rect.position, rect.size, offset, view])
	return [snappedf(offset.x, 0.5), snappedf(offset.y, 0.5)]


# --- 8. Pause run controls ---------------------------------------------------

func _check_pause() -> void:
	for size in [Vector2i(1920, 1080), Vector2i(1280, 720)]:
		await _resize(size)
		var save := SaveStore.new(SAVE_PATH)
		var ctx := await _make("uk", save)
		var hud := ctx["hud"] as CornerHud
		var state := ctx["state"] as EveningState
		var store := ctx["store"] as DialogueStore
		var tag := "[pause %dx%d]" % [size.x, size.y]
		save.start_new_game(state, store)
		state.clock_minutes = 1250
		save.mark_departure(state, store)
		save.autosave(state, store)
		var signals: Array[String] = []
		hud.restart_requested.connect(func() -> void: signals.append("restart"))
		hud.continue_requested.connect(func() -> void: signals.append("continue"))
		hud.new_game_requested.connect(func() -> void: signals.append("new_game"))
		_key(KEY_ESCAPE)
		await _frames(3)
		var pause := hud.find_child("Pause", true, false) as Control
		_expect(hud.get_mode() == "pause", "%s Esc opens pause" % tag)
		var rows := {}
		for id in ["continue", "restart", "new_game"]:
			rows[id] = pause.find_child("Pause_%s" % id, true, false)
			_expect(rows[id] != null, "%s %s row present" % [tag, id])
		var restart_label := _labels(rows["restart"] as Node)[0] if rows["restart"] != null else null
		_expect(restart_label != null and restart_label.text == store.t("ending.action.restart", {"time": "20:50"}), "%s Restart (20:50)" % tag)
		var slider_x: Array[float] = []
		for sl in pause.find_children("*", "HSlider", true, false):
			slider_x.append(((sl as Control).get_parent().get_child(0) as Control).get_global_rect().position.x)
		_expect(slider_x.size() == 3, "%s Master/Music/WorldFX sliders" % tag)
		var offsets: Array[float] = []
		for id in ["continue", "restart", "new_game"]:
			if rows[id] != null and slider_x.size() == 3:
				var lx := _labels(rows[id] as Node)[0].get_global_rect().position.x
				offsets.append(lx - slider_x[0])
				_expect(absf(lx - slider_x[0]) <= 0.5, "%s %s row aligns with sliders (%.1f px)" % [tag, id, lx - slider_x[0]])
		var lang_label: Label = null
		for l in _labels(pause):
			if l.text == store.t("pause.language"):
				lang_label = l
		_expect(lang_label != null and absf(lang_label.get_global_rect().position.x - slider_x[0]) <= 0.5, "%s UK/EN row aligned" % tag)
		_audit_copy(pause, tag)
		_expect(Rect2(Vector2.ZERO, root.get_visible_rect().size).encloses(pause.get_global_rect()), "%s pause fits" % tag)
		_metrics["pause_offsets_%dx%d" % [size.x, size.y]] = offsets
		_click(rows["restart"] as Control)
		await _frames(3)
		_expect(signals == ["restart"] and not hud.is_modal_open(), "%s Restart row emits restart_requested %s" % [tag, signals])
		_key(KEY_ESCAPE)
		await _frames(2)
		_click(pause.find_child("Pause_continue", true, false) as Control)
		await _frames(3)
		_expect(signals == ["restart", "continue"], "%s Continue row emits continue_requested %s" % [tag, signals])
		save.delete_file()
		await _free_hud(ctx)
	# E0 compatibility: no SaveStore -> no run rows.
	var bare := await _make("en")
	_key(KEY_ESCAPE)
	await _frames(3)
	var bare_pause := (bare["hud"] as CornerHud).find_child("Pause", true, false)
	_expect(bare_pause.find_child("Pause_restart", true, false) == null, "[pause] no SaveStore -> no run rows (E0 compat)")
	_key(KEY_ESCAPE)
	await _frames(2)
	await _free_hud(bare)
	print("-- pause: Continue / Restart (HH:MM) / New Game rows at 0 px offset from the slider column")


# --- 9. Audio stems on disk ---------------------------------------------------

func _check_stem_files() -> void:
	var peaks := {}
	for stem in NEW_STEMS:
		var res := "res://assets/audio/%s.mp3" % stem
		var stream := load(res) as AudioStreamMP3
		_expect(stream != null, "stem imports: %s" % stem)
		if stream != null:
			_expect(stream.loop == LOOP_STEMS.has(stem), "stem loop flag: %s" % stem)
		var output: Array = []
		var code := OS.execute(FFMPEG, ["-hide_banner", "-nostats", "-i", ProjectSettings.globalize_path(res),
			"-af", "astats=measure_perchannel=none", "-f", "null", "-"], output, true)
		var text := "\n".join(output)
		var peak_m := RegEx.create_from_string("Peak level dB:\\s*(-?[0-9.]+)").search(text)
		var rate_m := RegEx.create_from_string("Audio: mp3[^,]*, (\\d+) Hz").search(text)
		_expect(code == 0 and peak_m != null, "ffmpeg decodes %s" % stem)
		if peak_m != null:
			var peak := float(peak_m.get_string(1))
			peaks[stem] = peak
			_expect(peak <= -6.0, "%s peak %.2f dBFS <= -6" % [stem, peak])
		_expect(rate_m != null and rate_m.get_string(1) == "44100", "%s is 44.1 kHz" % stem)
	_metrics["stem_peaks_dbfs"] = peaks
	print("-- stems: %s" % [peaks])


# --- 10. Soundscape routing ---------------------------------------------------

func _check_audio_routing() -> void:
	var audio := CornerAudio.new()
	audio.name = "CornerAudioE1"
	root.add_child(audio)
	var hero := Node3D.new()
	root.add_child(hero)
	audio.setup({"cafe": Vector3(-4.0, 0.8, 6.0), "cooler": Vector3(3.0, 1.0, -2.0), "hero": hero})
	await _frames(2)
	_expect(audio.get_load_errors().is_empty(), "audio: 0 load errors %s" % [audio.get_load_errors()])
	_expect(audio.get_loaded_stem_names().size() == 12, "audio: E0 core set stays 12")
	_expect(audio.get_loaded_evening_stem_names() == ["breaker_trip", "paranoia_pulse", "safehouse_rain", "shutter_close", "warehouse_chiller"], "audio: 5 E1 stems loaded %s" % [audio.get_loaded_evening_stem_names()])
	var timer := audio.get_node("TrainTimer") as Timer
	_expect(timer.is_stopped(), "audio: no random train schedule after setup")
	var chiller := audio.get_node("WarehouseChiller3D") as AudioStreamPlayer3D
	_expect(chiller.position.is_equal_approx(Vector3(3.0, 1.0, -2.0)), "audio: chiller at the cooler anchor")

	# Street baseline.
	_expect(audio.get_scene_profile() == "street" and audio.is_bed_playing("rain_street") and audio.is_bed_playing("cafe"), "audio: street beds play")
	_expect(audio.get_bed_target_db("chiller") <= CornerAudio.SILENT_DB, "audio: chiller silent on the street")
	audio.set_umbrella_open(true, false)
	# Warehouse.
	audio.set_scene_profile("warehouse")
	await _frames(2)
	_expect(not audio.is_umbrella_open(), "audio: umbrella folds indoors")
	audio.set_umbrella_open(true, false)
	_expect(not audio.is_umbrella_open(), "audio: umbrella refuses to open indoors")
	_expect(audio.get_bed_target_db("chiller") == CornerAudio.CHILLER_DB and audio.is_bed_playing("chiller"), "audio: warehouse chiller hums")
	_expect(audio.get_bed_target_db("cafe") <= CornerAudio.SILENT_DB, "audio: café silent in the warehouse")
	_expect(audio.get_bed_target_db("rain_street") == CornerAudio.RAIN_STREET_ROOF_DB, "audio: rain on the roof only")
	# Blackout + restore.
	audio.set_warehouse_blackout(true)
	_expect(audio.get_last_cue() == "breaker_trip", "audio: breaker trip cue")
	_expect(audio.get_bed_target_db("chiller") <= CornerAudio.SILENT_DB, "audio: blackout silences the cooler")
	await create_timer(CornerAudio.BLACKOUT_FADE_SECONDS + 0.2).timeout
	_expect(not audio.is_bed_playing("chiller"), "audio: cooler stopped after the blackout fade")
	audio.set_warehouse_blackout(false)
	await _frames(1)
	_expect(audio.is_bed_playing("chiller") and chiller.pitch_scale < 0.95, "audio: restore spins up from low pitch (%.2f)" % chiller.pitch_scale)
	await create_timer(CornerAudio.SPIN_UP_SECONDS + 0.2).timeout
	_expect(is_equal_approx(chiller.pitch_scale, 1.0) and audio.get_bed_target_db("chiller") == CornerAudio.CHILLER_DB, "audio: compressor back at full speed")
	# Safehouse.
	audio.set_warehouse_blackout(true)
	audio.set_scene_profile("safehouse")
	await _frames(2)
	_expect(not audio.is_warehouse_blackout(), "audio: leaving the warehouse resets the breaker")
	_expect(audio.get_bed_target_db("safehouse_rain") == CornerAudio.SAFEHOUSE_RAIN_DB and audio.is_bed_playing("safehouse_rain"), "audio: rain on the safehouse glass")
	_expect(audio.get_bed_target_db("rain_street") <= CornerAudio.SILENT_DB and audio.get_bed_target_db("chiller") <= CornerAudio.SILENT_DB, "audio: street rain + chiller silent upstairs")
	audio.set_scene_profile("street")
	await _frames(2)
	_expect(audio.get_bed_target_db("safehouse_rain") <= CornerAudio.SILENT_DB and audio.get_bed_target_db("rain_street") == CornerAudio.RAIN_STREET_DB, "audio: back on the street")

	# Clock-bound cues through EveningState.
	var state := EveningState.new()
	audio.bind_state(state)
	state.clock_minutes = 1315
	state.spend(10)
	await _frames(1)
	_expect(audio.get_last_cue() == "shutter_close" and audio.is_curfew_audio(), "audio: 22:00 curfew drops the Kissa shutter")
	_expect(audio.get_bed_target_db("cafe") == CornerAudio.CAFE_CURFEW_DB, "audio: café muffled behind the shutter")
	state.add_paranoia(75)
	await _frames(1)
	_expect(audio.get_bed_target_db("pulse") == CornerAudio.PULSE_DB and audio.is_bed_playing("pulse"), "audio: On the edge brings the low pulse")
	state.add_paranoia(-40)
	await _frames(1)
	_expect(audio.get_bed_target_db("pulse") <= CornerAudio.SILENT_DB, "audio: pulse fades below On the edge")
	var plays := audio.get_train_play_count()
	state.clock_minutes = 1405
	state.spend(4)
	await create_timer(CornerAudio.TRAIN_DELAY_SECONDS + 0.2).timeout
	_expect(audio.get_train_play_count() == plays, "audio: no train before 23:30")
	state.spend(1)
	_expect(audio.is_last_train_pending(), "audio: crossing 23:30 arms the train")
	await create_timer(CornerAudio.TRAIN_DELAY_SECONDS + 0.2).timeout
	_expect(audio.get_train_play_count() == plays + 1 and audio.get_last_cue() == "train-distant", "audio: deterministic 23:30 train plays once")
	state.spend(5)
	await create_timer(CornerAudio.TRAIN_DELAY_SECONDS + 0.2).timeout
	_expect(audio.get_train_play_count() == plays + 1, "audio: never a second train")
	# Restart rewinds the clock: the cue re-arms, and an overlay holds it.
	var rewind := EveningState.new()
	rewind.clock_minutes = 1400
	state.from_dict(rewind.to_dict())
	audio.set_overlay_ducking(true)
	state.spend(15)
	await create_timer(CornerAudio.TRAIN_DELAY_SECONDS + 0.3).timeout
	_expect(audio.is_last_train_pending() and audio.get_train_play_count() == plays + 1, "audio: train waits while an overlay is open")
	audio.set_overlay_ducking(false)
	await create_timer(CornerAudio.TRAIN_DELAY_SECONDS + 0.3).timeout
	_expect(audio.get_train_play_count() == plays + 2, "audio: held train lands after the overlay closes")
	audio.reset_evening()
	_expect(not audio.is_curfew_audio() and audio.get_scene_profile() == "street" and audio.get_paranoia_tier() == C.ParanoiaTier.CALM, "audio: reset_evening clears cues")
	audio.unbind_state()
	_metrics["audio_routing"] = "street/warehouse/safehouse beds, blackout+spin-up, 22:00 shutter, On-edge pulse, deterministic 23:30 train"
	audio.queue_free()
	hero.queue_free()
	await _frames(2)
	print("-- audio: profiles street -> warehouse -> safehouse -> street, blackout/restore, curfew shutter, pulse, 23:30 train (once, held under overlay)")


func _write_metrics() -> void:
	var dir := ProjectSettings.globalize_path("res://").path_join("../output/e1-4")
	DirAccess.make_dir_recursive_absolute(dir)
	var file := FileAccess.open(dir.path_join("checks.json"), FileAccess.WRITE)
	if file == null:
		return
	file.store_string(JSON.stringify(_metrics, "\t") + "\n")
	file.close()
