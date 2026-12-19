extends "res://scripts/intersection.gd"
## Night variant of the intersection study, with instance-local materials.
const Pavement = preload("res://shaders/august_wet.gdshader")
const WetBody = preload("res://shaders/wet_body.gdshader")
const WetCast = preload("res://shaders/wet_cast.gdshader")
const Detail = preload("res://scripts/street_fixtures.gd")
const Cafe = preload("res://scripts/kissa.gd")
const Fixtures = preload("res://scripts/fixtures.gd")
var cafe: Cafe
var _previous_msaa: Viewport.MSAA
var _previous_aa: Viewport.ScreenSpaceAA


func _ready() -> void:
	super()
	# Half-resolution indirect lighting leaves the viewport and primary geometry at 1:1.
	_previous_msaa = get_viewport().msaa_3d
	_previous_aa = get_viewport().screen_space_aa
	get_viewport().msaa_3d = Viewport.MSAA_DISABLED
	get_viewport().screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
	RenderingServer.gi_set_use_half_resolution(true)
	# The broad marine layer is low frequency. Keep native surfaces, shadows
	# and shafts while shading fewer volumetric cells across the whole view.
	RenderingServer.environment_set_volumetric_fog_volume_size(72, 32)
	# Keep the primary pass native. The warm bounce is broad enough to
	# sample more sparsely than the contact occlusion around feet and curbs.
	RenderingServer.environment_set_ssil_quality(
		RenderingServer.ENV_SSIL_QUALITY_VERY_LOW, true, .5, 1, 16., 42.
	)
	RenderingServer.environment_set_ssao_quality(
		RenderingServer.ENV_SSAO_QUALITY_LOW, true, .5, 1, 16., 42.
	)
	RenderingServer.environment_set_sdfgi_ray_count(RenderingServer.ENV_SDFGI_RAY_COUNT_16)
	RenderingServer.environment_set_sdfgi_frames_to_update_light(
		RenderingServer.ENV_SDFGI_UPDATE_LIGHT_IN_16_FRAMES
	)
	RenderingServer.sub_surface_scattering_set_quality(
		RenderingServer.SUB_SURFACE_SCATTERING_QUALITY_LOW
	)
	RenderingServer.sub_surface_scattering_set_scale(.008, .01)
	RenderingServer.positional_soft_shadow_filter_set_quality(
		RenderingServer.SHADOW_QUALITY_SOFT_VERY_LOW
	)
	# The 3× lens sits 8.23 m from its subject. Keep the entire booth in
	# the near 11.84 m cascade of the shared 4096 atlas. Use fewer filter
	# taps on the sky light without shrinking either shadow map.
	RenderingServer.directional_soft_shadow_filter_set_quality(
		RenderingServer.SHADOW_QUALITY_SOFT_VERY_LOW
	)
	$Camera.set_view($Camera.home, 1., true)
	# Recess the service frontage to make space for the pedestrian gate.
	for part in $Corner.get_children():
		var tag := str(part.name)
		if (
			tag.begins_with("HIDZU_EPISODE_outer-east_MediumH")
			or tag == "Building_outer-east_MediumH"
		):
			part.position.z -= 3.17
		elif tag == "HIDZU_sign" or tag == "HIDZU_letters":
			part.position.z -= 3.17
	clear_frontage()
	# Face each other across the drip line, keeping the ramp and doorway clear.
	$Cast/Hero.position = Vector3(-5.87, WALK, -6.37)
	$Cast/Hero.rotation_degrees.y = 137.
	$Cast/Lira.position = Vector3(-5.26, WALK, -8.6)
	$Cast/Lira.rotation_degrees.y = -24.
	$Cast/Ban.position = Vector3(4.56, WALK, -11.68)
	$Cast/Ban.rotation_degrees.y = -49.
	close_skyline()
	dress_street()
	rain_on_cast()
	contact_shadows()
	umbrella($Cast/Hero)
	cafe = Cafe.new()
	add_child(cafe)
	replant_thresholds(cafe)
	add_child(Detail.new())
	add_child(preload("res://scripts/drizzle.gd").new())


