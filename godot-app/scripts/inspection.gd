extends Node3D
## Static inspection setup. The environment and actors are independent, reusable scenes.

func _ready() -> void:
	var target := Vector3(-0.8, 1.15, -0.1)
	$Camera.position = target + Vector3(22, 32, 14)
	$Camera.look_at(target)
	for player: AnimationPlayer in $Cast.find_children("*", "AnimationPlayer", true, false):
		player.play("Idle")
		player.advance(0.0)
