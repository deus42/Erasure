class_name CornerHud
extends CanvasLayer
## Editorial Neo-Noir HUD for the E0 corner.
##
## Exploration shows only a top-left status chip and a 42 px bottom dock.
## Dialogue/inspection, Phone (J) and Pause (Esc) are single blocks: no tabs,
## drawers, accordions or scrollbars. Layout is authored in 1920×1080 units
## and multiplied by `_u`, so text is rasterised at its final size.
##
## Input: with `handle_input` on, the HUD owns TAB, J, 1, M, Esc and the
## dialogue keys (1–4, Up/Down, Enter/Space). Callers should not bind them too.

signal modal_state_changed(is_open: bool)
signal highlight_toggled(active: bool)
signal umbrella_requested()
signal interaction_closed(interact_id: String)
signal clue_inspected(interact_id: String)
signal language_changed(lang: String)

const BASE_SIZE := Vector2(1920.0, 1080.0)
const STATUS_MARGIN := 24.0
const DOCK_HEIGHT := 42.0
const DOCK_BOTTOM := 20.0
const DIALOGUE_WIDTH := 760.0
const DIALOGUE_BOTTOM := 28.0
const PORTRAIT_SIZE := 116.0
const PHONE_WIDTH := 520.0
const PAUSE_WIDTH := 400.0
const TOAST_GAP := 12.0
const TAG_LIFT := 14.0
const TAG_GAP := 6.0
const TAG_EDGE := 12.0
const TOAST_HOLD := 2.4
const OPTION_HANG := 8.0
const PIP_EDGE := 18.0
const PIP_GAP := 6.0

const MODE_NONE := ""
const MODE_DIALOGUE := "dialogue"
const MODE_PHONE := "phone"
const MODE_PAUSE := "pause"

@export var handle_input := true

var _store: DialogueStore
var _audio: CornerAudio
var _root: Control
var _u := 1.0
var _viewport_size := Vector2.ZERO

var _mode := MODE_NONE
var _current_id := ""
var _current_view: Dictionary = {}
var _focus_choice := -1
var _highlight := false
var _umbrella := false
var _was_case_ready := false
# Queue entries are specs, not text: {"key": copy key, "arg": label id} or
# {"raw": text} for external show_toast(). They are translated on display.
var _toast_queue: Array[Dictionary] = []
var _toast_current: Dictionary = {}
var _toast_busy := false
var _tag_payload: Dictionary = {}
var _textures: Dictionary = {}

# Nodes rebuilt on resize
var _status_chip: PanelContainer
var _status_time: Label
var _dock: PanelContainer
var _dock_labels: Dictionary = {}
var _dock_items: Dictionary = {}
var _dock_keycaps: Dictionary = {}
var _phone_count: Label
var _phone_count_box: PanelContainer
var _umbrella_dot: Panel
var _lang_uk: Label
var _lang_en: Label
var _tags_layer: Control
var _tag_pool: Array[PanelContainer] = []
var _pip_pool: Array[PanelContainer] = []
var _dim: ColorRect
var _dialogue: PanelContainer
var _dlg_frame: PanelContainer
var _dlg_portrait: TextureRect
var _dlg_eyebrow: Label
var _dlg_speaker: Label
var _dlg_gesture: Label
var _dlg_hairline: Color = NoirTheme.AMBER_HAIRLINE
var _dlg_lines: VBoxContainer
var _dlg_choices: VBoxContainer
var _choice_rows: Array[PanelContainer] = []
var _phone: VBoxContainer
var _phone_body: VBoxContainer
var _pause: PanelContainer
var _pause_body: VBoxContainer
var _toast: PanelContainer
var _toast_label: Label
var _toast_tween: Tween


func _exit_tree() -> void:
	NoirTheme.clear_cache()


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_root = get_node("Root") as Control
	get_viewport().size_changed.connect(_on_viewport_resized)
	_on_viewport_resized()


# --- Public contract -----------------------------------------------------

func setup(store: DialogueStore, audio: CornerAudio) -> void:
	if _store != null and _store.state_changed.is_connected(_on_store_state_changed):
		_store.state_changed.disconnect(_on_store_state_changed)
		_store.clue_discovered.disconnect(_on_store_clue_discovered)
		_store.language_changed.disconnect(_on_store_language_changed)
	_store = store
	_audio = audio
	if _store != null:
		_store.state_changed.connect(_on_store_state_changed)
		_store.clue_discovered.connect(_on_store_clue_discovered)
		_store.language_changed.connect(_on_store_language_changed)
		_was_case_ready = _store.case_ready
	if _audio != null:
		_umbrella = _audio.is_umbrella_open()
	if _root != null:
		_rebuild()


func open_interaction(interact_id: String) -> void:
	if _store == null or _root == null:
		return
	if _mode != MODE_NONE and _mode != MODE_DIALOGUE:
		_set_mode(MODE_NONE)
	var view := _store.begin_interaction(interact_id)
	if view.is_empty():
		return
	_current_id = interact_id
	_render_dialogue(view)
	_set_mode(MODE_DIALOGUE)


func close_modals() -> void:
	if _mode == MODE_NONE:
		return
	var closed_id := _current_id if _mode == MODE_DIALOGUE else ""
	_current_id = ""
	_current_view = {}
	_set_mode(MODE_NONE)
	if not closed_id.is_empty():
		interaction_closed.emit(closed_id)


func toggle_phone() -> void:
	if _mode == MODE_PHONE:
		close_modals()
		return
	if _mode != MODE_NONE or _store == null:
		return
	_render_phone()
	_set_mode(MODE_PHONE)


func toggle_pause() -> void:
	if _mode == MODE_PAUSE:
		close_modals()
		return
	if _mode != MODE_NONE:
		close_modals()
		return
	_render_pause()
	_set_mode(MODE_PAUSE)


## `targets`: [{ "id", "kind" ("talk"/"inspect"), "screen_pos": Vector2,
## optional "on_screen": bool }]. Positions are viewport pixels.
func update_world_tags(highlight_active: bool, targets: Array[Dictionary], hovered_id: String, hovered_kind: String, hovered_pos: Vector2) -> void:
	_tag_payload = {
		"highlight": highlight_active,
		"targets": targets,
		"hovered_id": hovered_id,
		"hovered_kind": hovered_kind,
		"hovered_pos": hovered_pos,
	}
	if highlight_active != _highlight:
		_highlight = highlight_active
		_refresh_dock()
	_layout_tags()


func set_umbrella_state(is_open: bool) -> void:
	_umbrella = is_open
	if _audio != null:
		_audio.set_umbrella_open(is_open)
	_refresh_dock()


func show_toast(message: String) -> void:
	if message.strip_edges().is_empty():
		return
	_toast_queue.append({"raw": message})
	_pump_toasts.call_deferred()


func show_toast_key(key: String, arg_id: String = "") -> void:
	if key.strip_edges().is_empty():
		return
	_toast_queue.append({"key": key, "arg": arg_id})
	_pump_toasts.call_deferred()