func apply_schedule_state(clock_minutes: int) -> void:
	cafe.apply_schedule_state(clock_minutes)


func _exit_tree() -> void:
	get_viewport().msaa_3d = _previous_msaa
	get_viewport().screen_space_aa = _previous_aa
	RenderingServer.gi_set_use_half_resolution(
		ProjectSettings.get_setting("rendering/global_illumination/gi/use_half_resolution")
	)
	RenderingServer.environment_set_volumetric_fog_volume_size(
		ProjectSettings.get_setting("rendering/environment/volumetric_fog/volume_size"),
		ProjectSettings.get_setting("rendering/environment/volumetric_fog/volume_depth")
	)
	const AO := "rendering/environment/ssao/"
	const IL := "rendering/environment/ssil/"
	const GI := "rendering/global_illumination/sdfgi/"
	const SKIN := "rendering/environment/subsurface_scattering/subsurface_scattering_"
	const LIGHTS := "rendering/lights_and_shadows/"
	RenderingServer.environment_set_ssao_quality(
		ProjectSettings.get_setting(AO + "quality"),
		ProjectSettings.get_setting(AO + "half_size"),
		ProjectSettings.get_setting(AO + "adaptive_target"),
		ProjectSettings.get_setting(AO + "blur_passes"),
		ProjectSettings.get_setting(AO + "fadeout_from"),
		ProjectSettings.get_setting(AO + "fadeout_to")
	)
	RenderingServer.environment_set_ssil_quality(
		ProjectSettings.get_setting(IL + "quality"),
		ProjectSettings.get_setting(IL + "half_size"),
		ProjectSettings.get_setting(IL + "adaptive_target"),
		ProjectSettings.get_setting(IL + "blur_passes"),
		ProjectSettings.get_setting(IL + "fadeout_from"),
		ProjectSettings.get_setting(IL + "fadeout_to")
	)
	RenderingServer.environment_set_sdfgi_ray_count(
		ProjectSettings.get_setting(GI + "probe_ray_count")
	)
	RenderingServer.environment_set_sdfgi_frames_to_update_light(
		ProjectSettings.get_setting(GI + "frames_to_update_lights")
	)
	RenderingServer.sub_surface_scattering_set_quality(
		ProjectSettings.get_setting(SKIN + "quality")
	)
	RenderingServer.sub_surface_scattering_set_scale(
		ProjectSettings.get_setting(SKIN + "scale"),
		ProjectSettings.get_setting(SKIN + "depth_scale")
	)
	RenderingServer.positional_soft_shadow_filter_set_quality(
		ProjectSettings.get_setting(LIGHTS + "positional_shadow/soft_shadow_filter_quality")
	)
	RenderingServer.directional_soft_shadow_filter_set_quality(
		ProjectSettings.get_setting(LIGHTS + "directional_shadow/soft_shadow_filter_quality")
	)


func clear_frontage() -> void:
	# Only this threshold is clear. Remove its matching obstacle as well as the twigs.
	for part in $Corner.get_children():
		var tag := str(part.name)
		if tag.begins_with("Threshold_planter") and tag.get_slice("-", 0).ends_with("_0"):
			if part is MeshInstance3D:
				part.hide()
			elif part is StaticBody3D:
				part.collision_layer = 0
	# The GLB batches the sign stack and rail with unrelated building hardware.
	# Clip just those islands on local copies, leaving the shared source mesh alone.
	var banners := AABB(Vector3(-8.27, 1.22, -8.23), Vector3(.15, 4.04, .37))
	var rail := AABB(Vector3(-10.23, -.52, -7.93), Vector3(3.82, .96, .65))
	for key in ["Ads", "MetalBlack", "MetalStriated", "Props", "WhitePanels"]:
		var part := $Corner.get_node("MediumF_" + key) as MeshInstance3D
		var data := part.mesh.surface_get_arrays(0)
		var positions: PackedVector3Array = part.transform * data[Mesh.ARRAY_VERTEX]
		var indices: PackedInt32Array = data[Mesh.ARRAY_INDEX]
		var keep := PackedInt32Array()
		for i in range(0, indices.size(), 3):
			var center := (
				(positions[indices[i]] + positions[indices[i + 1]] + positions[indices[i + 2]]) / 3.
			)
			if not banners.has_point(center) and not rail.has_point(center):
				keep.append(indices[i])
				keep.append(indices[i + 1])
				keep.append(indices[i + 2])
		if keep.size() == indices.size():
			continue
		data[Mesh.ARRAY_INDEX] = keep
		var trimmed := ArrayMesh.new()
		trimmed.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, data)
		trimmed.surface_set_material(0, part.mesh.surface_get_material(0))
		part.mesh = trimmed


