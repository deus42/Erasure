class_name CornerAudio
extends Node
## Ambient beds, spatial room tone, wet footsteps, UI cues and the Evening 1
## soundscape for the street, the HIDZU warehouse and the upstairs safehouse.
##
## All stems are original procedural audio: the E0 corner set copied from the
## web slice (`the-getaway/public/audio/level0/`) and the five E1 stems from
## `art/audio/build_e1_stems.py`. Buses: Master → Music, WorldFX.
##
## Evening 1 contract (E1-4). Call these from the router, or `bind_state()`
## once and let EveningState drive the clock-bound cues:
## - `set_scene_profile("street" | "warehouse" | "safehouse")` crossfades beds.
## - `set_warehouse_blackout(bool)`: breaker trip silences the cooler; restore
##   spins the compressor back up.
## - `play_shutter_close()`: the 22:00 Kissa 08 shutter drop; the café dims.
## - `set_paranoia_tier(tier)`: a low pulse under On the edge and above.
## - `play_last_train()`: the distant train, once, when the clock crosses 23:30.
##   Never random. Held while an overlay is open, so it lands in the world.
##
## Evening 2 additions (E2-4, stems from `art/audio/build_e2_stems.py`):
## - `set_scene_profile("audit_office")`: fluorescent office hum with the rain
##   muffled behind frosted glass; street beds, café and chiller fall silent.
## - `play_intercom_chime()`: the lobby intercom two-tone (Sato leaves his desk).
## - `play_stamp_click()`: the brass ink stamp on the Slot 2 slip.

const C = preload("res://scripts/evening_contracts.gd")

const AUDIO_DIR := "res://assets/audio/"
const BUS_MASTER := "Master"
const BUS_MUSIC := "Music"
const BUS_WORLD := "WorldFX"

## E0 corner stems. `get_loaded_stem_names()` reports exactly these.
const LOOPING_STEMS: Array[String] = ["rain-street", "rain-umbrella", "cafe-ambience", "music-night"]
const ONE_SHOT_STEMS: Array[String] = [
	"footstep-wet-1", "footstep-wet-2", "footstep-wet-3",
	"umbrella-open", "paper-stamp", "stage-chime", "train-distant", "latch-tick",
]
## E1 Evening stems (`art/audio/build_e1_stems.py`).
const EVENING_LOOPING_STEMS: Array[String] = ["warehouse_chiller", "safehouse_rain", "paranoia_pulse"]
const EVENING_ONE_SHOT_STEMS: Array[String] = ["shutter_close", "breaker_trip"]
## E2 Audit Office stems (`art/audio/build_e2_stems.py`), kept in their own set
## so the E1 evening set stays exactly five.
const AUDIT_LOOPING_STEMS: Array[String] = ["audit_office_hum"]
const AUDIT_ONE_SHOT_STEMS: Array[String] = ["intercom_chime", "stamp_click"]

const PROFILE_STREET := C.SCENE_STREET
const PROFILE_WAREHOUSE := C.SCENE_WAREHOUSE
const PROFILE_SAFEHOUSE := C.SCENE_SAFEHOUSE
const PROFILE_AUDIT_OFFICE := C.SCENE_AUDIT_OFFICE
const PROFILES: Array[String] = [PROFILE_STREET, PROFILE_WAREHOUSE, PROFILE_SAFEHOUSE, PROFILE_AUDIT_OFFICE]

