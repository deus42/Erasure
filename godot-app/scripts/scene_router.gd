class_name SceneRouter
extends Node
## Persistent services outlive the one mounted room. Each room owns its
## region, Hero, camera, WorldInteraction and Hero-mounted listener.
##
## The router owns the campaign and the run:
## - one CampaignStore (`--campaign-path` aware) for the Evening 1 -> 2 carryover
##   and the evening a relaunch resumes (`last_evening`);
## - per evening, one EveningState, DialogueStore (Evening2Store on Evening 2),
##   ReconciliationStore and SaveStore (`--save-path` aware, one file per
##   evening);
## - CornerAudio and CornerHud, which survive every room and evening swap.
## It swaps the four rooms (street, warehouse, safehouse, Audit Office), keeps
## the mounted room in step with the clock, and answers the HUD's run controls
## (Restart, New Game, Continue, Stay, the Evening 1/2 switcher).
##
## QA flags: `--save-path <path>` isolates the run saves (Evening 2 uses a
## sibling file), `--campaign-path <path>` isolates the campaign, `--evening 1|2`
## overrides which evening boots. A run that passes `--save-path` without
## `--campaign-path` gets a campaign file next to the save, so automated runs
## never touch the player's campaign.

signal room_changed(scene_id: String, spawn_id: String)
signal transition_failed(scene_id: String, spawn_id: String)
## After every evening swap (and once at boot), with the evening now running.
signal evening_changed(evening_id: int)

const Contracts = preload("res://scripts/evening_contracts.gd")
const NAV_TIMEOUT := 300
const FADE_SECONDS := .22

@onready var audio: CornerAudio = $CornerAudio
@onready var hud: CornerHud = $CornerHud
@onready var _curtain: ColorRect = $Fade/Curtain
var campaign: CampaignStore
var evening_id := Contracts.EVENING_1
var state: EveningState
var store: DialogueStore
var reconciliation: ReconciliationStore
var save_store: SaveStore
var active_room: Node3D
var scene_id := ""
var spawn_id := ""
var transitioning := false
var reduced_motion := false
## Optional E1 integration adapter. It must return a synchronous InteractionResult.
var interaction_handler: Callable


func _ready() -> void:
	campaign = CampaignStore.new(campaign_path_from_cmdline())
	# `--evening` picks the evening for this launch only; the campaign keeps
	# `last_evening` until the player switches.
	var requested := evening_from_cmdline()
	_install_evening(requested if requested != 0 else campaign.last_evening)

	hud.transition_requested.connect(transition_to)
	hud.restart_requested.connect(_on_restart_requested)
	hud.new_game_requested.connect(_on_new_game_requested)
	hud.continue_requested.connect(_on_continue_requested)
	hud.stay_requested.connect(_on_stay_requested)
	hud.evening_switch_requested.connect(_on_evening_switch_requested)
	evening_changed.emit(evening_id)
	transition_to(state.current_scene, _spawn_for(state.current_scene))


func _exit_tree() -> void:
	_release_evening()


# --- Command line -----------------------------------------------------------------

## `--campaign-path` when given; otherwise a sibling of `--save-path`
## (`/tmp/qa.json` -> `/tmp/qa_campaign.json`); otherwise the player campaign.
static func campaign_path_from_cmdline() -> String:
	var explicit := CampaignStore.path_from_cmdline()
	if explicit != Contracts.DEFAULT_CAMPAIGN_PATH:
		return explicit
	var save_override := SaveStore.cmdline_override()
	if save_override.is_empty():
		return Contracts.DEFAULT_CAMPAIGN_PATH
	var ext := save_override.get_extension()
	if ext.is_empty():
		return save_override + "_campaign"
	return "%s_campaign.%s" % [save_override.get_basename(), ext]


## `--evening 1|2` or `--evening=1|2` (user or engine args); 0 when absent.
static func evening_from_cmdline() -> int:
	var args := OS.get_cmdline_user_args() + OS.get_cmdline_args()
	for i in args.size():
		var arg := String(args[i])
		var value := ""
		if arg == "--evening" and i + 1 < args.size():
			value = String(args[i + 1])
		elif arg.begins_with("--evening="):
			value = arg.trim_prefix("--evening=")
		if value == "1":
			return Contracts.EVENING_1
		if value == "2":
			return Contracts.EVENING_2
	return 0