func replant_thresholds(garden: Fixtures) -> void:
	# Reuse the café's leaf texture for the three occupied street pots. The
	# cleared entrance stays empty and the imported shells and bodies stay put.
	for pot: Node3D in $Corner.get_children():
		if not pot.visible or not pot.name.begins_with("Threshold_planter_W2_full_shrub_"):
			continue
		var index := pot.name.get_slice("_", 5)
		var soil: MeshInstance3D = $Corner.get_node("Threshold_planter_W2_soil_" + index)
		var bed := soil.transform * soil.get_aabb()
		var root := bed.get_center()
		root.y = bed.end.y
		pot.hide()
		garden.shrub($Corner, root, 1.18, 23)
	garden.build()


func rain_material(source: StandardMaterial3D, shader: Shader) -> ShaderMaterial:
	var mat := ShaderMaterial.new()
	mat.shader = shader
	mat.set_shader_parameter("tint", source.albedo_color)
	mat.set_shader_parameter("albedo_map", source.albedo_texture)
	mat.set_shader_parameter("normal_map", source.normal_texture)
	mat.set_shader_parameter("normal_depth", source.normal_scale if source.normal_enabled else 0.)
	mat.set_shader_parameter("roughness_map", source.roughness_texture)
	mat.set_shader_parameter("base_roughness", source.roughness)
	if shader == WetBody:
		mat.set_shader_parameter("metal", source.metallic)
		mat.set_shader_parameter(
			"panel_normal", preload("res://assets/env/corner_KB3D_NTT_MetalPanels_normal.jpg")
		)
		mat.set_shader_parameter(
			"panel_orm", preload("res://assets/env/corner_KB3D_NTT_MetalPanels_orm.png")
		)
	else:
		var tag := source.resource_name.to_lower()
		mat.set_shader_parameter("cloth", "suit" in tag)
		mat.set_shader_parameter("hair", "hair" in tag or "bob" in tag or "short0" in tag)
		if source.transparency == BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR:
			mat.set_shader_parameter("cutout", source.alpha_scissor_threshold)
	return mat


func pose(actor: Node3D, clip: String, seconds: float) -> void:
	var player := actor.find_child("AnimationPlayer", true, false) as AnimationPlayer
	player.play(clip)
	player.advance(seconds)
	# Keep the chosen dialogue beat identical in all five inspection views.
	player.pause()


func rain_on_cast() -> void:
	pose($Cast/Hero, "Idle", .75)
	pose($Cast/Lira, "Idle", .35)
	pose($Cast/Ban, "Idle", 1.1)
	dress_cast($Cast)


