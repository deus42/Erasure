extends SceneTree
## Headless audit for E2-4: Evening 2 Phone (Curiosity Map inside the 520 u
## budget), Case 02 Reconciliation, the five Evening 2 ending cards, the
## Evening 1 "Continue to Evening 2" action, the Pause evening switcher,
## hovered world-tag costs for the Evening 2 interactables, Sato's portrait,
## the three Audit Office stems and the audit_office soundscape profile.
##
## Run (never windowed, never Metal):
##   godot --headless --audio-driver Dummy --path godot-app --script res://tools/check_evening2_ui_audio.gd
## Writes output/e2-4/checks.json next to the console summary.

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
const PORTRAIT := "res://assets/portraits/contact_auditor.png"
const NEW_STEMS: Array[String] = ["audit_office_hum", "intercom_chime", "stamp_click"]
const LOOP_STEMS: Array[String] = ["audit_office_hum"]
const FFMPEG := "/opt/homebrew/bin/ffmpeg"
const RESOLUTIONS: Array[Vector2i] = [Vector2i(1280, 720), Vector2i(1920, 1080), Vector2i(2560, 1440)]
const SAVE_DIR := "user://e2-4-check"
const SAVE_PATH_E1 := "user://e2-4-check/save_evening1.json"
const SAVE_PATH_E2 := "user://e2-4-check/save_evening2.json"
const KEY_LABELS := ["TAB", "ESC", "J", "M", "1", "2", "3", "4", "UK", "EN", "|", "·", "?", "[CHECK]"]
## Paranoia set for the Tense worst case: no clock or label may show it.
const PARANOIA_PROBE := 37
## The three longest Evening 2 log rows (two lines each in UK at 520 u).
const WORST_LOG_KEYS: Array[String] = ["e2.log.ledger", "e2.log.aud07", "e2.log.case_ready"]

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
	print("== E2-4 Evening 2 UI/audio headless audit · Godot %s" % Engine.get_version_info()["string"])
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(SAVE_DIR))
	_index_copy()
	_check_portrait()
	for size in RESOLUTIONS:
		await _check_phone(size)
	await _check_curiosity_markers()
	await _check_evening1_phone_unchanged()
	await _check_reconciliation()
	await _check_endings()
	await _check_ending_centering()
	await _check_evening1_campaign_action()
	await _check_pause_switcher()
	await _check_world_tags()
	_check_stem_files()
	await _check_audio_routing()

	for n in root.get_children():
		n.queue_free()
	NoirTheme.clear_cache()
	await create_timer(0.5).timeout
	for path in [SAVE_PATH_E1, SAVE_PATH_E2]:
		DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
	DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE_DIR))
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


## Evening 2 run: EveningState + Evening2Store (+ optional SaveStore).
func _make_e2(lang: String = "uk", carryover: Dictionary = {}, save: SaveStore = null) -> Dictionary:
	var state := EveningState.new()
	state.configure_evening(C.EVENING_2, carryover)
	var store := Evening2Store.new(state, carryover)
	store.set_language(lang)
	return await _mount(state, store, save)


## Evening 1 run; `campaign` turns on the "Continue to Evening 2" action.
func _make_e1(lang: String = "uk", campaign: bool = false, save: SaveStore = null) -> Dictionary:
	var state := EveningState.new()
	var store := DialogueStore.new(state)
	store.campaign_enabled = campaign
	store.set_language(lang)
	return await _mount(state, store, save)


func _mount(state: EveningState, store: DialogueStore, save: SaveStore) -> Dictionary:
	var hud := (load("res://ui/corner_hud.tscn") as PackedScene).instantiate() as CornerHud
	root.add_child(hud)
	hud.setup(store, null, state, null, save)
	await _frames(3)
	return {"state": state, "store": store, "hud": hud}


func _free_hud(ctx: Dictionary) -> void:
	(ctx["hud"] as Node).queue_free()
	await _frames(2)


## interact + a choice chain, the way the HUD drives the store.
func _act(store: DialogueStore, id: String, choices: Array = []) -> Dictionary:
	var out := store.interact(id)
	for choice: String in choices:
		out = store.choose(id, choice)
	return out


func _has_digit(text: String) -> bool:
	for i in text.length():
		var c := text.unicode_at(i)
		if c >= 0x30 and c <= 0x39:
			return true
	return false


func _has_kanji(text: String) -> bool:
	for i in text.length():
		var c := text.unicode_at(i)
		if (c >= 0x3040 and c <= 0x30FF) or (c >= 0x3400 and c <= 0x9FFF) or (c >= 0xF900 and c <= 0xFAFF) or (c >= 0xFF66 and c <= 0xFF9F):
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


## Zero kanji and the Paranoia value nowhere on screen.
func _audit_glyphs(node: Node, where: String, paranoia: int = -1) -> void:
	var kanji: Array[String] = []
	var raw: Array[String] = []
	for text in _label_texts(node):
		if _has_kanji(text):
			kanji.append(text)
		if paranoia > 0 and text.contains(str(paranoia)):
			raw.append(text)
	_expect(kanji.is_empty(), "%s: zero kanji %s" % [where, kanji])
	if paranoia > 0:
		_expect(raw.is_empty(), "%s: no raw Paranoia number (%d) %s" % [where, paranoia, raw])


# Every EN/UK copy value (Evening 1 + campaign + Evening 2 tables, plus the
# HUD's Pause switcher fallback), with templates as regexes, so the audit can
# prove each visible HUD string came from copy.
func _index_copy() -> void:
	var e1 := DialogueStore.new()
	e1.campaign_enabled = true
	var e2 := Evening2Store.new()
	var tables: Array[Dictionary] = [e1.get_all_copy(), e2.get_all_copy()]
	for table in tables:
		for key: String in table:
			for value in table[key]:
				_index_value(String(value))
	for pair: Array in CornerHud.EVENING_SWITCH_FALLBACK.values():
		for value in pair:
			for part in String(value).split(" · "):
				_index_value(part)
	print("-- copy index: %d values, %d templates" % [_copy_values.size(), _copy_patterns.size()])


func _index_value(text: String) -> void:
	_copy_values[text.to_upper()] = true
	if text.contains("{") or text.contains("%s"):
		var pattern := "^" + _regex_escape(text).replace("\\{time\\}", ".+").replace("\\{n\\}", "\\d+") \
			.replace("\\{ability\\}", ".+").replace("%s", ".+") + "$"
		var re := RegEx.new()
		if re.compile(pattern) == OK:
			_copy_patterns.append(re)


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


func _import_params(path: String) -> Dictionary:
	var cfg := ConfigFile.new()
	if cfg.load(path) != OK:
		return {}
	var out := {}
	for key in cfg.get_section_keys("params"):
		out[key] = cfg.get_value("params", key)
	return out


func _cost_row_texts(row: Control) -> Dictionary:
	var out := {}
	for name: String in ["Cost", "Stress"]:
		var l := row.find_child(name, true, false) as Label
		if l != null:
			out[name] = l.text
	var warn := row.find_child("Warning", true, false)
	if warn != null:
		out["Warning"] = (warn.get_child(0) as Label).text
	return out


# --- 1. Portrait -----------------------------------------------------------

func _check_portrait() -> void:
	var tex := load(PORTRAIT) as Texture2D
	_expect(tex != null, "auditor portrait loads")
	if tex != null:
		_expect(tex.get_width() == 256 and tex.get_height() == 256, "auditor portrait 256x256 (%dx%d)" % [tex.get_width(), tex.get_height()])
		_expect(tex.get_image() != null and tex.get_image().has_mipmaps(), "auditor portrait has mipmaps")
	var reference := _import_params("res://assets/portraits/contact_lira.png.import")
	_expect(not reference.is_empty() and _import_params(PORTRAIT + ".import") == reference, "auditor import params match contact_lira")
	_expect(Evening2Store.PORTRAIT_AUDITOR == PORTRAIT, "Evening2Store portrait contract path")
	_metrics["portrait"] = {"path": PORTRAIT, "size": [tex.get_width(), tex.get_height()] if tex != null else []}
	print("-- portrait: contact_auditor.png 256x256, mipmaps, import params = contact_lira")