const SILENT_DB := -80.0
const RAIN_STREET_DB := -11.0
const RAIN_STREET_UNDER_UMBRELLA_DB := -14.0
## Rain on the warehouse roof: the street bed, far and low.
const RAIN_STREET_ROOF_DB := -27.0
const UMBRELLA_OPEN_DB := -12.0
const UMBRELLA_CLOSED_DB := -40.0
const MUSIC_DB := -17.0
const MUSIC_DUCK_DB := -6.0
const CAFE_DB := -6.0
## After the 22:00 shutters the café is a muffled room behind metal.
const CAFE_CURFEW_DB := -17.0
const CHILLER_DB := -10.0
const SAFEHOUSE_RAIN_DB := -12.0
const PULSE_DB := -20.0
const SHUTTER_DB := -8.0
const SHUTTER_MUFFLED_DB := -19.0
const BREAKER_DB := -7.0
## Audit Office: the hum bed carries its own muffled rain, so the street bed
## stays silent; the intercom and stamp are close, dry cues.
const AUDIT_HUM_DB := -13.0
const INTERCOM_DB := -9.0
const STAMP_DB := -7.0
const TRAIN_STREET_DB := -18.0
const TRAIN_INDOOR_DB := -27.0
const STEP_WALK_DB := -13.0
const STEP_JOG_DB := -9.0
const FADE_SECONDS := 0.6
const BLACKOUT_FADE_SECONDS := 0.35
const SPIN_UP_SECONDS := 1.8
const SPIN_UP_PITCH := 0.55
## The train waits one beat after the action that crossed 23:30.
const TRAIN_DELAY_SECONDS := 0.6

var _streams: Dictionary = {}
var _evening_streams: Dictionary = {}
var _audit_streams: Dictionary = {}
var _load_errors: Array[String] = []
var _built := false
var _started := false
var _umbrella_open := false
var _ducked := false
var _step_index := 0
var _hero: Node3D = null
var _rng := RandomNumberGenerator.new()

var _profile := PROFILE_STREET
var _blackout := false
var _curfew := false
var _tier: int = C.ParanoiaTier.CALM
var _train_played := false
var _train_pending := false
var _train_plays := 0
var _last_cue := ""
var _state: EveningState = null

var _rain_street: AudioStreamPlayer
var _rain_umbrella: AudioStreamPlayer
var _music: AudioStreamPlayer
var _ui: AudioStreamPlayer
var _sfx: AudioStreamPlayer
var _world_sfx: AudioStreamPlayer
var _train: AudioStreamPlayer
var _train_timer: Timer
var _cafe_3d: AudioStreamPlayer3D
var _footstep_3d: AudioStreamPlayer3D
var _chiller_3d: AudioStreamPlayer3D
var _safehouse_rain: AudioStreamPlayer
var _pulse: AudioStreamPlayer
var _audit_hum: AudioStreamPlayer
var _tweens: Dictionary = {}
## player -> target volume_db, so checks read intent, not a tween midway.
var _targets: Dictionary = {}


func _ready() -> void:
	_rng.randomize()
	_ensure_built()
	if _started:
		_start_loops()


func _exit_tree() -> void:
	for child in get_children():
		if child is AudioStreamPlayer:
			(child as AudioStreamPlayer).stop()
		elif child is AudioStreamPlayer3D:
			(child as AudioStreamPlayer3D).stop()


func _process(_delta: float) -> void:
	if _hero != null and is_instance_valid(_hero) and _hero.is_inside_tree():
		_footstep_3d.global_position = _hero.global_position + Vector3(0.0, 0.1, 0.0)


## `anchors`: {"cafe": Vector3, "cooler": Vector3, "hero": Node3D}.
## Missing keys degrade to defaults.
func setup(anchors: Dictionary) -> void:
	_ensure_built()
	var cafe: Variant = anchors.get("cafe", null)
	if cafe is Vector3:
		_cafe_3d.position = cafe
	var cooler: Variant = anchors.get("cooler", null)
	if cooler is Vector3:
		_chiller_3d.position = cooler
	var hero: Variant = anchors.get("hero", null)
	_hero = hero as Node3D if hero is Node3D else null
	_started = true
	if is_inside_tree():
		_start_loops()


func play_footstep(jogging: bool) -> void:
	_ensure_built()
	_step_index = (_step_index + 1) % 3
	var stream: AudioStream = _streams.get("footstep-wet-%d" % (_step_index + 1))
	if stream == null or not _footstep_3d.is_inside_tree():
		return
	_footstep_3d.stream = stream
	_footstep_3d.pitch_scale = _rng.randf_range(0.94, 1.07)
	_footstep_3d.volume_db = (STEP_JOG_DB if jogging else STEP_WALK_DB) + _rng.randf_range(-1.0, 1.0)
	_footstep_3d.play()