func _toast_text(entry: Dictionary) -> String:
	if entry.has("raw") or _store == null:
		return String(entry.get("raw", ""))
	var text := _store.t(String(entry.get("key", "")))
	var arg := String(entry.get("arg", ""))
	if not arg.is_empty():
		text = text % _store.get_label(arg)
	return text


func is_modal_open() -> bool:
	return _mode != MODE_NONE


## Diagnostics for headless checks.
func get_mode() -> String:
	return _mode


func get_hud_unit() -> float:
	return _u


func get_visible_tag_count() -> int:
	var count := 0
	for pill in _tag_pool:
		if pill.visible:
			count += 1
	return count


func get_visible_tag_rects() -> Array[Rect2]:
	var rects: Array[Rect2] = []
	for pill in _tag_pool:
		if pill.visible:
			rects.append(Rect2(pill.position, pill.size))
	return rects


func get_visible_edge_pip_rects() -> Array[Rect2]:
	var rects: Array[Rect2] = []
	for pip in _pip_pool:
		if pip.visible:
			rects.append(Rect2(pip.position, pip.size))
	return rects


func get_font_roles_in_use() -> Array[String]:
	return ["serif", "serif_bold", "sans", "sans_medium", "mono", "mono_medium"]


# --- Input ---------------------------------------------------------------

func _unhandled_input(event: InputEvent) -> void:
	if not handle_input or _store == null:
		return
	var key := event as InputEventKey
	if key == null or not key.pressed or key.echo:
		return
	var code := key.physical_keycode if key.physical_keycode != KEY_NONE else key.keycode
	if _handle_key(code):
		get_viewport().set_input_as_handled()


func _handle_key(code: Key) -> bool:
	match _mode:
		MODE_DIALOGUE:
			match code:
				KEY_1, KEY_2, KEY_3, KEY_4:
					_pick_choice(int(code) - int(KEY_1))
				KEY_KP_1, KEY_KP_2, KEY_KP_3, KEY_KP_4:
					_pick_choice(int(code) - int(KEY_KP_1))
				KEY_ENTER, KEY_KP_ENTER, KEY_SPACE:
					_pick_choice(maxi(_focus_choice, _first_open_choice()))
				KEY_UP, KEY_W:
					_move_focus(-1)
				KEY_DOWN, KEY_S:
					_move_focus(1)
				KEY_ESCAPE:
					close_modals()
				KEY_M:
					_toggle_mute()
				_:
					return false
			return true
		MODE_PHONE:
			match code:
				KEY_J, KEY_ESCAPE:
					toggle_phone()
				KEY_M:
					_toggle_mute()
				_:
					return false
			return true
		MODE_PAUSE:
			match code:
				KEY_ESCAPE:
					toggle_pause()
				KEY_M:
					_toggle_mute()
				_:
					return false
			return true
		_:
			match code:
				KEY_TAB:
					_tick()
					_toggle_highlight()
				KEY_J:
					_tick()
					toggle_phone()
				KEY_1:
					umbrella_requested.emit()
				KEY_ESCAPE:
					_tick()
					toggle_pause()
				KEY_M:
					_toggle_mute()
				_:
					return false
			return true


func _toggle_highlight() -> void:
	_highlight = not _highlight
	_refresh_dock()
	highlight_toggled.emit(_highlight)


func _toggle_language() -> void:
	if _store != null:
		_store.toggle_language()


func _toggle_mute() -> void:
	if _audio == null:
		return
	var muted := _audio.toggle_mute()
	if _mode == MODE_PAUSE:
		_render_pause()
	elif _store != null:
		show_toast_key("toast.muted" if muted else "toast.unmuted")


func _tick() -> void:
	if _audio != null:
		_audio.play_ui_tick()


# --- Store events --------------------------------------------------------

func _on_store_state_changed() -> void:
	if _store.case_ready and not _was_case_ready:
		_was_case_ready = true
		if _audio != null:
			_audio.play_chime()
		show_toast_key("toast.case_ready")
	_refresh_status()
	_refresh_dock()
	if _mode == MODE_PHONE:
		_render_phone()


func _on_store_clue_discovered(clue_id: String) -> void:
	if _audio != null:
		_audio.play_clue_sfx()
	show_toast_key("toast.clue", clue_id)
	clue_inspected.emit(clue_id)


func _on_store_language_changed(lang: String) -> void:
	_refresh_all()
	if _toast_busy and _toast_label != null:
		_toast_label.text = _toast_text(_toast_current)
		_repin(_toast)
	language_changed.emit(lang)


# --- Build ---------------------------------------------------------------

func _on_viewport_resized() -> void:
	var size := get_viewport().get_visible_rect().size
	if size == _viewport_size:
		return
	_viewport_size = size
	_u = minf(size.x / BASE_SIZE.x, size.y / BASE_SIZE.y)
	_rebuild()


func _px(value: float) -> int:
	return NoirTheme.px(_u, value)


func _rebuild() -> void:
	if _root == null:
		return
	for child in _root.get_children():
		_root.remove_child(child)
		child.free()
	_tag_pool.clear()
	_pip_pool.clear()
	_choice_rows.clear()
	_dock_labels.clear()
	_dock_items.clear()
	_dock_keycaps.clear()
	if _toast_tween != null and _toast_tween.is_valid():
		_toast_tween.kill()
	if _toast_busy:
		# The visible toast was already popped: requeue it so a resize never drops it.
		_toast_queue.push_front(_toast_current)
	_toast_busy = false
	_toast_current = {}
	_root.theme = NoirTheme.build(_u)

	_tags_layer = Control.new()
	_tags_layer.name = "WorldTags"
	_tags_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_tags_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.add_child(_tags_layer)

	_build_status()
	_build_dock()
	_build_toast()

	_dim = ColorRect.new()
	_dim.name = "Dim"
	_dim.color = NoirTheme.DIM
	_dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	_dim.mouse_filter = Control.MOUSE_FILTER_STOP
	_dim.gui_input.connect(_on_dim_input)
	_dim.visible = false
	_root.add_child(_dim)

	_build_dialogue()
	_build_phone()
	_build_pause()

	_apply_mode_visibility()
	_refresh_all()
	if _mode == MODE_DIALOGUE and not _current_view.is_empty():
		_render_dialogue(_current_view)
	_pump_toasts.call_deferred()


