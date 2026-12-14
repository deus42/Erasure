@tool
extends EditorScenePostImport
## Persist loop flags and physics layers on every GLB reimport.

func _post_import(scene: Node) -> Object:
	for player: AnimationPlayer in scene.find_children("*", "AnimationPlayer", true, false):
		for clip in ["Idle", "Walk", "Jog", "Talk"]:
			if player.has_animation(clip):
				player.get_animation(clip).loop_mode = Animation.LOOP_LINEAR
	for body: StaticBody3D in scene.find_children("*", "StaticBody3D", true, false):
		# -col creates a mesh parent, -colonly names the body itself.
		var source := body.get_parent() if body.get_parent() is MeshInstance3D else body
		var label := String(source.name)
		if label.begins_with("RoadSurface"):
			body.collision_layer = 2
		elif label.begins_with("Walk_"):
			body.collision_layer = 4
		else:
			body.collision_layer = 1
	return scene