## The umbrella only exists outdoors: indoors it stays folded and silent.
func set_umbrella_open(is_open: bool, play_sfx: bool = true) -> void:
	_ensure_built()
	var next := is_open and _profile == PROFILE_STREET
	if next == _umbrella_open:
		return
	_umbrella_open = next
	if play_sfx and next:
		_play_one_shot(_sfx, "umbrella-open", -10.0)
	_apply_beds()


func is_umbrella_open() -> bool:
	return _umbrella_open


func set_overlay_ducking(ducked: bool) -> void:
	_ensure_built()
	if ducked == _ducked:
		return
	_ducked = ducked
	_fade(_music, MUSIC_DB + (MUSIC_DUCK_DB if ducked else 0.0))
	# The distant train is a world cue: hold it while Pause/Dialogue/Phone is open.
	if _train_timer != null:
		_train_timer.paused = ducked


func play_clue_sfx() -> void:
	_play_one_shot(_sfx, "paper-stamp", -8.0)


func play_ui_tick() -> void:
	_play_one_shot(_ui, "latch-tick", -18.0)


func play_chime() -> void:
	_play_one_shot(_sfx, "stage-chime", -10.0)


func toggle_mute() -> bool:
	var index := AudioServer.get_bus_index(BUS_MASTER)
	AudioServer.set_bus_mute(index, not AudioServer.is_bus_mute(index))
	return AudioServer.is_bus_mute(index)


func is_muted() -> bool:
	return AudioServer.is_bus_mute(AudioServer.get_bus_index(BUS_MASTER))


func set_bus_linear(bus_name: String, value: float) -> void:
	var index := AudioServer.get_bus_index(_bus_alias(bus_name))
	if index < 0:
		return
	var v := clampf(value, 0.0, 1.0)
	AudioServer.set_bus_volume_db(index, linear_to_db(v) if v > 0.0001 else -80.0)


func get_bus_linear(bus_name: String) -> float:
	var index := AudioServer.get_bus_index(_bus_alias(bus_name))
	if index < 0:
		return 0.0
	var db := AudioServer.get_bus_volume_db(index)
	return 0.0 if db <= -79.9 else clampf(db_to_linear(db), 0.0, 1.0)


# --- Evening 1 soundscape -------------------------------------------------

## Crossfades the beds for the mounted room. Unknown ids fall back to street.
## Leaving the warehouse clears the blackout (the storekeeper resets the
## breaker), matching EveningState.enter_scene().
func set_scene_profile(profile: String) -> void:
	_ensure_built()
	var next := profile if PROFILES.has(profile) else PROFILE_STREET
	if not PROFILES.has(profile):
		push_warning("CornerAudio: unknown scene profile '%s'" % profile)
	if next == _profile:
		return
	if _profile == PROFILE_WAREHOUSE:
		_blackout = false
		_chiller_3d.pitch_scale = 1.0
	_profile = next
	if _profile != PROFILE_STREET:
		_umbrella_open = false
	_apply_beds()


func get_scene_profile() -> String:
	return _profile


## Breaker trip: clunk, the cooler winds down to silence. Restore: the
## compressor spins back up from low pitch.
func set_warehouse_blackout(active: bool) -> void:
	_ensure_built()
	if active == _blackout:
		return
	_blackout = active
	if active:
		if _profile == PROFILE_WAREHOUSE:
			_play_one_shot(_world_sfx, "breaker_trip", BREAKER_DB)
		_set_loop(_chiller_3d, SILENT_DB, BLACKOUT_FADE_SECONDS)
		return
	_spin_up_chiller()


func is_warehouse_blackout() -> bool:
	return _blackout


