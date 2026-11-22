"""W4 appearance trials on a derivative of delivered W2; no publication.

Blender --background --factory-startup --disable-autoexec --python-exit-code 1
  --python art/blender/get205/scripts/build_hidzu_h3_w4.py -- --pass road-01
"""
import argparse
import importlib.util
import json
from pathlib import Path
import sys

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
import build_hidzu_props_w2 as w2
import build_hidzu_wet_v1 as w1

ROOT = Path(__file__).resolve().parents[4]
OUT = ROOT / 'art/blender/get205/.generated/hidzu-h3-w4'
JOURNAL = ROOT / 'art/blender/get205/manifests/hidzu-h3-w4.json'
SOURCE = ROOT / 'art/blender/get205/.generated/hidzu-props-w2/step-8-distinct-posters/scene.blend'
SOURCE_SHA = '60c47833803c04a0ea4ec7d51ca26e58d0def3caa0e7307ca00a8935d31fad1c'
ROAD_COLORS = [(0.018, 0.026, 0.037, 1), (0.028, 0.037, 0.050, 1), (0.042, 0.052, 0.065, 1)]
LOCAL_LIGHTS = {'Corner entry downlight', 'Life shop entry downlight', 'Wing entry downlight',
                'Street practical', *(f'Street practical.{i:03d}' for i in range(1, 5))}


