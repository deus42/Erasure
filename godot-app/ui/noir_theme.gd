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


## Configures a label in one call: role is a font role from FONT_FILES.
static func style_label(label: Label, role: String, size_px: int, color: Color) -> void:
	label.add_theme_font_override("font", font(role))
	label.add_theme_font_size_override("font_size", size_px)
	label.add_theme_color_override("font_color", color)
