class_name NoirTheme
extends RefCounted
## Editorial Neo-Noir tokens for the Godot corner HUD.
##
## Mirrors `the-getaway/src/styles/level0-tokens.css`. Every HUD colour comes
## from these constants; layout code never hard-codes a colour.
## `build(u)` takes the HUD unit (viewport / 1920×1080) so text is rasterised
## at its final pixel size instead of being scaled after the fact.

# Palette
const VOID := Color("#07080b")
const GLASS := Color(8.0 / 255.0, 10.0 / 255.0, 14.0 / 255.0, 0.88)
const GLASS_DEEP := Color(7.0 / 255.0, 8.0 / 255.0, 11.0 / 255.0, 0.94)
const LINE := Color(236.0 / 255.0, 230.0 / 255.0, 216.0 / 255.0, 0.16)
const LINE_STRONG := Color(236.0 / 255.0, 230.0 / 255.0, 216.0 / 255.0, 0.28)
const LINE_FAINT := Color(236.0 / 255.0, 230.0 / 255.0, 216.0 / 255.0, 0.08)
const TEXT := Color("#ece6d8")
const TEXT_SOFT := Color("#c9c2b2")
# Three-tier text hierarchy: TEXT (primary) → TEXT_SECONDARY (gestures, clue
# details, contact states) → TEXT_META (section heads, timestamps, key hints).
# MUTED stays for disabled/used/unfound states only.
const TEXT_SECONDARY := Color("#bcb5a6")
const TEXT_META := Color("#9f988a")
const MUTED := Color("#8b8579")
const AMBER := Color("#d99b4e")
const AMBER_LINE := Color(217.0 / 255.0, 155.0 / 255.0, 78.0 / 255.0, 0.34)
const AMBER_WASH := Color(217.0 / 255.0, 155.0 / 255.0, 78.0 / 255.0, 0.08)
const AMBER_HAIRLINE := Color(217.0 / 255.0, 155.0 / 255.0, 78.0 / 255.0, 0.5)
const CYAN := Color("#67c3d6")
const CYAN_LINE := Color(103.0 / 255.0, 195.0 / 255.0, 214.0 / 255.0, 0.38)
const CYAN_WASH := Color(103.0 / 255.0, 195.0 / 255.0, 214.0 / 255.0, 0.07)
const CYAN_HAIRLINE := Color(103.0 / 255.0, 195.0 / 255.0, 214.0 / 255.0, 0.5)
const CRIMSON := Color("#d94e43")
const CRIMSON_TEXT := Color("#f2b7b2")
const CRIMSON_LINE := Color(217.0 / 255.0, 78.0 / 255.0, 67.0 / 255.0, 0.42)
const CRIMSON_WASH := Color(217.0 / 255.0, 78.0 / 255.0, 67.0 / 255.0, 0.09)
const CRIMSON_HAIRLINE := Color(217.0 / 255.0, 78.0 / 255.0, 67.0 / 255.0, 0.55)
# Paranoia tier pill: muted slate at Calm, warm amber at Tense, restrained
# crimson On the edge. Never a number on screen.
const SLATE := Color("#8d939b")
const SLATE_LINE := Color(141.0 / 255.0, 147.0 / 255.0, 155.0 / 255.0, 0.36)
# Ending veil: the world recedes behind the card without going fully black.
const VEIL := Color(7.0 / 255.0, 8.0 / 255.0, 11.0 / 255.0, 0.84)
const HOVER_WASH := Color(236.0 / 255.0, 230.0 / 255.0, 216.0 / 255.0, 0.05)
const DIM := Color(0.0, 0.0, 0.0, 0.42)
const SHADOW := Color(0.0, 0.0, 0.0, 0.45)
const CLEAR := Color(0.0, 0.0, 0.0, 0.0)

const RADIUS := 2

# Fonts: Latin subset is primary, Cyrillic subset is a fallback.
const FONT_DIR := "res://assets/fonts/"
const FONT_FILES := {
	"serif": "ibm-plex-serif-%s-400-normal.woff2",
	"serif_bold": "ibm-plex-serif-%s-600-normal.woff2",
	"sans": "onest-%s-400-normal.woff2",
	"sans_medium": "onest-%s-500-normal.woff2",
	"mono": "ibm-plex-mono-%s-400-normal.woff2",
	"mono_medium": "ibm-plex-mono-%s-500-normal.woff2",
}

static var _fonts: Dictionary = {}