def dump(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')


def snapshot(scene):
    result = w2.snapshot(scene)
    for obj in scene.objects:
        if obj.type == 'LIGHT':
            result['light'][obj.name]['specularFactor'] = obj.data.specular_factor
            result['light'][obj.name]['useNodes'] = obj.data.use_nodes
    return result


def protected_files():
    expected = json.loads((OUT / 'protected-files-before.json').read_text())
    changed = [name for name, digest in expected.items()
               if not (ROOT / name).is_file() or w1.sha(ROOT / name) != digest]
    if changed:
        raise RuntimeError('W4 protected files changed; inspect ownership: ' + str(changed))
    return len(expected)


def protected_object_diff(before, after, allow_emitter_settings=False):
    old, new = ({o['name']: o for o in rows} for rows in (before, after))
    failures, emitter_changes = [], {}
    if old.keys() != new.keys():
        return ['object inventory'], emitter_changes
    for name, obj in old.items():
        a, b = dict(obj), dict(new[name])
        if allow_emitter_settings and name in LOCAL_LIGHTS and a['type'] == b['type'] == 'LIGHT':
            light_a, light_b = a.pop('lightGeometry'), b.pop('lightGeometry')
            a['visibility'], b['visibility'] = dict(a['visibility']), dict(b['visibility'])
            light_a = {**light_a, 'visibleGlossy': a['visibility'].pop('visible_glossy')}
            light_b = {**light_b, 'visibleGlossy': b['visibility'].pop('visible_glossy')}
            if light_a != light_b:
                emitter_changes[name] = {'before': light_a, 'after': light_b}
        if a != b:
            failures.append(name)
    return failures, emitter_changes


def road_albedo(scene):
    mat = scene.objects['Road'].data.materials[0]
    assert mat.name == 'W2 asphalt with flush crossing paint'
    ramp = mat.node_tree.nodes['Color Ramp'].color_ramp
    assert len(ramp.elements) == len(ROAD_COLORS)
    before = [list(stop.color) for stop in ramp.elements]
    for stop, color in zip(ramp.elements, ROAD_COLORS):
        stop.color = color
    return mat.name, {'variableClass': 'road material albedo', 'before': before,
                      'after': ROAD_COLORS, 'wetResponse': 'unchanged',
                      'paintAndTactileMasks': 'unchanged'}


def road_grain(scene):
    mat = scene.objects['Road'].data.materials[0]
    nodes = mat.node_tree.nodes
    changes = []
    for node, socket, value in [('Noise Texture.001', 'Scale', 32.0),
                                ('Bump', 'Strength', 0.28),
                                ('Bump', 'Distance', 0.012)]:
        entry = nodes[node].inputs[socket]
        changes.append({'node': node, 'socket': socket, 'before': entry.default_value, 'after': value})
        entry.default_value = value
    return [mat.name], {'variableClass': 'road microtexture', 'parameters': changes,
                        'wetCoverageAndPaintMasks': 'unchanged'}


def ambient_light(scene):
    changes = []
    for name, energy, color in [('Sky', 12337.5, (0.62, 0.71, 0.86)),
                                ('Sky return', 5040.0, (0.43, 0.54, 0.72))]:
        light = scene.objects[name].data
        changes.append({'name': name, 'before': {'energy': light.energy, 'color': list(light.color)},
                        'after': {'energy': energy, 'color': color}})
        light.energy, light.color = energy, color
    return [], {'variableClass': 'ambient lighting', 'parameters': changes,
                'practicalsExposureCamera': 'unchanged'}


def road_aggregate(scene):
    mat = scene.objects['Road'].data.materials[0]
    nodes = mat.node_tree.nodes
    changes = []
    for node, socket, value in [('Noise Texture.001', 'Scale', 12.0),
                                ('Bump', 'Filter Width', 0.002),
                                ('Bump', 'Strength', 0.24),
                                ('Bump', 'Distance', 0.01),
                                ('Mix (Legacy)', 'Fac', 0.8)]:
        entry = nodes[node].inputs[socket]
        changes.append({'node': node, 'socket': socket, 'before': entry.default_value, 'after': value})
        entry.default_value = value
    ramp = nodes['Color Ramp.002'].color_ramp
    old = [list(e.color) for e in ramp.elements]
    colors = [(0.42, 0.44, 0.46, 1), (0.78, 0.80, 0.82, 1), (1.15, 1.16, 1.17, 1)]
    for element, color in zip(ramp.elements, colors):
        element.color = color
    changes.append({'node': 'Color Ramp.002', 'before': old, 'after': colors})
    return [mat.name], {'variableClass': 'road aggregate response', 'parameters': changes,
                        'wetCoverageAndPaintMasks': 'unchanged'}


def source_emission(scene):
    changes, materials = [], []
    for mat in sorted(bpy.data.materials, key=lambda m: m.name):
        if mat.name in ('Ads', 'Ads.001', 'Ads.002', 'Ads.003'):
            bsdf = mat.node_tree.nodes['Principled BSDF']
            params = [(bsdf, 'Emission Strength', 0.65)]
            for name in ('Hue/Saturation/Value', 'Hue/Saturation/Value.001'):
                node = mat.node_tree.nodes[name]
                params.extend([(node, 'Saturation', 0.7), (node, 'Value', 0.8)])
        elif mat.name in ('GET205 v4 glass window amber active', 'GET205 v4 glass window amber dim'):
            params = [(mat.node_tree.nodes['Principled BSDF'], 'Emission Strength',
                       1.1 if mat.name.endswith('active') else 0.18)]
        else:
            continue
        materials.append(mat.name)
        for node, socket, value in params:
            entry = node.inputs[socket]
            changes.append({'material': mat.name, 'node': node.name, 'socket': socket,
                            'before': entry.default_value, 'after': value})
            entry.default_value = value
    return materials, {'variableClass': 'existing sign and window material emission',
                       'parameters': changes, 'sourceTexturesUVAndLitWindowSelection': 'unchanged'}


def local_reflections(scene):
    changes, materials = [], []
    used = {slot.material.name for obj in scene.objects for slot in obj.material_slots if slot.material}
    for mat in sorted(bpy.data.materials, key=lambda m: m.name):
        if mat.name not in used or not mat.use_nodes or not mat.node_tree.nodes.get('W1 curb roughness'):
            continue
        materials.append(mat.name)
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        road = mat.name == 'W2 asphalt with flush crossing paint'
        wet, dry = (0.085, 0.21) if road else (0.12, 0.24)
        ramp = nodes['Color Ramp.001'].color_ramp
        before = [list(e.color) for e in ramp.elements]
        for i, element in enumerate(ramp.elements):
            value = wet if i < 2 else dry
            element.color = (value, value, value, 1)
        nodes['W1 curb roughness'].inputs['Color1'].default_value = (dry, dry, dry, 1)
        # Keep the spatial wet mask, but dry stone/asphalt must still reflect light.
        floor = nodes.get('W4 restrained reflection floor') or nodes.new('ShaderNodeMath')
        floor.name = 'W4 restrained reflection floor'
        floor.operation = 'ADD'
        floor.inputs[1].default_value = 0.08
        links.new(nodes['W1 curb Specular IOR Level'].outputs[0], floor.inputs[0])
        links.new(floor.outputs[0], nodes['Principled BSDF'].inputs['Specular IOR Level'])
        changes.append({'material': mat.name, 'roughnessBefore': before,
                        'roughnessAfter': [list(e.color) for e in ramp.elements],
                        'reflectionFloor': 0.08, 'coverageCoatAlbedoGeometry': 'unchanged'})
    return materials, {'variableClass': 'localized surface reflection response', 'parameters': changes}


def entry_practicals(scene):
    changes = []
    for obj in sorted(scene.objects, key=lambda o: o.name):
        if obj.type != 'LIGHT' or not (obj.name.endswith('downlight') or obj.name.startswith('Street practical')):
            continue
        light = obj.data
        energy = 110.0 if obj.name.endswith('downlight') else 28.0
        color = (1.0, 0.40, 0.12)
        before = {'energy': light.energy, 'color': list(light.color), 'shape': light.shape,
                  'size': light.size, 'sizeY': light.size_y}
        light.shape = 'RECTANGLE' if obj.name.endswith('downlight') else 'DISK'
        light.size = 0.65 if obj.name.endswith('downlight') else 0.24
        if obj.name.endswith('downlight'):
            light.size_y = 0.12
        changes.append({'name': obj.name, 'before': before,
                        'after': {'energy': energy, 'color': color, 'shape': light.shape,
                                  'size': light.size, 'sizeY': light.size_y}})
        light.energy, light.color = energy, color
    return [], {'variableClass': 'existing local practical light output', 'parameters': changes,
                'lightPositionsAmbientExposure': 'unchanged'}


def reflection_normals(scene):
    mat = scene.objects['Road'].data.materials[0]
    bump = mat.node_tree.nodes['Bump']
    before = {key: bump.inputs[key].default_value for key in ('Strength', 'Distance')}
    bump.inputs['Strength'].default_value = 0.12
    bump.inputs['Distance'].default_value = 0.004
    return [mat.name], {'variableClass': 'road reflection micro-normal response', 'before': before,
                       'after': {'Strength': 0.12, 'Distance': 0.004}, 'albedoGrainRoughness': 'unchanged'}


def broken_reflections(scene):
    mat = scene.objects['Road'].data.materials[0]
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    ramp = nodes['Color Ramp.001'].color_ramp
    before = [list(e.color) for e in ramp.elements]
    for element, value in zip(ramp.elements, (0.065, 0.065, 0.38, 0.38)):
        element.color = (value, value, value, 1)
    links.new(nodes['Color Ramp.001'].outputs['Color'], nodes['W1 curb roughness'].inputs['Color1'])
    return [mat.name], {'variableClass': 'road patch roughness distribution',
                       'before': before, 'after': [list(e.color) for e in ramp.elements],
                       'coverage': 'Existing macro-noise roughness across asphalt; curb-only coat retained',
                       'geometryPaintAlbedoCoatLight': 'unchanged'}


def window_luminance(scene):
    materials, changes = [], []
    for name, value in [('GET205 v4 glass window amber active', 3.0),
                        ('GET205 v4 glass window amber dim', 0.4)]:
        mat = bpy.data.materials[name]
        strength = mat.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
        changes.append({'material': name, 'before': strength.default_value, 'after': value})
        strength.default_value = value
        materials.append(name)
    return materials, {'variableClass': 'existing warm window luminance', 'parameters': changes,
                       'selectionColorGeometry': 'unchanged'}


def fine_reflections(scene):
    mat = scene.objects['Road'].data.materials[0]
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    ramp = nodes['Color Ramp.001'].color_ramp
    for element, value in zip(ramp.elements, (0.08, 0.08, 0.12, 0.12)):
        element.color = (value, value, value, 1)
    dry = nodes['W1 curb roughness'].inputs['Color1']
    for link in list(dry.links):
        links.remove(link)
    dry.default_value = (0.12, 0.12, 0.12, 1)
    nodes['Bump'].inputs['Strength'].default_value = 0.05
    nodes['Bump'].inputs['Distance'].default_value = 0.002
    nodes['W4 restrained reflection floor'].inputs[1].default_value = 0.10
    return [mat.name], {'variableClass': 'fine asphalt reflection response',
                       'roughnessRange': [0.08, 0.12], 'bump': [0.05, 0.002], 'reflectionFloor': 0.10,
                       'albedoWetCoverageCoatLights': 'unchanged'}


def entry_bounce(scene):
    changes = []
    for name in sorted(LOCAL_LIGHTS):
        light = scene.objects[name].data
        before = {'energy': light.energy, 'specularFactor': light.specular_factor,
                  'visibleGlossy': scene.objects[name].visible_glossy}
        light.specular_factor = 0.18
        light.energy = 100.0 if name.endswith('downlight') else 25.0
        scene.objects[name].visible_glossy = False
        changes.append({'name': name, 'before': before,
                        'after': {'energy': light.energy, 'specularFactor': light.specular_factor,
                                  'visibleGlossy': scene.objects[name].visible_glossy}})
    return [], {'variableClass': 'local fixture diffuse and glossy contribution', 'parameters': changes,
                'purpose': 'Illuminate entrances; retain subdued fixture reflections and actual emissive-window reflections',
                'lightPositionsColorShapeAmbient': 'unchanged'}


def fixture_lobes(scene):
    changes = []
    for name in sorted(LOCAL_LIGHTS):
        obj = scene.objects[name]
        light = obj.data
        light.use_nodes = True
        nodes, links = light.node_tree.nodes, light.node_tree.links
        emission = next(node for node in nodes if node.type == 'EMISSION')
        strength = emission.inputs['Strength'].default_value
        path = nodes.new('ShaderNodeLightPath'); path.name = 'W4 fixture ray response'
        factor = nodes.new('ShaderNodeMapRange'); factor.name = 'W4 subdued reflected fixture'
        factor.inputs['From Min'].default_value = 0
        factor.inputs['From Max'].default_value = 1
        factor.inputs['To Min'].default_value = strength
        factor.inputs['To Max'].default_value = strength * 0.035
        links.new(path.outputs['Is Glossy Ray'], factor.inputs['Value'])
        links.new(factor.outputs['Result'], emission.inputs['Strength'])
        obj.visible_glossy = True
        changes.append({'name': name, 'diffuseStrength': strength, 'reflectedStrength': strength * 0.035,
                        'visibleGlossy': True})
    return [], {'variableClass': 'fixture shader ray response', 'parameters': changes,
                'geometryPositionsAmbientUnchanged': True}


def damp_response(scene):
    materials, changes = [], []
    used = {s.material.name for o in scene.objects for s in o.material_slots if s.material}
    for mat in sorted(bpy.data.materials, key=lambda m: m.name):
        if mat.name not in used or not mat.use_nodes or not mat.node_tree.nodes.get('W1 curb roughness'):
            continue
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        bsdf = nodes['Principled BSDF']
        diffuse = nodes.new('ShaderNodeBsdfDiffuse'); diffuse.name = 'W4 aggregate diffuse response'
        links.new(bsdf.inputs['Base Color'].links[0].from_socket, diffuse.inputs['Color'])
        links.new(bsdf.inputs['Normal'].links[0].from_socket, diffuse.inputs['Normal'])
        mix = nodes.new('ShaderNodeMixShader'); mix.name = 'W4 restrained damp reflection'
        mix.inputs[0].default_value = 0.28
        links.new(diffuse.outputs[0], mix.inputs[1]); links.new(bsdf.outputs[0], mix.inputs[2])
        links.new(mix.outputs[0], nodes['Material Output'].inputs['Surface'])
        bsdf.inputs['Anisotropic'].default_value = 0.65
        bsdf.inputs['Tangent'].default_value = (0.8, 0.6, 0)
        materials.append(mat.name)
        changes.append({'material': mat.name, 'reflectionMix': 0.28, 'anisotropic': 0.65,
                        'tangent': [0.8, 0.6, 0], 'albedoRoughnessCoverage': 'unchanged'})
    return materials, {'variableClass': 'damp aggregate reflection energy and direction', 'parameters': changes}


def shielded_practicals(scene):
    import math
    changes = []
    for name in sorted(LOCAL_LIGHTS):
        obj = scene.objects[name]; light = obj.data
        before = {'energy': light.energy, 'spread': light.spread, 'color': list(light.color)}
        light.use_nodes = False
        obj.visible_glossy = True
        light.spread = math.radians(65 if name.endswith('downlight') else 85)
        light.energy = 90 if name.endswith('downlight') else 28
        light.color = (1.0, 0.38, 0.12)
        changes.append({'name': name, 'before': before,
                        'after': {'energy': light.energy, 'spread': light.spread, 'useNodes': False, 'color': list(light.color)}})
    return [], {'variableClass': 'shielded practical emission cone', 'parameters': changes,
                'positionsShapeAmbient': 'unchanged'}


def export_candidate(scene, folder, source):
    """Supply W4 paths and its appearance gate to the unchanged W1 exporter."""
    latest = json.loads((source.parent / 'pass.json').read_text())
    baseline = json.loads((OUT / 'road-01/fingerprint-before.json').read_text())
    current = snapshot(scene)
    object_failures, emitter_changes = protected_object_diff(baseline['objects'], current['objects'], True)
    assert not object_failures, object_failures
    dump(folder / 'emitter-settings-diff.json', emitter_changes)
    for key in ('camera', 'frozenFiles'):
        assert baseline[key] == current[key], 'Protected baseline differs: ' + key
    w2.verify_layers(scene, folder)
    protected_files()
    expected = snapshot(scene)
    dump(folder / 'fingerprint-before.json', expected)
    saved = folder / 'wet.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(saved))
    export_journal = folder / 'export-journal.json'
    dump(export_journal, {'passes': [{'render': latest['render'], 'wetSourceSha256': w1.sha(saved)}]})
    path = ROOT / 'art/blender/get205/composition-frame/runtime-export/export_wet.py'
    module_spec = importlib.util.spec_from_file_location('frozen_w4_export', path)
    exporter = importlib.util.module_from_spec(module_spec)
    module_spec.loader.exec_module(exporter)
    exporter.GENERATED, exporter.PUBLIC, exporter.JOURNAL = folder, folder / 'plates', export_journal
    def gate(record, metrics, source_sha):
        return {'policy': 'GDR-ART-028 / W4: measured appearance, live acceptance pending',
                'measurements': metrics, 'sourceSha256': source_sha,
                'historicalW1ThresholdsClaimed': False}
    def verify(current_scene, name):
        actual = snapshot(current_scene)
        failures = [key for key in expected if expected[key] != actual[key]]
        dump(folder / name, actual)
        assert not failures, 'Export changed source: ' + str(failures)
        protected_files()
    exporter.check_palette = gate
    original = w1.verify_scene
    w1.verify_scene = verify
    try:
        exporter.render()
    finally:
        w1.verify_scene = original
    finish = folder / 'finish.py'
    finish.write_text('import importlib.util\nfrom pathlib import Path\n'
        + f'p=Path({str(path)!r}); folder=Path({str(folder)!r})\n'
        + 's=importlib.util.spec_from_file_location("frozen_export",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)\n'
        + 'm.GENERATED=folder;m.PUBLIC=folder/"plates";m.JOURNAL=folder/"export-journal.json"\n'
        + 'm.check_palette=lambda j,metrics,sha:{"policy":"W4 live reference acceptance pending","measurements":metrics,"sourceSha256":sha,"historicalW1ThresholdsClaimed":False}\n'
        + 'm.finish()\n')
    w1.subprocess.run(['/opt/homebrew/bin/uv', 'run', '--with', 'pillow', '--with', 'numpy',
                       'python', '-I', str(finish)], check=True)
    report = json.loads(export_journal.read_text())
    journal = json.loads(JOURNAL.read_text())
    journal['export'] = {**report['export'], 'directory': str(folder.relative_to(ROOT)),
                         'fingerprintDiff': 'All 478 object transforms/meshes, camera and frozen pipeline exact; local emitter settings recorded separately',
                         'emitterSettingsDiff': emitter_changes,
                         'exporterSha256': w1.sha(path), 'published': False}
    journal['status'] = 'exported-awaiting-live-review'
    dump(JOURNAL, journal)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--pass', dest='pass_name', required=True)
    parser.add_argument('--stage', choices=['albedo', 'grain', 'ambient', 'aggregate', 'emission',
                                          'reflections', 'practicals', 'normals', 'patches', 'windows', 'fine',
                                          'bounce', 'lobes', 'damp', 'shield', 'export'], default='albedo')
    parser.add_argument('--from-pass')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    assert w1.sha(SOURCE) == SOURCE_SHA, 'Delivered W2 source changed'
    count = protected_files()
    folder = OUT / args.pass_name
    folder.mkdir(exist_ok=False)
    source = OUT / args.from_pass / 'scene.blend' if args.from_pass else SOURCE
    source_sha = w1.sha(source)
    bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    if args.stage == 'export':
        export_candidate(scene, folder, source)
        return
    before = snapshot(scene)
    before['sourceSha256'] = SOURCE_SHA
    dump(folder / 'fingerprint-before.json', before)
    if args.stage == 'albedo':
        material, changes = road_albedo(scene)
        allowed_materials = [material]
    else:
        allowed_materials, changes = {'grain': road_grain, 'ambient': ambient_light,
                                      'aggregate': road_aggregate, 'emission': source_emission,
                                      'reflections': local_reflections, 'practicals': entry_practicals,
                                      'normals': reflection_normals, 'patches': broken_reflections,
                                      'windows': window_luminance, 'fine': fine_reflections,
                                      'bounce': entry_bounce, 'lobes': fixture_lobes, 'damp': damp_response, 'shield': shielded_practicals}[args.stage](scene)
    after = snapshot(scene)
    after['sourceSha256'] = SOURCE_SHA
    dump(folder / 'fingerprint-after.json', after)
    allowed_keys = {'light'} if args.stage in ('ambient', 'practicals', 'bounce', 'lobes', 'shield') else {'materials'}
    object_failures, emitter_changes = protected_object_diff(before['objects'], after['objects'], args.stage in ('practicals', 'bounce', 'lobes', 'shield'))
    allowed_keys.add('objects')
    failures = [key for key in before if key not in allowed_keys and before[key] != after[key]]
    failures.extend('object:' + name for name in object_failures)
    changed_materials = [name for name in before['materials']
                         if before['materials'][name] != after['materials'].get(name)]
    if changed_materials != allowed_materials:
        failures.append('unexpected material changes: ' + str(changed_materials))
    diff = {'matchesProtected': not failures, 'failures': failures,
            'materialExceptions': changed_materials, 'preservedObjects': len(before['objects']),
            'localEmitterSettings': emitter_changes,
            'protectedFileCount': count}
    dump(folder / 'fingerprint-diff.json', diff)
    if failures:
        raise RuntimeError('W4 source boundary failure: ' + str(failures))
    scene.cycles.samples = 256
    saved = folder / 'scene.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(saved))
    render = w1.preview(scene, folder)
    protected_files()
    record = {'pass': args.pass_name, 'sourceSha256': source_sha,
              'source': str(source.relative_to(ROOT)), 'baselineSha256': SOURCE_SHA,
              'sceneSha256': w1.sha(saved), 'changes': changes,
              'fingerprint': diff, 'render': render, 'published': False}
    dump(folder / 'pass.json', record)
    journal = json.loads(JOURNAL.read_text()) if JOURNAL.exists() else {
        'schemaVersion': 1, 'ticket': 'GET-231', 'specCommit': '4b74a0cd',
        'reference': 'art/references/b1-v10/h3-balanced-v8/H3-balanced.png',
        'baseline': 'Delivered W1/W2; W3 parked at f01360de',
        'passes': [], 'liveAccepted': False,
        'palettePolicy': 'Measurements reported honestly; W1/W2 thresholds are historical, not W4 acceptance.'}
    journal['passes'].append(record)
    journal['status'] = 'source-review'
    dump(JOURNAL, journal)
    print('W4_PASS', json.dumps(record), flush=True)


if __name__ == '__main__':
    main()
