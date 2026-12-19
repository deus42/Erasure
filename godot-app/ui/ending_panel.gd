class_name EndingPanel
extends Control
## Ending card for the five Evening 1 endings (Slice E1 spec §1.7) and the
## five Evening 2 endings (Slice E2 spec v2 §1.5).
##
## Renders `store.get_ending_view(restart_clock_text)`: the canon line, Ban's
## fate, the playstyle summary and the exact actions (`Restart (HH:MM)` +
## `New Game`, or `New Game` + `Stay in quarter` after Success, plus
## `Continue to Evening 2` when the campaign is on). Every string comes from
## the view; this panel writes no prose.
## - Evening 2 Success splits into Refused Signature (Path A) and Paperwork
##   Exposure (Path B); the view's title already names which.
## - `aud07_linked == true`: the personal AUD-07 line (the view's first
##   `extra`) sits in a cyan callout instead of plain secondary text.
##
## Layout: CornerHud adds this control to its root BEFORE `setup()`, so the
## full-rect anchors resolve against the viewport and the card stays centred.
##
## Keys (forwarded by CornerHud): 1/2/3 pick an action, Up/Down move focus,
## Enter/Space confirm. Esc never dismisses an ending.

signal action_chosen(action_id: String)

const WIDTH := 720.0

var _u := 1.0
var _view: Dictionary = {}
var _focus := 0
var _card: PanelContainer
var _body: VBoxContainer
var _hairline: Color = NoirTheme.AMBER_HAIRLINE
var _action_rows: Array[PanelContainer] = []


func setup(u: float) -> void:
	_u = u
	name = "Ending"
	mouse_filter = Control.MOUSE_FILTER_STOP
	# Called after the HUD's add_child(): anchors resolve against the parent.
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var veil := ColorRect.new()
	veil.name = "Veil"
	veil.color = NoirTheme.VEIL
	veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(veil)
	veil.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var center := CenterContainer.new()
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(center)
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_card = PanelContainer.new()
	_card.name = "EndingCard"
	_card.theme_type_variation = &"NoirCard"
	_card.mouse_filter = Control.MOUSE_FILTER_STOP
	_card.custom_minimum_size = Vector2(NoirTheme.px(_u, WIDTH), 0)
	_card.draw.connect(func() -> void:
		_card.draw_rect(Rect2(0.0, 0.0, _card.size.x, float(NoirTheme.px(_u, 1))), _hairline))
	center.add_child(_card)
	_body = NoirTheme.vbox(_u, 0)
	_card.add_child(_body)


func get_view() -> Dictionary:
	return _view


func get_action_ids() -> Array[String]:
	var ids: Array[String] = []
	for action: Dictionary in _view.get("actions", []):
		ids.append(String(action.get("id", "")))
	return ids


func get_action_row(index: int) -> Control:
	return _action_rows[index] if index >= 0 and index < _action_rows.size() else null


func get_card() -> Control:
	return _card


func render(view: Dictionary) -> void:
	_view = view
	_focus = 0
	for child in _body.get_children():
		_body.remove_child(child)
		child.queue_free()
	_action_rows.clear()
	if view.is_empty():
		return
	var ending := String(view.get("id", ""))
	var accent := _accent(ending)
	_hairline = Color(accent, 0.55)
	_card.queue_redraw()

	_body.add_child(NoirTheme.eyebrow(_u, String(view.get("clock", "")), accent))
	_body.add_child(_spacer(6))
	var title := NoirTheme.label(_u, "serif_bold", 28, NoirTheme.TEXT, String(view.get("title", "")))
	title.name = "Title"
	_body.add_child(title)
	_body.add_child(_spacer(14))
	var line := NoirTheme.label(_u, "serif", 21, NoirTheme.TEXT, String(view.get("line", "")))
	line.name = "CanonLine"
	NoirTheme.wrap(line)
	line.add_theme_constant_override("line_spacing", NoirTheme.px(_u, 7))
	_body.add_child(line)
	var extras: Array = view.get("extra", [])
	for i in extras.size():
		_body.add_child(_spacer(10 if i > 0 or not bool(view.get("aud07_linked", false)) else 14))
		if i == 0 and bool(view.get("aud07_linked", false)):
			_body.add_child(_aud07_callout(String(extras[i])))
			continue
		var extra_label := NoirTheme.label(_u, "serif", 16, NoirTheme.TEXT_SECONDARY, String(extras[i]))
		extra_label.name = "Extra"
		NoirTheme.wrap(extra_label)
		_body.add_child(extra_label)
	_body.add_child(_spacer(18))
	_body.add_child(HSeparator.new())
	_body.add_child(_spacer(14))

	var fate := NoirTheme.hbox(_u, 10)
	fate.name = "BanFate"
	var fate_dot := NoirTheme.dot(_u, _fate_color(String(view.get("ban_fate", ""))), 6)
	fate_dot.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	fate_dot.custom_minimum_size.y = NoirTheme.px(_u, 6)
	var dot_box := MarginContainer.new()
	dot_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	dot_box.add_theme_constant_override("margin_top", NoirTheme.px(_u, 7))
	dot_box.add_child(fate_dot)
	fate.add_child(dot_box)
	var fate_line := NoirTheme.label(_u, "sans", 15, NoirTheme.TEXT_SOFT, String(view.get("ban_fate_line", "")))
	fate_line.name = "FateLine"
	NoirTheme.wrap(fate_line)
	fate.add_child(fate_line)
	_body.add_child(fate)
	_body.add_child(_spacer(8))
	var summary := NoirTheme.label(_u, "sans", 14, NoirTheme.TEXT_META, String(view.get("summary", "")))
	summary.name = "Summary"
	NoirTheme.wrap(summary)
	_body.add_child(summary)
	_body.add_child(_spacer(20))

	var actions := NoirTheme.vbox(_u, 2)
	actions.name = "Actions"
	var list: Array = view.get("actions", [])
	for i in list.size():
		var row := _action_row(i, list[i] as Dictionary)
		actions.add_child(row)
		_action_rows.append(row)
	_body.add_child(actions)
	_apply_focus()