func _build_status() -> void:
	_status_chip = PanelContainer.new()
	_status_chip.name = "StatusChip"
	_status_chip.theme_type_variation = &"NoirChip"
	_status_chip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var row := _hbox(8)
	_status_chip.add_child(row)
	_status_time = _label("mono", 12, NoirTheme.TEXT_SOFT)
	row.add_child(_status_time)
	row.add_child(_label("mono", 12, NoirTheme.MUTED, "·"))
	var place := _label("sans_medium", 11, NoirTheme.TEXT_SOFT)
	place.add_theme_font_override("font", NoirTheme.tracked("sans_medium", 1))
	place.name = "Place"
	row.add_child(place)
	row.add_child(_label("mono", 12, NoirTheme.MUTED, "·"))
	row.add_child(_dot(NoirTheme.CRIMSON, 6))
	var untagged := _label("mono_medium", 11, NoirTheme.CRIMSON_TEXT)
	untagged.add_theme_font_override("font", NoirTheme.tracked("mono_medium", 1))
	untagged.name = "Untagged"
	row.add_child(untagged)
	_root.add_child(_status_chip)
	_pin(_status_chip, 0.0, 0.0, STATUS_MARGIN, STATUS_MARGIN, Control.GROW_DIRECTION_END, Control.GROW_DIRECTION_END)


func _build_dock() -> void:
	_dock = PanelContainer.new()
	_dock.name = "Dock"
	_dock.theme_type_variation = &"NoirDock"
	_dock.custom_minimum_size = Vector2(0, _px(DOCK_HEIGHT))
	var row := _hbox(0)
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	_dock.add_child(row)

	row.add_child(_dock_item("highlight", "TAB", _toggle_highlight))
	row.add_child(VSeparator.new())
	var phone := _dock_item("phone", "J", func() -> void: toggle_phone())
	_phone_count_box = PanelContainer.new()
	_phone_count_box.theme_type_variation = &"NoirTagUsed"
	_phone_count_box.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	_phone_count = _label("mono", 11, NoirTheme.MUTED)
	_phone_count_box.add_child(_phone_count)
	(phone.get_child(0) as HBoxContainer).add_child(_phone_count_box)
	row.add_child(phone)
	row.add_child(VSeparator.new())
	var umbrella := _dock_item("umbrella", "1", func() -> void: umbrella_requested.emit())
	_umbrella_dot = _dot(NoirTheme.LINE_STRONG, 6)
	(umbrella.get_child(0) as HBoxContainer).add_child(_umbrella_dot)
	row.add_child(umbrella)
	row.add_child(VSeparator.new())

	var lang := _clickable("lang", _toggle_language)
	var lang_row := _hbox(6)
	_lang_uk = _label("mono_medium", 12, NoirTheme.TEXT, "UK")
	_lang_en = _label("mono_medium", 12, NoirTheme.MUTED, "EN")
	lang_row.add_child(_lang_uk)
	lang_row.add_child(_label("mono", 12, NoirTheme.LINE_STRONG, "|"))
	lang_row.add_child(_lang_en)
	lang.add_child(lang_row)
	row.add_child(lang)
	row.add_child(VSeparator.new())
	row.add_child(_dock_item("menu", "ESC", func() -> void: toggle_pause()))

	_root.add_child(_dock)
	_pin(_dock, 0.5, 1.0, 0.0, -DOCK_BOTTOM, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_BEGIN)


func _dock_item(id: String, key: String, action: Callable) -> PanelContainer:
	var item := _clickable(id, action)
	var row := _hbox(8)
	var cap := _keycap(key)
	row.add_child(cap)
	var label := _label("sans", 13, NoirTheme.TEXT_SOFT)
	row.add_child(label)
	item.add_child(row)
	_dock_labels[id] = label
	_dock_keycaps[id] = cap
	return item


func _clickable(id: String, action: Callable) -> PanelContainer:
	var item := PanelContainer.new()
	item.name = "Dock_%s" % id
	item.theme_type_variation = &"NoirItem"
	item.mouse_filter = Control.MOUSE_FILTER_STOP
	item.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	item.custom_minimum_size = Vector2(0, _px(DOCK_HEIGHT) - 2)
	item.mouse_entered.connect(func() -> void: item.theme_type_variation = &"NoirItemHover")
	item.mouse_exited.connect(func() -> void: item.theme_type_variation = &"NoirItem")
	item.gui_input.connect(func(event: InputEvent) -> void:
		if _is_left_click(event):
			_tick()
			action.call()
			item.accept_event()
	)
	_dock_items[id] = item
	return item


func _build_toast() -> void:
	_toast = PanelContainer.new()
	_toast.name = "Toast"
	_toast.theme_type_variation = &"NoirToast"
	_toast.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var row := _hbox(8)
	row.add_child(_dot(NoirTheme.CYAN, 5))
	_toast_label = _label("sans", 13, NoirTheme.TEXT)
	row.add_child(_toast_label)
	_toast.add_child(row)
	_toast.visible = false
	_toast.modulate.a = 0.0
	_root.add_child(_toast)
	_pin(_toast, 0.5, 1.0, 0.0, -(DOCK_BOTTOM + DOCK_HEIGHT + TOAST_GAP), Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_BEGIN)


func _build_dialogue() -> void:
	_dialogue = PanelContainer.new()
	_dialogue.name = "Dialogue"
	_dialogue.theme_type_variation = &"NoirCard"
	_dialogue.custom_minimum_size = Vector2(_px(DIALOGUE_WIDTH), 0)
	_dialogue.mouse_filter = Control.MOUSE_FILTER_STOP
	_dialogue.draw.connect(_draw_dialogue_hairline)
	var row := _hbox(20)
	_dialogue.add_child(row)

	_dlg_frame = _frame(PORTRAIT_SIZE)
	_dlg_frame.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	_dlg_portrait = _dlg_frame.get_child(0) as TextureRect
	row.add_child(_dlg_frame)

	var col := _vbox(0)
	col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(col)
	_dlg_eyebrow = _label("mono_medium", 11, NoirTheme.AMBER)
	_dlg_eyebrow.add_theme_font_override("font", NoirTheme.tracked("mono_medium", 1))
	col.add_child(_dlg_eyebrow)
	col.add_child(_spacer(4))
	_dlg_speaker = _label("serif_bold", 22, NoirTheme.TEXT)
	col.add_child(_dlg_speaker)
	col.add_child(_spacer(8))
	_dlg_gesture = _label("serif", 15, NoirTheme.TEXT_SECONDARY)
	_wrap(_dlg_gesture)
	_dlg_gesture.add_theme_constant_override("line_spacing", _px(5))
	col.add_child(_dlg_gesture)
	_dlg_lines = _vbox(8)
	col.add_child(_dlg_lines)
	col.add_child(_spacer(14))
	col.add_child(HSeparator.new())
	col.add_child(_spacer(8))
	_dlg_choices = _vbox(2)
	col.add_child(_dlg_choices)

	_root.add_child(_dialogue)
	_pin(_dialogue, 0.5, 1.0, 0.0, -DIALOGUE_BOTTOM, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_BEGIN)


