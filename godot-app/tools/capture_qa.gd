extends SceneTree
## Headless checks scene content. Windowed Metal additionally checks skinned poses and saves raw PNGs.
## Run from the repo root, after --import. See art/godot/README.md.

const CLIPS := ["Idle", "Walk", "Jog", "Talk"]
const OUTPUT := "res://../output/e0-1/build/"
const ROAD := 2
const WALK := 4
const SOLID := 1

var failed := false
var windowed := false
var world: Node3D
var expected_size := Vector2i(1920, 1080)


func check(condition: bool, message: String) -> void:
	if not condition:
		failed = true
		printerr("FAIL ", message)


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	windowed = DisplayServer.get_name() != "headless"
	var args := OS.get_cmdline_user_args()
	if not args.is_empty():
		var dimensions := args[0].split("x")
		expected_size = Vector2i(int(dimensions[0]), int(dimensions[1]))
	if windowed:
		root.borderless = true
		root.always_on_top = true
		root.size = expected_size
		await process_frame
		var driver := RenderingServer.get_current_rendering_driver_name()
		var method := RenderingServer.get_current_rendering_method()
		print("renderer=", driver, " method=", method, " size=", root.size)
		check(driver == "metal" and method == "forward_plus", "Expected Forward+ on Metal")
		check(root.size == expected_size, "Window size differs from requested capture")
		check(DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(OUTPUT)) == OK,
				"Cannot create evidence directory")

	var packed := load("res://scenes/inspection.tscn") as PackedScene
	if not packed:
		printerr("FAIL inspection scene unavailable")
		quit(1)
		return
	world = packed.instantiate()
	root.add_child(world)
	for i in 3:
		await physics_frame
	check(world.get_node("WorldEnvironment").environment.tonemap_mode == Environment.TONE_MAPPER_AGX,
			"Expected AgX")
	check_environment(world.get_node("Corner"))
	var actors := world.get_node("Cast").get_children()
	check(actors.size() == 3, "Missing actor")
	for actor: Node3D in actors:
		await check_actor(actor)
	if windowed and not failed:
		await capture("corner")
		var camera: Camera3D = world.get_node("Camera")
		aim(camera, Vector3(-0.72, 0.94, -2.7), Vector3(0.33, 1.05, 2.15), 2.95)
		await capture("cast")
		aim(camera, Vector3(-1.1, 1.4, 5.85), Vector3(5.5, 4, 0.85), 9.6)
		await capture("transit")
		aim(camera, Vector3(5.85, 1.05, -0.58), Vector3(1.72, 1.9, 3.3), 4.65)
		await capture("van")
		aim(camera, Vector3(-0.2, 1.4, -11.6), Vector3(4, 7, 8), 9.0)
		await capture("gate")
	world.queue_free()
	await process_frame
	print("RESULT ", "FAIL" if failed else "PASS", " mode=", "Metal" if windowed else "headless")
	quit(1 if failed else 0)