# --- 2. Phone: Curiosity Map inside 520 u ---------------------------------

## Worst case: three contacts with long states (Ban traced), Tense, all three
## Curiosity Map rows resolved (longest text), 6 abilities, and the three
## longest real Evening 2 log rows last (each wraps to two lines in UK).
func _phone_worst_case(ctx: Dictionary) -> void:
	var state := ctx["state"] as EveningState
	var store := ctx["store"] as DialogueStore
	_act(store, C.ID_LIRA, ["accept", "leave"])
	_act(store, C.ID_AUDITOR, ["leave"])
	_act(store, C.ID_NAILA, ["leave"])
	_act(store, C.ID_BAN, ["leave"])
	_act(store, C.ID_RELIEF_COURIER, ["leave"])
	state.learn_ability(C.ABILITY_TERMINAL_CRAFT)
	state.learn_ability(C.ABILITY_AUDIT_TRAIL)
	for flag in ["has_prestamped_slip", "inspected_crate_09", "inspected_audit_ledger", "aud07_discovered"]:
		state.set_flag(flag, true)
	state.add_paranoia(PARANOIA_PROBE - state.paranoia)
	for key in WORST_LOG_KEYS:
		store._log("LOG", key)
	state.state_changed.emit()


## Every Evening 2 timetable window in turn: the caption under the six marks is
## the next window's full text, never clipped or ellipsized, and the Phone stays
## inside its budget. The clock is set directly (no events) and restored.
func _check_timetable_captions(ctx: Dictionary, t: String) -> void:
	var hud := ctx["hud"] as CornerHud
	var store := ctx["store"] as DialogueStore
	var state := ctx["state"] as EveningState
	var saved_clock := state.clock_minutes
	var u := hud.get_hud_unit()
	var windows := state.wait_windows()
	_expect(windows.size() == 6, "%s 6 Evening 2 timetable windows (%d)" % [t, windows.size()])
	var report: Array[Dictionary] = []
	for mark: int in windows:
		state.clock_minutes = mark - 1
		hud.toggle_phone()
		await _frames(1)
		hud.toggle_phone()
		await _frames(3)
		var phone := hud.find_child("Phone", true, false) as Control
		var caption := phone.find_child("NextWindow", true, false) as Label
		var key := "tt.%s" % C.format_clock(mark).replace(":", "")
		var expected := store.t(key)
		var width := caption.get_theme_font("font").get_string_size(caption.text, HORIZONTAL_ALIGNMENT_LEFT,
			-1, caption.get_theme_font_size("font_size")).x
		var row := caption.get_parent() as Control
		var marks := phone.find_child("PhoneTimetable", true, false) as Control
		var own_line := row != null and row.name == "PhoneNextWindow" and marks != null \
			and row.get_global_rect().position.y >= marks.get_global_rect().end.y - 0.5
		var units := phone.get_global_rect().size.y / u
		_expect(caption.text == expected and not caption.text.ends_with("…"), "%s %s caption is the full text (%s)" % [t, C.format_clock(mark), caption.text])
		_expect(width <= caption.size.x + 0.5, "%s %s caption never clips (%.1f <= %.1f px)" % [t, C.format_clock(mark), width, caption.size.x])
		_expect(own_line, "%s %s caption on its own line under the marks" % [t, C.format_clock(mark)])
		_expect(caption.get_line_count() == 1 and phone.get_global_rect().grow(0.5).encloses(caption.get_global_rect()),
			"%s %s caption one line inside the card" % [t, C.format_clock(mark)])
		_expect(units <= CornerHud.PHONE_MAX_HEIGHT, "%s %s Phone %.1f u <= 520 u" % [t, C.format_clock(mark), units])
		report.append({"window": C.format_clock(mark), "text": caption.text, "text_px": snappedf(width, 0.1),
			"slot_px": snappedf(caption.size.x, 0.1), "phone_u": snappedf(units, 0.1)})
	state.clock_minutes = saved_clock
	_metrics["captions_%s" % t] = report