func _build_phone() -> void:
	_phone = _vbox(0)
	_phone.name = "Phone"
	_phone.custom_minimum_size = Vector2(_px(PHONE_WIDTH), 0)
	var cap := ColorRect.new()
	cap.color = NoirTheme.CYAN_LINE
	cap.custom_minimum_size = Vector2(0, _px(2))
	cap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_phone.add_child(cap)
	var card := PanelContainer.new()
	card.theme_type_variation = &"NoirCard"
	card.mouse_filter = Control.MOUSE_FILTER_STOP
	_phone.add_child(card)
	_phone_body = _vbox(12)
	card.add_child(_phone_body)
	_root.add_child(_phone)
	_pin(_phone, 0.5, 0.5, 0.0, 0.0, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_BOTH)


func _build_pause() -> void:
	_pause = PanelContainer.new()
	_pause.name = "Pause"
	_pause.theme_type_variation = &"NoirCard"
	_pause.custom_minimum_size = Vector2(_px(PAUSE_WIDTH), 0)
	_pause.mouse_filter = Control.MOUSE_FILTER_STOP
	_pause_body = _vbox(14)
	_pause.add_child(_pause_body)
	_root.add_child(_pause)
	_pin(_pause, 0.5, 0.5, 0.0, 0.0, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_BOTH)


# --- Refresh -------------------------------------------------------------

func _refresh_all() -> void:
	_refresh_status()
	_refresh_dock()
	if _mode == MODE_PHONE:
		_render_phone()
	elif _mode == MODE_PAUSE:
		_render_pause()
	_layout_tags()


func _refresh_status() -> void:
	if _status_chip == null or _store == null:
		return
	_status_time.text = _store.get_clock_text()
	(_status_chip.find_child("Place", true, false) as Label).text = _store.t("status.place")
	(_status_chip.find_child("Untagged", true, false) as Label).text = _store.t("status.untagged")
	_repin(_status_chip)


func _refresh_dock() -> void:
	if _dock == null or _store == null:
		return
	for id: String in ["highlight", "phone", "umbrella", "menu"]:
		(_dock_labels[id] as Label).text = _store.t("dock.%s" % id)
	var lit := _highlight
	var hl_label := _dock_labels["highlight"] as Label
	hl_label.add_theme_color_override("font_color", NoirTheme.AMBER if lit else NoirTheme.TEXT_SOFT)
	_set_keycap_lit(_dock_keycaps["highlight"] as PanelContainer, lit)

	var count := _store.discovered_clues.size()
	var total := DialogueStore.CLUE_IDS.size()
	_phone_count.text = "%d/%d" % [count, total]
	_phone_count.add_theme_color_override("font_color", NoirTheme.CYAN if count > 0 else NoirTheme.MUTED)
	_phone_count_box.theme_type_variation = &"NoirTagClue" if count > 0 else &"NoirTagUsed"

	_set_dot_color(_umbrella_dot, NoirTheme.AMBER if _umbrella else NoirTheme.LINE_STRONG)
	var umbrella_label := _dock_labels["umbrella"] as Label
	umbrella_label.add_theme_color_override("font_color", NoirTheme.TEXT if _umbrella else NoirTheme.TEXT_SOFT)

	var uk := _store.lang == "uk"
	_lang_uk.add_theme_color_override("font_color", NoirTheme.TEXT if uk else NoirTheme.MUTED)
	_lang_en.add_theme_color_override("font_color", NoirTheme.MUTED if uk else NoirTheme.TEXT)
	_repin(_dock)


func _set_mode(mode: String) -> void:
	var was_open := _mode != MODE_NONE
	_mode = mode
	var now_open := _mode != MODE_NONE
	if _mode != MODE_DIALOGUE:
		_focus_choice = -1
	_apply_mode_visibility()
	if _audio != null:
		_audio.set_overlay_ducking(now_open)
	_layout_tags()
	if was_open != now_open:
		modal_state_changed.emit(now_open)
	if not now_open:
		_pump_toasts()


func _apply_mode_visibility() -> void:
	if _dock == null:
		return
	var open := _mode != MODE_NONE
	_status_chip.visible = not open
	_dock.visible = not open
	_tags_layer.visible = not open
	_dim.visible = _mode == MODE_PHONE or _mode == MODE_PAUSE
	_dialogue.visible = _mode == MODE_DIALOGUE
	_phone.visible = _mode == MODE_PHONE
	_pause.visible = _mode == MODE_PAUSE
	if open and _toast_busy:
		# A modal interrupts the toast: put it back at the front of the queue.
		if _toast_tween != null and _toast_tween.is_valid():
			_toast_tween.kill()
		_toast_queue.push_front(_toast_current)
		_toast_busy = false
		_toast_current = {}
		_toast.visible = false


func _on_dim_input(event: InputEvent) -> void:
	if _is_left_click(event):
		_tick()
		close_modals()


# --- Dialogue ------------------------------------------------------------

func _render_dialogue(view: Dictionary) -> void:
	_current_view = view
	var is_clue := String(view.get("kind", "talk")) == "inspect"
	var accent := NoirTheme.CYAN if is_clue else NoirTheme.AMBER
	_dlg_eyebrow.text = String(view.get("role", "")).to_upper()
	_dlg_eyebrow.add_theme_color_override("font_color", accent)
	_dlg_hairline = NoirTheme.CYAN_HAIRLINE if is_clue else NoirTheme.AMBER_HAIRLINE
	_dialogue.queue_redraw()
	_dlg_speaker.text = String(view.get("speaker", ""))
	var portrait_path := String(view.get("portrait_path", ""))
	_dlg_frame.visible = not portrait_path.is_empty()
	_dlg_portrait.texture = _texture(portrait_path)
	var gesture := String(view.get("gesture", ""))
	_dlg_gesture.text = gesture
	_dlg_gesture.visible = not gesture.is_empty()

	_clear(_dlg_lines)
	if not gesture.is_empty():
		_dlg_lines.add_child(_spacer(2))
	for line: String in view.get("lines", []):
		var label := _label("serif", 18, NoirTheme.TEXT, line)
		_wrap(label)
		label.add_theme_constant_override("line_spacing", _px(8))
		_dlg_lines.add_child(label)

	_clear(_dlg_choices)
	_choice_rows.clear()
	var choices: Array = view.get("choices", [])
	for i in choices.size():
		var row := _choice_row(i, choices[i] as Dictionary)
		_dlg_choices.add_child(row)
		_choice_rows.append(row)
	_focus_choice = -1
	_repin(_dialogue)


## Semantic 1 px top hairline: amber for people, cyan for clue inspection.
## Drawn after the card stylebox, so it sits on top of the neutral border.
func _draw_dialogue_hairline() -> void:
	_dialogue.draw_rect(Rect2(0.0, 0.0, _dialogue.size.x, float(_px(1))), _dlg_hairline)