# --- Evening services -------------------------------------------------------------

## Builds the evening's own EveningState, store, terminal and save slot, then
## resumes that evening's autosave or starts a fresh 20:30 run. The previous
## evening's services are released first; its save file is never written.
## Evening 2 starts from the campaign carryover (canonical defaults until
## Evening 1 is finished). A resumed run keeps the carryover it was saved with.
func _install_evening(next: int) -> void:
	var lang := store.lang if store else ""
	_release_evening()
	evening_id = Contracts.EVENING_2 if next == Contracts.EVENING_2 else Contracts.EVENING_1
	state = EveningState.new()
	if evening_id == Contracts.EVENING_2:
		state.configure_evening(Contracts.EVENING_2, campaign.get_evening2_carryover())
		store = Evening2Store.new(state)
	else:
		store = DialogueStore.new(state)
	store.campaign_enabled = true
	if not lang.is_empty():
		store.set_language(lang)
	reconciliation = ReconciliationStore.new(state)
	save_store = SaveStore.new("", evening_id)
	save_store.bind(state, store)
	# Relaunch with a live autosave resumes that run in place: its own clock,
	# room, flags and Restart baseline (departure + lock come from the same
	# file), so nothing is borrowed and the first action cannot overwrite a
	# save the player never got back to. Otherwise: a fresh 20:30 run.
	var resumed := save_store.has_continue() and save_store.load_continue(state, store)
	if not resumed:
		save_store.start_new_game(state, store)

	hud.setup(store, audio, state, reconciliation, save_store)
	audio.bind_state(state)
	# Live room reactions: 21:30 Ban leaves, 22:00 curfew, breaker blackout,
	# safehouse ready LED, 21:15/23:30 Audit Office. Rooms also listen to the
	# store; both paths are idempotent.
	state.state_changed.connect(_sync_room)
	state.clock_changed.connect(_on_clock_changed)
	state.curfew_started.connect(_sync_room)
	state.ban_departed.connect(_sync_room)
	state.naila_departed.connect(_sync_room)
	state.ending_triggered.connect(_on_ending_triggered)


## Drops every connection this router (and the save slot and audio) holds on
## the current evening, so the old state, store and terminal free with it.
func _release_evening() -> void:
	if save_store:
		save_store.unbind()
	if audio:
		audio.unbind_state()
	if state:
		state.state_changed.disconnect(_sync_room)
		state.clock_changed.disconnect(_on_clock_changed)
		state.curfew_started.disconnect(_sync_room)
		state.ban_departed.disconnect(_sync_room)
		state.naila_departed.disconnect(_sync_room)
		state.ending_triggered.disconnect(_on_ending_triggered)


# --- Rooms ------------------------------------------------------------------------

func _fade(alpha: float) -> void:
	if reduced_motion or DisplayServer.get_name() == "headless":
		_curtain.modulate.a = alpha
		return
	var tween := create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tween.tween_property(_curtain, "modulate:a", alpha, FADE_SECONDS)
	await tween.finished


func _unmount() -> void:
	if not active_room:
		return
	if active_room.navigation_is_ready:
		active_room.deactivate_room()
	active_room.queue_free()
	active_room = null
	scene_id = ""
	spawn_id = ""
	# Clear the old navigation map revision and restore August's renderer
	# settings before the next room snapshots them.
	await get_tree().process_frame
	await get_tree().process_frame


func _has_spawn(scene: PackedScene, spawn: String) -> bool:
	var tree := scene.get_state()
	for index in tree.get_node_count():
		if str(tree.get_node_path(index)) == "./Spawns/" + spawn and tree.get_node_type(index) == &"Marker3D":
			return true
	return false


func _destination(target: String, spawn: String) -> PackedScene:
	var path: String = Contracts.SCENE_PATHS.get(target, "")
	if path.is_empty() or not ResourceLoader.exists(path):
		return null
	var scene := load(path) as PackedScene
	return scene if scene and _has_spawn(scene, spawn) else null