func _check_phone(size: Vector2i) -> void:
	await _resize(size)
	var vp := root.get_visible_rect().size
	var tag := "[e2-phone %dx%d]" % [size.x, size.y]
	var worst := 0.0
	for lang in ["uk", "en"]:
		var ctx := await _make_e2(lang, {"ban_fate": "traced"})
		var hud := ctx["hud"] as CornerHud
		var store := ctx["store"] as DialogueStore
		var state := ctx["state"] as EveningState
		_phone_worst_case(ctx)
		var u := hud.get_hud_unit()
		_key(KEY_J)
		await _frames(3)
		var t := "%s[%s]" % [tag, lang]
		_expect(hud.get_mode() == "phone", "%s J opens the Phone" % t)
		_expect(state.get_tier() == C.ParanoiaTier.TENSE, "%s worst case runs Tense" % t)
		var phone := hud.find_child("Phone", true, false) as Control
		var r := phone.get_global_rect()
		var units := r.size.y / u
		worst = maxf(worst, units)
		_expect(String(phone.get_meta("layout", "")) == "curiosity", "%s curiosity layout" % t)
		_expect(units <= 520.0, "%s height %.1f u <= 520 u (%.0f px)" % [t, units, r.size.y])
		_expect(absf(r.size.x - 520.0 * u) <= 1.0, "%s width 520 u" % t)
		_expect(Rect2(Vector2.ZERO, vp).encloses(r), "%s fits the viewport" % t)
		_expect(phone.find_children("*", "ScrollContainer", true, false).is_empty() \
			and phone.find_children("*", "TabContainer", true, false).is_empty() \
			and phone.find_children("*", "TabBar", true, false).is_empty(), "%s zero scroll/tab containers" % t)
		_expect(phone.find_child("PhoneTrace", true, false) == null and phone.find_child("PhoneClues", true, false) == null,
			"%s no trace row, no clue strip" % t)

		# Curiosity Map: 3 single-line clipped rows, all resolved here.
		var block := phone.find_child("PhoneCuriosity", true, false) as Control
		_expect(block != null, "%s Curiosity Map block" % t)
		if block != null:
			var rows := block.find_child("Rows", true, false).get_children()
			_expect(rows.size() == 3, "%s 3 Curiosity Map rows (%d)" % [t, rows.size()])
			var expected_ids := ["slot2_signer", "crate09_contents", "personal_batch"]
			for i in rows.size():
				var row := rows[i] as Control
				_expect(row.name == "Curiosity_%s" % expected_ids[i], "%s row %d is %s (%s)" % [t, i, expected_ids[i], row.name])
				_expect(String(row.get_meta("marker", "")) == "[✓]" and row.find_child("Check", true, false) != null, "%s row %d resolved marker" % [t, i])
				var text := row.find_child("Text", true, false) as Label
				var expected := store.t("e2.curiosity.%s.resolved" % expected_ids[i])
				_expect(text != null and text.clip_text and text.text == expected, "%s row %d one clipped line (%s)" % [t, i, text.text if text else "?"])
				if text != null:
					var line_h := text.get_line_height()
					_expect(text.size.y <= line_h + 2.0, "%s row %d stays one line (%.0f <= %.0f px)" % [t, i, text.size.y, line_h])
					_expect(r.encloses(text.get_global_rect()), "%s row %d inside the card" % [t, i])
			var head := block.get_child(0) as Label
			_expect(head != null and head.get_global_rect().end.y <= block.get_global_rect().end.y + 0.5, "%s section head fits beside the rows" % t)

		# Abilities: 6 chips, 2 rows x 3 columns, inside the card, no overlaps.
		var grid := phone.find_child("AbilityGrid", true, false) as GridContainer
		_expect(grid != null and grid.columns == 3, "%s 2x3 ability grid" % t)
		if grid != null:
			var chips := grid.get_children()
			_expect(chips.size() == 6, "%s 6 ability chips (%d)" % [t, chips.size()])
			var ys := {}
			var rects: Array[Rect2] = []
			var overflow: Array[String] = []
			for chip: Control in chips:
				var cr := chip.get_global_rect()
				ys[roundi(cr.position.y)] = true
				rects.append(cr)
				var label := chip.get_child(0) as Label
				if label.get_minimum_size().x > cr.size.x + 0.5 or not r.encloses(cr):
					overflow.append(label.text)
			_expect(ys.size() == 2, "%s chips sit on 2 rows (%d)" % [t, ys.size()])
			_expect(overflow.is_empty(), "%s every chip label fits its cell and the card %s" % [t, overflow])
			var overlaps := 0
			for i in rects.size():
				for j in range(i + 1, rects.size()):
					if rects[i].intersects(rects[j]):
						overlaps += 1
			_expect(overlaps == 0, "%s chips never overlap (%d)" % [t, overlaps])
			var lit := 0
			for chip in chips:
				if bool(chip.get_meta("lit", false)):
					lit += 1
			_expect(lit >= 1, "%s Audit Trail / Terminal Craft chips lit at Tense (%d)" % [t, lit])

		# Timetable: six Evening 2 marks.
		var tt := phone.find_child("PhoneTimetable", true, false)
		_expect(tt != null, "%s timetable row" % t)
		if tt != null:
			var marks: Array[String] = []
			for text in _label_texts(tt.get_child(1)):
				marks.append(text)
			_expect(marks == ["21:00", "21:15", "21:30", "22:00", "23:30", "24:00"], "%s 6 Evening 2 windows %s" % [t, marks])

		# Contacts: Lira, Ban, Sato with loaded portraits; Ban's carryover on his card.
		var contacts := phone.find_child("PhoneContacts", true, false)
		_expect(contacts != null and contacts.get_child_count() == 3, "%s 3 contacts" % t)
		if contacts != null:
			var textures := contacts.find_children("*", "TextureRect", true, false)
			var loaded := textures.size() == 3
			for rect in textures:
				loaded = loaded and (rect as TextureRect).texture != null
			_expect(loaded, "%s 3 contact portraits loaded (Sato incl.)" % t)
			_expect(textures.size() == 3 and (textures[2] as TextureRect).texture != null \
				and (textures[2] as TextureRect).texture.resource_path == PORTRAIT, "%s Sato card uses contact_auditor.png" % t)
			var names := _label_texts(contacts)
			var ban_state := store.t("e2.contact.ban.gone_traced" if not state.is_ban_present() else "e2.contact.ban.traced")
			_expect(names.has(store.get_label(C.ID_AUDITOR)) and names.has(ban_state),
				"%s Sato named, Ban's traced carryover on his card (%s)" % [t, names])

		# Log rows and no overlaps between Phone sections.
		var log_list := phone.find_child("PhoneLog", true, false)
		_expect(log_list != null and log_list.get_child_count() == CornerHud.PHONE_LOG_ROWS_E2, "%s newest 3 log rows" % t)
		if log_list != null:
			var log_lines: Array[int] = []
			var log_texts: Array[String] = []
			for box in log_list.get_children():
				var text_label := box.get_child(-1) as Label
				log_lines.append(text_label.get_line_count())
				log_texts.append(text_label.text)
			var expected_logs: Array[String] = []
			for key in WORST_LOG_KEYS:
				expected_logs.append(store.t(key))
			_expect(log_texts == expected_logs, "%s log shows the newest rows in order" % t)
			if lang == "uk":
				_expect(log_lines == [2, 2, 2], "%s worst case: three two-line UK log rows %s" % [t, log_lines])
			_metrics["phone_log_lines_%dx%d_%s" % [size.x, size.y, lang]] = log_lines
		var body := (phone.get_child(1) as PanelContainer).get_child(0) as VBoxContainer
		var prev_end := -INF
		var stacked := true
		for child in body.get_children():
			var cr := (child as Control).get_global_rect()
			if cr.position.y + 0.5 < prev_end:
				stacked = false
			prev_end = cr.end.y
			if not r.encloses(cr):
				stacked = false
		_expect(stacked, "%s sections stack inside the card with zero overlap" % t)
		var clipped: Array[String] = []
		for l in _labels(phone):
			if not r.grow(0.5).encloses(l.get_global_rect()):
				clipped.append(l.text)
		_expect(clipped.is_empty(), "%s zero labels outside the card %s" % [t, clipped])

		var title := phone.find_child("PhoneTitle", true, false) as Label
		_expect(title != null and title.text == store.t("e2.phone.case_title") \
			and title.get_theme_font("font").get_string_size(title.text, HORIZONTAL_ALIGNMENT_LEFT, -1, title.get_theme_font_size("font_size")).x <= title.size.x + 0.5,
			"%s case title shows in full (no ellipsis)" % t)
		var pill := phone.find_child("PhoneTierPill", true, false)
		_expect(pill != null and _label_texts(pill) == [store.t("hud.tier.tense")], "%s tier pill says Tense, no digits" % t)
		_audit_glyphs(phone, "%s phone" % t, PARANOIA_PROBE)
		_audit_copy(phone, "%s phone" % t)
		_metrics["phone_%dx%d_%s" % [size.x, size.y, lang]] = {"px": r.size.y, "units": snappedf(units, 0.1)}
		print("-- %s Phone %s · %.1f u tall (%.0f px)" % [t, r, units, r.size.y])
		await _check_timetable_captions(ctx, t)
		_key(KEY_J)
		await _frames(2)
		await _free_hud(ctx)
	_metrics["phone_worst_units_%dx%d" % [size.x, size.y]] = snappedf(worst, 0.1)


## [?] -> [check] as the case moves, plus the dock badge count.
func _check_curiosity_markers() -> void:
	await _resize(Vector2i(1280, 720))
	var ctx := await _make_e2("uk")
	var hud := ctx["hud"] as CornerHud
	var state := ctx["state"] as EveningState
	var tag := "[curiosity]"
	var badge := func() -> String:
		return (hud.find_child("Dock_phone", true, false).find_children("*", "Label", true, false).back() as Label).text
	_expect(badge.call() == "0/3", "%s dock badge 0/3 (%s)" % [tag, badge.call()])
	hud.toggle_phone()
	await _frames(2)
	var markers := func() -> Array[String]:
		var out: Array[String] = []
		for row in hud.find_child("PhoneCuriosity", true, false).find_child("Rows", true, false).get_children():
			out.append(String(row.get_meta("marker", "")))
		return out
	_expect(markers.call() == ["[?]", "[?]", "[?]"], "%s fresh run: three [?] %s" % [tag, markers.call()])
	var glyphs := hud.find_child("PhoneCuriosity", true, false).find_children("Glyph", "Label", true, false)
	_expect(glyphs.size() == 3 and (glyphs[0] as Label).text == "?", "%s open rows draw ?" % tag)
	state.set_flag("has_prestamped_slip", true)
	state.state_changed.emit()
	await _frames(2)
	_expect(markers.call() == ["[✓]", "[?]", "[?]"], "%s slip -> Slot 2 signer [✓] %s" % [tag, markers.call()])
	state.set_flag("inspected_audit_ledger", true)
	state.set_flag("aud07_discovered", true)
	state.state_changed.emit()
	await _frames(2)
	_expect(markers.call() == ["[✓]", "[✓]", "[✓]"], "%s ledger + AUD-07 -> all [✓] %s" % [tag, markers.call()])
	hud.toggle_phone()
	await _frames(2)
	_expect(badge.call() == "3/3", "%s dock badge 3/3 (%s)" % [tag, badge.call()])
	_metrics["curiosity_markers"] = "[?][?][?] -> [✓][?][?] -> [✓][✓][✓], dock 0/3 -> 3/3"
	await _free_hud(ctx)
	print("-- curiosity: [?] -> [✓] per flag, dock badge counts resolved rows")


