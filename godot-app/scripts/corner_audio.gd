class_name CornerAudio
extends Node
## Ambient beds, spatial café room tone, wet footsteps and UI cues for the corner.
##
## All stems are original procedural audio copied from the web slice
## (`the-getaway/public/audio/level0/`). Buses: Master → Music, WorldFX.

const AUDIO_DIR := "res://assets/audio/"
const BUS_MASTER := "Master"
const BUS_MUSIC := "Music"
const BUS_WORLD := "WorldFX"

const LOOPING_STEMS: Array[String] = ["rain-street", "rain-umbrella", "cafe-ambience", "music-night"]
const ONE_SHOT_STEMS: Array[String] = [
	"footstep-wet-1", "footstep-wet-2", "footstep-wet-3",
	"umbrella-open", "paper-stamp", "stage-chime", "train-distant", "latch-tick",
]

const RAIN_STREET_DB := -11.0
const RAIN_STREET_UNDER_UMBRELLA_DB := -14.0
const UMBRELLA_OPEN_DB := -12.0
const UMBRELLA_CLOSED_DB := -40.0
const MUSIC_DB := -17.0
const MUSIC_DUCK_DB := -6.0
const CAFE_DB := -6.0
const STEP_WALK_DB := -13.0
const STEP_JOG_DB := -9.0
const FADE_SECONDS := 0.6

var _streams: Dictionary = {}
var _load_errors: Array[String] = []
var _built := false
var _started := false
var _umbrella_open := false
var _ducked := false
var _step_index := 0
var _hero: Node3D = null
var _rng := RandomNumberGenerator.new()

var _rain_street: AudioStreamPlayer
var _rain_umbrella: AudioStreamPlayer
var _music: AudioStreamPlayer
var _ui: AudioStreamPlayer
var _sfx: AudioStreamPlayer
var _train: AudioStreamPlayer
var _train_timer: Timer
var _cafe_3d: AudioStreamPlayer3D
var _footstep_3d: AudioStreamPlayer3D
var _tweens: Dictionary = {}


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


## `anchors`: {"cafe": Vector3, "hero": Node3D}. Missing keys degrade to defaults.
func setup(anchors: Dictionary) -> void:
	_ensure_built()
	var cafe: Variant = anchors.get("cafe", null)
	if cafe is Vector3:
		_cafe_3d.position = cafe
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


func set_umbrella_open(is_open: bool, play_sfx: bool = true) -> void:
	_ensure_built()
	if is_open == _umbrella_open:
		return
	_umbrella_open = is_open
	if play_sfx and is_open:
		_play_one_shot(_sfx, "umbrella-open", -10.0)
	_fade(_rain_umbrella, UMBRELLA_OPEN_DB if is_open else UMBRELLA_CLOSED_DB)
	_fade(_rain_street, RAIN_STREET_UNDER_UMBRELLA_DB if is_open else RAIN_STREET_DB)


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


## Diagnostics for the headless check.
func get_loaded_stem_names() -> Array[String]:
	var names: Array[String] = []
	for key in _streams.keys():
		names.append(String(key))
	names.sort()
	return names


func get_load_errors() -> Array[String]:
	return _load_errors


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
	_train = _make_player("TrainDistant", "train-distant", BUS_WORLD, -20.0)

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

	_footstep_3d = AudioStreamPlayer3D.new()
	_footstep_3d.name = "Footstep3D"
	_footstep_3d.bus = BUS_WORLD
	_footstep_3d.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
	_footstep_3d.unit_size = 4.0
	_footstep_3d.max_distance = 24.0
	_footstep_3d.max_polyphony = 2
	add_child(_footstep_3d)

	_train_timer = Timer.new()
	_train_timer.name = "TrainTimer"
	_train_timer.one_shot = true
	_train_timer.timeout.connect(_on_train_timer)
	add_child(_train_timer)


func _ensure_buses() -> void:
	for bus_name in [BUS_MUSIC, BUS_WORLD]:
		if AudioServer.get_bus_index(bus_name) >= 0:
			continue
		AudioServer.add_bus()
		var index := AudioServer.bus_count - 1
		AudioServer.set_bus_name(index, bus_name)
		AudioServer.set_bus_send(index, BUS_MASTER)


func _load_streams() -> void:
	for stem in LOOPING_STEMS + ONE_SHOT_STEMS:
		var path := "%s%s.mp3" % [AUDIO_DIR, stem]
		var stream: AudioStream = null
		if ResourceLoader.exists(path):
			stream = load(path) as AudioStream
		if stream == null:
			_load_errors.append(path)
			continue
		if stream is AudioStreamMP3:
			(stream as AudioStreamMP3).loop = LOOPING_STEMS.has(stem)
		_streams[stem] = stream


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
	for player: Node in [_rain_street, _rain_umbrella, _music, _cafe_3d]:
		if player is AudioStreamPlayer and (player as AudioStreamPlayer).stream != null and not (player as AudioStreamPlayer).playing:
			(player as AudioStreamPlayer).play()
		elif player is AudioStreamPlayer3D and (player as AudioStreamPlayer3D).stream != null and not (player as AudioStreamPlayer3D).playing:
			(player as AudioStreamPlayer3D).play()
	_schedule_train()


func _schedule_train() -> void:
	if _train_timer.is_inside_tree():
		_train_timer.start(_rng.randf_range(45.0, 80.0))


func _on_train_timer() -> void:
	if _train.stream != null:
		_train.volume_db = _rng.randf_range(-22.0, -17.0)
		_train.play()
	_schedule_train()


func _play_one_shot(player: AudioStreamPlayer, stem: String, volume: float) -> void:
	_ensure_built()
	var stream: AudioStream = _streams.get(stem)
	if stream == null or not player.is_inside_tree():
		return
	player.stream = stream
	player.volume_db = volume
	player.play()


func _fade(player: Node, target_db: float) -> void:
	if _tweens.has(player):
		var old: Tween = _tweens[player]
		if old != null and old.is_valid():
			old.kill()
	if not player.is_inside_tree():
		player.set("volume_db", target_db)
		return
	var tween := create_tween()
	tween.tween_property(player, "volume_db", target_db, FADE_SECONDS).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_tweens[player] = tween


func _bus_alias(bus_name: String) -> String:
	match bus_name:
		"World", "World & FX", "WorldFx", "FX", "World FX":
			return BUS_WORLD
		_:
			return bus_name