static func font(role: String) -> Font:
	if _fonts.has(role):
		return _fonts[role]
	var pattern: String = FONT_FILES.get(role, FONT_FILES["sans"])
	var latin := load(FONT_DIR + pattern % "latin") as FontFile
	var cyrillic := load(FONT_DIR + pattern % "cyrillic") as FontFile
	if latin == null:
		push_error("NoirTheme: missing font %s" % (FONT_DIR + pattern % "latin"))
		return ThemeDB.fallback_font
	for f: FontFile in [latin, cyrillic]:
		if f == null:
			continue
		f.antialiasing = TextServer.FONT_ANTIALIASING_GRAY
		f.hinting = TextServer.HINTING_LIGHT
		f.subpixel_positioning = TextServer.SUBPIXEL_POSITIONING_AUTO
	var variation := FontVariation.new()
	variation.base_font = latin
	if cyrillic != null:
		var fallbacks: Array[Font] = [cyrillic]
		variation.fallbacks = fallbacks
	_fonts[role] = variation
	return variation


## Caps eyebrow: the same family with light tracking on both subsets.
static func tracked(role: String, spacing: int) -> Font:
	var key := "%s@%d" % [role, spacing]
	if _fonts.has(key):
		return _fonts[key]
	var base := font(role) as FontVariation
	var variation := FontVariation.new()
	variation.base_font = base.base_font
	variation.spacing_glyph = spacing
	var tracked_fallbacks: Array[Font] = []
	for fallback: Font in base.fallbacks:
		var fb := FontVariation.new()
		fb.base_font = fallback
		fb.spacing_glyph = spacing
		tracked_fallbacks.append(fb)
	variation.fallbacks = tracked_fallbacks
	_fonts[key] = variation
	return variation


## Drops cached font variations (call when the HUD leaves the tree).
static func clear_cache() -> void:
	_fonts.clear()


static func all_font_files() -> Array[String]:
	var paths: Array[String] = []
	for pattern: String in FONT_FILES.values():
		paths.append(FONT_DIR + pattern % "latin")
		paths.append(FONT_DIR + pattern % "cyrillic")
	return paths


static func px(u: float, value: float) -> int:
	return maxi(1, roundi(value * u))


static func box(bg: Color, border: Color, u: float, pad_x: float = 0.0, pad_y: float = 0.0, border_px: int = 1) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(border_px if border.a > 0.0 else 0)
	sb.set_corner_radius_all(RADIUS)
	sb.content_margin_left = roundi(pad_x * u)
	sb.content_margin_right = roundi(pad_x * u)
	sb.content_margin_top = roundi(pad_y * u)
	sb.content_margin_bottom = roundi(pad_y * u)
	sb.anti_aliasing = false
	return sb


static func card(u: float, pad_x: float, pad_y: float, border: Color = LINE) -> StyleBoxFlat:
	var sb := box(GLASS, border, u, pad_x, pad_y)
	sb.shadow_color = SHADOW
	sb.shadow_size = px(u, 24)
	sb.shadow_offset = Vector2(0, px(u, 10))
	return sb


