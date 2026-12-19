class_name ReconciliationPanel
extends VBoxContainer
## Safehouse Reconciliation Terminal (Slice E1 spec §1.6, Option B; Case 02
## per Slice E2 spec v2 §1.5 Path B).
##
## One Phone-style block: never a tab inside the Phone. Two columns of
## selectable cells (4 rows each, plus one optional row pair), a `[CHECK]`
## feedback line and the expose button. Pure presentation:
## `ReconciliationStore` owns the rules and says which case is on the board.
## - Case 01 (Lot 041): Clinic Receipt vs HIDZU Extract, optional Cold Iron.
## - Case 02 (Two Signatures): declared vs paper trail, optional AUD-07 link
##   once the batch code was found (the row is absent until then).
## Every title, header, button and hint comes from the snapshot's `chrome`
## keys (`recon.*` or `recon2.*`) and `feedback_key_for(code)`.
##
## Keys (forwarded by CornerHud): Up/Down move in the active column (Down past
## the last row reaches the expose button), Left/Right/Tab switch column,
## Enter/Space select or press, Esc clears a selection first and closes on
## the second press. Mouse: click any cell or the button.

signal close_requested()
signal exposed(ending_id: String)

const WIDTH := 700.0
const EXPOSE_ROW := -1

var _u := 1.0
var _store: DialogueStore
var _recon: ReconciliationStore
var _cursor_col := ReconciliationStore.COLUMN_LEFT
var _cursor_row := 0
var _hover := Vector2i(-1, -2)
var _hint_shown := false
var _body: VBoxContainer
var _cells: Array = [[], []]
var _expose_button: PanelContainer
var _chrome: Dictionary = {}


func setup(u: float, store: DialogueStore, recon: ReconciliationStore) -> void:
	_u = u
	_store = store
	_recon = recon
	name = "Reconciliation"
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_theme_constant_override("separation", 0)
	custom_minimum_size = Vector2(NoirTheme.px(_u, WIDTH), 0)
	var cap := ColorRect.new()
	cap.color = NoirTheme.CYAN_LINE
	cap.custom_minimum_size = Vector2(0, NoirTheme.px(_u, 2))
	cap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(cap)
	var card := PanelContainer.new()
	card.theme_type_variation = &"NoirCard"
	card.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(card)
	_body = NoirTheme.vbox(_u, 12)
	card.add_child(_body)


## A fresh visit starts on the first Clinic Receipt row with no stale feedback.
func open() -> void:
	_cursor_col = ReconciliationStore.COLUMN_LEFT
	_cursor_row = 0
	_hint_shown = false
	_recon.last_feedback = ""
	render()


func set_cursor(column: int, row: int) -> void:
	_cursor_col = column
	_cursor_row = row


func get_cursor() -> Vector2i:
	return Vector2i(_cursor_col, _cursor_row)


func get_cell(column: int, row: int) -> Control:
	var list: Array = _cells[column]
	return list[row] if row >= 0 and row < list.size() else null


func get_expose_button() -> Control:
	return _expose_button


func is_expose_enabled() -> bool:
	return _recon.can_expose()


## 1 = Case 01 (Lot 041), 2 = Case 02 (Two Signatures).
func get_case_id() -> int:
	return _recon.case_id() if _recon != null else ReconciliationStore.CASE_01


## Copy key for a chrome slot of the case on the board (title, subtitle,
## col_left, col_right, counter, expose, hint_expose, close, locked).
func chrome_key(slot: String) -> String:
	var key := String(_chrome.get(slot, ""))
	if key.is_empty() and _recon != null:
		key = _recon.chrome_key(slot)
	return key


