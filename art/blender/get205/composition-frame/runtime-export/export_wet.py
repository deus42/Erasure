"""W1: export the accepted layer registration from wet.blend, then Lanczos 1x.

Blender --background --factory-startup --python-exit-code 1 --python export_wet.py
uv run --with pillow --with numpy python -I export_wet.py --finish
"""

import hashlib
import json
from pathlib import Path
import sys
import time

ROOT = Path(__file__).resolve().parents[5]
GENERATED = ROOT / "art/blender/get205/.generated/hidzu-wet-v1"
PUBLIC = ROOT / "the-getaway/public/environment/hidzu-wet"
ACCEPTED = ROOT / "the-getaway/public/environment/hidzu-accepted"
JOURNAL = ROOT / "art/blender/get205/manifests/hidzu-wet-v1.json"


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n")


def check_palette(journal, metrics, source_sha):
    passed = bool(metrics['neutralPct'] <= 55 and 69 <= metrics['coolShare'] <= 75)
    approval = journal.get('colourExportException', {})
    # Deus, 2026-10-20: review this specific candidate against the reference.
    # Measurements remain unchanged; geometry, registration and clipping gates stay mandatory.
    approved = (approval.get('approvedBy') == 'Deus'
                and approval.get('sourceSha256') == source_sha
                and approval.get('scope') == ['neutralPct', 'coolShare'])
    assert passed or approved, metrics
    return {'numericTargetPassed': passed, 'referenceReviewApproved': approved,
            'sourceSha256': source_sha, 'measurements': metrics}


def render():
    import bpy
    from bpy_extras.object_utils import world_to_camera_view
    from mathutils import Vector

    sys.path.insert(0, str(ROOT / "art/blender/get205/scripts"))
    import build_hidzu_wet_v1 as builder
    source = GENERATED / "wet.blend"
    journal = json.loads(JOURNAL.read_text())
    latest = journal["passes"][-1]["render"]["metrics"]
    journal['previewColourGate'] = check_palette(journal, latest, sha(source))
    assert latest["fullBrightnessPct"] < .5
    assert journal["passes"][-1]["wetSourceSha256"] == sha(source)
    bpy.ops.wm.open_mainfile(filepath=str(source))
    scene = bpy.context.scene
    builder.verify_scene(scene, "fingerprint-before-export.json")
    original = json.loads((ACCEPTED / "manifest.json").read_text())
    W, H = original["width"], original["height"]
    assert (W, H) == (1586, 992)
    OUT = PUBLIC / "2x"
    OUT.mkdir(parents=True, exist_ok=False)
    preferences = bpy.context.preferences.addons["cycles"].preferences
    preferences.compute_device_type = "METAL"
    preferences.get_devices()
    assert any(device.type == "METAL" for device in preferences.devices)
    for device in preferences.devices:
        device.use = device.type == "METAL"
    scene.cycles.device = "GPU"
    scene.render.resolution_percentage = 200
    # W1 section 4 final-quality settings; 48 samples are only for preview passes.
    assert scene.cycles.samples == 256 and scene.cycles.use_adaptive_sampling
    assert abs(scene.cycles.adaptive_threshold - .01) < 1e-7
    records = []

    def project(x, y, z=0):
        point = world_to_camera_view(scene, scene.camera, Vector((x, y, z)))
        return {"x": point.x * W, "y": (1 - point.y) * H}

    def render_plate(name):
        scene.render.filepath = str(OUT / (name + ".png"))
        print("W1_PLATE_START", name, flush=True)
        start = time.monotonic()
        bpy.ops.render.render(write_still=True)
        elapsed = time.monotonic() - start
        records.append({"id": name, "seconds": round(elapsed, 3), "samples": scene.cycles.samples,
                        "width": W * 2, "height": H * 2, "sha256": sha(OUT / (name + ".png"))})
        journal["export"] = {"status": "rendering", "sourceSha256": sha(source), "plates": records}
        write_json(JOURNAL, journal)
        print("W1_PLATE_DONE", name, round(elapsed, 3), flush=True)
        if elapsed > 1800:
            raise RuntimeError("W1 STOP: plate exceeded 30 minutes; requester must decide sample count")

    # Same group selection, camera-ray hiding, holdout layers and logical depth
    # calculation as the frozen exporter lines 62-104. No geometry output.
    groups = {
        'corner': ['corner', 'corner-wing'], 'life': ['life-front', 'life-return'],
        'east': ['east-front', 'east-street-return'],
        'foreground': ['foreground-center', 'foreground-left', 'foreground-west', 'southeast-edge'],
        'shelter': [], 'wall': [], 'barrier': [], 'locker': [],
    }
    selected = {key: [] for key in groups}
    for obj in scene.objects:
        if obj.type not in ['MESH', 'FONT', 'CURVE']:
            continue
        role, name = obj.get('composition_role'), obj.name
        key = next((key for key, roles in groups.items() if role in roles), None)
        if name.startswith(('Corner entry', 'Wing entry')): key = 'corner'
        if name.startswith('Life shop entry'): key = 'life'
        if name.startswith('Shelter '): key = 'shelter'
        if name.startswith(('East frontage', 'Wall pier', 'Recessed street notice', 'Notice header')): key = 'wall'
        if name.startswith(('Barrier', 'Red stripe')): key = 'barrier'
        if obj.get('episode_fixture') == 'locker': key = 'locker'
        if key: selected[key].append(obj)
    all_layer_objects = {obj for members in selected.values() for obj in members}
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.film_transparent = False
    for obj in all_layer_objects: obj.visible_camera = False
    render_plate('world')
    for obj in all_layer_objects: obj.visible_camera = True
    scene.render.film_transparent = True
    visible = [obj for obj in scene.objects if obj.type in ['MESH', 'FONT', 'CURVE'] and not obj.hide_render]
    layers = []
    for key, members in selected.items():
        for obj in visible: obj.is_holdout = obj not in members
        render_plate(key)
        base = []
        for obj in members:
            if obj.type == 'MESH':
                base.extend(project(*(obj.matrix_world @ vertex.co))['y'] for vertex in obj.data.vertices
                            if (obj.matrix_world @ vertex.co).z < .6)
        depth = max(base) if base else {'shelter': 790, 'wall': 790, 'barrier': 560}.get(key, 1000)
        layers.append({'id': key, 'path': key + '.png', 'depth': round(depth + 8, 3)})
    for obj in visible: obj.is_holdout = False
    assert layers == original['layers'], 'W1 STOP: layer registration changed'
    builder.verify_scene(scene, 'fingerprint-after.json')
    metadata = {**original, 'textureScale': {'1x': 1, '2x': 2}, 'wetSourceSha256': sha(source)}
    write_json(OUT / 'manifest.json', metadata)
    journal['export']['status'] = '2x-rendered'
    journal['export']['layerRegistrationUnchanged'] = True
    journal['export']['fingerprintDiff'] = 'art/blender/get205/.generated/hidzu-wet-v1/fingerprint-diff.json'
    write_json(JOURNAL, journal)
    print('W1_2X_COMPLETE', flush=True)