static func build(u: float) -> Theme:
	var theme := Theme.new()
	theme.default_font = font("sans")
	theme.default_font_size = px(u, 15)

	theme.set_color("font_color", "Label", TEXT)
	theme.set_constant("line_spacing", "Label", px(u, 3))

	theme.set_stylebox("panel", "PanelContainer", StyleBoxEmpty.new())
	theme.set_stylebox("panel", "Panel", StyleBoxEmpty.new())

	# Surfaces
	theme.set_type_variation("NoirCard", "PanelContainer")
	theme.set_stylebox("panel", "NoirCard", card(u, 22, 20))
	theme.set_type_variation("NoirDock", "PanelContainer")
	theme.set_stylebox("panel", "NoirDock", box(GLASS, LINE, u, 6, 0))
	theme.set_type_variation("NoirChip", "PanelContainer")
	theme.set_stylebox("panel", "NoirChip", box(GLASS, LINE, u, 12, 5))
	theme.set_type_variation("NoirPill", "PanelContainer")
	theme.set_stylebox("panel", "NoirPill", box(GLASS_DEEP, LINE, u, 9, 4))
	theme.set_type_variation("NoirPillHover", "PanelContainer")
	theme.set_stylebox("panel", "NoirPillHover", box(GLASS_DEEP, AMBER_LINE, u, 9, 4))
	theme.set_type_variation("NoirToast", "PanelContainer")
	theme.set_stylebox("panel", "NoirToast", box(GLASS_DEEP, LINE, u, 14, 6))
	theme.set_type_variation("NoirFrame", "PanelContainer")
	theme.set_stylebox("panel", "NoirFrame", box(VOID, LINE_STRONG, u, 0, 0))

	# Interactive rows (dock items, choices)
	theme.set_type_variation("NoirItem", "PanelContainer")
	theme.set_stylebox("panel", "NoirItem", box(CLEAR, CLEAR, u, 10, 0))
	theme.set_type_variation("NoirItemHover", "PanelContainer")
	theme.set_stylebox("panel", "NoirItemHover", box(HOVER_WASH, CLEAR, u, 10, 0))
	theme.set_type_variation("NoirChoice", "PanelContainer")
	theme.set_stylebox("panel", "NoirChoice", box(CLEAR, CLEAR, u, 8, 6))
	theme.set_type_variation("NoirChoiceHover", "PanelContainer")
	var hover := box(AMBER_WASH, CLEAR, u, 8, 6)
	theme.set_stylebox("panel", "NoirChoiceHover", hover)

	# Keycaps and tags
	theme.set_type_variation("NoirKeycap", "PanelContainer")
	theme.set_stylebox("panel", "NoirKeycap", box(CLEAR, LINE_STRONG, u, 5, 1))
	theme.set_type_variation("NoirKeycapLit", "PanelContainer")
	theme.set_stylebox("panel", "NoirKeycapLit", box(AMBER_WASH, AMBER_LINE, u, 5, 1))
	theme.set_type_variation("NoirTagAbility", "PanelContainer")
	theme.set_stylebox("panel", "NoirTagAbility", box(AMBER_WASH, AMBER_LINE, u, 7, 1))
	theme.set_type_variation("NoirTagClue", "PanelContainer")
	theme.set_stylebox("panel", "NoirTagClue", box(CYAN_WASH, CYAN_LINE, u, 7, 1))
	theme.set_type_variation("NoirTagUsed", "PanelContainer")
	theme.set_stylebox("panel", "NoirTagUsed", box(CLEAR, LINE, u, 7, 1))
	theme.set_type_variation("NoirTagMissing", "PanelContainer")
	theme.set_stylebox("panel", "NoirTagMissing", box(CLEAR, LINE_FAINT, u, 7, 1))
	theme.set_type_variation("NoirTagWarn", "PanelContainer")
	theme.set_stylebox("panel", "NoirTagWarn", box(AMBER_WASH, AMBER_LINE, u, 6, 0))
	theme.set_type_variation("NoirTagCrimson", "PanelContainer")
	theme.set_stylebox("panel", "NoirTagCrimson", box(CRIMSON_WASH, CRIMSON_LINE, u, 7, 1))

	# Reconciliation cells and terminal buttons
	theme.set_type_variation("NoirCell", "PanelContainer")
	theme.set_stylebox("panel", "NoirCell", box(CLEAR, LINE, u, 10, 6))
	theme.set_type_variation("NoirCellHover", "PanelContainer")
	theme.set_stylebox("panel", "NoirCellHover", box(HOVER_WASH, LINE_STRONG, u, 10, 6))
	theme.set_type_variation("NoirCellCursor", "PanelContainer")
	theme.set_stylebox("panel", "NoirCellCursor", box(HOVER_WASH, AMBER_LINE, u, 10, 6))
	theme.set_type_variation("NoirCellSelected", "PanelContainer")
	theme.set_stylebox("panel", "NoirCellSelected", box(AMBER_WASH, AMBER_HAIRLINE, u, 10, 6))
	theme.set_type_variation("NoirCellPaired", "PanelContainer")
	theme.set_stylebox("panel", "NoirCellPaired", box(CYAN_WASH, CYAN_LINE, u, 10, 6))
	theme.set_type_variation("NoirButton", "PanelContainer")
	theme.set_stylebox("panel", "NoirButton", box(AMBER_WASH, AMBER_LINE, u, 12, 7))
	theme.set_type_variation("NoirButtonHover", "PanelContainer")
	theme.set_stylebox("panel", "NoirButtonHover", box(AMBER_WASH, AMBER_HAIRLINE, u, 12, 7))
	theme.set_type_variation("NoirButtonDisabled", "PanelContainer")
	theme.set_stylebox("panel", "NoirButtonDisabled", box(CLEAR, LINE, u, 12, 7))

	# Evening 2: Curiosity Map markers ([?] open, [check] resolved), the Pause
	# evening switcher and the AUD-07 ending callout.
	theme.set_type_variation("NoirMarkerOpen", "PanelContainer")
	theme.set_stylebox("panel", "NoirMarkerOpen", box(CLEAR, LINE_STRONG, u, 0, 0))
	theme.set_type_variation("NoirMarkerResolved", "PanelContainer")
	theme.set_stylebox("panel", "NoirMarkerResolved", box(CYAN_WASH, CYAN_LINE, u, 0, 0))
	theme.set_type_variation("NoirSwitch", "PanelContainer")
	theme.set_stylebox("panel", "NoirSwitch", box(CLEAR, LINE, u, 10, 6))
	theme.set_type_variation("NoirSwitchHover", "PanelContainer")
	theme.set_stylebox("panel", "NoirSwitchHover", box(HOVER_WASH, LINE_STRONG, u, 10, 6))
	theme.set_type_variation("NoirSwitchActive", "PanelContainer")
	theme.set_stylebox("panel", "NoirSwitchActive", box(AMBER_WASH, AMBER_LINE, u, 10, 6))
	theme.set_type_variation("NoirCallout", "PanelContainer")
	theme.set_stylebox("panel", "NoirCallout", box(CYAN_WASH, CYAN_LINE, u, 14, 10))

	# Separators
	var hline := StyleBoxLine.new()
	hline.color = LINE
	hline.thickness = 1
	theme.set_stylebox("separator", "HSeparator", hline)
	theme.set_constant("separation", "HSeparator", px(u, 1))
	var vline := StyleBoxLine.new()
	vline.color = LINE
	vline.thickness = 1
	vline.vertical = true
	vline.grow_begin = -px(u, 11)
	vline.grow_end = -px(u, 11)
	theme.set_stylebox("separator", "VSeparator", vline)
	theme.set_constant("separation", "VSeparator", px(u, 9))

	# Sliders
	var track := box(LINE, CLEAR, u)
	track.content_margin_top = px(u, 1)
	track.content_margin_bottom = px(u, 1)
	theme.set_stylebox("slider", "HSlider", track)
	var fill := box(AMBER_LINE, CLEAR, u)
	fill.content_margin_top = px(u, 1)
	fill.content_margin_bottom = px(u, 1)
	theme.set_stylebox("grabber_area", "HSlider", fill)
	theme.set_stylebox("grabber_area_highlight", "HSlider", fill)
	theme.set_icon("grabber", "HSlider", _grabber_texture(u, TEXT_SOFT))
	theme.set_icon("grabber_highlight", "HSlider", _grabber_texture(u, AMBER))
	theme.set_constant("center_grabber", "HSlider", 1)
	theme.set_stylebox("focus", "HSlider", StyleBoxEmpty.new())
	return theme