func check_environment(corner: Node3D) -> void:
	var bodies := corner.find_children("*", "StaticBody3D", true, false)
	var visuals := corner.find_children("*", "MeshInstance3D", true, false)
	var counts := {}
	var buildings := 0
	var kerbs := 0
	for body: StaticBody3D in bodies:
		var parent := body.get_parent()
		var label := String(parent.name if parent is MeshInstance3D else body.name)
		if label.begins_with("Building_"):
			buildings += 1
		if label.begins_with("Curb_"):
			kerbs += 1
		var shapes := body.find_children("*", "CollisionShape3D", true, false)
		check(not shapes.is_empty(), "Missing shape " + label)
		for shape: CollisionShape3D in shapes:
			check(shape.shape != null and not shape.disabled, "Invalid shape " + label)
		counts[body.collision_layer] = counts.get(body.collision_layer, 0) + 1
	check(buildings == 17 and kerbs == 128, "Missing building or kerb collision")
	check(counts.get(ROAD, 0) == 1 and counts.get(WALK, 0) == 7, "Missing walkable layers")
	check(counts.get(SOLID, 0) == 198, "Unexpected obstacle count")
	check_obstacles()
	var textures := {}
	var parts := {"Bus_": 0, "Van_": 0}
	for mesh: MeshInstance3D in visuals:
		for prefix: String in parts:
			if String(mesh.name).begins_with(prefix):
				parts[prefix] += 1
		for i in mesh.mesh.get_surface_count():
			var material := mesh.get_active_material(i) as BaseMaterial3D
			if not material:
				check(false, "Missing material " + str(mesh.name))
				continue
			for slot in [BaseMaterial3D.TEXTURE_ALBEDO, BaseMaterial3D.TEXTURE_ROUGHNESS,
					BaseMaterial3D.TEXTURE_METALLIC, BaseMaterial3D.TEXTURE_NORMAL,
					BaseMaterial3D.TEXTURE_AMBIENT_OCCLUSION, BaseMaterial3D.TEXTURE_EMISSION]:
				var tex := material.get_texture(slot)
				if tex:
					textures[tex.resource_path] = tex.get_size()
					if "KB3D_NTT_" in tex.resource_path:
						check(mini(tex.get_width(), tex.get_height()) >= 2048, "Downsampled " + tex.resource_path)
	check(parts.Bus_ >= 15 and parts.Van_ >= 36, "Incomplete vehicle visuals")
	var kit_count := 0
	for path: String in textures:
		if "KB3D_NTT_" in path:
			kit_count += 1
	check(kit_count == 49 and textures.size() == 77, "Incomplete KitBash PBR bindings")
	print("visuals=", visuals.size(), " static=", bodies.size(), " layers=", counts,
			" vehicles=", parts, " unique_maps=", textures.size(), " kit_maps=", kit_count)
	for probe in [Vector3(-3.2, .12, 3), Vector3(-4, .12, -4.8), Vector3(1, .12, -7),
			Vector3(-2, .12, -13.1), Vector3(-1.5, -.02, -1.5)]:
		var mask := WALK if probe.y > 0 else ROAD
		var hit := ground(probe, mask)
		check(not hit.is_empty() and absf(hit.position.y - probe.y) < .005, "Bad surface %s" % probe)


func check_obstacles() -> void:
	# Probe the actual physics space, including thin posts and the step up from asphalt.
	var probes := {
		"BusBlock": Vector3(-.5, 3.78, 6.44),
		"VanBlock": Vector3(5.85, 1.94, -.58),
		"GateBooth": Vector3(1.12, 2.46, -12.08),
		"VendingA": Vector3(-6.3, 2.307, 6.38),
		"VendingB": Vector3(-6.3, 2.307, 7.84),
		"BollardA": Vector3(.61, 1.14, -6.43),
		"BollardB": Vector3(.61, 1.14, -8.19),
		"BollardC": Vector3(.61, 1.14, -9.95),
		"ShelterBench": Vector3(-4.56, .89, 3.4),
		"Barrier": Vector3(-.205, 1.06, -12),
		"Curb_Transit": Vector3(-2.29, .124, 2.8)
	}
	for prefix: String in probes:
		var p: Vector3 = probes[prefix]
		var query := PhysicsRayQueryParameters3D.create(p + .25 * Vector3.UP, p + .25 * Vector3.DOWN, SOLID)
		var hit := world.get_world_3d().direct_space_state.intersect_ray(query)
		if hit.is_empty():
			check(false, "No hit at " + prefix)
			continue
		var body: StaticBody3D = hit.collider
		var parent := body.get_parent()
		var label := String(parent.name if parent is MeshInstance3D else body.name)
		check(label.begins_with(prefix) and absf(hit.position.y - p.y) < .02,
				"Unexpected hit at %s, got %s at %s" % [prefix, label, hit.position])


func ground(p: Vector3, mask: int) -> Dictionary:
	var query := PhysicsRayQueryParameters3D.create(p + Vector3.UP, p + Vector3.DOWN, mask)
	return world.get_world_3d().direct_space_state.intersect_ray(query)