func dress_cast(actors: Node3D) -> void:
	for mi: MeshInstance3D in actors.find_children("*", "MeshInstance3D", true, false):
		for i in mi.mesh.get_surface_count():
			var source := mi.get_active_material(i) as StandardMaterial3D
			if not source:
				continue
			var tag := source.resource_name.to_lower()
			if "glasses" in tag:
				# This 32 px atlas has adjacent lens and wire swatches. Mipmaps
				# blend the opaque rim back into the transparent lenses.
				var frames := source.duplicate() as StandardMaterial3D
				frames.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR
				frames.alpha_scissor_threshold = .5
				mi.set_surface_override_material(i, frames)
				continue
			if (tag.begins_with("guard_") and not source.albedo_texture) or tag in ["naila_storm_collar", "naila_piping"]:
				continue
			if ("suit" in tag or "hair" in tag or "bob" in tag or "short0" in tag
					or "boots" in tag or "shoes" in tag):
				mi.set_surface_override_material(i, rain_material(source, WetCast))
				continue
			var face := source.duplicate() as StandardMaterial3D
			face.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
			if "eyebrow" in tag:
				# Keep fine brow hairs in the mip levels seen from above.
				face.alpha_scissor_threshold = .18
			elif "eyes" not in tag:
				face.albedo_color *= Color("cda995")
				face.roughness = .69
				face.metallic_specular = .16
				face.subsurf_scatter_enabled = true
				face.subsurf_scatter_strength = .045
			mi.set_surface_override_material(i, face)


func exterior_panel(node_name: String, material_name: String) -> bool:
	if node_name.begins_with("Bus_"):
		return (
			"body paint" in material_name
			or "body accent" in material_name
			or "bumpers" in material_name
			or "roof equipment" in material_name
			or "pantograph rail" in material_name
		)
	return node_name == "Shelter_W2_folded_roof"


func wet(
	mesh: MeshInstance3D, source: BaseMaterial3D, pavement: bool, paint_color := Color.BLACK
) -> void:
	var mat := ShaderMaterial.new()
	mat.shader = Pavement
	mat.set_shader_parameter("stone", source.albedo_texture)
	mat.set_shader_parameter("relief", source.normal_texture)
	mat.set_shader_parameter("wear", source.roughness_texture)
	mat.set_shader_parameter(
		"tar_color", preload("res://assets/env/corner_KB3D_NTT_Tar_basecolor.jpg")
	)
	mat.set_shader_parameter(
		"tar_normal", preload("res://assets/env/corner_KB3D_NTT_Tar_normal.jpg")
	)
	mat.set_shader_parameter("paving", pavement)
	mat.set_shader_parameter("markings", paint_color != Color.BLACK)
	mat.set_shader_parameter("tint", paint_color)
	mesh.material_override = mat