static func _grabber_texture(u: float, color: Color) -> Texture2D:
	var w := px(u, 4)
	var h := px(u, 14)
	var image := Image.create(w, h, false, Image.FORMAT_RGBA8)
	image.fill(color)
	return ImageTexture.create_from_image(image)


## Tier accent for the Paranoia pill (EveningContracts.ParanoiaTier values).
static func tier_color(tier: int) -> Color:
	match tier:
		1:
			return AMBER
		2, 3:
			return CRIMSON
	return SLATE


# --- Shared builders (HUD panels) ---------------------------------------------

static func label(u: float, role: String, size: float, color: Color, text: String = "") -> Label:
	var l := Label.new()
	l.text = text
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	style_label(l, role, px(u, size), color)
	return l


static func eyebrow(u: float, text: String, color: Color) -> Label:
	var l := label(u, "mono_medium", 11, color, text.to_upper())
	l.add_theme_font_override("font", tracked("mono_medium", 1))
	return l


static func wrap(l: Label, max_lines: int = 0) -> void:
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	if max_lines > 0:
		l.max_lines_visible = max_lines
		l.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS


## One line, trimmed with an ellipsis when the column is too narrow.
static func clip(l: Label) -> void:
	l.clip_text = true
	l.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL


static func hbox(u: float, separation: float) -> HBoxContainer:
	var b := HBoxContainer.new()
	b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_theme_constant_override("separation", px(u, separation) if separation > 0.0 else 0)
	return b


static func vbox(u: float, separation: float) -> VBoxContainer:
	var b := VBoxContainer.new()
	b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_theme_constant_override("separation", px(u, separation) if separation > 0.0 else 0)
	return b