## 22:00 curfew: the Kissa 08 shutter drops. Muffled from the safehouse
## upstairs, inaudible inside the warehouse. Returns true when it was heard.
func play_shutter_close() -> bool:
	_ensure_built()
	_curfew = true
	_apply_beds()
	match _profile:
		PROFILE_STREET:
			_play_one_shot(_world_sfx, "shutter_close", SHUTTER_DB)
			return true
		PROFILE_SAFEHOUSE, PROFILE_AUDIT_OFFICE:
			_play_one_shot(_world_sfx, "shutter_close", SHUTTER_MUFFLED_DB)
			return true
	return false


func is_curfew_audio() -> bool:
	return _curfew


## On the edge (and Breakdown) bring in the low pulse; Calm and Tense stay quiet.
func set_paranoia_tier(tier: int) -> void:
	_ensure_built()
	_tier = tier
	_set_loop(_pulse, PULSE_DB if tier >= C.ParanoiaTier.ON_EDGE else SILENT_DB, FADE_SECONDS * 2.0)


func get_paranoia_tier() -> int:
	return _tier


## The distant train, exactly once per run, a beat after the clock crosses
## 23:30. Returns false when it already passed this run.
func play_last_train() -> bool:
	_ensure_built()
	if _train_played:
		return false
	_train_played = true
	_train_pending = true
	if _train_timer.is_inside_tree():
		_train_timer.paused = _ducked
		_train_timer.start(TRAIN_DELAY_SECONDS)
	else:
		_on_train_timer()
	return true


## Lobby intercom buzz (Audit Office). Returns false outside the office.
func play_intercom_chime() -> bool:
	_ensure_built()
	if _profile != PROFILE_AUDIT_OFFICE:
		return false
	_play_one_shot(_world_sfx, "intercom_chime", INTERCOM_DB)
	return true


## The brass ink stamp on the Slot 2 slip (an interaction cue, any room).
func play_stamp_click() -> void:
	_play_one_shot(_sfx, "stamp_click", STAMP_DB)


func is_last_train_pending() -> bool:
	return _train_pending


func get_train_play_count() -> int:
	return _train_plays


## New Game / Restart: forget the clock-bound cues and return to the street.
func reset_evening() -> void:
	_ensure_built()
	_train_played = false
	_train_pending = false
	_train_timer.stop()
	_curfew = false
	_blackout = false
	_chiller_3d.pitch_scale = 1.0
	set_paranoia_tier(C.ParanoiaTier.CALM)
	set_scene_profile(PROFILE_STREET)
	_apply_beds()


## Let EveningState drive the clock-bound cues: 22:00 shutter, 23:30 train and
## the Paranoia pulse. Rewinds (Restart/Continue) re-arm the cues silently.
func bind_state(state: EveningState) -> void:
	unbind_state()
	_state = state
	if _state == null:
		return
	_state.curfew_started.connect(_on_state_curfew)
	_state.last_train_passed.connect(_on_state_last_train)
	_state.paranoia_changed.connect(set_paranoia_tier)
	_state.clock_changed.connect(_on_state_clock)
	_sync_from_state()


func unbind_state() -> void:
	if _state == null:
		return
	if _state.curfew_started.is_connected(_on_state_curfew):
		_state.curfew_started.disconnect(_on_state_curfew)
		_state.last_train_passed.disconnect(_on_state_last_train)
		_state.paranoia_changed.disconnect(set_paranoia_tier)
		_state.clock_changed.disconnect(_on_state_clock)
	_state = null


# --- Diagnostics for the headless checks ------------------------------------

## The E0 corner stems that loaded (exactly 12 when complete).
func get_loaded_stem_names() -> Array[String]:
	var names: Array[String] = []
	for key in _streams.keys():
		names.append(String(key))
	names.sort()
	return names


## The E1 Evening stems that loaded (exactly 5 when complete).
func get_loaded_evening_stem_names() -> Array[String]:
	var names: Array[String] = []
	for key in _evening_streams.keys():
		names.append(String(key))
	names.sort()
	return names