func render() -> void:
	if _body == null or _store == null:
		return
	for child in _body.get_children():
		_body.remove_child(child)
		child.queue_free()
	_cells = [[], []]
	_expose_button = null
	var snap := _recon.get_snapshot(_store.t)
	_chrome = snap.get("chrome", {})
	set_meta("case_id", int(snap.get("case_id", ReconciliationStore.CASE_01)))

	var header := NoirTheme.hbox(_u, 12)
	var titles := NoirTheme.vbox(_u, 3)
	titles.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	titles.add_child(NoirTheme.eyebrow(_u, _store.t(chrome_key("title")), NoirTheme.CYAN))
	var subtitle := NoirTheme.label(_u, "serif", 15, NoirTheme.TEXT_SECONDARY, _store.t(chrome_key("subtitle")))
	NoirTheme.wrap(subtitle, 2)
	titles.add_child(subtitle)
	header.add_child(titles)
	if bool(snap["unlocked"]):
		var counter := NoirTheme.label(_u, "mono_medium", 12,
			NoirTheme.CYAN if int(snap["matched"]) >= int(snap["required"]) else NoirTheme.TEXT_SOFT,
			_store.t(chrome_key("counter"), {"n": int(snap["matched"])}))
		counter.name = "Counter"
		counter.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
		header.add_child(counter)
	var close := NoirTheme.key_hint(_u, "ESC", _store.t(chrome_key("close")))
	close.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	header.add_child(close)
	_body.add_child(header)
	_body.add_child(HSeparator.new())

	if not bool(snap["unlocked"]):
		var locked := NoirTheme.label(_u, "serif", 17, NoirTheme.TEXT_SOFT, _store.t(chrome_key("locked")))
		locked.name = "Locked"
		NoirTheme.wrap(locked)
		_body.add_child(locked)
		return

	var columns := NoirTheme.hbox(_u, 14)
	for column in [ReconciliationStore.COLUMN_LEFT, ReconciliationStore.COLUMN_RIGHT]:
		var col := NoirTheme.vbox(_u, 6)
		col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		col.size_flags_stretch_ratio = 1.0
		col.add_child(NoirTheme.eyebrow(_u, _store.t(chrome_key("col_left" if column == 0 else "col_right")), NoirTheme.TEXT_META))
		var rows: Array = snap["left" if column == 0 else "right"]
		for row: Dictionary in rows:
			var index := int(row["index"])
			if index == ReconciliationStore.LEFT_ENTRIES.size():
				# The optional pair (Cold Iron / AUD-07) sits apart from the
				# four rows that count toward 2/2.
				col.add_child(_optional_gap())
			var cell := _cell(column, index, row)
			col.add_child(cell)
			(_cells[column] as Array).append(cell)
		columns.add_child(col)
	_body.add_child(columns)
	_body.add_child(_feedback_row(snap))
	_body.add_child(HSeparator.new())
	_body.add_child(_expose_row())
	_cursor_row = clampi(_cursor_row, EXPOSE_ROW, _recon.row_count() - 1)
	if _cursor_row == EXPOSE_ROW and not _recon.can_expose():
		_cursor_row = _recon.row_count() - 1
	_apply_cell_styles()


# --- Input ----------------------------------------------------------------

func handle_key(code: Key) -> bool:
	if not _recon.is_unlocked():
		if code == KEY_ESCAPE or code == KEY_ENTER or code == KEY_KP_ENTER or code == KEY_SPACE:
			close_requested.emit()
			return true
		return false
	match code:
		KEY_UP, KEY_W:
			_move_row(-1)
		KEY_DOWN, KEY_S:
			_move_row(1)
		KEY_LEFT, KEY_RIGHT, KEY_TAB, KEY_A, KEY_D:
			_switch_column()
		KEY_ENTER, KEY_KP_ENTER, KEY_SPACE:
			if _cursor_row == EXPOSE_ROW:
				press_expose()
			else:
				activate(_cursor_col, _cursor_row)
		KEY_ESCAPE:
			if _recon.clear_selection():
				_recon.last_feedback = ""
				render()
			else:
				close_requested.emit()
		_:
			return false
	return true


## Select one cell (mouse or keyboard). The store resolves the pair.
func activate(column: int, row: int) -> String:
	_cursor_col = column
	_cursor_row = row
	_hint_shown = false
	var code := _recon.select(column, row)
	render()
	return code


## The expose button. Disabled: a no-op that shows the hint.
func press_expose() -> Dictionary:
	if not _recon.can_expose():
		_hint_shown = true
		render()
		return {"ok": false, "hint_key": chrome_key("hint_expose")}
	var result := _recon.expose()
	if bool(result.get("ok", false)):
		exposed.emit(String(result.get("ending", "")))
	return result


func _move_row(step: int) -> void:
	var last := _recon.row_count() - 1
	if _cursor_row == EXPOSE_ROW:
		if step < 0:
			_cursor_row = last
	elif step > 0 and _cursor_row >= last:
		if _recon.can_expose():
			_cursor_row = EXPOSE_ROW
	else:
		_cursor_row = clampi(_cursor_row + step, 0, last)
	_apply_cell_styles()


func _switch_column() -> void:
	if _cursor_row == EXPOSE_ROW:
		_cursor_row = _recon.row_count() - 1
	_cursor_col = ReconciliationStore.COLUMN_RIGHT if _cursor_col == ReconciliationStore.COLUMN_LEFT else ReconciliationStore.COLUMN_LEFT
	_apply_cell_styles()


# --- Builders -------------------------------------------------------------

func _cell(column: int, index: int, row: Dictionary) -> PanelContainer:
	var cell := PanelContainer.new()
	cell.name = "Cell_%d_%d" % [column, index]
	cell.theme_type_variation = &"NoirCell"
	cell.mouse_filter = Control.MOUSE_FILTER_STOP
	cell.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	cell.set_meta("paired", bool(row["paired"]))
	cell.set_meta("selected", bool(row["selected"]))
	cell.set_meta("optional", index >= ReconciliationStore.LEFT_ENTRIES.size())
	var line := NoirTheme.hbox(_u, 8)
	var marker := NoirTheme.dot(_u, NoirTheme.CYAN if bool(row["paired"]) else NoirTheme.LINE_STRONG, 5)
	marker.name = "Marker"
	line.add_child(marker)
	var text := NoirTheme.label(_u, "sans", 14, NoirTheme.TEXT_SOFT, String(row["text"]))
	text.name = "Text"
	NoirTheme.wrap(text, 2)
	line.add_child(text)
	cell.add_child(line)
	cell.mouse_entered.connect(func() -> void:
		_hover = Vector2i(column, index)
		_apply_cell_styles()
	)
	cell.mouse_exited.connect(func() -> void:
		if _hover == Vector2i(column, index):
			_hover = Vector2i(-1, -2)
			_apply_cell_styles()
	)
	cell.gui_input.connect(func(event: InputEvent) -> void:
		if NoirTheme.is_left_click(event):
			cell.accept_event()
			activate.call_deferred(column, index)
	)
	return cell