func _check_evening1_phone_unchanged() -> void:
	await _resize(Vector2i(1280, 720))
	var ctx := await _make_e1("uk")
	var hud := ctx["hud"] as CornerHud
	hud.toggle_phone()
	await _frames(2)
	var phone := hud.find_child("Phone", true, false)
	var tag := "[e1-phone]"
	_expect(String(phone.get_meta("layout", "")) == "clues", "%s Evening 1 keeps the clue layout" % tag)
	_expect(phone.find_child("PhoneClues", true, false) != null and phone.find_child("PhoneCuriosity", true, false) == null \
		and phone.find_child("AbilityGrid", true, false) == null, "%s clue strip + flowing chips, no Curiosity Map" % tag)
	var body := (phone.get_child(1) as PanelContainer).get_child(0) as VBoxContainer
	_expect(body.get_theme_constant("separation") == NoirTheme.px(hud.get_hud_unit(), 9.0), "%s 9 u rhythm unchanged" % tag)
	_expect(phone.find_children("Ability_*", "PanelContainer", true, false).size() == 5, "%s 5 Evening 1 abilities" % tag)
	await _free_hud(ctx)
	print("-- e1 phone: clue strip, 5 abilities, 9 u rhythm unchanged")


# --- 3. Case 02 Reconciliation ---------------------------------------------

func _cell_code(hud: CornerHud) -> String:
	var row := hud.get_reconciliation_panel().find_child("Feedback", true, false)
	return String(row.get_meta("code", "")) if row != null and row.has_meta("code") else ""


func _row_of(recon: ReconciliationStore, column: int, link: String) -> int:
	var entries := recon.column_entries(column)
	for i in entries.size():
		if String(entries[i]["link"]) == link:
			return i
	return -1


## Keyboard: move the terminal cursor to (column, row) and press Enter.
func _kbd_select(panel: ReconciliationPanel, column: int, row: int) -> void:
	var cur := panel.get_cursor()
	if cur.x != column:
		_key(KEY_RIGHT)
	var dy := row - cur.y
	for i in absi(dy):
		_key(KEY_DOWN if dy > 0 else KEY_UP)
	_key(KEY_ENTER)
	await _frames(1)


func _check_reconciliation() -> void:
	for lang in ["uk", "en"]:
		await _resize(Vector2i(1280, 720) if lang == "uk" else Vector2i(1920, 1080))
		var ctx := await _make_e2(lang)
		var hud := ctx["hud"] as CornerHud
		var state := ctx["state"] as EveningState
		var store := ctx["store"] as DialogueStore
		var tag := "[recon2 %s]" % lang
		state.enter_scene(C.SCENE_SAFEHOUSE)
		var vp := root.get_visible_rect().size

		# Locked: chrome from recon2.*, no rows.
		var r := hud.open_interaction(C.ID_SAFEHOUSE_RECONCILE)
		await _frames(2)
		var panel := hud.get_reconciliation_panel()
		_expect(r == C.InteractionResult.MODAL and hud.get_mode() == "reconciliation", "%s terminal opens" % tag)
		_expect(panel.get_case_id() == ReconciliationStore.CASE_02 and int(panel.get_meta("case_id", 0)) == 2, "%s Case 02 on the board" % tag)
		var texts := _label_texts(panel)
		_expect(texts.has(store.t("recon2.title").to_upper()) and texts.has(store.t("recon2.locked")), "%s locked board uses recon2 chrome" % tag)
		_expect(not texts.has(store.t("recon.title").to_upper()), "%s no Case 01 title" % tag)
		_key(KEY_ESCAPE)
		await _frames(2)

		# Unlocked without AUD-07: 4 + 4 rows, optional pair hidden.
		for flag in ["has_prestamped_slip", "inspected_crate_09", "inspected_audit_ledger"]:
			state.set_flag(flag, true)
		state.state_changed.emit()
		hud.open_interaction(C.ID_SAFEHOUSE_RECONCILE)
		await _frames(2)
		var recon := hud.get_reconciliation()
		texts = _label_texts(panel)
		_expect(texts.has(store.t("recon2.col_left").to_upper()) and texts.has(store.t("recon2.col_right").to_upper()), "%s recon2 column heads" % tag)
		_expect(texts.has(store.t("recon2.subtitle")) and texts.has(store.t("recon2.close")), "%s recon2 subtitle + close hint" % tag)
		_expect(panel.get_cell(0, 3) != null and panel.get_cell(0, 4) == null and panel.get_cell(1, 4) == null \
			and panel.find_child("OptionalGap", true, false) == null, "%s AUD-07 pair hidden until discovered" % tag)
		_expect(texts.has(store.t("recon2.left.rule")) and texts.has(store.t("recon2.right.prestamp")), "%s Case 02 rows rendered" % tag)

		# Keyboard: unrelated, then the gate-window decoy.
		await _kbd_select(panel, 0, 0)
		await _kbd_select(panel, 1, 0)
		_expect(_cell_code(hud) == ReconciliationStore.FB_UNRELATED and _label_texts(panel).has(store.t("recon2.fb.unrelated")),
			"%s [CHECK] unrelated with recon2 copy (%s)" % [tag, _cell_code(hud)])
		await _kbd_select(panel, 0, _row_of(recon, 0, "decoy_gate_window"))
		await _kbd_select(panel, 1, _row_of(recon, 1, "decoy_gate_window"))
		_expect(_cell_code(hud) == ReconciliationStore.FB_MATCH_DECOY and _label_texts(panel).has(store.t("recon2.fb.match_decoy")),
			"%s [CHECK] decoy agrees (%s)" % [tag, _cell_code(hud)])
		# Disabled expose shows the Case 02 hint.
		_click(panel.get_expose_button())
		await _frames(2)
		_expect(_cell_code(hud) == "hint" and _label_texts(panel).has(store.t("recon2.hint_expose")), "%s disabled expose -> recon2 hint" % tag)
		# Mouse: pair 1 (rule vs pre-stamp).
		_click(panel.get_cell(0, _row_of(recon, 0, "paired_1")))
		await _frames(2)
		_click(panel.get_cell(1, _row_of(recon, 1, "paired_1")))
		await _frames(2)
		_expect(_cell_code(hud) == ReconciliationStore.FB_PAIRED_1 and recon.matched_count() == 1, "%s mouse pairs rule vs pre-stamp (%s)" % [tag, _cell_code(hud)])
		var counter := panel.find_child("Counter", true, false) as Label
		_expect(counter != null and counter.text == store.t("recon2.counter", {"n": 1}), "%s counter 1/2 from recon2" % tag)
		_expect(bool(panel.get_cell(0, _row_of(recon, 0, "paired_1")).get_meta("paired", false)), "%s paired cells marked" % tag)

		# AUD-07 discovered: the fifth row pair appears, apart from the four.
		state.set_flag("aud07_discovered", true)
		state.state_changed.emit()
		await _frames(2)
		_expect(panel.get_cell(0, 4) != null and panel.get_cell(1, 4) != null and panel.find_children("OptionalGap", "", true, false).size() == 2,
			"%s AUD-07 pair shows with its gap" % tag)
		_expect(bool(panel.get_cell(0, 4).get_meta("optional", false)), "%s AUD-07 row flagged optional" % tag)
		_expect(_label_texts(panel).has(store.t("recon2.left.hero_registry")) and _label_texts(panel).has(store.t("recon2.right.aud07")), "%s AUD-07 copy" % tag)
		# Keyboard: pair 2 (manifest vs contents), then AUD-07 by keyboard.
		await _kbd_select(panel, 0, _row_of(recon, 0, "paired_2"))
		await _kbd_select(panel, 1, _row_of(recon, 1, "paired_2"))
		_expect(_cell_code(hud) == ReconciliationStore.FB_PAIRED_2 and recon.matched_count() == 2, "%s keyboard pairs manifest vs contents (%s)" % [tag, _cell_code(hud)])
		await _kbd_select(panel, 0, 4)
		await _kbd_select(panel, 1, 4)
		_expect(_cell_code(hud) == ReconciliationStore.FB_PAIRED_AUD07 and recon.is_paired(ReconciliationStore.FB_PAIRED_AUD07),
			"%s keyboard links AUD-07 (%s)" % [tag, _cell_code(hud)])
		_expect(_label_texts(panel).has(store.t("recon2.fb.paired_aud07")) and recon.matched_count() == 2, "%s AUD-07 feedback, still 2/2" % tag)
		var pr := (panel.get_child(1) as Control).get_global_rect()
		_expect(Rect2(Vector2.ZERO, vp).encloses(pr), "%s terminal fits %s (%s)" % [tag, vp, pr])
		_audit_glyphs(panel, "%s terminal" % tag)
		_audit_copy(panel, "%s terminal" % tag)
		_metrics["recon2_%s_px" % lang] = [pr.size.x, pr.size.y]
		# Esc: first clears a selection, second closes.
		await _kbd_select(panel, 0, _row_of(recon, 0, "decoy_gate_window"))
		_key(KEY_ESCAPE)
		await _frames(1)
		_expect(hud.get_mode() == "reconciliation" and recon.selected_column < 0, "%s first Esc clears the selection" % tag)
		# Expose by keyboard: Down past the last row reaches the button.
		for i in 6:
			_key(KEY_DOWN)
		_key(KEY_ENTER)
		await _frames(3)
		_expect(state.active_ending == C.ENDING_SUCCESS and state.success_path() == "paperwork_exposure", "%s expose -> Success · Paperwork Exposure" % tag)
		_expect(hud.get_mode() == "ending", "%s ending card replaces the terminal" % tag)
		var card := hud.get_ending_panel()
		_expect(card.find_child("Aud07Callout", true, false) != null, "%s AUD-07 callout on the card" % tag)
		_metrics["recon2_%s" % lang] = "locked(recon2), unrelated, decoy, hint, paired_1(mouse), aud07 row appears, paired_2(kbd), aud07(kbd), Esc, expose(kbd) -> success_paperwork"
		await _free_hud(ctx)
	print("-- recon2: Case 02 chrome, 2/2 + optional AUD-07, keyboard + mouse, expose -> Paperwork Exposure")