func _choice_row(index: int, choice: Dictionary) -> PanelContainer:
	var used := bool(choice.get("used", false))
	var row := PanelContainer.new()
	row.theme_type_variation = &"NoirChoice"
	row.set_meta("choice_index", index)
	row.set_meta("used", used)
	row.mouse_filter = Control.MOUSE_FILTER_STOP
	if not used:
		row.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var line := _hbox(10)
	row.add_child(line)
	var cap := _keycap(str(index + 1))
	cap.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	if used:
		cap.modulate.a = 0.45
	line.add_child(cap)

	var tag_label := String(choice.get("tag_label", ""))
	if not tag_label.is_empty():
		var lit := bool(choice.get("tag_lit", false))
		var is_clue := String(choice.get("tag_kind", "")) == "clue"
		var tag := PanelContainer.new()
		tag.mouse_filter = Control.MOUSE_FILTER_IGNORE
		tag.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
		var tag_color := NoirTheme.MUTED
		if lit:
			tag.theme_type_variation = &"NoirTagClue" if is_clue else &"NoirTagAbility"
			tag_color = NoirTheme.CYAN if is_clue else NoirTheme.AMBER
		else:
			tag.theme_type_variation = &"NoirTagUsed"
		var tag_text := _label("sans_medium", 12, tag_color, tag_label)
		tag.add_child(tag_text)
		line.add_child(tag)

	var text := _label("sans", 15, NoirTheme.MUTED if used else NoirTheme.TEXT, String(choice.get("text", "")))
	_wrap(text)
	text.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	line.add_child(text)

	if not used:
		row.mouse_entered.connect(func() -> void: _set_focus(index))
		row.mouse_exited.connect(func() -> void:
			if _focus_choice == index:
				_set_focus(-1)
		)
		row.gui_input.connect(func(event: InputEvent) -> void:
			if _is_left_click(event):
				row.accept_event()
				_pick_choice.call_deferred(index)
		)
	return row


func _set_focus(index: int) -> void:
	_focus_choice = index
	for i in _choice_rows.size():
		var row := _choice_rows[i]
		row.theme_type_variation = &"NoirChoiceHover" if i == index else &"NoirChoice"


func _move_focus(step: int) -> void:
	if _choice_rows.is_empty():
		return
	var index := _focus_choice
	for _attempt in _choice_rows.size():
		index = wrapi(index + step, 0, _choice_rows.size())
		if not bool(_choice_rows[index].get_meta("used", false)):
			_set_focus(index)
			return


func _first_open_choice() -> int:
	for i in _choice_rows.size():
		if not bool(_choice_rows[i].get_meta("used", false)):
			return i
	return -1


func _pick_choice(index: int) -> void:
	if _mode != MODE_DIALOGUE or _store == null:
		return
	var choices: Array = _current_view.get("choices", [])
	if index < 0 or index >= choices.size():
		return
	var choice := choices[index] as Dictionary
	if bool(choice.get("used", false)):
		return
	_tick()
	var result := _store.choose(_current_id, String(choice.get("id", "")))
	if bool(result.get("close", false)):
		close_modals()
		show_toast_key(String(result.get("toast_key", "")))
		return
	_render_dialogue(result)


# --- Phone ---------------------------------------------------------------

func _render_phone() -> void:
	if _phone_body == null or _store == null:
		return
	_clear(_phone_body)
	var snap := _store.get_phone_snapshot()

	var header := _hbox(12)
	var thumb := _frame(44)
	(thumb.get_child(0) as TextureRect).texture = _texture(String(snap.get("portrait_path", "")))
	header.add_child(thumb)
	var titles := _vbox(2)
	titles.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	titles.alignment = BoxContainer.ALIGNMENT_CENTER
	var eyebrow := _label("mono_medium", 11, NoirTheme.CYAN, _store.t("phone.title").to_upper())
	eyebrow.add_theme_font_override("font", NoirTheme.tracked("mono_medium", 1))
	titles.add_child(eyebrow)
	titles.add_child(_label("serif_bold", 20, NoirTheme.TEXT, String(snap.get("title", ""))))
	header.add_child(titles)
	header.add_child(_key_hint("J", _store.t("phone.close")))
	_phone_body.add_child(header)

	var status := _label("sans", 14, NoirTheme.AMBER if bool(snap.get("case_ready", false)) else NoirTheme.TEXT_SOFT, String(snap.get("status", "")))
	_wrap(status)
	_phone_body.add_child(status)
	_phone_body.add_child(HSeparator.new())

	# Clues
	var count_text := "%d/%d" % [int(snap.get("clue_count", 0)), int(snap.get("clue_total", 4))]
	_phone_body.add_child(_section_head(_store.t("phone.clues"), count_text))
	var clue_list := _vbox(6)
	for clue: Dictionary in snap.get("clues", []):
		var found := bool(clue.get("found", false))
		var row := _hbox(10)
		var dot := _dot(NoirTheme.CYAN if found else NoirTheme.LINE_STRONG, 6)
		dot.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		row.add_child(dot)
		var title := _label("sans", 14, NoirTheme.TEXT if found else NoirTheme.MUTED, String(clue.get("title", "")))
		title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(title)
		if found:
			row.add_child(_label("mono", 11, NoirTheme.TEXT_SECONDARY, String(clue.get("note", ""))))
		clue_list.add_child(row)
	_phone_body.add_child(clue_list)
	_phone_body.add_child(HSeparator.new())

	# Contacts
	_phone_body.add_child(_section_head(_store.t("phone.contacts"), ""))
	var contacts := _hbox(16)
	for contact: Dictionary in snap.get("contacts", []):
		var met := bool(contact.get("met", false))
		var cell := _hbox(10)
		cell.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var frame := _frame(36)
		(frame.get_child(0) as TextureRect).texture = _texture(String(contact.get("portrait_path", "")))
		frame.modulate.a = 1.0 if met else 0.55
		cell.add_child(frame)
		var info := _vbox(1)
		info.alignment = BoxContainer.ALIGNMENT_CENTER
		info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		info.add_child(_label("serif_bold", 15, NoirTheme.TEXT if met else NoirTheme.TEXT_SOFT, String(contact.get("name", ""))))
		var state := _label("sans", 12, NoirTheme.TEXT_SECONDARY, String(contact.get("state", "")))
		_wrap(state)
		info.add_child(state)
		cell.add_child(info)
		contacts.add_child(cell)
	_phone_body.add_child(contacts)
	_phone_body.add_child(HSeparator.new())

	# Bot log
	_phone_body.add_child(_section_head(_store.t("phone.log"), ""))
	var log_list := _vbox(7)
	for entry: Dictionary in snap.get("logs", []):
		var row := _hbox(8)
		var time := _label("mono", 11, NoirTheme.TEXT_META, String(entry.get("time", "")))
		time.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
		row.add_child(time)
		var tag := _label("mono_medium", 11, NoirTheme.CYAN, "[%s]" % String(entry.get("tag", "")))
		tag.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
		tag.custom_minimum_size = Vector2(_px(54), 0)
		row.add_child(tag)
		var text := _label("sans", 13, NoirTheme.TEXT_SOFT, String(entry.get("text", "")))
		_wrap(text)
		text.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(text)
		log_list.add_child(row)
	_phone_body.add_child(log_list)
	_repin(_phone)