static func keycap(u: float, key: String) -> PanelContainer:
	var cap := PanelContainer.new()
	cap.theme_type_variation = &"NoirKeycap"
	cap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cap.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var l := label(u, "mono_medium", 11, TEXT_SOFT, key)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.custom_minimum_size = Vector2(px(u, 10), 0)
	cap.add_child(l)
	return cap


static func key_hint(u: float, key: String, text: String) -> HBoxContainer:
	var row := hbox(u, 8)
	row.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	row.add_child(keycap(u, key))
	row.add_child(label(u, "sans", 12, TEXT_META, text))
	return row


static func dot(u: float, color: Color, diameter: float) -> Panel:
	var d := Panel.new()
	d.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var edge := px(u, diameter)
	d.custom_minimum_size = Vector2(edge, edge)
	d.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	set_dot_color(d, color)
	return d


static func set_dot_color(d: Panel, color: Color) -> void:
	var sb := StyleBoxFlat.new()
	sb.bg_color = color
	sb.set_corner_radius_all(maxi(1, roundi(d.custom_minimum_size.x * 0.5)))
	sb.anti_aliasing = true
	d.add_theme_stylebox_override("panel", sb)


## Flat square bar for the Paranoia segments.
static func segment(u: float, color: Color) -> Panel:
	var bar := Panel.new()
	bar.name = "Segment"
	bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bar.custom_minimum_size = Vector2(px(u, 12), px(u, 3))
	bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	set_segment_color(bar, color)
	return bar


static func set_segment_color(bar: Panel, color: Color) -> void:
	var sb := StyleBoxFlat.new()
	sb.bg_color = color
	sb.anti_aliasing = false
	bar.add_theme_stylebox_override("panel", sb)
	bar.set_meta("color", color)


## Vector check mark for a resolved Curiosity Map row (the HUD fonts carry no
## check glyph). Draws inside `target`'s rect in `color`.
static func draw_check(target: Control, color: Color, width: float) -> void:
	var r := Rect2(Vector2.ZERO, target.size)
	var points := PackedVector2Array([
		r.position + Vector2(r.size.x * 0.12, r.size.y * 0.52),
		r.position + Vector2(r.size.x * 0.40, r.size.y * 0.80),
		r.position + Vector2(r.size.x * 0.88, r.size.y * 0.20),
	])
	target.draw_polyline(points, color, width, true)


## Choice cost line: `+10 min · +tension` and an amber boundary pill.
## `meta` carries `time_cost_min`, `stress_hint` ("up"/"down"/"") and
## `boundary_warning` ("21:15"/"21:30"/"22:00"/"23:30"/"24:00"/""); `translate` is
## DialogueStore.t. Returns null when there is nothing to say.
static func cost_row(u: float, translate: Callable, meta: Dictionary) -> HBoxContainer:
	var minutes := int(meta.get("time_cost_min", 0))
	var stress := String(meta.get("stress_hint", ""))
	var warning := String(meta.get("boundary_warning", ""))
	if minutes <= 0 and stress.is_empty() and warning.is_empty():
		return null
	var row := hbox(u, 7)
	row.name = "CostRow"
	var parts: Array[Label] = []
	if minutes > 0:
		var cost := label(u, "mono", 12, TEXT_META, String(translate.call("hud.cost_minutes", {"n": minutes})))
		cost.name = "Cost"
		parts.append(cost)
	if stress == "up" or stress == "down":
		var hint := label(u, "sans", 12, CRIMSON_TEXT if stress == "up" else CYAN,
			String(translate.call("hud.stress_up" if stress == "up" else "hud.stress_down")))
		hint.name = "Stress"
		parts.append(hint)
	for i in parts.size():
		if i > 0:
			row.add_child(label(u, "mono", 12, MUTED, "·"))
		row.add_child(parts[i])
	if not warning.is_empty():
		var pill := PanelContainer.new()
		pill.name = "Warning"
		pill.theme_type_variation = &"NoirTagWarn"
		pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
		pill.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		pill.add_child(label(u, "sans_medium", 11, AMBER, String(translate.call("hud.warn.%s" % warning.replace(":", "")))))
		row.add_child(pill)
	return row


static func is_left_click(event: InputEvent) -> bool:
	var mouse := event as InputEventMouseButton
	return mouse != null and mouse.pressed and mouse.button_index == MOUSE_BUTTON_LEFT


## Configures a label in one call: role is a font role from FONT_FILES.
static func style_label(target: Label, role: String, size_px: int, color: Color) -> void:
	target.add_theme_font_override("font", font(role))
	target.add_theme_font_size_override("font_size", size_px)
	target.add_theme_color_override("font_color", color)
