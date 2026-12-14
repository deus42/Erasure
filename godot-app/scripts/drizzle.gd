extends Node3D

var streak: ImageTexture


## Thin, wind-driven lines in world space. Keep the shower off the covered shop.
func _ready() -> void:
	name = "Drizzle"
	var image := Image.create_empty(16, 64, false, Image.FORMAT_RGBA8)
	for y in 64:
		var taper := 1. - smoothstep(.18, 1., absf(y / 31.5 - 1.))
		for x in 16:
			var core := 1. - smoothstep(.12, 1., absf(x / 7.5 - 1.))
			image.set_pixel(x, y, Color(1., 1., 1., core * taper))
	streak = ImageTexture.create_from_image(image)
	curtain(Vector3(-2, 10., -3.1), Vector3(14., .1, 3.8), 3550)
	curtain(Vector3(-.25, 10., -11.), Vector3(4., .1, 4.1), 970)
	curtain(Vector3(-3.2, 10., 3.45), Vector3(8., .1, 2.7), 1280)
	splashes()


func curtain(at: Vector3, span: Vector3, count: int) -> void:
	var fx := GPUParticles3D.new()
	var process := ParticleProcessMaterial.new()
	process.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	process.emission_box_extents = span
	process.direction = Vector3(-.11, -1., .04)
	process.spread = 1.6
	process.gravity = Vector3(0, -2., 0)
	process.initial_velocity_min = 10.4
	process.initial_velocity_max = 11.2
	process.scale_min = .54
	process.scale_max = 1.2
	var silk := StandardMaterial3D.new()
	silk.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	silk.albedo_texture = streak
	silk.albedo_color = Color(.84, .89, .94, .22)
	silk.emission_enabled = true
	silk.emission = Color(.35, .5, .68)
	silk.emission_energy_multiplier = .12
	silk.cull_mode = BaseMaterial3D.CULL_DISABLED
	var line := QuadMesh.new()
	line.size = Vector2(.0026, .22)
	line.material = silk
	fx.process_material = process
	fx.amount = count
	fx.lifetime = .89
	fx.preprocess = .8
	fx.transform_align = GPUParticles3D.TRANSFORM_ALIGN_Z_BILLBOARD_Y_TO_VELOCITY
	fx.draw_pass_1 = line
	fx.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	fx.position = at
	fx.visibility_aabb = AABB(-span - Vector3(2, 12, 2), span * 2. + Vector3(4, 13, 4))
	add_child(fx)


func splashes() -> void:
	var drift := ParticleProcessMaterial.new()
	drift.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	drift.emission_box_extents = Vector3(3.21, .01, 6.7)
	drift.direction = Vector3(-.12, 1., .02)
	drift.initial_velocity_min = .21
	drift.initial_velocity_max = .44
	drift.spread = 11.
	drift.gravity = Vector3(0, -2.6, 0)
	drift.scale_min = .45
	drift.scale_max = .95
	var fade := GradientTexture1D.new()
	fade.gradient = Gradient.new()
	fade.gradient.colors = PackedColorArray([Color(.8, .89, 1., .095), Color(.8, .89, 1., 0.)])
	drift.color_ramp = fade
	var mist := GradientTexture2D.new()
	mist.fill = GradientTexture2D.FILL_RADIAL
	mist.fill_from = Vector2(.5, .5)
	mist.fill_to = Vector2(1., .5)
	mist.gradient = Gradient.new()
	mist.gradient.colors = PackedColorArray([Color.WHITE, Color(1., 1., 1., 0.)])
	var vapor := StandardMaterial3D.new()
	vapor.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	vapor.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	vapor.albedo_texture = mist
	vapor.vertex_color_use_as_albedo = true
	var puff := QuadMesh.new()
	puff.size = Vector2(.14, .075)
	puff.material = vapor
	var fx := GPUParticles3D.new()
	fx.process_material = drift
	fx.name = "RoadSplash"
	fx.position = Vector3(0., .04, -6.1)
	fx.visibility_aabb = AABB(Vector3(-3.5, -.2, -7.), Vector3(7., 1., 14.))
	fx.amount = 300
	fx.lifetime = .27
	fx.preprocess = .28
	fx.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	fx.draw_pass_1 = puff
	add_child(fx)