## The E2 Audit Office stems that loaded (exactly 3 when complete).
func get_loaded_audit_stem_names() -> Array[String]:
	var names: Array[String] = []
	for key in _audit_streams.keys():
		names.append(String(key))
	names.sort()
	return names


func get_load_errors() -> Array[String]:
	return _load_errors


## Target level of a bed: rain_street, rain_umbrella, cafe, music, chiller,
## safehouse_rain, pulse, audit_hum. SILENT_DB when faded out.
func get_bed_target_db(bed: String) -> float:
	var player := _bed(bed)
	if player == null:
		return SILENT_DB
	return float(_targets.get(player, player.get("volume_db")))


func is_bed_playing(bed: String) -> bool:
	var player := _bed(bed)
	return player != null and bool(player.get("playing"))


## Stem name of the last one-shot cue that played ("" before any).
func get_last_cue() -> String:
	return _last_cue


# --- Internals -----------------------------------------------------------

func _ensure_built() -> void:
	if _built:
		return
	_built = true
	_ensure_buses()
	_load_streams()

	_rain_street = _make_player("RainStreet", "rain-street", BUS_WORLD, RAIN_STREET_DB)
	_rain_umbrella = _make_player("RainUmbrella", "rain-umbrella", BUS_WORLD, UMBRELLA_CLOSED_DB)
	_music = _make_player("MusicNight", "music-night", BUS_MUSIC, MUSIC_DB)
	_ui = _make_player("UiCue", "", BUS_WORLD, -18.0)
	_sfx = _make_player("InteractionCue", "", BUS_WORLD, -8.0)
	_world_sfx = _make_player("WorldCue", "", BUS_WORLD, -8.0)
	_train = _make_player("TrainDistant", "train-distant", BUS_WORLD, TRAIN_STREET_DB)
	_safehouse_rain = _make_player("SafehouseRain", "", BUS_WORLD, SILENT_DB)
	_safehouse_rain.stream = _evening_streams.get("safehouse_rain")
	_pulse = _make_player("ParanoiaPulse", "", BUS_WORLD, SILENT_DB)
	_pulse.stream = _evening_streams.get("paranoia_pulse")
	_audit_hum = _make_player("AuditOfficeHum", "", BUS_WORLD, SILENT_DB)
	_audit_hum.stream = _audit_streams.get("audit_office_hum")

	_cafe_3d = AudioStreamPlayer3D.new()
	_cafe_3d.name = "CafeAmbience3D"
	_cafe_3d.stream = _streams.get("cafe-ambience")
	_cafe_3d.bus = BUS_WORLD
	_cafe_3d.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
	_cafe_3d.unit_size = 3.5
	# 26 m: the cafe fades under the rain past the van (16.1 m) instead of a hard cull.
	_cafe_3d.max_distance = 26.0
	_cafe_3d.volume_db = CAFE_DB
	add_child(_cafe_3d)

	# The Lot 041 cooler hums from its own corner of the 14 × 10 m bay.
	_chiller_3d = AudioStreamPlayer3D.new()
	_chiller_3d.name = "WarehouseChiller3D"
	_chiller_3d.stream = _evening_streams.get("warehouse_chiller")
	_chiller_3d.bus = BUS_WORLD
	_chiller_3d.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
	_chiller_3d.unit_size = 4.0
	_chiller_3d.max_distance = 22.0
	_chiller_3d.volume_db = SILENT_DB
	add_child(_chiller_3d)

	_footstep_3d = AudioStreamPlayer3D.new()
	_footstep_3d.name = "Footstep3D"
	_footstep_3d.bus = BUS_WORLD
	_footstep_3d.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
	_footstep_3d.unit_size = 4.0
	_footstep_3d.max_distance = 24.0
	_footstep_3d.max_polyphony = 2
	add_child(_footstep_3d)

	# One-shot deferral for the 23:30 train (never a random schedule).
	_train_timer = Timer.new()
	_train_timer.name = "TrainTimer"
	_train_timer.one_shot = true
	_train_timer.timeout.connect(_on_train_timer)
	add_child(_train_timer)

	_targets[_rain_street] = RAIN_STREET_DB
	_targets[_rain_umbrella] = UMBRELLA_CLOSED_DB
	_targets[_music] = MUSIC_DB
	_targets[_cafe_3d] = CAFE_DB
	_targets[_chiller_3d] = SILENT_DB
	_targets[_safehouse_rain] = SILENT_DB
	_targets[_pulse] = SILENT_DB
	_targets[_audit_hum] = SILENT_DB