# --- 4. Evening 2 endings -----------------------------------------------------

func _drive_e2_ending(state: EveningState, ending: String) -> void:
	match ending:
		"success_refused":
			for flag in ["has_prestamped_slip", "inspected_crate_09"]:
				state.set_flag(flag, true)
			state.clock_minutes = 1350
			state.complete_sato_turn()
		"success_paperwork":
			for flag in ["has_prestamped_slip", "inspected_crate_09", "inspected_audit_ledger", "aud07_discovered"]:
				state.set_flag(flag, true)
			state.recon_pairs.append_array(["paired_1", "paired_2", ReconciliationStore.FB_PAIRED_AUD07])
			state.clock_minutes = 1395
			state.complete_reconciliation()
		"bittersweet":
			state.set_flag("has_prestamped_slip", true)
			state.clock_minutes = 1435
			state.spend(10)
		"midnight":
			state.set_flag("inspected_crate_09", true)
			state.clock_minutes = 1435
			state.spend(10)
		"capture":
			state.had_confrontation = true
			state.trigger_capture()
		"breakdown":
			state.add_paranoia(100)
			state.check_endings()


const E2_ENDINGS := {
	"success_refused": {"id": C.ENDING_SUCCESS, "title": "e2.ending.success_refused.title", "actions": ["new_game", "stay"], "aud07": false},
	"success_paperwork": {"id": C.ENDING_SUCCESS, "title": "e2.ending.success_paperwork.title", "actions": ["new_game", "stay"], "aud07": true},
	"bittersweet": {"id": C.ENDING_BITTERSWEET, "title": "e2.ending.bittersweet.title", "actions": ["restart", "new_game"], "aud07": false},
	"midnight": {"id": C.ENDING_MIDNIGHT, "title": "e2.ending.midnight.title", "actions": ["restart", "new_game"], "aud07": false},
	"capture": {"id": C.ENDING_CAPTURE, "title": "e2.ending.capture.title", "actions": ["restart", "new_game"], "aud07": false},
	"breakdown": {"id": C.ENDING_BREAKDOWN, "title": "e2.ending.breakdown.title", "actions": ["restart", "new_game"], "aud07": false},
}


func _check_endings() -> void:
	var heights := {}
	for lang in ["uk", "en"]:
		await _resize(Vector2i(1280, 720))
		for key: String in E2_ENDINGS:
			var spec: Dictionary = E2_ENDINGS[key]
			var ctx := await _make_e2(lang, {"ban_fate": "logged"})
			var hud := ctx["hud"] as CornerHud
			var state := ctx["state"] as EveningState
			var store := ctx["store"] as DialogueStore
			var tag := "[e2-ending %s %s]" % [key, lang]
			var signals: Array[String] = []
			hud.new_game_requested.connect(func() -> void: signals.append("new_game"))
			hud.stay_requested.connect(func() -> void: signals.append("stay"))
			hud.restart_requested.connect(func() -> void: signals.append("restart"))
			_drive_e2_ending(state, key)
			await _frames(3)
			var card := hud.get_ending_panel()
			_expect(state.active_ending == spec["id"], "%s state ending %s (%s)" % [tag, spec["id"], state.active_ending])
			_expect(hud.get_mode() == "ending" and card.visible, "%s card open" % tag)
			var title := card.find_child("Title", true, false) as Label
			_expect(title != null and title.text == store.t(String(spec["title"])), "%s title %s" % [tag, title.text if title else "?"])
			_expect(card.get_action_ids() == spec["actions"], "%s actions %s" % [tag, card.get_action_ids()])
			var view := card.get_view()
			_expect(int(view.get("evening_id", 0)) == C.EVENING_2, "%s Evening 2 view" % tag)
			var callout := card.find_child("Aud07Callout", true, false)
			_expect((callout != null) == bool(spec["aud07"]), "%s AUD-07 callout %s" % [tag, "shown" if spec["aud07"] else "absent"])
			if callout != null:
				_expect(_label_texts(callout).has(store.t("e2.ending.aud07.linked")), "%s callout carries the AUD-07 line" % tag)
			_expect(_label_texts(card).has(store.t("e2.fate.logged")), "%s Ban's carryover fate line" % tag)
			var cr := card.get_card().get_global_rect()
			_expect(Rect2(Vector2.ZERO, root.get_visible_rect().size).encloses(cr), "%s card fits 1280x720 (%s)" % [tag, cr])
			heights["%s_%s" % [key, lang]] = cr.size.y
			_audit_glyphs(card, tag)
			_audit_copy(card, tag)
			# Second action by key 2.
			_key(KEY_2)
			await _frames(2)
			_expect(signals == [String(spec["actions"][1])] and not hud.is_modal_open(), "%s key 2 -> %s %s" % [tag, spec["actions"][1], signals])
			# After the card (Success -> Stay walks the quarter) the Phone asks for nothing more.
			var done_key := "e2.status.done_success" if spec["id"] == C.ENDING_SUCCESS else "e2.status.done_other"
			hud.toggle_phone()
			await _frames(2)
			var phone_texts := _label_texts(hud.find_child("Phone", true, false))
			_expect(hud.get_mode() == "phone" and String(store.get_phone_snapshot()["status"]) == store.t(done_key)
				and phone_texts.has(store.t(done_key)) and not phone_texts.has(store.t("e2.status.ready")),
				"%s post-ending Phone status %s (%s)" % [tag, done_key, store.t(done_key)])
			await _free_hud(ctx)
	_metrics["e2_ending_card_px_720p"] = heights
	print("-- e2 endings: 6 cards (2 Success paths + 4) × 2 languages, AUD-07 callout, key actions")


