# HIDZU asset build

Run from the repository root with Blender 5.3.1, the installed MPFB2 data and Moveset extensions, and Godot 4.7.2. The exporters read the local licensed KitBash scene, catalog and texture cache, plus the two CC0 vehicles under `tmp/3d-sources/vehicles`. They never save the source scenes. Keep the GLBs, extracted images and engine cache local. Keep the four `.glb.import` presets with the project for layers and animations. Godot generates the texture presets alongside the images. If you clear extracted images, clear their `.png.import` and `.jpg.import` companions too so their checksums cannot suppress extraction.

```sh
blender -b --python-exit-code 1 -P art/godot/export_kitbash_corner.py
blender -b --python-exit-code 1 -P art/godot/export_cast_glb.py
godot --headless --path godot-app --import
godot --headless --path godot-app --script res://tools/capture_qa.gd --quit-after 600
godot --path godot-app --rendering-driver metal --always-on-top --borderless \
  --resolution 1920x1080 --script res://tools/capture_qa.gd --quit-after 600 -- 1920x1080
```

Check the import log for errors and warnings even on exit 0. Both QA runs must print `RESULT PASS`. Only the windowed run captures pixels. The raw images and exporter reports are in `output/e0-1/build/`. For a normal inspection launch use `godot --path godot-app`.

## Scene contract

- One unit equals one metre. Blender (x, y, z) maps to Godot (x, z, −y). The 32 × 32 m road collider covers x = −16…16 and z = −19…13. Buildings and pavement continue beyond it for context. Use the same bounds when baking navigation.
- Physics layer 1 holds the solids, including the individual kerbs. Layer 2 holds the road at −0.02 m. Layer 3 holds the four pavements at 0.12 m and three thresholds. The two walkable layers have combined mask 6. The colliders live in the imported corner itself.
- Street-level building hulls exclude overhead projections. Vehicle hulls include the mirrors. The source barrier is paired with an assembled guard booth. The extra bollards and vending machines come from the source catalog. `corner.json` records Blender-space footprints and tyre heights.
- `textures.json` lists the source maps used, their packed dimensions, material assignments and the reason for each unused map. The street uses the kit's asphalt and stone with the original crossing placement. Red, green and blue in the packed surface maps hold occlusion, roughness and metallic respectively.
- Each actor faces +Z, with the origin at ground level. Play `Idle`, `Walk`, `Jog` or `Talk` on its AnimationPlayer. The in-place clips run at 30 samples/s. The talk gesture combines breathing, a nod and arm motion. `cast.json` and `cast-textures.json` record clip timing and the local MPFB source dimensions.
- Keep the AnimationPlayer optimizer off in all three cast import presets. Reducing the baked keys moved the hero's boot up to 9 mm below ground during Jog.