func _ensure_buses() -> void:
	for bus_name in [BUS_MUSIC, BUS_WORLD]:
		if AudioServer.get_bus_index(bus_name) >= 0:
			continue
		AudioServer.add_bus()
		var index := AudioServer.bus_count - 1
		AudioServer.set_bus_name(index, bus_name)
		AudioServer.set_bus_send(index, BUS_MASTER)


func _load_streams() -> void:
	_load_set(LOOPING_STEMS, ONE_SHOT_STEMS, _streams)
	_load_set(EVENING_LOOPING_STEMS, EVENING_ONE_SHOT_STEMS, _evening_streams)
	_load_set(AUDIT_LOOPING_STEMS, AUDIT_ONE_SHOT_STEMS, _audit_streams)


func _load_set(looping: Array[String], one_shots: Array[String], into: Dictionary) -> void:
	for stem in looping + one_shots:
		var path := "%s%s.mp3" % [AUDIO_DIR, stem]
		var stream: AudioStream = null
		if ResourceLoader.exists(path):
			stream = load(path) as AudioStream
		if stream == null:
			_load_errors.append(path)
			continue
		if stream is AudioStreamMP3:
			(stream as AudioStreamMP3).loop = looping.has(stem)
		into[stem] = stream


func _make_player(node_name: String, stem: String, bus: String, volume: float) -> AudioStreamPlayer:
	var player := AudioStreamPlayer.new()
	player.name = node_name
	player.bus = bus
	player.volume_db = volume
	if not stem.is_empty():
		player.stream = _streams.get(stem)
	add_child(player)
	return player


func _start_loops() -> void:
	_apply_beds()


## One place decides every bed level from profile, umbrella, curfew,
## blackout and tier, so transitions never leave a bed stranded.
func _apply_beds() -> void:
	if not _built:
		return
	var street := _profile == PROFILE_STREET
	var rain_db := SILENT_DB
	if street:
		rain_db = RAIN_STREET_UNDER_UMBRELLA_DB if _umbrella_open else RAIN_STREET_DB
	elif _profile == PROFILE_WAREHOUSE:
		rain_db = RAIN_STREET_ROOF_DB
	_set_loop(_rain_street, rain_db)
	_set_loop(_rain_umbrella, UMBRELLA_OPEN_DB if street and _umbrella_open else UMBRELLA_CLOSED_DB, FADE_SECONDS, true)
	_set_loop(_cafe_3d, (CAFE_CURFEW_DB if _curfew else CAFE_DB) if street else SILENT_DB)
	_set_loop(_music, MUSIC_DB + (MUSIC_DUCK_DB if _ducked else 0.0), FADE_SECONDS, true)
	if not (_profile == PROFILE_WAREHOUSE and _blackout):
		_set_loop(_chiller_3d, CHILLER_DB if _profile == PROFILE_WAREHOUSE else SILENT_DB)
	_set_loop(_safehouse_rain, SAFEHOUSE_RAIN_DB if _profile == PROFILE_SAFEHOUSE else SILENT_DB)
	_set_loop(_audit_hum, AUDIT_HUM_DB if _profile == PROFILE_AUDIT_OFFICE else SILENT_DB)
	_set_loop(_pulse, PULSE_DB if _tier >= C.ParanoiaTier.ON_EDGE else SILENT_DB, FADE_SECONDS * 2.0)