func _section_head(title: String, right: String) -> HBoxContainer:
	var row := _hbox(8)
	var label := _label("mono_medium", 11, NoirTheme.TEXT_META, title.to_upper())
	label.add_theme_font_override("font", NoirTheme.tracked("mono_medium", 1))
	label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(label)
	if not right.is_empty():
		row.add_child(_label("mono_medium", 11, NoirTheme.CYAN, right))
	return row


# --- Pause ---------------------------------------------------------------

func _render_pause() -> void:
	if _pause_body == null or _store == null:
		return
	_clear(_pause_body)
	var head := _hbox(12)
	var title := _label("serif_bold", 22, NoirTheme.TEXT, _store.t("pause.title"))
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(title)
	head.add_child(_key_hint("ESC", _store.t("pause.resume")))
	_pause_body.add_child(head)
	_pause_body.add_child(HSeparator.new())

	for bus: Array in [["Master", "pause.master"], ["Music", "pause.music"], ["WorldFX", "pause.world"]]:
		_pause_body.add_child(_slider_row(String(bus[0]), _store.t(String(bus[1]))))
	_pause_body.add_child(HSeparator.new())

	var muted := _audio != null and _audio.is_muted()
	var mute_row := _option_row("M", _store.t("pause.unmute" if muted else "pause.mute"), func() -> void: _toggle_mute())
	_pause_body.add_child(mute_row)

	var lang_row := _option_row("", _store.t("pause.language"), _toggle_language)
	var lang_value := _hbox(6)
	var uk := _store.lang == "uk"
	lang_value.add_child(_label("mono_medium", 12, NoirTheme.TEXT if uk else NoirTheme.MUTED, "UK"))
	lang_value.add_child(_label("mono", 12, NoirTheme.LINE_STRONG, "|"))
	lang_value.add_child(_label("mono_medium", 12, NoirTheme.MUTED if uk else NoirTheme.TEXT, "EN"))
	(lang_row.get_child(0) as HBoxContainer).add_child(lang_value)
	_pause_body.add_child(lang_row)
	_repin(_pause)


func _slider_row(bus: String, title: String) -> HBoxContainer:
	var row := _hbox(14)
	var label := _label("sans", 14, NoirTheme.TEXT_SOFT, title)
	label.custom_minimum_size = Vector2(_px(124), 0)
	row.add_child(label)
	var slider := HSlider.new()
	slider.name = "Slider_%s" % bus
	slider.min_value = 0.0
	slider.max_value = 1.0
	slider.step = 0.01
	slider.focus_mode = Control.FOCUS_NONE
	slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	slider.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	slider.custom_minimum_size = Vector2(0, _px(20))
	slider.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	slider.value = _audio.get_bus_linear(bus) if _audio != null else 1.0
	slider.value_changed.connect(func(value: float) -> void:
		if _audio != null:
			_audio.set_bus_linear(bus, value)
	)
	row.add_child(slider)
	return row


## Pause option rows share the slider rows' left edge: the text column starts
## at x = 0 and the hover wash hangs OPTION_HANG into the card padding.
func _option_row(key: String, title: String, action: Callable) -> PanelContainer:
	var item := PanelContainer.new()
	var rest := _option_style(NoirTheme.CLEAR)
	var hover := _option_style(NoirTheme.AMBER_WASH)
	item.add_theme_stylebox_override("panel", rest)
	item.mouse_filter = Control.MOUSE_FILTER_STOP
	item.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var row := _hbox(10)
	item.add_child(row)
	if not key.is_empty():
		row.add_child(_keycap(key))
	var label := _label("sans", 14, NoirTheme.TEXT, title)
	label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(label)
	item.mouse_entered.connect(func() -> void: item.add_theme_stylebox_override("panel", hover))
	item.mouse_exited.connect(func() -> void: item.add_theme_stylebox_override("panel", rest))
	item.gui_input.connect(func(event: InputEvent) -> void:
		if _is_left_click(event):
			item.accept_event()
			_tick()
			action.call_deferred()
	)
	return item


func _option_style(bg: Color) -> StyleBoxFlat:
	var sb := NoirTheme.box(bg, NoirTheme.CLEAR, _u, OPTION_HANG, 6)
	sb.content_margin_left = 0
	sb.expand_margin_left = _px(OPTION_HANG)
	return sb


# --- World tags ----------------------------------------------------------

func _layout_tags() -> void:
	if _tags_layer == null:
		return
	if _store == null or _mode != MODE_NONE or _tag_payload.is_empty():
		for pill in _tag_pool:
			pill.visible = false
		_layout_edge_pips([])
		return
	var hovered_id := String(_tag_payload["hovered_id"])
	var entries: Array[Dictionary] = []
	var offscreen: Array[Dictionary] = []
	var frame := Rect2(Vector2.ZERO, _viewport_size)
	if not hovered_id.is_empty():
		entries.append({
			"id": hovered_id,
			"kind": String(_tag_payload["hovered_kind"]),
			"pos": _tag_payload["hovered_pos"] as Vector2,
			"hovered": true,
		})
	if bool(_tag_payload["highlight"]):
		for target: Dictionary in _tag_payload["targets"]:
			var id := String(target.get("id", ""))
			if id.is_empty() or id == hovered_id:
				continue
			var pos: Variant = target.get("screen_pos", target.get("pos", null))
			if not pos is Vector2:
				continue
			if not bool(target.get("on_screen", true)) or not frame.has_point(pos as Vector2):
				offscreen.append({
					"id": id,
					"kind": String(target.get("kind", _store.get_kind(id))),
					"pos": pos as Vector2,
					"behind": bool(target.get("behind", false)),
				})
				continue
			entries.append({
				"id": id,
				"kind": String(target.get("kind", _store.get_kind(id))),
				"pos": pos as Vector2,
				"hovered": false,
			})

	while _tag_pool.size() < entries.size():
		_tag_pool.append(_make_pill())

	var bounds := Rect2(Vector2.ZERO, _viewport_size).grow(-_px(TAG_EDGE))
	bounds.end.y = _viewport_size.y - _px(DOCK_BOTTOM + DOCK_HEIGHT + TAG_EDGE)
	var placed: Array[Rect2] = []
	for i in _tag_pool.size():
		var pill := _tag_pool[i]
		if i >= entries.size():
			pill.visible = false
			continue
		var entry := entries[i]
		_fill_pill(pill, entry)
		pill.visible = true
		var size := pill.get_combined_minimum_size()
		var anchor: Vector2 = entry["pos"]
		var rect := Rect2(Vector2(anchor.x - size.x * 0.5, anchor.y - size.y - _px(TAG_LIFT)), size)
		rect.position.x = clampf(rect.position.x, bounds.position.x, maxf(bounds.position.x, bounds.end.x - size.x))
		rect.position.y = clampf(rect.position.y, bounds.position.y, maxf(bounds.position.y, bounds.end.y - size.y))
		rect = _resolve_overlap(rect, placed, bounds)
		placed.append(rect)
		pill.position = rect.position.round()
		pill.size = size
	_layout_edge_pips(offscreen, placed)