func check_actor(actor: Node3D) -> void:
	var skeletons := actor.find_children("*", "Skeleton3D", true, false)
	var players := actor.find_children("*", "AnimationPlayer", true, false)
	if skeletons.size() != 1 or players.size() != 1:
		check(false, "Invalid skeleton or player " + str(actor.name))
		return
	var skeleton: Skeleton3D = skeletons[0]
	var player: AnimationPlayer = players[0]
	var meshes := actor.find_children("*", "MeshInstance3D", true, false)
	var wrist := skeleton.find_bone("mixamorig_RightHand")
	var pelvis := skeleton.find_bone("mixamorig_Hips")
	check(meshes.size() == 6 and skeleton.get_bone_count() == 52, "Invalid rig " + str(actor.name))
	check(wrist >= 0 and pelvis >= 0, "Missing bones")
	var floor_hit := ground(actor.global_position, ROAD | WALK)
	check(not floor_hit.is_empty() and absf(floor_hit.position.y - actor.global_position.y) < .002,
			"Missing ground under " + str(actor.name))
	var capsule := CapsuleShape3D.new()
	capsule.height = 1.76
	capsule.radius = .32
	var query := PhysicsShapeQueryParameters3D.new()
	query.shape = capsule
	query.transform.origin = actor.global_position + Vector3.UP * .88
	query.collision_mask = SOLID
	check(world.get_world_3d().direct_space_state.intersect_shape(query).is_empty(),
			"Obstructed actor " + str(actor.name))
	for m: MeshInstance3D in meshes:
		check(m.skin != null and m.get_node(m.skeleton) == skeleton, "Unbound mesh " + str(m.name))
	for clip: String in CLIPS:
		var animation := player.get_animation(clip)
		if animation == null or animation.length <= 0 or animation.get_track_count() == 0:
			check(false, "Missing or empty " + clip)
			continue
		check(animation.loop_mode == Animation.LOOP_LINEAR, "Non-looping " + clip)
		player.play(clip)
		player.pause()
		var start := Vector3.ZERO
		var motion := 0.0
		for i in 12:
			player.seek(animation.length * i / 12.0, true)
			var hand := skeleton.get_bone_global_pose(wrist).origin
			var hips := skeleton.get_bone_global_pose(pelvis).origin
			check(Vector2(hips.x, hips.z).length() < .25, "Root drift " + clip)
			if i == 0:
				start = hand
			motion = maxf(motion, hand.distance_to(start))
		check(motion > (.004 if clip == "Idle" else .08), "No hand movement " + clip)
		print(actor.name, " ", clip, " duration=", animation.length,
				" tracks=", animation.get_track_count(), " wrist_m=", snappedf(motion, .0001))
	player.play("Idle")
	player.pause()
	player.seek(0, true)
	await process_frame
	if windowed:
		var camera := root.get_camera_3d()
		var bounds := AABB()
		for m: MeshInstance3D in meshes:
			var baked := m.bake_mesh_from_current_skeleton_pose()
			var local := actor.global_transform.affine_inverse() * m.global_transform
			var box := local * baked.get_aabb()
			bounds = bounds.merge(box) if bounds.has_volume() else box
		print(actor.name, " idle bounds=", bounds)
		check(absf(bounds.position.y) < .005 and absf(bounds.size.y - 1.76) < .005,
				"Incorrect actor height or feet " + str(actor.name))
		check(bounds.size.x < .85, "T-pose " + str(actor.name))
		for y: float in [.12, 1.62]:
			var sample := actor.global_position + Vector3.UP * y
			var origin := camera.project_ray_origin(camera.unproject_position(sample))
			var sight := PhysicsRayQueryParameters3D.create(origin, sample, SOLID)
			check(world.get_world_3d().direct_space_state.intersect_ray(sight).is_empty(),
					"Obscured in overview " + str(actor.name))


func aim(camera: Camera3D, target: Vector3, offset: Vector3, height: float) -> void:
	camera.position = target + offset
	camera.look_at(target)
	camera.size = height


func capture(tag: String) -> void:
	var frame := Engine.get_frames_drawn()
	for i in 4:
		await process_frame
		RenderingServer.force_draw(true)
	check(Engine.get_frames_drawn() > frame, "No new draw for " + tag)
	var image := root.get_texture().get_image()
	if not image or image.is_empty() or image.get_size() != expected_size:
		check(false, "Invalid Metal readback " + tag)
		return
	var path := ProjectSettings.globalize_path(OUTPUT).path_join(tag + ".png")
	check(image.save_png(path) == OK, "Could not write " + path.get_file())
	print("capture ", tag, " ", image.get_size(), " draw=", Engine.get_frames_drawn())