def finish():
    import importlib.util
    import numpy as np
    from PIL import Image

    journal = json.loads(JOURNAL.read_text())
    assert journal['export']['status'] == '2x-rendered'
    metadata = json.loads((PUBLIC / '2x/manifest.json').read_text())
    (PUBLIC / '1x').mkdir(exist_ok=False)
    names = ['world'] + [layer['id'] for layer in metadata['layers']]
    alignment = []
    for name in names:
        source = PUBLIC / '2x' / (name + '.png')
        with Image.open(source) as image:
            assert image.size == (3172, 1984)
            reduced = image.resize((1586, 992), Image.Resampling.LANCZOS)
            reduced.save(PUBLIC / '1x' / source.name)
        if name == 'world':
            continue
        old = np.array(Image.open(ACCEPTED / source.name).convert('RGBA'))[:, :, 3] >= 128
        new = np.array(reduced.convert('RGBA'))[:, :, 3] >= 128
        # Compare registered alpha silhouettes to the unchanged accepted export.
        # Use the common interior for all shifts so padding cannot bias the result.
        errors = []
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                error = int(np.count_nonzero(old[2:-2, 2:-2] != new[2+dy:990+dy, 2+dx:1584+dx]))
                errors.append((error, abs(dx) + abs(dy), dx, dy))
        _, _, dx, dy = min(errors)
        alignment.append({'layer': name, 'bestOffsetLogicalPixels': [dx, dy],
                          'unshiftedMismatchPct': float((old != new).mean() * 100)})
        if abs(dx) > 1 or abs(dy) > 1:
            raise RuntimeError('W1 STOP: layer shifted more than one logical pixel: ' + name)
    write_json(PUBLIC / '1x/manifest.json', metadata)
    write_json(PUBLIC / 'manifest.json', metadata)
    combined = Image.open(PUBLIC / '1x/world.png').convert('RGBA')
    for layer in sorted(metadata['layers'], key=lambda row: row['depth']):
        combined = Image.alpha_composite(combined, Image.open(PUBLIC / '1x' / layer['path']).convert('RGBA'))
    assembled = GENERATED / 'final-assembled-1x.png'
    combined.save(assembled)
    spec = importlib.util.spec_from_file_location('palette_balance', ROOT / 'docs/specs/block-1/tools/palette_balance.py')
    ruler = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ruler)
    metrics = ruler.measure(str(assembled))
    rgb = np.array(combined.convert('RGB'))
    metrics['fullBrightnessPct'] = float((rgb.max(axis=2) == 255).mean() * 100)
    journal['export'].update({'status': 'complete', 'downsample': 'Lanczos 3172x1984 to 1586x992',
                              'alignment': alignment, 'assembledMetrics': metrics,
                              'outputs': {str(path.relative_to(ROOT)): sha(path) for path in sorted(PUBLIC.rglob('*')) if path.is_file()}})
    journal['export']['colourGate'] = check_palette(journal, metrics, metadata['wetSourceSha256'])
    journal['status'] = 'exported-awaiting-live-integration'
    write_json(JOURNAL, journal)
    write_json(GENERATED / 'layer-alignment.json', alignment)
    assert metrics['fullBrightnessPct'] < .5, metrics
    print('W1_EXPORT_COMPLETE', json.dumps(metrics), flush=True)


if __name__ == '__main__':
    finish() if '--finish' in sys.argv else render()