## Fade a looping bed to `target_db`. Audible targets start the player;
## silent targets stop it once the fade lands. `keep_running` beds (music,
## umbrella patter) idle at their floor instead of stopping, as in E0.
func _set_loop(player: Node, target_db: float, seconds: float = FADE_SECONDS, keep_running: bool = false) -> void:
	if player == null:
		return
	_targets[player] = target_db
	var audible := target_db > SILENT_DB + 0.5
	if not _started:
		player.set("volume_db", target_db)
		return
	var stream: AudioStream = player.get("stream")
	if (audible or keep_running) and stream != null and player.is_inside_tree() and not bool(player.get("playing")):
		player.set("volume_db", SILENT_DB if audible and not keep_running else target_db)
		player.call("play")
	_fade(player, target_db, seconds, not audible and not keep_running)


func _spin_up_chiller() -> void:
	if _profile != PROFILE_WAREHOUSE or not _started:
		_apply_beds()
		return
	_chiller_3d.pitch_scale = SPIN_UP_PITCH
	_set_loop(_chiller_3d, CHILLER_DB, SPIN_UP_SECONDS)
	if _chiller_3d.is_inside_tree():
		var tween := create_tween()
		tween.tween_property(_chiller_3d, "pitch_scale", 1.0, SPIN_UP_SECONDS).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	else:
		_chiller_3d.pitch_scale = 1.0


func _on_train_timer() -> void:
	if not _train_pending:
		return
	_train_pending = false
	if _train.stream == null:
		return
	_train.volume_db = TRAIN_STREET_DB if _profile == PROFILE_STREET else TRAIN_INDOOR_DB
	if _train.is_inside_tree():
		_train.play()
	_train_plays += 1
	_last_cue = "train-distant"


func _play_one_shot(player: AudioStreamPlayer, stem: String, volume: float) -> void:
	_ensure_built()
	var stream: AudioStream = _streams.get(stem, _evening_streams.get(stem, _audit_streams.get(stem)))
	if stream == null or not player.is_inside_tree():
		return
	player.stream = stream
	player.volume_db = volume
	player.play()
	_last_cue = stem


func _fade(player: Node, target_db: float, seconds: float = FADE_SECONDS, stop_after: bool = false) -> void:
	_targets[player] = target_db
	if _tweens.has(player):
		var old: Tween = _tweens[player]
		if old != null and old.is_valid():
			old.kill()
	if not player.is_inside_tree():
		player.set("volume_db", target_db)
		return
	var tween := create_tween()
	tween.tween_property(player, "volume_db", target_db, seconds).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	if stop_after:
		tween.tween_callback(Callable(player, "stop"))
	_tweens[player] = tween


func _bed(bed: String) -> Node:
	match bed:
		"rain_street":
			return _rain_street
		"rain_umbrella":
			return _rain_umbrella
		"cafe":
			return _cafe_3d
		"music":
			return _music
		"chiller":
			return _chiller_3d
		"safehouse_rain":
			return _safehouse_rain
		"pulse":
			return _pulse
		"audit_hum":
			return _audit_hum
	return null


func _sync_from_state() -> void:
	_curfew = _state.is_curfew()
	_train_played = _state.clock_minutes >= C.TIME_LAST_TRAIN
	_train_pending = false
	_tier = _state.get_tier()
	_apply_beds()


func _on_state_curfew() -> void:
	play_shutter_close()


func _on_state_last_train() -> void:
	play_last_train()


## Restart/Continue can rewind the clock: re-arm cues that now lie ahead.
func _on_state_clock(minutes: int) -> void:
	if minutes < C.TIME_LAST_TRAIN and _train_played:
		_train_played = false
		_train_pending = false
		_train_timer.stop()
	if minutes < C.TIME_CURFEW and _curfew:
		_curfew = false
		_apply_beds()


func _bus_alias(bus_name: String) -> String:
	match bus_name:
		"World", "World & FX", "WorldFx", "FX", "World FX":
			return BUS_WORLD
		_:
			return bus_name