func _apply_cell_styles() -> void:
	for column in 2:
		var list: Array = _cells[column]
		for row in list.size():
			var cell := list[row] as PanelContainer
			var paired := bool(cell.get_meta("paired", false))
			var selected := bool(cell.get_meta("selected", false))
			var cursor := column == _cursor_col and row == _cursor_row
			var style := &"NoirCell"
			var color := NoirTheme.TEXT_SOFT
			if paired:
				style = &"NoirCellPaired"
				color = NoirTheme.CYAN
			elif selected:
				style = &"NoirCellSelected"
				color = NoirTheme.TEXT
			elif cursor:
				style = &"NoirCellCursor"
				color = NoirTheme.TEXT
			elif _hover == Vector2i(column, row):
				style = &"NoirCellHover"
			if cursor and paired:
				style = &"NoirCellCursor"
			cell.theme_type_variation = style
			var text := cell.find_child("Text", true, false) as Label
			text.add_theme_color_override("font_color", color)
			NoirTheme.set_dot_color(cell.find_child("Marker", true, false) as Panel,
				NoirTheme.CYAN if paired else (NoirTheme.AMBER if selected else NoirTheme.LINE_STRONG))
	if _expose_button != null and _recon.can_expose():
		_expose_button.theme_type_variation = &"NoirButtonHover" if _cursor_row == EXPOSE_ROW else &"NoirButton"


## `[CHECK]` line. Its height is reserved so the button never jumps.
func _feedback_row(snap: Dictionary) -> HBoxContainer:
	var row := NoirTheme.hbox(_u, 8)
	row.name = "Feedback"
	row.custom_minimum_size = Vector2(0, NoirTheme.px(_u, 20))
	var key := String(snap.get("feedback_key", ""))
	var code := String(snap.get("last_feedback", ""))
	var color := NoirTheme.TEXT_SOFT
	if _hint_shown:
		key = chrome_key("hint_expose")
		code = "hint"
		color = NoirTheme.AMBER
	elif code.begins_with("paired"):
		color = NoirTheme.CYAN
	if key.is_empty():
		return row
	row.set_meta("code", code)
	var tag := NoirTheme.label(_u, "mono_medium", 11, NoirTheme.CYAN, "[CHECK]")
	tag.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	row.add_child(tag)
	var text := NoirTheme.label(_u, "sans", 13, color, _store.t(key))
	text.name = "FeedbackText"
	NoirTheme.wrap(text, 2)
	row.add_child(text)
	return row


## Hairline gap above the optional row pair: the same height in both
## columns, so the rows stay level.
func _optional_gap() -> Control:
	var gap := HSeparator.new()
	gap.name = "OptionalGap"
	gap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	gap.custom_minimum_size = Vector2(0, NoirTheme.px(_u, 7))
	return gap


func _expose_row() -> HBoxContainer:
	var meta := _recon.get_expose_choice_meta()
	var enabled := bool(meta.get("enabled", false))
	var row := NoirTheme.hbox(_u, 12)
	row.name = "ExposeRow"
	var button := PanelContainer.new()
	button.name = "Expose"
	button.theme_type_variation = &"NoirButton" if enabled else &"NoirButtonDisabled"
	button.mouse_filter = Control.MOUSE_FILTER_STOP
	button.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND if enabled else Control.CURSOR_ARROW
	button.set_meta("enabled", enabled)
	var label := NoirTheme.label(_u, "sans_medium", 14, NoirTheme.AMBER if enabled else NoirTheme.MUTED, _store.t(chrome_key("expose")))
	button.add_child(label)
	button.gui_input.connect(func(event: InputEvent) -> void:
		if NoirTheme.is_left_click(event):
			button.accept_event()
			press_expose.call_deferred()
	)
	if enabled:
		button.mouse_entered.connect(func() -> void: button.theme_type_variation = &"NoirButtonHover")
		button.mouse_exited.connect(func() -> void:
			button.theme_type_variation = &"NoirButtonHover" if _cursor_row == EXPOSE_ROW else &"NoirButton")
	row.add_child(button)
	_expose_button = button
	var info := NoirTheme.hbox(_u, 8)
	info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	info.alignment = BoxContainer.ALIGNMENT_END
	if enabled:
		var cost := NoirTheme.cost_row(_u, _store.t, meta)
		if cost != null:
			info.add_child(cost)
	else:
		var hint := NoirTheme.label(_u, "sans", 12, NoirTheme.TEXT_META, _store.t(String(meta.get("hint_key", chrome_key("hint_expose")))))
		hint.name = "Hint"
		info.add_child(hint)
	row.add_child(info)
	return row