func dress_street() -> void:
	var local_mats: Dictionary = {}
	# The shelter shares its steel with dry walls. Only override local exterior surfaces.
	var panels: Dictionary = {}
	var steel := Fixtures.surface("bench_steel", "455363", .48, .55)
	for mi: MeshInstance3D in $Corner.find_children("*", "MeshInstance3D", true, false):
		if mi.name.begins_with("Shelter_W2_"):
			if mi.name.begins_with("Shelter_W2_glass") or mi.name == "Shelter_W2_rear_post_001":
				mi.hide()  # Three new continuous bays share the two existing end posts.
				continue
			if (
				"slat" in mi.name
				or "armrest" in mi.name
				or "bearer" in mi.name
				or "bench" in mi.name
			):
				mi.material_override = steel
				continue
		for i in mi.mesh.get_surface_count():
			var orig := mi.get_active_material(i) as StandardMaterial3D
			if orig == null:
				continue
			var tag := orig.resource_name.to_lower()
			if exterior_panel(str(mi.name), tag):
				if not panels.has(orig):
					panels[orig] = rain_material(orig, WetBody)
				mi.set_surface_override_material(i, panels[orig])
				# Both imported side panels cover the wheels. Axle Xs, hub Y and
				# radius follow the parked bus in metres, with 4 cm of clearance.
				if mi.name.begins_with("Bus_Body"):
					mi.set_instance_shader_parameter(
						"wheel_arch", Vector4(-13.1725, -19.2725, .48, .54)
					)
				continue
			if not local_mats.has(orig):
				var m := orig.duplicate() as StandardMaterial3D
				m.roughness = clampf(m.roughness, .38, .77)
				m.metallic_specular = minf(m.metallic_specular, .24)
				var offices := "street_glass" in tag and m.emission_enabled
				if (
					offices
					or "window amber" in tag
					or "window dim" in tag
					or "window active" in tag
				):
					var glass := ShaderMaterial.new()
					glass.shader = preload("res://shaders/night_windows.gdshader")
					glass.set_shader_parameter(
						"strength", .085 if offices else .31 if "dim" in tag else .64
					)
					local_mats[orig] = glass
					# Keep the overrides instance-local even for shared GLB surfaces.
				elif "ads" in tag or "poster" in tag:
					m.emission_enabled = true
					m.emission_texture = m.albedo_texture
					m.emission = Color("cbe4ff")
					m.emission_energy_multiplier = .18
				elif "body paint" in tag:
					m.roughness = .22
					m.metallic_specular = .42
				elif "study dark steel" in tag:
					m.roughness = .47
					m.metallic_specular = .12
				elif "whitepanels" in tag:
					m.albedo_color = Color("c2bfb9")
					m.roughness = .61
				elif "glazing" in tag or "glass" in tag:
					m.roughness = .29
					m.metallic = .24
					m.albedo_color = Color("44566a")
				elif m.albedo_texture and not m.emission_enabled:
					# Cool sky bounce in the unlit alleys, modulated by the actual façade.
					m.emission_enabled = true
					m.emission_texture = m.albedo_texture
					m.emission = Color("718ebc")
					m.emission_energy_multiplier = .054
				if not local_mats.has(orig):
					local_mats[orig] = m
			mi.set_surface_override_material(i, local_mats[orig])
			if local_mats[orig] is ShaderMaterial:
				# Keep warm shop rooms on the west wing only. This includes
				# the shared MediumH glazing and its distant street neighbours.
				mi.set_instance_shader_parameter("cool_only", not mi.name.begins_with("MediumF_"))
	var road: StandardMaterial3D = $Corner/Asphalt.get_active_material(0)
	var tile: StandardMaterial3D = $Corner/Walk_Pavement.get_active_material(0)
	wet($Corner/Asphalt, road, false)
	wet($Corner/Walk_Pavement, tile, true)
	wet($Corner.get_node("Crossing paint"), road, false, Color("c9c4b9"))
	wet($Corner/Tactile, tile, true, Color("9d7730"))
	var granite := ShaderMaterial.new()
	granite.shader = preload("res://shaders/wet_granite.gdshader")
	granite.set_shader_parameter("stone", preload("res://assets/env/corner_KB3D_NTT_StoneFloor_basecolor.jpg"))
	granite.set_shader_parameter("relief", preload("res://assets/env/corner_KB3D_NTT_StoneFloor_normal.jpg"))
	granite.set_shader_parameter("wear", preload("res://assets/env/corner_KB3D_NTT_StoneFloor_orm.png"))
	$Corner/Curbs.material_override = granite
	# Keep the cooler, weathered finish local to the return beside Kissa.
	var pillar: MeshInstance3D = $Corner/MediumF_WhitePanels
	var concrete := pillar.get_active_material(0).duplicate() as StandardMaterial3D
	concrete.albedo_color = Color("858e99")
	pillar.material_override = concrete
	# The pale ring and the adjacent service tower occupy separate GLB batches.
	$Corner/HIDZU_EPISODE_hidzu_MediumE_BrownPanels.material_override = Fixtures.surface(
		"timber", "515963", .72, .12
	)
	$Corner/HIDZU_EPISODE_hidzu_MediumE_BlackPanels.material_override = Fixtures.surface(
		"spandrel", "303e4d", .58, .36
	)
	upper_frontages()


func close_skyline() -> void:
	# Continue the street walls beyond the playable block. Share the district's meshes.
	var repeats := {
		"HIDZU_EPISODE_north_MediumG": [Vector3(-9., 0., 5.), Vector3(30., 0., -13.)],
		"HIDZU_EPISODE_outer-east-north_MediumB": [Vector3(2., 0., -26.), Vector3(-36., 0., -2.)]
	}
	for source in $Corner.get_children():
		if not source is MeshInstance3D:
			continue
		for prefix in repeats:
			if not str(source.name).begins_with(prefix):
				continue
			for shift in repeats[prefix]:
				var building := MeshInstance3D.new()
				building.mesh = source.mesh
				building.transform = source.transform
				building.position += shift
				# These distant repetitions sit outside the junction. Their trim
				# need not consume space in the street's shadow pass.
				building.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				building.name = "Skyline"
				$Corner.add_child(building)