## The one HUD -> router path for doors (the Audit Office also forwards the
## HUD's request on its own signal for direct hosts; the router never listens
## to that, so a door dispatches once).
func transition_to(target: String, spawn: String) -> bool:
	if transitioning:
		return false
	var scene := _destination(target, spawn)
	if not scene:
		transition_failed.emit(target, spawn)
		return false

	transitioning = true
	var handle_input := hud.handle_input
	hud.handle_input = false
	_curtain.show()
	if active_room:
		hud.close_modals()
		active_room.interaction.set_ui_blocking(true)
		await _fade(1.)
	await _unmount()
	var mounted := await _mount(scene, target, spawn, handle_input)
	transitioning = false
	if not mounted:
		transition_failed.emit(target, spawn)
		return false
	room_changed.emit(target, spawn)
	return true


## Attaches the services before the room enters the tree, waits for its
## navigation, places the Hero on the serialized spawn marker, activates the
## room and releases input after the fade.
func _mount(scene: PackedScene, target: String, spawn: String, handle_input: bool) -> bool:
	active_room = scene.instantiate() as Node3D
	active_room.attach_services(store, audio, hud)
	add_child(active_room)
	for frame in NAV_TIMEOUT:
		if active_room.navigation_is_ready:
			break
		await get_tree().physics_frame
	hud.handle_input = handle_input
	if not active_room.navigation_is_ready:
		push_error("Navigation timeout for %s after %d physics frames" % [target, NAV_TIMEOUT])
		await _unmount()
		_curtain.hide()
		return false

	var marker: Marker3D = active_room.get_node("Spawns/" + spawn)
	var hero: CharacterBody3D = active_room.hero
	hero.global_position = marker.global_position
	hero.reset_physics_interpolation()
	active_room.get_node("Camera").set_view(hero.global_position + Vector3.UP * 1.35, 1., true)
	scene_id = target
	spawn_id = spawn
	if state.current_scene != target:
		# Leaving the Audit Office here also clears this visit's intercom trip.
		state.enter_scene(target)
	audio.set_scene_profile(target)
	active_room.activate_room()
	active_room.interaction.dispatch = _dispatch
	# The vinyl umbrella is a rule, not only a prop: camera exposure reads it.
	active_room.hero.umbrella_toggled.connect(_on_umbrella_toggled)
	state.set_umbrella(active_room.hero.is_umbrella_open())
	_mount_audio()
	active_room.apply_evening_state(state)
	hud.handle_input = false
	await _fade(0.)
	_curtain.hide()
	hud.handle_input = handle_input
	active_room.interaction.set_ui_blocking(hud.is_modal_open())
	return true


## Every mount: the room's spatial anchors and, inside the bay, the breaker state.
func _mount_audio() -> void:
	audio.setup(active_room.get_spatial_anchors())
	if scene_id == Contracts.SCENE_WAREHOUSE:
		audio.set_warehouse_blackout(state.flag("warehouse_breaker_tripped"))


## Keeps the mounted room (and the bay's chiller) in step with the simulation.
## Skipped once the run has moved on to another scene: that room is leaving.
func _sync_room() -> void:
	if not active_room or not active_room.navigation_is_ready or state.current_scene != scene_id:
		return
	if scene_id == Contracts.SCENE_WAREHOUSE:
		audio.set_warehouse_blackout(state.flag("warehouse_breaker_tripped"))
	active_room.apply_evening_state(state)


func _on_clock_changed(_minutes: int) -> void:
	_sync_room()


func _on_umbrella_toggled(is_open: bool) -> void:
	state.set_umbrella(is_open)


func _dispatch(id: String, kind: String) -> Contracts.InteractionResult:
	if transitioning:
		return Contracts.InteractionResult.DECLINED
	if interaction_handler.is_valid():
		return WorldInteraction.validated_result(interaction_handler.call(id, kind))
	if id == Contracts.ID_SAFEHOUSE_DOOR:
		# The street room only declines this door on its own (no router to finish
		# the swap). Here the HUD runs it like any other door.
		return WorldInteraction.validated_result(hud.open_interaction(id))
	return active_room.dispatch_interaction(id, kind)


# --- Endings and run controls ---------------------------------------------------