func _expect_card_centered(panel: EndingPanel, tag: String) -> Array:
	var rect := panel.get_card().get_global_rect()
	var view := root.get_visible_rect().size
	var offset := rect.get_center() - view * 0.5
	_expect(rect.position.x > 1.0 and rect.position.y > 1.0 and absf(offset.x) <= 0.5 and absf(offset.y) <= 0.5,
		"%s card centred <= 0.5 px (pos %s, size %s, offset %s in %s)" % [tag, rect.position, rect.size, offset, view])
	return [snappedf(offset.x, 0.5), snappedf(offset.y, 0.5)]


func _check_ending_centering() -> void:
	var offsets := {}
	for size in RESOLUTIONS:
		await _resize(size)
		for key: String in ["success_paperwork", "capture"]:
			var ctx := await _make_e2("uk")
			_drive_e2_ending(ctx["state"] as EveningState, key)
			await _frames(3)
			var tag := "[e2-center %s %dx%d]" % [key, size.x, size.y]
			offsets[tag] = _expect_card_centered((ctx["hud"] as CornerHud).get_ending_panel(), tag)
			await _free_hud(ctx)
		var e1 := await _make_e1("uk", true)
		var e1_state := e1["state"] as EveningState
		e1_state.set_flag("has_clinic_receipt", true)
		e1_state.complete_reconciliation()
		await _frames(3)
		var tag1 := "[e1-campaign-center success %dx%d]" % [size.x, size.y]
		offsets[tag1] = _expect_card_centered((e1["hud"] as CornerHud).get_ending_panel(), tag1)
		await _free_hud(e1)
	_metrics["ending_card_center_offsets_px"] = offsets
	print("-- ending cards centred <= 0.5 px at %s: %s" % [RESOLUTIONS, offsets.values()])


# --- 5. Evening 1 Success -> Continue to Evening 2 ------------------------------

func _check_evening1_campaign_action() -> void:
	await _resize(Vector2i(1280, 720))
	for lang in ["uk", "en"]:
		for via in ["key", "mouse"]:
			var ctx := await _make_e1(lang, true)
			var hud := ctx["hud"] as CornerHud
			var state := ctx["state"] as EveningState
			var store := ctx["store"] as DialogueStore
			var tag := "[e1-campaign %s %s]" % [lang, via]
			var switched: Array[int] = []
			hud.evening_switch_requested.connect(func(id: int) -> void: switched.append(id))
			state.set_flag("has_clinic_receipt", true)
			state.complete_reconciliation()
			await _frames(3)
			var card := hud.get_ending_panel()
			_expect(card.get_action_ids() == ["new_game", "stay", "evening2"], "%s 3 actions %s" % [tag, card.get_action_ids()])
			var row := card.get_action_row(2)
			_expect(row != null and _label_texts(row).has(store.t("campaign.action.evening2")), "%s 3rd action reads %s" % [tag, store.t("campaign.action.evening2")])
			_expect(row != null and _label_texts(row).has("3"), "%s keycap 3" % tag)
			_audit_copy(card, tag)
			if via == "key":
				_key(KEY_3)
			else:
				_click(row)
			await _frames(3)
			_expect(switched == [C.EVENING_2] and not hud.is_modal_open(), "%s evening2 -> evening_switch_requested(2) %s" % [tag, switched])
			await _free_hud(ctx)
	var bare := await _make_e1("en", false)
	var bare_state := bare["state"] as EveningState
	bare_state.set_flag("has_clinic_receipt", true)
	bare_state.complete_reconciliation()
	await _frames(3)
	_expect((bare["hud"] as CornerHud).get_ending_panel().get_action_ids() == ["new_game", "stay"], "[e1-campaign] isolated Evening 1 keeps 2 actions")
	await _free_hud(bare)
	print("-- e1 campaign: Success offers Continue to Evening 2 (key 3 + mouse) -> evening_switch_requested(2)")


# --- 6. Pause evening switcher ------------------------------------------------------

func _check_pause_switcher() -> void:
	for size in [Vector2i(1280, 720), Vector2i(1920, 1080)]:
		await _resize(size)
		# Isolated Evening 1: no switcher (E1 regression contract).
		var bare := await _make_e1("uk", false)
		_key(KEY_ESCAPE)
		await _frames(2)
		_expect((bare["hud"] as CornerHud).find_child("Pause_evenings", true, false) == null, "[pause %dx%d] isolated Evening 1: no switcher" % [size.x, size.y])
		_key(KEY_ESCAPE)
		await _frames(1)
		await _free_hud(bare)

		for evening_id in [C.EVENING_1, C.EVENING_2]:
			for lang in ["uk", "en"]:
				var save := SaveStore.new(SAVE_PATH_E2 if evening_id == C.EVENING_2 else SAVE_PATH_E1, evening_id)
				var ctx: Dictionary
				if evening_id == C.EVENING_2:
					ctx = await _make_e2(lang, {}, save)
				else:
					ctx = await _make_e1(lang, true, save)
				var hud := ctx["hud"] as CornerHud
				var state := ctx["state"] as EveningState
				var store := ctx["store"] as DialogueStore
				save.start_new_game(state, store)
				state.clock_minutes = 1250
				save.mark_departure(state, store)
				save.autosave(state, store)
				var tag := "[pause E%d %s %dx%d]" % [evening_id, lang, size.x, size.y]
				var switched: Array[int] = []
				var run_signals: Array[String] = []
				hud.evening_switch_requested.connect(func(id: int) -> void: switched.append(id))
				hud.restart_requested.connect(func() -> void: run_signals.append("restart"))
				_key(KEY_ESCAPE)
				await _frames(3)
				var pause := hud.find_child("Pause", true, false) as Control
				var switcher := pause.find_child("Pause_evenings", true, false)
				_expect(hud.get_mode() == "pause" and switcher != null, "%s switcher present" % tag)
				if switcher == null:
					await _free_hud(ctx)
					continue
				var mine := pause.find_child("Pause_evening_%d" % evening_id, true, false) as Control
				var other_id := C.EVENING_2 if evening_id == C.EVENING_1 else C.EVENING_1
				var other := pause.find_child("Pause_evening_%d" % other_id, true, false) as Control
				_expect(mine != null and bool(mine.get_meta("active", false)) and mine.theme_type_variation == &"NoirSwitchActive", "%s current evening marked active" % tag)
				_expect(other != null and not bool(other.get_meta("active", true)), "%s other evening selectable" % tag)
				_expect(absf(mine.get_global_rect().position.y - other.get_global_rect().position.y) <= 0.5 \
					and not mine.get_global_rect().intersects(other.get_global_rect()), "%s buttons side by side, no overlap" % tag)
				var text_ok := true
				for button in [mine, other]:
					for l in _labels(button):
						text_ok = text_ok and l.get_minimum_size().x <= (button as Control).size.x
				_expect(text_ok, "%s switcher labels fit" % tag)
				for id in ["continue", "restart", "new_game"]:
					_expect(pause.find_child("Pause_%s" % id, true, false) != null, "%s %s row kept" % [tag, id])
				var slider_x: Array[float] = []
				for sl in pause.find_children("*", "HSlider", true, false):
					slider_x.append(((sl as Control).get_parent().get_child(0) as Control).get_global_rect().position.x)
				var restart_label := _labels(pause.find_child("Pause_restart", true, false))[0]
				_expect(slider_x.size() == 3 and absf(restart_label.get_global_rect().position.x - slider_x[0]) <= 0.5, "%s run rows still align with sliders" % tag)
				_expect(Rect2(Vector2.ZERO, root.get_visible_rect().size).encloses(pause.get_global_rect()), "%s pause fits" % tag)
				_audit_glyphs(pause, tag)
				_audit_copy(pause, tag)
				_metrics["pause_E%d_%s_%dx%d_px" % [evening_id, lang, size.x, size.y]] = pause.get_global_rect().size.y
				# Active button is inert.
				_click(mine)
				await _frames(2)
				_expect(switched.is_empty() and hud.get_mode() == "pause", "%s active evening click does nothing" % tag)
				_click(other)
				await _frames(3)
				_expect(switched == [other_id] and not hud.is_modal_open(), "%s other evening -> evening_switch_requested(%d) %s" % [tag, other_id, switched])
				_expect(run_signals.is_empty() and save.has_continue(), "%s switch never touches the run save" % tag)
				save.delete_file()
				await _free_hud(ctx)
	print("-- pause: Evening 1 / Evening 2 switcher (campaign or E2 only), active marked, other emits evening_switch_requested")