# Align to the two exposed facets of MediumE and the stepped roofs of F and
# the western SmallB. Everything here is trim, outside the collision bake.
func upper_frontages() -> void:
	var kit := Fixtures.new()
	kit.name = "UpperFrontages"
	add_child(kit)
	kit.finish("spandrel", "384751", .64, .34)
	kit.finish("porcelain", "738088", .67, .1)
	kit.finish("collector", "304357", .47, .39)
	kit.finish("louver", "637984", .57, .41)
	kit.finish("slate", "445462", .64, .25)
	kit.finish("pilot", "89c7ca", .49, .0, .22)
	var panes := ShaderMaterial.new()
	panes.shader = preload("res://shaders/night_windows.gdshader")
	panes.set_shader_parameter("bay", true)
	panes.set_shader_parameter("strength", .27)
	panes.set_shader_parameter(
		"glazing", preload("res://assets/env/corner_KB3D_NTT_GlassTri_basecolor.jpg")
	)
	kit.finishes["bay"] = panes
	var chamfer := kit.group(Vector3(-7.08, 0, -10.291), 45.)
	var east := kit.group(Vector3(-6.31, 0, -11.84), 90.)
	for level: float in [5.52, 7.39]:
		window_bay(kit, chamfer, level, 2.17, 5)
		window_bay(kit, east, level, 1.55, 3)
	window_bay(kit, east, 3.65, 1.55, 3)
	# East riser, cap flashing, and a narrow maintenance catwalk.
	var chase := kit.group(Vector3(-7.778, 0., -8.85), 90.)
	for x in [-.48, -.35]:
		kit.pole(chase, "louver", Vector3(x, 2.84, .072), .044, 5.24)
		for y in [1.01, 2.32, 3.63, 4.94]:
			kit.pole(chase, "iron", Vector3(x, y, .072), .058, .06)
	kit.box(chase, "slate", Vector3(.06, 3.52, .058), Vector3(.55, 1.97, .095))
	for i in 12:
		kit.box(chase, "louver", Vector3(.06, 3.97 + .038 * i, .12), Vector3(.45, .016, .07))
	kit.box(chase, "pilot", Vector3(.21, 3.07, .112), Vector3(.09, .018, .012))
	kit.box(chase, "spandrel", Vector3(0, 5.48, .17), Vector3(1.34, .075, .49))
	condenser(kit, chase, Vector3(.07, 5.53, .16))

	var wing := kit.group(Vector3(-11.46, 0, -8.89))
	kit.box(wing, "spandrel", Vector3(0, 4.01, .225), Vector3(5.71, .105, .52))
	guard_rail(kit, wing, Vector3(0, 4.06, .46), 5.63)
	kit.box(wing, "porcelain", Vector3(0, 5.29, .115), Vector3(5.75, .15, .29))
	for x in [-2.5, -1.86, 2.41]:
		condenser(kit, wing, Vector3(x, 5.36, .065))
	# The small block beyond the bus has a stepped tar roof, 2.175 m above grade.
	var west := kit.group(Vector3(-18.32, 2.175, -7.89), 90.)
	kit.box(west, "slate", Vector3(0, .06, -.06), Vector3(2.22, .15, .25))
	guard_rail(kit, west, Vector3(0, .14, .035), 2.12)
	for x in [-.63, .03]:
		condenser(kit, west, Vector3(x, 0, -.62))
	for i in 3:
		kit.box(west, "collector", Vector3(.67, .36, -.55 - .54 * i),
			Vector3(.54, .06, .52), Vector3(17, 0, 0))
		kit.box(west, "iron", Vector3(.67, .16, -.55 - .54 * i), Vector3(.13, .32, .13))
	kit.build()