## Evening 1 Success is permanent (vision §2.6): the campaign records Ban's
## fate, the Cold Iron copy and the research for Evening 2 (first time only).
## Breakdown always ends on the street bench, so the §6 line matches the frame.
## A choice's close payload usually requests the cut first; this covers the rest.
func _on_ending_triggered(ending_id: String) -> void:
	if ending_id == Contracts.ENDING_SUCCESS and evening_id == Contracts.EVENING_1:
		campaign.record_evening1_success(state)
	if ending_id == Contracts.ENDING_BREAKDOWN:
		_cut_to_bench.call_deferred()


func _cut_to_bench() -> void:
	if transitioning or (scene_id == Contracts.SCENE_STREET and spawn_id == Contracts.SPAWN_STREET_BENCH):
		return
	state.current_scene = Contracts.SCENE_STREET
	transition_to(Contracts.SCENE_STREET, Contracts.SPAWN_STREET_BENCH)


func _on_restart_requested() -> void:
	await _until_idle()
	if not save_store.restart(state, store):
		_start_new_game()
	await _reload_run()


func _on_new_game_requested() -> void:
	await _until_idle()
	_start_new_game()
	await _reload_run()


func _on_continue_requested() -> void:
	await _until_idle()
	if not save_store.load_continue(state, store):
		return
	await _reload_run()


func _on_stay_requested() -> void:
	# Success: walk the quarter. The run is over, so every press declines cleanly.
	hud.dismiss_ending()
	if active_room and active_room.navigation_is_ready:
		active_room.interaction.end_interaction()
		active_room.interaction.set_ui_blocking(hud.is_modal_open())


## The Pause switcher and Evening 1's "Continue to Evening 2": leave the room,
## swap to the other evening's services and save slot, remember the choice for
## the next launch, then mount that evening's room (its autosave, or the street
## at 20:30). Neither evening's save is written by the swap itself. Queued
## notices are dropped (here and again by `hud.setup()` on the store swap).
func _on_evening_switch_requested(next: int) -> void:
	await _until_idle()
	var target := Contracts.EVENING_2 if next == Contracts.EVENING_2 else Contracts.EVENING_1
	if target == evening_id:
		return
	transitioning = true
	hud.close_modals()
	hud.dismiss_ending()
	# Closing Pause / the Success card pumps the notice queue: drop it so the
	# old evening's notices never play in the new one.
	hud.clear_toasts()
	if active_room:
		active_room.interaction.set_ui_blocking(true)
		_curtain.show()
		await _fade(1.)
	await _unmount()
	campaign.set_last_evening(target)
	_install_evening(target)
	transitioning = false
	evening_changed.emit(evening_id)
	await _reload_run()


## Fresh 20:30 run of the current evening: no flags, no meta-knowledge, a new
## Phone log, the departure fallback snapshot and no autosave. The evening and
## its campaign carryover stay; the state round-trip announces the reset clock,
## tier and flags to every listener.
func _start_new_game() -> void:
	state.reset()
	state.from_dict(state.to_dict())
	store.reset_run()
	save_store.start_new_game(state, store)


## After Restart / New Game / Continue / an evening swap rewrote the state:
## re-arm the audio cues, drop any terminal selection and the ending card,
## remount the room.
func _reload_run() -> void:
	audio.reset_evening()
	audio.bind_state(state)
	reconciliation.clear_selection()
	hud.dismiss_ending()
	await transition_to(state.current_scene, _spawn_for(state.current_scene))


func _spawn_for(scene: String) -> String:
	match scene:
		Contracts.SCENE_WAREHOUSE:
			return Contracts.SPAWN_WAREHOUSE_FROM_HATCH if state.warehouse_entry == "hatch" else Contracts.SPAWN_WAREHOUSE_FROM_GATE
		Contracts.SCENE_SAFEHOUSE:
			return Contracts.SPAWN_SAFEHOUSE_ENTRY
		Contracts.SCENE_AUDIT_OFFICE:
			return Contracts.SPAWN_AUDIT_ENTRY
	return Contracts.SPAWN_STREET_DEFAULT


func _until_idle() -> void:
	while transitioning:
		await get_tree().process_frame