func handle_key(code: Key) -> bool:
	match code:
		KEY_1, KEY_KP_1:
			choose(0)
		KEY_2, KEY_KP_2:
			choose(1)
		KEY_3, KEY_KP_3:
			choose(2)
		KEY_UP, KEY_W:
			_focus = wrapi(_focus - 1, 0, maxi(1, _action_rows.size()))
			_apply_focus()
		KEY_DOWN, KEY_S:
			_focus = wrapi(_focus + 1, 0, maxi(1, _action_rows.size()))
			_apply_focus()
		KEY_ENTER, KEY_KP_ENTER, KEY_SPACE:
			choose(_focus)
		KEY_ESCAPE:
			pass
		_:
			return false
	return true


func choose(index: int) -> void:
	var list: Array = _view.get("actions", [])
	if index < 0 or index >= list.size():
		return
	action_chosen.emit(String((list[index] as Dictionary).get("id", "")))


func _action_row(index: int, action: Dictionary) -> PanelContainer:
	var row := PanelContainer.new()
	row.name = "Action_%s" % String(action.get("id", ""))
	row.theme_type_variation = &"NoirChoice"
	row.mouse_filter = Control.MOUSE_FILTER_STOP
	row.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var line := NoirTheme.hbox(_u, 10)
	line.add_child(NoirTheme.keycap(_u, str(index + 1)))
	var text := NoirTheme.label(_u, "sans_medium", 16, NoirTheme.TEXT, String(action.get("text", "")))
	text.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	line.add_child(text)
	row.add_child(line)
	row.mouse_entered.connect(func() -> void:
		_focus = index
		_apply_focus()
	)
	row.gui_input.connect(func(event: InputEvent) -> void:
		if NoirTheme.is_left_click(event):
			row.accept_event()
			choose.call_deferred(index)
	)
	return row


## Evening 2 personal trail: the AUD-07 batch that erased the hero, filed.
func _aud07_callout(text: String) -> PanelContainer:
	var box := PanelContainer.new()
	box.name = "Aud07Callout"
	box.theme_type_variation = &"NoirCallout"
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var row := NoirTheme.hbox(_u, 10)
	var dot := NoirTheme.dot(_u, NoirTheme.CYAN, 6)
	dot.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	var dot_box := MarginContainer.new()
	dot_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	dot_box.add_theme_constant_override("margin_top", NoirTheme.px(_u, 8))
	dot_box.add_child(dot)
	row.add_child(dot_box)
	var label := NoirTheme.label(_u, "serif", 16, NoirTheme.TEXT, text)
	label.name = "Extra"
	NoirTheme.wrap(label)
	row.add_child(label)
	box.add_child(row)
	return box


func _apply_focus() -> void:
	for i in _action_rows.size():
		_action_rows[i].theme_type_variation = &"NoirChoiceHover" if i == _focus else &"NoirChoice"


func _spacer(height: float) -> Control:
	var spacer := Control.new()
	spacer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	spacer.custom_minimum_size = Vector2(0, NoirTheme.px(_u, height))
	return spacer


static func _accent(ending: String) -> Color:
	match ending:
		"success":
			return NoirTheme.CYAN
		"capture", "breakdown":
			return NoirTheme.CRIMSON
	return NoirTheme.AMBER


static func _fate_color(fate: String) -> Color:
	match fate:
		"traced":
			return NoirTheme.CRIMSON
		"logged":
			return NoirTheme.AMBER
	return NoirTheme.CYAN