func window_bay(kit: Fixtures, g: Node3D, base: float, width: float, count: int) -> void:
	# Sills and piers stand proud of the glazing. Slab bands cover the original
	# storey joints, including the return round the 45 degree chamfer.
	kit.box(g, "spandrel", Vector3(0, base + .17, .044), Vector3(width, .34, .12))
	kit.box(g, "bay", Vector3(0, base + 1., .032), Vector3(width - .06, 1.27, .046))
	kit.box(g, "porcelain", Vector3(0, base + 1.75, .049), Vector3(width, .23, .15))
	for y in [.34, 1.24, 1.63]:
		kit.box(g, "iron", Vector3(0, base + y, .092), Vector3(width, .047, .15))
	for j in count + 1:
		var x := (float(j) / count - .5) * (width - .07)
		kit.box(g, "iron", Vector3(x, base + .99, .1), Vector3(.045, 1.3, .11))
		if j == 0 or j == count:
			kit.box(g, "louver", Vector3(x, base + .94, .16), Vector3(.074, 1.88, .082))


func guard_rail(kit: Fixtures, g: Node3D, origin: Vector3, span: float) -> void:
	var steps := ceili(span / .27)
	for j in steps + 1:
		var x := (float(j) / steps - .5) * span
		kit.box(g, "iron", origin + Vector3(x, .23, 0), Vector3(.024, .46, .024))
	for height in [.16, .46]:
		kit.box(g, "louver", origin + Vector3.UP * height, Vector3(span, .026, .035))


func condenser(kit: Fixtures, g: Node3D, base: Vector3) -> void:
	kit.box(g, "porcelain", base + Vector3.UP * .255, Vector3(.61, .47, .38))
	kit.box(g, "spandrel", base + Vector3.UP * .49, Vector3(.64, .03, .41))
	kit.pole(g, "rubber", base + Vector3(-.065, .25, .193), .195, .018, Vector3(90, 0, 0))
	for j in range(-4, 5):
		kit.box(g, "louver", base + Vector3(-.065, .25 + .042 * j, .209),
			Vector3(.419, .012, .018))
	kit.box(g, "iron", base + Vector3(.192, .25, .196), Vector3(.014, .44, .02))
	kit.box(g, "pilot", base + Vector3(.24, .385, .196), Vector3(.061, .016, .012))


func contact_shadows() -> void:
	var shadow := GradientTexture2D.new()
	shadow.width = 96
	shadow.height = 96
	shadow.fill = GradientTexture2D.FILL_RADIAL
	shadow.fill_from = Vector2(.5, .5)
	shadow.fill_to = Vector2(1., .5)
	shadow.gradient = Gradient.new()
	shadow.gradient.offsets = PackedFloat32Array([0., .33, .71, 1.])
	shadow.gradient.colors = PackedColorArray(
		[
			Color(.008, .012, .018, .91),
			Color(.008, .012, .018, .74),
			Color(.008, .012, .018, .21),
			Color(.008, .012, .018, 0.)
		]
	)
	for actor: Node3D in $Cast.get_children():
		var contact := Decal.new()
		contact.texture_albedo = shadow
		contact.size = Vector3(.84, .09, .76)
		contact.position = Vector3(0., .01, .068)
		contact.normal_fade = .75
		actor.add_child(contact)


static func raise_hand(hero: Node3D) -> Vector3:
	# The paused Idle pose owns the upper arm. Bend only the right elbow, then
	# locate the grip between the thumb and index finger on this exact rig.
	var rig := hero.find_children("*", "Skeleton3D", true, false)[0] as Skeleton3D
	var elbow := rig.find_bone("mixamorig_RightForeArm")
	var wrist := rig.find_bone("mixamorig_RightHand")
	var arm := rig.get_bone_global_pose(elbow)
	var from := rig.get_bone_global_pose(wrist).origin - arm.origin
	var target := rig.to_local(hero.to_global(Vector3(-.21, 1.275, .31)))
	arm.basis = Basis(Quaternion(from.normalized(), (target - arm.origin).normalized())) * arm.basis
	rig.set_bone_global_pose(elbow, arm)
	var index := rig.get_bone_global_pose(rig.find_bone("mixamorig_RightHandIndex1"))
	var thumb := rig.get_bone_global_pose(rig.find_bone("mixamorig_RightHandThumb3"))
	return hero.to_local(rig.to_global(index.origin.lerp(thumb.origin, .45)))