## Tab-only direction pips for targets outside the frame: one quiet chevron
## pill per target, pinned PIP_EDGE inside the viewport edge it lies beyond.
## Empty `targets` hides them all, so plain exploration never shows a pip.
func _layout_edge_pips(targets: Array[Dictionary], tag_rects: Array[Rect2] = []) -> void:
	while _pip_pool.size() < targets.size():
		_pip_pool.append(_make_edge_pip())
	var edge := float(_px(PIP_EDGE))
	var bounds := Rect2(Vector2.ZERO, _viewport_size).grow(-edge)
	bounds.end.y = _viewport_size.y - _px(DOCK_BOTTOM + DOCK_HEIGHT) - edge
	var centre := _viewport_size * 0.5
	var placed: Array[Rect2] = tag_rects.duplicate()
	for i in _pip_pool.size():
		var pip := _pip_pool[i]
		if i >= targets.size():
			pip.visible = false
			continue
		var target := targets[i]
		var dir: Vector2 = (target["pos"] as Vector2) - centre
		if bool(target["behind"]):
			dir = -dir
		if dir.length_squared() < 1.0:
			dir = Vector2.DOWN
		_fill_edge_pip(pip, target, dir)
		pip.visible = true
		var size := pip.get_combined_minimum_size()
		var anchor := _edge_anchor(centre, dir, bounds.grow_individual(-size.x * 0.5, -size.y * 0.5, -size.x * 0.5, -size.y * 0.5))
		var rect := Rect2(anchor - size * 0.5, size)
		rect = _separate_pip(rect, placed, bounds, absf(dir.x) * bounds.size.y >= absf(dir.y) * bounds.size.x)
		placed.append(rect)
		pip.position = rect.position.round()
		pip.size = size


## Where the ray from the screen centre along `dir` leaves `box`.
func _edge_anchor(origin: Vector2, dir: Vector2, box: Rect2) -> Vector2:
	var t := INF
	if dir.x > 0.0:
		t = minf(t, (box.end.x - origin.x) / dir.x)
	elif dir.x < 0.0:
		t = minf(t, (box.position.x - origin.x) / dir.x)
	if dir.y > 0.0:
		t = minf(t, (box.end.y - origin.y) / dir.y)
	elif dir.y < 0.0:
		t = minf(t, (box.position.y - origin.y) / dir.y)
	if is_inf(t):
		return origin
	return (origin + dir * maxf(t, 0.0)).clamp(box.position, box.end)


## Slide a pip along its edge until it clears the pips already placed.
func _separate_pip(rect: Rect2, placed: Array[Rect2], bounds: Rect2, on_side_edge: bool) -> Rect2:
	var gap := float(_px(PIP_GAP))
	var result := rect
	for _pass in 8:
		var moved := false
		for other in placed:
			if not result.grow(gap * 0.5).intersects(other.grow(gap * 0.5)):
				continue
			moved = true
			if on_side_edge:
				var down := other.end.y + gap
				result.position.y = down if down + result.size.y <= bounds.end.y else other.position.y - gap - result.size.y
			else:
				var right := other.end.x + gap
				result.position.x = right if right + result.size.x <= bounds.end.x else other.position.x - gap - result.size.x
		if not moved:
			break
	result.position = result.position.clamp(bounds.position, (bounds.end - result.size).max(bounds.position))
	return result


func _resolve_overlap(rect: Rect2, placed: Array[Rect2], bounds: Rect2) -> Rect2:
	var gap := float(_px(TAG_GAP))
	var result := rect
	for _pass in 8:
		var moved := false
		for other in placed:
			if result.grow(gap * 0.5).intersects(other.grow(gap * 0.5)):
				var up := other.position.y - gap - result.size.y
				if up >= bounds.position.y:
					result.position.y = up
				else:
					result.position.y = other.end.y + gap
				moved = true
		if not moved:
			break
	return result


func _make_pill() -> PanelContainer:
	var pill := PanelContainer.new()
	pill.theme_type_variation = &"NoirPill"
	pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var row := _hbox(7)
	row.add_child(_dot(NoirTheme.AMBER, 5))
	row.add_child(_label("sans_medium", 13, NoirTheme.TEXT))
	row.add_child(_label("sans", 12, NoirTheme.MUTED))
	pill.add_child(row)
	pill.visible = false
	_tags_layer.add_child(pill)
	return pill


func _fill_pill(pill: PanelContainer, entry: Dictionary) -> void:
	var id := String(entry["id"])
	var kind := String(entry["kind"])
	var hovered := bool(entry["hovered"])
	var is_talk := kind == "talk" or kind == "npc" or DialogueStore.NPC_IDS.has(id)
	var done := _store.is_inspected(id) and not is_talk
	var row := pill.get_child(0) as HBoxContainer
	var dot := row.get_child(0) as Panel
	var name_label := row.get_child(1) as Label
	var verb := row.get_child(2) as Label
	var accent := NoirTheme.AMBER if is_talk else NoirTheme.CYAN
	_set_dot_color(dot, NoirTheme.LINE_STRONG if done else accent)
	name_label.text = _store.get_label(id)
	name_label.add_theme_color_override("font_color", NoirTheme.MUTED if done and not hovered else NoirTheme.TEXT)
	verb.text = _store.get_verb("talk" if is_talk else "inspect")
	verb.visible = hovered
	pill.theme_type_variation = &"NoirPillHover" if hovered else &"NoirPill"


func _make_edge_pip() -> PanelContainer:
	var pip := PanelContainer.new()
	pip.theme_type_variation = &"NoirPill"
	pip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var row := _hbox(6)
	row.name = "Row"
	var dot := _dot(NoirTheme.AMBER, 5)
	dot.name = "Dot"
	row.add_child(dot)
	var name_label := _label("sans_medium", 12, NoirTheme.TEXT_SOFT)
	name_label.name = "Name"
	row.add_child(name_label)
	# Vector chevron: the HUD fonts carry no ▸◂▴▾ glyphs.
	var chevron := Control.new()
	chevron.name = "Chevron"
	chevron.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chevron.custom_minimum_size = Vector2(_px(7), _px(9))
	chevron.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	chevron.set_meta("dir", Vector2.RIGHT)
	chevron.draw.connect(func() -> void: _draw_chevron(chevron))
	row.add_child(chevron)
	pip.add_child(row)
	pip.visible = false
	_tags_layer.add_child(pip)
	return pip