# --- 7. Hovered world tags (Evening 2 interactables) -------------------------------

func _check_world_tags() -> void:
	var summary := {}
	for lang in ["uk", "en"]:
		await _resize(Vector2i(1280, 720) if lang == "uk" else Vector2i(1920, 1080))
		var ctx := await _make_e2(lang, {"ban_fate": "traced", "cold_iron_copied": false})
		var hud := ctx["hud"] as CornerHud
		var state := ctx["state"] as EveningState
		var store := ctx["store"] as DialogueStore
		var mid := root.get_visible_rect().size * 0.5
		var tag := "[e2-tag %s]" % lang
		var minutes := func(n: int) -> String: return store.t("hud.cost_minutes", {"n": n})
		# Hovering asks the store for the meta and compares the rendered row.
		var hover := func(id: String) -> Dictionary:
			hud.update_world_tags(false, [], id, "", mid)
			await _frames(1)
			var row := hud.get_hovered_tag_cost_row()
			var texts := {} if row == null else _cost_row_texts(row)
			var meta := store.get_world_action_meta(id)
			var expect := {}
			if int(meta.get("time_cost_min", 0)) > 0:
				expect["Cost"] = minutes.call(int(meta["time_cost_min"]))
			if String(meta.get("stress_hint", "")) == "up":
				expect["Stress"] = store.t("hud.stress_up")
			if not String(meta.get("boundary_warning", "")).is_empty():
				expect["Warning"] = store.t("hud.warn.%s" % String(meta["boundary_warning"]).replace(":", ""))
			_expect(texts == expect, "%s %s row matches store meta (%s vs %s)" % [tag, id, texts, expect])
			if row != null:
				_audit_copy(row, "%s %s cost row" % [tag, id])
				_audit_glyphs(row, "%s %s" % [tag, id], PARANOIA_PROBE)
			return texts
		state.add_paranoia(PARANOIA_PROBE - state.paranoia)

		# Street, 21:05: Sato's terrace talk crosses 21:15 (amber 21:15 pill).
		state.clock_minutes = 1265
		var sato: Dictionary = await hover.call(C.ID_AUDITOR)
		_expect(sato.get("Cost", "") == minutes.call(15) and sato.get("Warning", "") == store.t("e2.hud.warn.2115"), "%s Sato terrace +15 · 21:15 pill (%s)" % [tag, sato])
		var pill := _hovered_pill(hud)
		_expect(pill != null and _pill_dot_color(pill) == NoirTheme.AMBER and _label_texts(pill).has(store.get_label(C.ID_AUDITOR)),
			"%s Sato tag is amber (a person) and named" % tag)
		state.clock_minutes = 1272
		var notice: Dictionary = await hover.call(C.ID_CLUE_NOTICE)
		_expect(notice.get("Cost", "") == minutes.call(5) and notice.get("Warning", "") == store.t("e2.hud.warn.2115"), "%s audit notice +5 · 21:15 pill (%s)" % [tag, notice])
		# 21:20: relief courier talk crosses 21:30.
		state.clock_minutes = 1280
		var courier: Dictionary = await hover.call(C.ID_RELIEF_COURIER)
		_expect(courier.get("Cost", "") == minutes.call(15) and courier.get("Warning", "") == store.t("hud.warn.2130"), "%s relief courier +15 · 21:30 pill (%s)" % [tag, courier])
		var gate_pill := store.t("hud.warn.2130")
		_expect(gate_pill == store.t("e2.hud.warn.2130") and gate_pill == ("Gate shift ends 21:30" if lang == "en" else "Зміна брами до 21:30")
			and gate_pill.length() <= 32 and not gate_pill.contains("Ban") and not gate_pill.contains("Бан"),
			"%s 21:30 pill is Evening 2's own gate copy, never Ban's (%s)" % [tag, gate_pill])
		pill = _hovered_pill(hud)
		_expect(pill != null and _pill_dot_color(pill) == NoirTheme.AMBER, "%s courier tag is amber" % tag)
		# 21:25: blind Audit Office entry (+15, +tension) crosses 21:30.
		state.clock_minutes = 1285
		var door: Dictionary = await hover.call(C.ID_DOOR_AUDIT_OFFICE)
		_expect(door.get("Cost", "") == minutes.call(15) and door.has("Stress") and door.get("Warning", "") == store.t("hud.warn.2130"), "%s blind audit door +15 · +tension · 21:30 (%s)" % [tag, door])
		# 21:10: the door is shut (opens 21:15): no cost row.
		state.clock_minutes = 1270
		var shut: Dictionary = await hover.call(C.ID_DOOR_AUDIT_OFFICE)
		_expect(shut.is_empty(), "%s audit door before 21:15 shows nothing (%s)" % [tag, shut])

		# Warehouse 21:55: Crate 09 without the copied prefix crosses 22:00.
		state.enter_scene(C.SCENE_WAREHOUSE, "hatch")
		state.clock_minutes = 1315
		var crate: Dictionary = await hover.call(C.ID_CRATE_09)
		_expect(crate.get("Cost", "") == minutes.call(10) and crate.get("Warning", "") == store.t("hud.warn.2200"), "%s Crate 09 +10 · 22:00 pill (%s)" % [tag, crate])

		# Audit Office 23:25: Stamp Safe (Tense +15) crosses 23:30; risky without the intercom.
		state.enter_scene(C.SCENE_AUDIT_OFFICE)
		state.clock_minutes = 1405
		var safe: Dictionary = await hover.call(C.ID_STAMP_SAFE)
		_expect(safe.get("Cost", "") == minutes.call(15) and safe.has("Stress") and safe.get("Warning", "") == store.t("e2.hud.warn.2330"),
			"%s Stamp Safe +15 · +tension · 23:30 pill (%s)" % [tag, safe])
		var ledger: Dictionary = await hover.call(C.ID_AUDIT_LEDGER)
		_expect(ledger.get("Cost", "") == minutes.call(15) and ledger.get("Warning", "") == store.t("e2.hud.warn.2330"), "%s Audit Ledger +15 · 23:30 (%s)" % [tag, ledger])
		state.clock_minutes = 1350
		var intercom: Dictionary = await hover.call(C.ID_AUDIT_INTERCOM)
		_expect(intercom.get("Cost", "") == minutes.call(5) and intercom.has("Stress") and not intercom.has("Warning"), "%s blind intercom +5 · +tension (%s)" % [tag, intercom])
		state.clock_minutes = 1350
		state.set_flag("has_prestamped_slip", true)
		state.set_flag("inspected_crate_09", true)
		var sato_office: Dictionary = await hover.call(C.ID_AUDITOR)
		_expect(sato_office.get("Cost", "") == minutes.call(15) and sato_office.has("Stress"),
			"%s Sato turn while Tense without Audit Trail: +15 · +tension (%s)" % [tag, sato_office])
		# 23:58: the street door always works, and warns about 24:00.
		state.clock_minutes = 1438
		var exit_row: Dictionary = await hover.call(C.ID_DOOR_AUDIT_TO_STREET)
		_expect(exit_row.get("Cost", "") == minutes.call(5) and exit_row.get("Warning", "") == store.t("e2.hud.warn.2400"), "%s audit exit +5 · 24:00 pill (%s)" % [tag, exit_row])
		# 23:35 after hours: "Street door · Exit +5 min", never "Inspect".
		state.clock_minutes = 1415
		await hover.call(C.ID_DOOR_AUDIT_TO_STREET)
		var exit_pill := _hovered_pill(hud)
		var exit_verb := "Exit" if lang == "en" else "Вийти"
		var exit_texts := [] if exit_pill == null else _label_texts(exit_pill)
		_expect(exit_pill != null and exit_texts.has(store.get_label(C.ID_DOOR_AUDIT_TO_STREET)) and exit_texts.has(exit_verb)
			and not exit_texts.has(store.get_verb("inspect")) and exit_texts.has(minutes.call(5)),
			"%s after-hours street door reads name · %s · +5 (%s)" % [tag, exit_verb, exit_texts])
		summary[lang] = {"sato_2105": sato, "courier_2120": courier, "crate_2155": crate, "safe_2325": safe, "exit_2358": exit_row}
		await _free_hud(ctx)
	_metrics["world_tags"] = summary
	print("-- e2 world tags: 9 interactables, cost + tension + amber 21:15/21:30/22:00/23:30/24:00 pills")