static func umbrella(hero: Node3D) -> void:
	var frame := Fixtures.new()
	frame.name = "VinylUmbrella"
	hero.add_child(frame)
	var grip := raise_hand(hero)
	var hub := Vector3(-.14, 2.137, .078)
	var shaft := (hub - grip).normalized()
	var hook := grip - shaft * .10
	frame.wire(frame, "iron", hook, grip + shaft * .077, .016)
	frame.wire(frame, "metal", grip + shaft * .076, hub + shaft * .038, .008)
	var last := hook
	for i in range(1, 13):
		var angle := PI * i / 12.
		var point := hook + (Vector3.BACK * (1. - cos(angle)) - shaft * sin(angle)) * .044
		frame.wire(frame, "iron", last, point, .013)
		last = point
	frame.wire(frame, "iron", last, last + shaft * .043, .013)
	frame.pole(frame, "iron", hub, .021, .055)
	var film := SurfaceTool.new()
	film.begin(Mesh.PRIMITIVE_TRIANGLES)
	for rib in 8:
		var theta := TAU * rib / 8.
		var direction := Vector3(cos(theta), 0., sin(theta))
		last = hub
		for i in 9:
			var start := float(i) / 9.
			var end := float(i + 1) / 9.
			var tip := canopy_point(hub, theta, end)
			frame.wire(frame, "iron", last, tip, .004)
			if i == 4:
				frame.wire(frame, "metal", hub - shaft * .293, tip, .003)
			last = tip
			# A slight sag between the sprung ribs gives each welded panel a lip.
			for j in 4:
				var a := theta + TAU * j / 32.
				var b := a + TAU / 32.
				var p := canopy_point(hub, a, start)
				var q := canopy_point(hub, a, end)
				var r := canopy_point(hub, b, end)
				var s := canopy_point(hub, b, start)
				for v: Vector3 in [p, q, r]:
					film.add_vertex(v)
				if i > 0:
					for v: Vector3 in [p, r, s]:
						film.add_vertex(v)
				if i == 8:
					frame.wire(frame, "iron", q, r, .004)
		frame.pole(frame, "iron", last + direction * .004, .008, .022)
	film.generate_normals()
	var vinyl := StandardMaterial3D.new()
	vinyl.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	vinyl.albedo_color = Color(.26, .36, .43, .235)
	vinyl.roughness = .05
	vinyl.clearcoat_enabled = true
	vinyl.clearcoat = 1.
	vinyl.clearcoat_roughness = .055
	vinyl.rim_enabled = true
	vinyl.rim = .62
	vinyl.rim_tint = .29
	vinyl.normal_enabled = true
	vinyl.normal_texture = preload("res://assets/env/corner_KB3D_NTT_MetalStriated_normal.jpg")
	vinyl.normal_scale = 1.85
	vinyl.uv1_triplanar = true
	vinyl.uv1_scale = Vector3.ONE * 1.4
	film.set_material(vinyl)
	var dome := MeshInstance3D.new()
	dome.mesh = film.commit()
	frame.add_child(dome)
	frame.build()
	for part: GeometryInstance3D in frame.get_children():
		part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


static func canopy_point(hub: Vector3, angle: float, t: float) -> Vector3:
	var sag := absf(sin(angle * 4.))
	var span := .596 * sin(t * 1.25) * (1. - .057 * sag)
	var drop := .435 * (1. - cos(t * 1.25)) + .014 * t * sag
	return hub + Vector3(span * cos(angle), -drop, span * sin(angle))