func _fill_edge_pip(pip: PanelContainer, target: Dictionary, dir: Vector2) -> void:
	var id := String(target["id"])
	var kind := String(target["kind"])
	var is_talk := kind == "talk" or kind == "npc" or DialogueStore.NPC_IDS.has(id)
	var done := _store.is_inspected(id) and not is_talk
	var row := pip.get_node("Row") as HBoxContainer
	_set_dot_color(row.get_node("Dot") as Panel, NoirTheme.LINE_STRONG if done else (NoirTheme.AMBER if is_talk else NoirTheme.CYAN))
	(row.get_node("Name") as Label).text = _store.get_label(id)
	var axis := Vector2.RIGHT * signf(dir.x) if absf(dir.x) >= absf(dir.y) else Vector2.DOWN * signf(dir.y)
	var chevron := row.get_node("Chevron") as Control
	chevron.set_meta("dir", axis)
	chevron.custom_minimum_size = Vector2(_px(7), _px(9)) if axis.y == 0.0 else Vector2(_px(9), _px(7))
	# The chevron sits on the side it points to: trailing for right/down, leading for left/up.
	row.move_child(chevron, row.get_child_count() - 1 if axis.x > 0.0 or axis.y > 0.0 else 0)
	chevron.queue_redraw()


func _draw_chevron(chevron: Control) -> void:
	var dir: Vector2 = chevron.get_meta("dir", Vector2.RIGHT)
	var r := Rect2(Vector2.ZERO, chevron.size)
	var c := r.get_center()
	var tip := c + dir * (r.size * 0.5)
	var side := Vector2(-dir.y, dir.x)
	var back := c - dir * (r.size * 0.5)
	var half := absf(side.dot(r.size * 0.5))
	chevron.draw_colored_polygon(PackedVector2Array([tip, back + side * half, back - side * half]), NoirTheme.MUTED)


# --- Toast ---------------------------------------------------------------

func _pump_toasts() -> void:
	if _toast == null or _toast_busy or _toast_queue.is_empty() or _mode != MODE_NONE:
		return
	_toast_busy = true
	_toast_current = _toast_queue.pop_front()
	_toast_label.text = _toast_text(_toast_current)
	_toast.visible = true
	_toast.modulate.a = 0.0
	_repin(_toast)
	if _toast_tween != null and _toast_tween.is_valid():
		_toast_tween.kill()
	_toast_tween = create_tween()
	_toast_tween.tween_property(_toast, "modulate:a", 1.0, 0.18)
	_toast_tween.tween_interval(TOAST_HOLD)
	_toast_tween.tween_property(_toast, "modulate:a", 0.0, 0.4)
	_toast_tween.tween_callback(_on_toast_done)


func _on_toast_done() -> void:
	_toast.visible = false
	_toast_busy = false
	_toast_current = {}
	_pump_toasts()


# --- Small builders ------------------------------------------------------

func _label(role: String, size: float, color: Color, text: String = "") -> Label:
	var label := Label.new()
	label.text = text
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	NoirTheme.style_label(label, role, _px(size), color)
	return label


func _wrap(label: Label) -> void:
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	label.size_flags_horizontal = Control.SIZE_EXPAND_FILL


func _hbox(separation: float) -> HBoxContainer:
	var box := HBoxContainer.new()
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_theme_constant_override("separation", _px(separation) if separation > 0.0 else 0)
	return box


func _vbox(separation: float) -> VBoxContainer:
	var box := VBoxContainer.new()
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_theme_constant_override("separation", _px(separation) if separation > 0.0 else 0)
	return box


func _spacer(height: float) -> Control:
	var spacer := Control.new()
	spacer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	spacer.custom_minimum_size = Vector2(0, _px(height))
	return spacer


func _keycap(key: String) -> PanelContainer:
	var cap := PanelContainer.new()
	cap.theme_type_variation = &"NoirKeycap"
	cap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cap.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var label := _label("mono_medium", 11, NoirTheme.TEXT_SOFT, key)
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.custom_minimum_size = Vector2(_px(10), 0)
	cap.add_child(label)
	return cap


func _set_keycap_lit(cap: PanelContainer, lit: bool) -> void:
	cap.theme_type_variation = &"NoirKeycapLit" if lit else &"NoirKeycap"
	(cap.get_child(0) as Label).add_theme_color_override("font_color", NoirTheme.AMBER if lit else NoirTheme.TEXT_SOFT)


func _key_hint(key: String, text: String) -> HBoxContainer:
	var row := _hbox(8)
	row.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	row.add_child(_keycap(key))
	row.add_child(_label("sans", 12, NoirTheme.TEXT_META, text))
	return row


func _dot(color: Color, diameter: float) -> Panel:
	var dot := Panel.new()
	dot.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var d := _px(diameter)
	dot.custom_minimum_size = Vector2(d, d)
	dot.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	_set_dot_color(dot, color)
	return dot


func _set_dot_color(dot: Panel, color: Color) -> void:
	var sb := StyleBoxFlat.new()
	sb.bg_color = color
	sb.set_corner_radius_all(maxi(1, roundi(dot.custom_minimum_size.x * 0.5)))
	sb.anti_aliasing = true
	dot.add_theme_stylebox_override("panel", sb)


func _frame(edge: float) -> PanelContainer:
	var frame := PanelContainer.new()
	frame.theme_type_variation = &"NoirFrame"
	frame.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sb := NoirTheme.box(NoirTheme.VOID, NoirTheme.LINE_STRONG, _u)
	sb.set_content_margin_all(1)
	frame.add_theme_stylebox_override("panel", sb)
	var tex := TextureRect.new()
	tex.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	tex.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	var inner := _px(edge) - 2
	tex.custom_minimum_size = Vector2(inner, inner)
	frame.add_child(tex)
	return frame


func _texture(path: String) -> Texture2D:
	if path.is_empty():
		return null
	if not _textures.has(path):
		_textures[path] = load(path) as Texture2D if ResourceLoader.exists(path) else null
	return _textures[path]


func _clear(container: Node) -> void:
	for child in container.get_children():
		container.remove_child(child)
		child.queue_free()


func _pin(control: Control, ax: float, ay: float, ox: float, oy: float, grow_h: Control.GrowDirection, grow_v: Control.GrowDirection) -> void:
	control.set_meta("pin", [ax, ay, float(_px(absf(ox))) * signf(ox), float(_px(absf(oy))) * signf(oy), grow_h, grow_v])
	_repin(control)


## Collapse to the anchor point and let the minimum size grow the control in
## its grow direction. Keeps centred cards centred when content shrinks.
func _repin(control: Control) -> void:
	if control == null or not control.has_meta("pin"):
		return
	var pin: Array = control.get_meta("pin")
	control.grow_horizontal = pin[4]
	control.grow_vertical = pin[5]
	control.anchor_left = pin[0]
	control.anchor_right = pin[0]
	control.anchor_top = pin[1]
	control.anchor_bottom = pin[1]
	control.offset_left = pin[2]
	control.offset_right = pin[2]
	control.offset_top = pin[3]
	control.offset_bottom = pin[3]


func _is_left_click(event: InputEvent) -> bool:
	var mouse := event as InputEventMouseButton
	return mouse != null and mouse.pressed and mouse.button_index == MOUSE_BUTTON_LEFT