func _hovered_pill(hud: CornerHud) -> PanelContainer:
	for pill in hud.find_child("WorldTags", true, false).get_children():
		if (pill as Control).visible and (pill as Control).theme_type_variation == &"NoirPillHover":
			return pill as PanelContainer
	return null


func _pill_dot_color(pill: PanelContainer) -> Color:
	var dot := pill.get_child(0).get_child(0) as Panel
	var sb := dot.get_theme_stylebox("panel") as StyleBoxFlat
	return sb.bg_color if sb != null else Color.BLACK


# --- 8. Audio stems + audit_office profile ----------------------------------------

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


func _check_audio_routing() -> void:
	var audio := CornerAudio.new()
	audio.name = "CornerAudioE2"
	root.add_child(audio)
	var hero := Node3D.new()
	root.add_child(hero)
	audio.setup({"cafe": Vector3(-4.0, 0.8, 6.0), "cooler": Vector3(3.0, 1.0, -2.0), "hero": hero})
	await _frames(2)
	_expect(audio.get_load_errors().is_empty(), "audio: 0 load errors %s" % [audio.get_load_errors()])
	_expect(audio.get_loaded_stem_names().size() == 12, "audio: E0 core set stays 12")
	_expect(audio.get_loaded_evening_stem_names() == ["breaker_trip", "paranoia_pulse", "safehouse_rain", "shutter_close", "warehouse_chiller"], "audio: E1 set stays 5")
	_expect(audio.get_loaded_audit_stem_names() == ["audit_office_hum", "intercom_chime", "stamp_click"], "audio: 3 E2 stems loaded %s" % [audio.get_loaded_audit_stem_names()])
	_expect(CornerAudio.PROFILES.has("audit_office") and CornerAudio.PROFILE_AUDIT_OFFICE == C.SCENE_AUDIT_OFFICE, "audio: audit_office profile id = scene id")
	_expect(audio.get_bed_target_db("audit_hum") <= CornerAudio.SILENT_DB, "audio: office hum silent on the street")
	_expect(not audio.play_intercom_chime(), "audio: no intercom outside the office")
	audio.set_umbrella_open(true, false)

	audio.set_scene_profile("audit_office")
	await _frames(2)
	_expect(audio.get_scene_profile() == "audit_office", "audio: audit_office profile mounted")
	_expect(not audio.is_umbrella_open(), "audio: umbrella folds in the office")
	_expect(audio.get_bed_target_db("audit_hum") == CornerAudio.AUDIT_HUM_DB and audio.is_bed_playing("audit_hum"), "audio: fluorescent hum plays")
	for bed in ["rain_street", "cafe", "chiller", "safehouse_rain", "rain_umbrella"]:
		var floor_db := CornerAudio.UMBRELLA_CLOSED_DB if bed == "rain_umbrella" else CornerAudio.SILENT_DB
		_expect(audio.get_bed_target_db(bed) <= floor_db, "audio: %s silent in the office (%.1f)" % [bed, audio.get_bed_target_db(bed)])
	_expect(audio.play_intercom_chime() and audio.get_last_cue() == "intercom_chime", "audio: intercom chime in the office")
	audio.play_stamp_click()
	_expect(audio.get_last_cue() == "stamp_click", "audio: brass stamp cue")

	# Clock-bound cues still land from the office.
	var state := EveningState.new()
	state.configure_evening(C.EVENING_2)
	audio.bind_state(state)
	state.clock_minutes = 1315
	state.spend(10)
	await _frames(1)
	_expect(audio.get_last_cue() == "shutter_close" and audio.is_curfew_audio(), "audio: 22:00 shutter heard (muffled) from the office")
	var plays := audio.get_train_play_count()
	state.clock_minutes = 1405
	state.spend(5)
	await create_timer(CornerAudio.TRAIN_DELAY_SECONDS + 0.2).timeout
	var train := audio.get_node("TrainDistant") as AudioStreamPlayer
	_expect(audio.get_train_play_count() == plays + 1 and is_equal_approx(train.volume_db, CornerAudio.TRAIN_INDOOR_DB), "audio: 23:30 train once, indoor level")

	audio.set_scene_profile("street")
	await _frames(2)
	_expect(audio.get_bed_target_db("audit_hum") <= CornerAudio.SILENT_DB and audio.get_bed_target_db("rain_street") > CornerAudio.SILENT_DB, "audio: back on the street")
	audio.set_scene_profile("audit_office")
	await _frames(1)
	audio.reset_evening()
	_expect(audio.get_scene_profile() == "street" and audio.get_bed_target_db("audit_hum") <= CornerAudio.SILENT_DB, "audio: reset_evening returns to the street")
	audio.unbind_state()
	await create_timer(CornerAudio.FADE_SECONDS + 0.2).timeout
	_expect(not audio.is_bed_playing("audit_hum"), "audio: hum stops after its fade")
	_metrics["audio_routing"] = "audit_office hum on/off, street beds silent in office, intercom + stamp cues, muffled 22:00 shutter, indoor 23:30 train, reset"
	audio.queue_free()
	hero.queue_free()
	await _frames(2)
	print("-- audio: street -> audit_office -> street, intercom + stamp cues, shutter/train from the office")


func _write_metrics() -> void:
	var dir := ProjectSettings.globalize_path("res://").path_join("../output/e2-4")
	DirAccess.make_dir_recursive_absolute(dir)
	var file := FileAccess.open(dir.path_join("checks.json"), FileAccess.WRITE)
	if file == null:
		return
	file.store_string(JSON.stringify(_metrics, "\t") + "\n")
	file.close()
